"""Folgas e ligações da face inferior de um .epro extraído, pensando em placa caseira.

Uso:
  python3 -I folgas_pcb.py <pasta> [--min 0.8] [--redes VBAT,GND] [--png placa.png] [--antes <pasta>]

- folgas abaixo de --min (mm) entre redes diferentes (trilhas, pads e pads livres da face inferior),
  só das redes de --redes se for dado;
- cobre a menos de 0,6 mm da borda ou de furos sem metalização (turbina, parafusos);
- como cada rede se liga só pelas trilhas, e o GND com o plano simulado
  (folga da regra Plano_GND_caseiro, lida do arquivo; tira filetes de cobre mais finos que 0,3 mm);
- --png desenha a placa com o plano simulado; com --antes, o antes e o depois da área de potência.
Precisa de shapely (pip install shapely) e, para o --png, matplotlib.
"""
import argparse, glob, itertools, json, math, os
from collections import defaultdict
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

MIL = 0.0254   # o .epcb está em mil

def carrega(p): return [json.loads(l) for l in open(p, encoding='utf-8') if l.strip()]

def pontos(arr):
    pts, i = [], 0
    while i < len(arr):
        if isinstance(arr[i], str): i += 1; continue
        pts.append((arr[i], arr[i + 1])); i += 2
    return pts

def forma_pad(x, y, rot, s):
    if s[0] == 'RECT':
        g = box(-s[1] / 2, -s[2] / 2, s[1] / 2, s[2] / 2)
    elif abs(s[1] - s[2]) > 1e-6:
        g = affinity.scale(Point(0, 0).buffer(1, 48), s[1] / 2, s[2] / 2)
    else:
        g = Point(0, 0).buffer(s[1] / 2, 48)
    return affinity.translate(affinity.rotate(g, rot, origin=(0, 0)), x, y)

class Placa:
    def __init__(self, raiz):
        self.rows = carrega(glob.glob(raiz + '/PCB/*.epcb')[0])
        attrs = defaultdict(dict)
        for r in self.rows:
            if r[0] == 'ATTR' and r[3]: attrs[r[3]][r[7]] = r[8]
        padnet = {(r[1], r[2]): r[3] for r in self.rows if r[0] == 'PAD_NET'}
        regra = [r for r in self.rows if r[0] == 'RULE' and r[2] == 'Plano_GND_caseiro']
        self.folga_plano = round(max(max(l) for l in regra[0][4][1]) * MIL, 3) if regra else 0.6
        self.cobre = []      # (rede, geometria, nome) na face inferior
        self.jumpers = []    # trilhas da face de cima (jumpers de fio)
        self.furos_pads = [] # só para o desenho
        for r in self.rows:
            if r[0] != 'COMPONENT': continue
            des = attrs[r[1]].get('Designator')
            for f in carrega(os.path.join(raiz, 'FOOTPRINT', attrs[r[1]]['Footprint'] + '.efoo')):
                if f[0] != 'PAD': continue
                px = -f[6] if r[3] == 2 else f[6]
                a = math.radians(r[6])
                x = r[4] + px * math.cos(a) - f[7] * math.sin(a)
                y = r[5] + px * math.sin(a) + f[7] * math.cos(a)
                self.cobre.append((padnet.get((r[1], f[5])), forma_pad(x, y, f[8] + r[6], f[10]), f'pad {des}.{f[5]}'))
                self.furos_pads.append(Point(x, y).buffer(max(f[9][1], f[9][2]) / 2, 24))
        self.furos = []
        for r in self.rows:
            if r[0] == 'PAD' and r[4] == 12:
                if r[16] == 1 or r[3]:
                    self.cobre.append((r[3], forma_pad(r[6], r[7], r[8], r[10]), f'pad livre {r[1]}'))
                    self.furos_pads.append(Point(r[6], r[7]).buffer(max(r[9][1], r[9][2]) / 2, 24))
                else:
                    self.furos.append((r[1], Point(r[6], r[7]).buffer(max(r[9][1], r[9][2]) / 2, 48)))
            elif r[0] == 'LINE':
                g = LineString([(r[5], r[6]), (r[7], r[8])]).buffer(r[9] / 2, 24)
                if r[4] == 2: self.cobre.append((r[3], g, f'trilha {r[1]}'))
                elif r[4] == 1: self.jumpers.append((r[3], g))
            elif r[0] == 'POLY' and r[4] == 11:
                self.contorno = Polygon(pontos(r[6]))

    def folgas(self, minimo, redes=None):
        out = []
        for (n1, g1, o1), (n2, g2, o2) in itertools.combinations(self.cobre, 2):
            if n1 and n1 == n2: continue
            if redes and n1 not in redes and n2 not in redes: continue
            d = g1.distance(g2) * MIL
            if d < minimo: out.append((d, n1, o1, n2, o2))
        return sorted(out)

    def bordas(self, minimo=0.6):
        out = []
        for n, g, o in self.cobre:
            d = self.contorno.exterior.distance(g) * MIL
            if d < minimo: out.append((d, n, o, 'borda'))
            for fid, h in self.furos:
                d = h.distance(g) * MIL
                if d < minimo: out.append((d, n, o, 'furo ' + fid))
        return sorted(out)

    def plano(self, folga=None, borda=None, filete=0.3):
        folga = folga or self.folga_plano
        borda = borda or folga
        obst = [g.buffer(folga / MIL) for n, g, o in self.cobre if n != 'GND']
        obst += [h.buffer(folga / MIL) for _, h in self.furos]
        p = self.contorno.buffer(-borda / MIL).difference(unary_union(obst))
        r = filete / 2 / MIL
        return p.buffer(-r).buffer(r)

    def ilhas(self, rede, com_plano=None):
        geoms = [g for n, g, o in self.cobre if n == rede] + [g for n, g in self.jumpers if n == rede]
        if com_plano is not None: geoms.append(com_plano)
        u = unary_union(geoms)
        partes = list(u.geoms) if hasattr(u, 'geoms') else [u]
        pads = [(o, g) for n, g, o in self.cobre if n == rede and o.startswith('pad')]
        grupos = [sorted(o for o, g in pads if p.intersects(g)) for p in partes]
        return [g for g in grupos if g]

COR = {'VBAT': '#d62728', 'GND': '#2ca02c', 'VSW': '#ff7f0e', '3V3': '#9467bd'}
def cor(n): return COR.get(n, '#1f77b4' if n and n.startswith('M_') else '#7f7f7f')

def desenha(ax, placa, titulo, xl=None, yl=None):
    from matplotlib.patches import Polygon as MPoly
    def pinta(geom, **kw):
        for g in (geom.geoms if hasattr(geom, 'geoms') else [geom]):
            if g.is_empty: continue
            ax.add_patch(MPoly([(x * MIL, y * MIL) for x, y in g.exterior.coords], **kw))
            for h in g.interiors:
                ax.add_patch(MPoly([(x * MIL, y * MIL) for x, y in h.coords], fc='white', ec='none'))
    pinta(placa.plano(), fc='#b7dfb9', ec='none')
    xs, ys = placa.contorno.exterior.xy
    ax.plot([x * MIL for x in xs], [y * MIL for y in ys], 'k-', lw=1.2)
    for r in placa.rows:
        if r[0] == 'POLY' and r[4] == 3 and r[6][0] != 'CIRCLE':
            pts = pontos(r[6]); ax.plot([p[0] * MIL for p in pts], [p[1] * MIL for p in pts], '-', color='#999', lw=0.7)
    for n, g, o in placa.cobre:
        pinta(g, fc=cor(n), ec='k' if o.startswith('pad') else 'none', lw=0.4)
    for n, g in placa.jumpers:
        pinta(g, fc='none', ec=cor(n), ls=':', lw=1.5)
    for _, h in placa.furos:
        pinta(h, fc='white', ec='k', lw=0.4)
    for h in placa.furos_pads:
        pinta(h, fc='white', ec='k', lw=0.3)
    for n, g, o in placa.cobre:
        if o.startswith('pad '):
            c = g.centroid
            if (not xl or xl[0] < c.x * MIL < xl[1]) and (not yl or yl[0] < c.y * MIL < yl[1]):
                ax.text(c.x * MIL, c.y * MIL + 1.1, o[4:], fontsize=6, ha='center')
    ax.set_aspect('equal'); ax.set_title(titulo); ax.grid(True, lw=0.25)
    if xl: ax.set_xlim(*xl)
    if yl: ax.set_ylim(*yl)

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('pasta'); ap.add_argument('--min', type=float, default=0.8)
    ap.add_argument('--redes'); ap.add_argument('--png'); ap.add_argument('--antes')
    a = ap.parse_args()
    placa = Placa(a.pasta)
    redes = set(a.redes.split(',')) if a.redes else None
    print(f'folgas < {a.min} mm entre redes diferentes (face inferior):')
    for d, n1, o1, n2, o2 in placa.folgas(a.min, redes): print(f'  {d:.2f} mm  {n1} {o1}  x  {n2} {o2}')
    print('cobre a menos de 0,6 mm da borda ou de furo sem metalização:')
    for d, n, o, onde in placa.bordas(): print(f'  {d:.2f} mm  {n} {o}  x  {onde}')
    print('redes partidas, só com trilhas (jumpers da face de cima contam):')
    for n in sorted({n for n, g, o in placa.cobre if n}):
        gs = placa.ilhas(n)
        if len(gs) > 1: print(f'  {n}: {gs}')
    gs = placa.ilhas('GND', placa.plano())
    print(f'GND com o plano simulado (folga {placa.folga_plano} mm):', 'tudo ligado' if len(gs) == 1 else gs)
    if a.png:
        import matplotlib; matplotlib.use('Agg')
        import matplotlib.pyplot as plt
        from matplotlib.lines import Line2D
        if a.antes:
            fig, axs = plt.subplots(1, 2, figsize=(18, 10))
            desenha(axs[0], Placa(a.antes), 'Antes', (24, 70), (-8, 40))
            desenha(axs[1], placa, 'Depois', (24, 70), (-8, 40))
            ax = axs[1]
        else:
            fig, ax = plt.subplots(figsize=(20, 11.5)); desenha(ax, placa, 'Face inferior')
        leg = [Line2D([0], [0], color=c, lw=6, label=n) for n, c in
               (('VBAT', '#d62728'), ('GND', '#2ca02c'), ('VSW', '#ff7f0e'), ('3V3', '#9467bd'),
                ('motores', '#1f77b4'), ('sinais', '#7f7f7f'), ('plano GND (simulado)', '#b7dfb9'))]
        ax.legend(handles=leg, loc='lower right', fontsize=8)
        fig.tight_layout(); fig.savefig(a.png, dpi=110)
        print('desenho:', a.png)
