#!/usr/bin/env python3
"""
gerar_props.py - desenhos dos tres robos (vista de cima) e geometria das barras.

Saidas (nesta pasta e em ../js/):
  saturn.svg, dreamcast.svg, qx.svg  ilustracoes da tela de escolha (no lugar
                                     das fotos, ate haver fotos em fotos/)
  ../js/geometria.js                 contorno e sensores da barra V1 e da QRE-8D,
                                     usados no desenho da barra ao vivo

Tudo sai dos arquivos de fabricacao dos repositorios irmaos:
  - Seguidor-de-linha: hardware/placa_base/gerber (Saturn v12) e hardware/barra_v1
  - Perseguidor-de-linha: hardware/placa_base/gerber (Dreamcast v4)
  - Perseguidor-qx (este): eletronica/easyeda/ProPrj_procopio3_2026-12-09_chave_mosfet.epro
As posicoes da barra (varetas, distancia ao eixo) sao as de
Seguidor-de-linha/ferramentas/pecas_3d. A QRE-8D sai das medidas de
docs/imagens/bracos_qre8d.png (69,9 mm entre furos, "a conferir").

Uso: python3 app/img/gerar_props.py [pasta que tem os repositorios]
Licenca AGPL-3.0.
"""
import io
import json
import math
import os
import re
import sys
import zipfile

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ_QX = os.path.normpath(os.path.join(AQUI, '..', '..'))


def achar(*cands):
    for c in cands:
        if os.path.exists(c):
            return c
    raise SystemExit('nao achei: ' + ' | '.join(cands))


# ------------------------------------------------------------------ Gerber (contorno)
def ler_gerber(txt):
    """Contorno: segmentos G01 e arcos G02/G03 (I/J). Devolve polilinhas em mm.
    O EasyEDA pode escrever o contorno duas vezes, com aberturas diferentes e
    diferencas de centesimos: junta cada abertura a parte e fica com a que
    fecha a maior area."""
    fs = re.search(r'%FSLAX(\d)(\d)Y\d\d\*%', txt)
    esc = 10 ** int(fs.group(2))
    x = y = 0.0
    modo = 'G01'
    grupos, vistos, ap = {}, set(), None
    for cmd in txt.split('*'):
        cmd = cmd.strip()
        if not cmd or cmd.startswith('%') or cmd.startswith('G04'):
            continue
        a = re.match(r'G54(D\d+)$', cmd)
        if a:
            ap = a.group(1)
            continue
        m = re.match(r'(G0[123])?(?:X(-?\d+))?(?:Y(-?\d+))?(?:I(-?\d+))?(?:J(-?\d+))?(D0[123])?$', cmd)
        if not m:
            continue
        if m.group(1):
            modo = m.group(1)
        nx = int(m.group(2)) / esc if m.group(2) else x
        ny = int(m.group(3)) / esc if m.group(3) else y
        i = int(m.group(4)) / esc if m.group(4) else 0.0
        j = int(m.group(5)) / esc if m.group(5) else 0.0
        if m.group(6) == 'D01':
            pts = [(x, y)]
            if modo == 'G01':
                pts.append((nx, ny))
                centro = None
            else:
                cx, cy = x + i, y + j
                centro = (round(cx, 2), round(cy, 2))
                r = math.hypot(x - cx, y - cy)
                a0 = math.atan2(y - cy, x - cx)
                a1 = math.atan2(ny - cy, nx - cx)
                anti = modo == 'G03'
                if abs(nx - x) < 1e-9 and abs(ny - y) < 1e-9:
                    a1 = a0 + (2 * math.pi if anti else -2 * math.pi)
                elif anti and a1 <= a0:
                    a1 += 2 * math.pi
                elif not anti and a1 >= a0:
                    a1 -= 2 * math.pi
                n = max(8, int(abs(a1 - a0) * r / 0.3))
                for k in range(1, n + 1):
                    a = a0 + (a1 - a0) * k / n
                    pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
            meio = pts[len(pts) // 2] if len(pts) > 2 else ((x + nx) / 2, (y + ny) / 2)
            chave = (ap, tuple(sorted([(round(x, 2), round(y, 2)), (round(nx, 2), round(ny, 2))])), centro,
                     (round(meio[0], 1), round(meio[1], 1)))
            if chave not in vistos and math.dist(pts[0], pts[-1]) + len(pts) > 2.001:
                vistos.add(chave)
                grupos.setdefault(ap, []).append(pts)
        x, y = nx, ny

    def area(c):
        return abs(sum(c[i][0] * c[(i + 1) % len(c)][1] - c[(i + 1) % len(c)][0] * c[i][1] for i in range(len(c)))) / 2

    def nota(caminhos):
        fechados = [c for c in caminhos if math.dist(c[0], c[-1]) < 0.05]
        return max((area(c) for c in fechados), default=0)

    juntos = [encadear(t) for t in grupos.values()]
    melhor = max(juntos, key=nota)
    # furos desenhados com outra abertura (circulos fechados e menores)
    for outro in juntos:
        if outro is melhor:
            continue
        for c in outro:
            if math.dist(c[0], c[-1]) < 0.05 and area(c) < nota(melhor) / 4 and \
                    not any(math.dist(c[0], d[0]) < 0.1 for d in melhor):
                melhor.append(c)
    return melhor


def encadear(segs, tol=0.02):
    caminhos = []
    while segs:
        c = segs.pop(0)
        mudou = True
        while mudou:
            mudou = False
            for k, s in enumerate(segs):
                if math.dist(c[-1], s[0]) < tol:
                    c += s[1:]
                elif math.dist(c[-1], s[-1]) < tol:
                    c += s[::-1][1:]
                elif math.dist(c[0], s[-1]) < tol:
                    c = s + c[1:]
                elif math.dist(c[0], s[0]) < tol:
                    c = s[::-1] + c[1:]
                else:
                    continue
                segs.pop(k)
                mudou = True
                break
        caminhos.append(c)
    return caminhos


def gerber_do_zip(caminho, nome):
    with zipfile.ZipFile(caminho) as z:
        for n in z.namelist():
            if n.endswith(nome):
                return z.read(n).decode('latin-1')
    raise SystemExit(f'{nome} nao esta em {caminho}')


def sensores_v1(txt_pasta):
    """Centro de cada QRE1113 da V1: as 4 ilhas de pasta de cada um usam uma abertura so."""
    ap, pts = None, {}
    for c in txt_pasta.split('*'):
        c = c.strip()
        m = re.match(r'G54(D\d+)$', c)
        if m:
            ap = m.group(1)
            continue
        m = re.match(r'(?:G0\d)?X(-?\d+)Y(-?\d+)D03$', c)
        if m:
            pts.setdefault(ap, []).append((int(m.group(1)) / 1e5, int(m.group(2)) / 1e5))
    cent = [(sum(p[0] for p in v) / 4, sum(p[1] for p in v) / 4) for v in pts.values() if len(v) == 4]
    cent.sort()
    if len(cent) != 12:
        raise SystemExit(f'barra V1: achei {len(cent)} sensores, esperava 12')
    return cent


# ------------------------------------------------------------------ .epro (contorno do qx)
def contorno_epro(caminho):
    with zipfile.ZipFile(caminho) as z:
        pcb = [n for n in z.namelist() if n.endswith('.epcb')][0]
        linhas = z.read(pcb).decode('utf-8').splitlines()
    for l in linhas:
        if l.startswith('["POLY"'):
            d = json.loads(l)
            if d[4] == 11 and isinstance(d[6], list) and d[6] and not isinstance(d[6][0], str):
                v = d[6]
                pts = [(v[0], v[1])]
                k = 2
                while k < len(v):
                    if v[k] == 'L':
                        k += 1
                        continue
                    pts.append((v[k], v[k + 1]))
                    k += 2
                return [(x * 0.0254, y * 0.0254) for x, y in pts]
    raise SystemExit('contorno nao achado no .epro')


# ------------------------------------------------------------------ SVG
def caminho_svg(pts, fechar=True, dy=0.0, nd=2):
    f = lambda v: f'{v:.{nd}f}'.rstrip('0').rstrip('.')
    s = 'M' + ' L'.join(f'{f(x)} {f(-(y + dy))}' for x, y in pts)   # SVG: y para baixo
    return s + ('Z' if fechar else '')


def retangulo_girado(cx, cy, w, h, ang_graus):
    a = math.radians(ang_graus)
    ca, sa = math.cos(a), math.sin(a)
    pts = []
    for dx, dy in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)):
        pts.append((cx + dx * ca - dy * sa, cy + dx * sa + dy * ca))
    return pts


def svg(caixa, corpo, titulo):
    x0, y0, x1, y1 = caixa
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.1f} {-y1:.1f} {x1 - x0:.1f} {y1 - y0:.1f}" '
            f'role="img" aria-label="{titulo}">\n<title>{titulo}</title>\n'
            '<defs>\n'
            '<linearGradient id="pcb" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0" stop-color="#2f7a4c"/><stop offset="1" stop-color="#1d5a36"/></linearGradient>\n'
            '<linearGradient id="barra" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0" stop-color="#2a6e8f"/><stop offset="1" stop-color="#1b4f69"/></linearGradient>\n'
            '<radialGradient id="helice"><stop offset="0" stop-color="#3b4250"/><stop offset="1" stop-color="#14181f"/></radialGradient>\n'
            '</defs>\n' + corpo + '</svg>\n')


PCB = 'fill="url(#pcb)" stroke="#9fd3b0" stroke-width="0.5" stroke-linejoin="round"'
FURO = 'fill="#0d1015" stroke="#c9a227" stroke-width="0.6"'


def ventoinha(cx, cy, r, pas=7):
    s = f'<circle cx="{cx}" cy="{-cy}" r="{r}" fill="url(#helice)" stroke="#c9a227" stroke-width="0.8"/>\n'
    for k in range(pas):
        a = 2 * math.pi * k / pas
        x1, y1 = cx + r * 0.25 * math.cos(a), cy + r * 0.25 * math.sin(a)
        x2, y2 = cx + r * 0.88 * math.cos(a + 0.5), cy + r * 0.88 * math.sin(a + 0.5)
        s += (f'<path d="M{x1:.2f} {-y1:.2f} Q{cx + r * 0.75 * math.cos(a - 0.1):.2f} {-(cy + r * 0.75 * math.sin(a - 0.1)):.2f} '
              f'{x2:.2f} {-y2:.2f}" fill="none" stroke="#8a94a6" stroke-width="{r * 0.09:.2f}" stroke-linecap="round"/>\n')
    s += f'<circle cx="{cx}" cy="{-cy}" r="{r * 0.22:.2f}" fill="#2a313c" stroke="#5d6878" stroke-width="0.4"/>\n'
    return s


def barra_v1(contorno, furos, sens, dy, varetas=None):
    s = ''
    if varetas:
        for x, ya, yb in varetas:
            s += (f'<line x1="{x}" y1="{-ya}" x2="{x}" y2="{-yb}" stroke="#2b2f36" stroke-width="3.2" stroke-linecap="round"/>\n'
                  f'<line x1="{x}" y1="{-ya}" x2="{x}" y2="{-yb}" stroke="#4a515d" stroke-width="1.4" stroke-linecap="round"/>\n')
    s += f'<path d="{caminho_svg(contorno, dy=dy)}" fill="url(#barra)" stroke="#9cc9de" stroke-width="0.5"/>\n'
    for f in furos:
        s += f'<path d="{caminho_svg(f, dy=dy)}" {FURO}/>\n'
    for i, (x, y) in enumerate(sens):
        ang = math.degrees(math.atan2(y + 173.0, x)) - 90 if len(sens) == 12 else 0
        s += f'<path d="{caminho_svg(retangulo_girado(x, y, 3.6, 2.9, ang), dy=dy)}" fill="#0d1015" stroke="#5d6878" stroke-width="0.3"/>\n'
    return s


def caixa(*listas, margem=4.0):
    xs = [p[0] for l in listas for p in l]
    ys = [p[1] for l in listas for p in l]
    return (min(xs) - margem, min(ys) - margem, max(xs) + margem, max(ys) + margem)


def main():
    pai = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(RAIZ_QX)
    saturn = achar(os.path.join(pai, 'Seguidor-de-linha'), os.path.join(pai, 'seguidor-de-linha'))
    dreamcast = achar(os.path.join(pai, 'Perseguidor-de-linha'), os.path.join(pai, 'perseguidor-de-linha'),
                      os.path.join(pai, 'therickmatos', 'perseguidor-de-linha'))

    g_sat = gerber_do_zip(achar(os.path.join(saturn, 'hardware/placa_base/gerber/Gerber_Final_Saturn_v12_2026-11-15.zip')),
                          'Gerber_BoardOutlineLayer.GKO')
    g_dre = gerber_do_zip(achar(os.path.join(dreamcast, 'hardware/placa_base/gerber/Gerber_Final_Dreamcast_v4_2026-11-15.zip')),
                          'Gerber_BoardOutlineLayer.GKO')
    zip_v1 = achar(os.path.join(saturn, 'hardware/barra_v1/V1_Barra_de_sensores_PCB_2026-03.zip'))
    v1 = ler_gerber(gerber_do_zip(zip_v1, 'Gerber_BoardOutlineLayer.GKO'))
    v1_sens = sensores_v1(gerber_do_zip(zip_v1, 'Gerber_BottomPasteMaskLayer.GBP'))
    v1_cont = max(v1, key=len)
    v1_furos = [c for c in v1 if c is not v1_cont]

    # ---- posicao da barra V1 no Saturn (ferramentas/pecas_3d: L = 107,1 mm)
    Y_FURO_BASE = 10.75
    DIST_FUROS = 63.14
    FURO_V1_Y = -3.685
    y0_barra = Y_FURO_BASE + DIST_FUROS - FURO_V1_Y      # origem da barra V1 no robo
    X_VARETA = 48.45
    varetas = [(-X_VARETA, -4.0, 90.0), (X_VARETA, -4.0, 90.0)]

    def robo_v1(gerber, nome, marcas):
        base = ler_gerber(gerber)
        cont = max(base, key=len)
        corpo = barra_v1(v1_cont, v1_furos, v1_sens, y0_barra, varetas)
        corpo += f'<path d="{caminho_svg(cont)}" {PCB}/>\n'
        corpo += ventoinha(0, 0, 8.5)
        for x, y in marcas:
            corpo += f'<rect x="{x - 1.8}" y="{-y - 1.45}" width="3.6" height="2.9" rx="0.4" fill="#0d1015" stroke="#f0a830" stroke-width="0.5"/>\n'
        cx = caixa(cont, [(p[0], p[1] + y0_barra) for p in v1_cont], margem=5)
        return svg(cx, corpo, nome)

    open(os.path.join(AQUI, 'saturn.svg'), 'w').write(
        robo_v1(g_sat, 'RUSH - SATURN (vista de cima)', [(-81.5, 16), (-50.5, 14), (50.5, 14), (81.5, 16)]))
    open(os.path.join(AQUI, 'dreamcast.svg'), 'w').write(robo_v1(g_dre, 'RUSH - Dreamcast (vista de cima)', []))

    # ---- qx: placa procopio3 (Galileia3) + QRE-8D a 110,6 mm dos furos da frente
    epro = achar(os.path.join(RAIZ_QX, 'eletronica/easyeda/ProPrj_procopio3_2026-12-09_chave_mosfet.epro'))
    qx = contorno_epro(epro)
    qx = [(x + 0.508, y) for x, y in qx]                 # centro em x = 0 (o .epro tem -20 mil)
    y_frente = max(p[1] for p in qx)
    # QRE-8D: 8 sensores a 9,525 mm, placa ~78 x 12,5 mm, furos a 69,9 mm
    y_q = y_frente + 76.0
    q_cont = [(-39, -9.6), (39, -9.6), (39, 2.9), (-39, 2.9)]
    q_sens = [((i - 3.5) * 9.525, 0.0) for i in range(8)]
    q_furos = [[(x + 1.6 * math.cos(a / 16 * 2 * math.pi), -7.0 + 1.6 * math.sin(a / 16 * 2 * math.pi)) for a in range(17)]
               for x in (-34.95, 34.95)]
    corpo = ''
    for x in (-34.95, 34.95):     # bracos (os do docs/imagens/bracos_qre8d.png, simplificados)
        corpo += (f'<path d="M{x * 0.66:.1f} {-(y_frente - 2):.1f} L{x * 0.66:.1f} {-(y_frente + 8):.1f} '
                  f'L{x:.1f} {-(y_frente + 40):.1f} L{x:.1f} {-(y_q - 7):.1f}" fill="none" stroke="#2b2f36" '
                  f'stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>\n')
    corpo += barra_v1(q_cont, q_furos, q_sens, y_q)
    corpo += f'<path d="{caminho_svg(qx)}" {PCB}/>\n'
    corpo += ventoinha(0, 0.25, 17.2, pas=11)
    cx = caixa(qx, [(p[0], p[1] + y_q) for p in q_cont], margem=5)
    open(os.path.join(AQUI, 'qx.svg'), 'w').write(svg(cx, corpo, 'Perseguidor-qx (vista de cima)'))

    # ---- geometria das barras para o app (mm, y para a frente, 0 = esquerda)
    def arred(pts, nd=3):
        return [[round(x, nd), round(y, nd)] for x, y in pts]

    geo = {
        'v1': {
            'nome': 'Barra V1 (12× QRE1113, arco de R 180 mm)',
            'contorno': arred(v1_cont[::3] if len(v1_cont) > 300 else v1_cont, 2),
            'furos': [[round(sum(p[0] for p in f) / len(f), 3), round(sum(p[1] for p in f) / len(f), 3), 2.05] for f in v1_furos],
            'sensores': arred(v1_sens),
            'passo': 7.8,
        },
        'qre8d': {
            'nome': 'QRE-8D da RoboCore (8× QRE1113GR, em linha)',
            'contorno': arred(q_cont, 2),
            'furos': [[-34.95, -7.0, 3.2], [34.95, -7.0, 3.2]],
            'sensores': arred(q_sens),
            'passo': 9.525,
        },
    }
    js = ('/*\n * geometria.js - contorno e sensores das barras (gerado por img/gerar_props.py)\n'
          ' * V1: Gerber da hardware/barra_v1 (Seguidor-de-linha). QRE-8D: medidas de\n'
          ' * docs/imagens/bracos_qre8d.png (69,9 mm entre furos, a conferir). mm, y para a frente.\n'
          ' * Licenca AGPL-3.0.\n */\n'
          "'use strict';\n"
          f'var GEOMETRIA = {json.dumps(geo, ensure_ascii=False, separators=(",", ":"))};\n'
          "if (typeof module !== 'undefined') module.exports = GEOMETRIA;\n")
    open(os.path.join(AQUI, '..', 'js', 'geometria.js'), 'w').write(js)
    print('ok: saturn.svg, dreamcast.svg, qx.svg e js/geometria.js')


if __name__ == '__main__':
    main()
