"""
Braços da barra de sensores — seguidor de linha Galileia (placa no contorno do El Barto).

Gera um STL com os dois braços (esquerdo e direito) deitados para impressão
e um STL de referência com os braços montados, em mecanica/stl/. Tudo em milímetros.

Medidas de entrada:
  - placa base: furos da frente a 45,98 mm um do outro, parafuso M2,5×8;
  - barra (Gerber V1_Barra_de_sensores, 2026-03): furos Ø2,05 a 89,25 mm, parafuso M2.
    Os 12 QRE1113GR ficam num arco à frente dos furos: os do centro a 10,6 mm,
    os das pontas a 5,6 mm. Em cima da barra há um componente em |x| ≈ 40,5 mm,
    por isso o trecho reto do braço fica todo em |x| >= 42,1 mm.

Coordenadas de um braço montado:
  origem = centro do furo da frente da placa (um de cada lado do conector da barra),
  x para dentro do robô no braço esquerdo, y para a frente, z para cima,
  z = 0 na face de cima da placa.

Como funciona:
  - pé: apoia na placa em volta do furo da frente. O furo do pé é oblongo (±0,6 mm
    na frente/trás) e um batente por baixo encosta na borda da frente da placa.
    O batente impede o braço de girar em volta do parafuso;
  - braço: sai do pé, abre para fora e segue reto para a frente na linha dos
    furos da barra;
  - furos para a barra na linha dos furos dela, com números em cm a cada 10 mm
    na lateral de fora. Duas versões (VERSOES):
      'longo': furos a cada 5 mm, de 50 a 185 mm. A ponta do braço e a frente da
               barra (no furo de 185) ficam dentro de 200 mm do furo da placa;
      '12cm':  120 mm do fundo do pé até a ponta, furos a cada 10 mm, de 50 a 110 mm;
      'qre8d': a de 12 cm para a QRE-8D da RoboCore (ver abaixo).

QRE-8D (desde 28/11/2026 no lugar da V1): é a Pololu QTR-8RC refeita pela RoboCore
(mesmo J4 de 11 pinos, J2 "3V3 Bypass" e PCB break point). 8 sensores em linha reta a
9,525 mm, placa de 75 × 13 mm, 2 furos para M2 nas pontas, a 69,9 mm um do outro. Medidas no
bloco QRE_* dos parâmetros, com a origem de cada uma; as marcadas "A CONFERIR" saíram do
desenho da Pololu sem legenda e precisam do paquímetro na placa da RoboCore.
  - mesma extensão da de 12 cm: no furo marcado "n", a linha dos sensores da QRE-8D fica
    onde ficavam os sensores do centro da V1 no furo "n" (n × 10 + 10,6 mm à frente do furo
    da placa). Como os sensores da QRE-8D ficam QRE_SENSOR_A_FRENTE à frente dos furos dela,
    os furos do braço andam 10,6 − 7,4 = 3,2 mm para a frente;
  - o trecho reto fica em cima da ponta da QRE-8D, na linha dos furos dela (±34,95 mm);
  - furos oblongos (±0,75 mm para os lados) para a distância entre furos que não foi medida;
  - por baixo, um rebaixo de 1 mm em cima da QRE-8D (componentes da face de cima), com um
    apoio na frente de cada furo, e um trilho do lado de fora, na ponta da placa.

Rodar:  python3 gerar_bracos.py          (todas as versões)
        python3 gerar_bracos.py 12cm     (só uma)
        python3 gerar_bracos.py figura   (figura de conferência da QRE-8D em docs/imagens/)
Precisa de numpy, shapely, trimesh, manifold3d, matplotlib.
"""
import os
import numpy as np
import trimesh
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely import affinity
from matplotlib.textpath import TextPath
from matplotlib.font_manager import FontProperties

# ------------------------------------------------------------------ parâmetros
A = 45.98 / 2      # metade da distância entre os furos da frente da placa
B = 89.252 / 2     # metade da distância entre os furos da barra (Gerber)
BORDA = 3.8        # do centro do furo da placa até a borda da frente (medido: 3,6 ± 0,3)
LIMITE = 200.0     # nada passa de 200 mm a partir do furo da placa
BARRA_FRENTE = 13.57             # frente da barra (no centro) à frente dos furos dela

ESP = 4.0          # espessura do braço
LARG = 9.0         # largura do trecho reto
X_INTERNO = 42.1   # o trecho reto fica em |x| >= 42,1 (componente da barra em |x| ≈ 40,5)
LARG_DIAG = 8.5    # largura do trecho diagonal
FURO_BARRA = 2.4   # furo para M2 (a impressora fecha ~0,1–0,2 mm)
FURO_PLACA = 2.9   # furo para M2,5
FOLGA_Y = 0.6      # o furo do pé corre ±0,6 mm para o batente encostar na borda
LABIO_ESP = 1.6    # espessura do batente (sentido da frente)
LABIO_ALT = 1.3    # quanto o batente desce abaixo do braço (placa de 1,5 mm)
LABIO_X = (-1.0, 8.5)        # extensão do batente a partir do furo (+ = para dentro)
PE_X = (-5.5, 10.0)          # pé: de 5,5 mm para fora até 10 mm para dentro do furo
PE_TRAS = -3.8               # pé: até 3,8 mm atrás do centro do furo
TEXTO_ALT = 2.8              # números (cm) na lateral de fora
TEXTO_PROF = 0.4

XS = -(B - A)                         # linha dos furos da barra no braço esquerdo
X_DENTRO = -(X_INTERNO - A)           # borda de dentro do trecho reto
X_FORA = X_DENTRO - LARG              # borda de fora do trecho reto
V1_SENSOR_CENTRO = 10.6               # V1: sensores do centro à frente dos furos dela

# ---- QRE-8D da RoboCore (versão 'qre8d'). Fontes: página da RoboCore (75 × 13 mm) e o desenho
# de dimensões da Pololu QTR-8x (arquivo 0J1288, cotas em mm [mil]), de onde a QRE-8D foi copiada.
QRE_COMPR = 75.0        # comprimento (RoboCore: 75; Pololu: 74,9 [2950])
QRE_FUROS = 69.9        # entre os furos de fixação (Pololu: 69,9 [2750]); A CONFERIR COM PAQUÍMETRO
QRE_PASSO = 9.525       # entre sensores (Pololu: 0,375")
QRE_SENSOR_PONTA = 4.1  # da ponta da placa ao centro do 1º sensor (Pololu: 4,1 [162] = (74,9 − 7 × 9,525) / 2)
# Da linha dos furos à linha dos sensores, com os sensores para a frente. A CONFERIR COM PAQUÍMETRO:
# lido das cotas sem legenda da Pololu como 12,7 − 2,54 (furos à borda de trás) − 2,8 (sensores à
# borda da frente) = 7,36. Se os furos estiverem no meio da largura, fica ~3,8.
QRE_SENSOR_A_FRENTE = 7.4
QRE_FURO_TRAS = 2.54    # da linha dos furos à borda de trás (A CONFERIR, mesma leitura)
QRE_FRENTE = 10.2       # da linha dos furos à borda da frente (12,7 − 2,54; A CONFERIR)
QRE_ESP = 1.6           # placa (a Pololu dá 3,2 mm no total, com os sensores por baixo)
QRE_LARG_BRACO = 10.0   # trecho reto em cima da ponta da QRE-8D
QRE_FOLGA_X = 0.75      # furo oblongo: ±0,75 mm para os lados (QRE_FUROS de 68,4 a 71,4 entram)
QRE_BOLSO = 1.0         # rebaixo por baixo do braço, em cima da QRE-8D (componentes da face de cima)
QRE_RESSALTO = 2.6      # raio do apoio em volta de cada furo, fora do rebaixo
# O apoio só vai 0,8 mm para trás do centro do furo: com a barra no furo de trás (10 mm antes),
# a frente dela passa por baixo deste furo, e o apoio só encosta na tira de ~1 mm da borda da frente.
QRE_APOIO_TRAS = 0.8
QRE_FOLGA_PONTA = 0.5   # da ponta da QRE-8D ao trilho de fora
QRE_TRILHO = 2.5        # largura do trilho de fora (altura cheia: segura os números)
QRE_DESLOC = V1_SENSOR_CENTRO - QRE_SENSOR_A_FRENTE   # 3,2 mm: furo "n" do braço em n×10 + 3,2

# ------------------------------------------------------------------ versões
# furos: do furo da placa ao furo da barra (mm), no sentido da frente
# comprimento: do fundo do pé até a ponta do braço (None = ponta 4 mm depois do último furo)
VERSOES = {
    'longo': dict(furos=list(range(50, 186, 5)), comprimento=None,
                  arquivo='bracos_barra_M2.5_M2.stl'),
    '12cm': dict(furos=list(range(50, 111, 10)), comprimento=120.0,
                 arquivo='bracos_barra_12cm_M2.5_M2.stl'),
    # QRE-8D: as marcas de 5 a 11 cm da de 12 cm, com os sensores no mesmo lugar dos da V1.
    # Ponta 4 mm depois do último furo: 121 mm do fundo do pé (1 mm a mais que a de 12 cm).
    'qre8d': dict(furos=[round(d + QRE_DESLOC, 3) for d in range(50, 111, 10)],
                  rotulos=[str(d // 10) for d in range(50, 111, 10)], comprimento=None,
                  arquivo='bracos_qre8d_M2.5_M2.stl', barra='qre8d'),
}


def usar(nome):
    """Escolhe a versão: furos (DIST), ponta do braço (FIM), nome do arquivo e, na QRE-8D,
    a linha dos furos da barra, o trecho reto, os furos oblongos e o rebaixo."""
    global VERSAO, DIST, FIM, ARQUIVO, REFERENCIA, ROTULOS, XS, X_DENTRO, X_FORA, FOLGA_X, BOLSO, FRENTE
    v = VERSOES[nome]
    VERSAO, DIST, ARQUIVO = nome, v['furos'], v['arquivo']
    REFERENCIA = 'bracos_montados_referencia%s.stl' % ('' if nome == 'longo' else '_' + nome)
    if v.get('barra') == 'qre8d':
        XS = -(QRE_FUROS / 2 - A)                                    # -11,96
        X_DENTRO = XS + QRE_LARG_BRACO / 2 - 0.5                     # furo a 4,5 mm da borda de dentro
        X_FORA = -(QRE_COMPR / 2 + QRE_FOLGA_PONTA + QRE_TRILHO - A)  # trilho por fora da ponta
        ROTULOS = list(zip(DIST, v['rotulos']))
        FOLGA_X, BOLSO, FRENTE = QRE_FOLGA_X, QRE_BOLSO, QRE_FRENTE
    else:
        XS = -(B - A)
        X_DENTRO = -(X_INTERNO - A)
        X_FORA = X_DENTRO - LARG
        ROTULOS = [(d, str(d // 10)) for d in DIST if not d % 10]
        FOLGA_X, BOLSO, FRENTE = 0.0, 0.0, BARRA_FRENTE
    FIM = max(DIST) + 4.0 if v['comprimento'] is None else PE_TRAS + v['comprimento']
    assert max(DIST) + FURO_BARRA / 2 + 2.0 <= FIM, 'pouco material depois do último furo'
    assert FIM <= LIMITE and max(DIST) + FRENTE <= LIMITE


usar('longo')


def braco_2d():
    """Contorno do braço esquerdo visto de cima (com furos) e o retângulo do pé."""
    joelho_y = min(DIST) - 12.0
    xc = (X_DENTRO + X_FORA) / 2
    inicio = (0, PE_TRAS + LARG_DIAG / 2)
    diag = LineString([inicio, (0, BORDA + 2.0), (xc, joelho_y)]).buffer(LARG_DIAG / 2, quad_segs=24)
    reto = box(X_FORA + 2, joelho_y - LARG_DIAG / 2 + 2, X_DENTRO - 2, FIM - 2).buffer(2.0, quad_segs=12)
    pe = box(PE_X[0] + 2, PE_TRAS + 2, PE_X[1] - 2, BORDA + LABIO_ESP - 2).buffer(2.0, quad_segs=12)
    contorno = unary_union([diag, reto, pe])
    furo_pe = LineString([(0, -FOLGA_Y), (0, FOLGA_Y)]).buffer(FURO_PLACA / 2, quad_segs=24)
    if FOLGA_X:
        furos = [furo_barra(d).buffer(FURO_BARRA / 2, quad_segs=24) for d in DIST]
    else:
        furos = [Point(XS, d).buffer(FURO_BARRA / 2, quad_segs=24) for d in DIST]
    return contorno.difference(unary_union([furo_pe] + furos)), pe


def furo_barra(d):
    """Eixo do furo oblongo da QRE-8D (corre ±FOLGA_X para os lados)."""
    return LineString([(XS - FOLGA_X, d), (XS + FOLGA_X, d)])


def bolso_2d():
    """Rebaixo por baixo do trecho reto, em cima da QRE-8D: da face de dentro do trilho até a
    borda de dentro do braço, menos um apoio na frente de cada furo."""
    x_trilho = -(QRE_COMPR / 2 + QRE_FOLGA_PONTA - A)
    y0 = min(DIST) - QRE_FURO_TRAS - 3.0
    apoios = unary_union([furo_barra(d).buffer(QRE_RESSALTO, quad_segs=24)
                          .intersection(box(-50, d - QRE_APOIO_TRAS, 50, d + 50)) for d in DIST])
    return box(x_trilho, y0, X_DENTRO + 1.0, FIM + 1.0).difference(apoios)


def labio_2d(pe):
    return box(LABIO_X[0], BORDA, LABIO_X[1], BORDA + LABIO_ESP).intersection(pe)


def extrudar(poly, altura, z0=0.0):
    partes = list(poly.geoms) if hasattr(poly, 'geoms') else [poly]
    m = trimesh.util.concatenate([trimesh.creation.extrude_polygon(p, altura) for p in partes])
    m.apply_translation([0, 0, z0])
    return m


def texto_2d(s, altura):
    tp = TextPath((0, 0), s, size=altura, prop=FontProperties(family='DejaVu Sans', weight='bold'))
    aneis = [Polygon(p).buffer(0) for p in tp.to_polygons() if len(p) >= 3]
    aneis = [a for a in aneis if a.area > 1e-4]
    aneis.sort(key=lambda a: -a.area)
    g = None
    for a in aneis:  # par-ímpar: anel dentro de um número ímpar de outros = furo da letra
        dentro = sum(1 for b in aneis if b is not a and b.area > a.area and b.contains(a.representative_point()))
        g = a if g is None else (g.difference(a) if dentro % 2 else g.union(a))
    minx, miny, maxx, maxy = g.bounds
    k = altura / (maxy - miny)
    return affinity.scale(affinity.translate(g, -(minx + maxx) / 2, -(miny + maxy) / 2), k, k, origin=(0, 0))


def numeros(lado):
    """Números em cm a cada 10 mm na lateral de fora, legíveis para quem olha de fora.
    lado = -1 braço esquerdo (face em x = X_FORA), +1 direito (face em x = -X_FORA)."""
    u = np.array([0, lado * 1.0, 0])      # sentido de leitura
    v = np.array([0, 0, 1.0])             # para cima
    w = np.array([lado * 1.0, 0, 0])      # normal para fora (u × v = w: sem espelhar o texto)
    x_face = X_FORA if lado < 0 else -X_FORA
    cortes = []
    for y, s in ROTULOS:
        m = extrudar(texto_2d(s, TEXTO_ALT), TEXTO_PROF + 0.3)
        T = np.eye(4); T[:3, 0], T[:3, 1], T[:3, 2] = u, v, w
        T[:3, 3] = [x_face - w[0] * TEXTO_PROF, y, ESP / 2]
        m.apply_transform(T)
        cortes.append(m)
    return trimesh.boolean.union(cortes, engine='manifold')


def braco_3d(lado):
    """lado = -1 esquerdo, +1 direito (espelho do esquerdo; números refeitos para ler de fora)."""
    contorno, pe = braco_2d()
    corpo = extrudar(contorno, ESP)
    corpo = corpo.union(extrudar(labio_2d(pe), LABIO_ALT + 0.01, -LABIO_ALT), engine='manifold')
    if BOLSO:
        corpo = corpo.difference(extrudar(bolso_2d(), BOLSO + 0.01, -0.01), engine='manifold')
    if lado > 0:
        corpo.apply_transform(np.diag([-1.0, 1, 1, 1]))   # trimesh corrige as faces ao espelhar
    return corpo.difference(numeros(lado), engine='manifold')


def para_impressao(m):
    """Face de cima do braço na mesa, batente para cima: imprime sem suporte."""
    m = m.copy()
    m.apply_transform(trimesh.transformations.rotation_matrix(np.pi, [0, 1, 0]))
    m.apply_translation([0, 0, -m.bounds[0][2]])
    return m


def figura_qre8d(caminho, marca='10'):
    """Vista de cima (z para cima, frente para cima no papel) da frente da placa, dos braços
    'qre8d' e da QRE-8D no furo marcado `marca`, com os sensores da V1 no mesmo furo."""
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib.patches import Polygon as Poli, Rectangle, Circle
    usar('qre8d')
    contorno, _ = braco_2d()
    bolso = bolso_2d().intersection(contorno.buffer(0.01))
    y_furo = dict((r, y) for y, r in ROTULOS)[marca]
    y_sens = y_furo + QRE_SENSOR_A_FRENTE
    fig, ax = plt.subplots(figsize=(9, 9.4))
    ax.add_patch(Rectangle((-48, -12), 96, 12 + BORDA, fc='#e8f0e0', ec='#6a8f4e', lw=1.2))
    ax.text(0, -6, 'placa Galiléia3 (só a frente)', ha='center', va='center', fontsize=9, color='#4d6b38')
    for lado in (-1, 1):
        def tr(g):   # braço esquerdo -> robô; o direito é o espelho
            g = affinity.translate(g, -A, 0)
            return affinity.scale(g, -1, 1, origin=(0, 0)) if lado > 0 else g
        for parte in getattr(tr(contorno), 'geoms', [tr(contorno)]):
            ax.add_patch(Poli(np.array(parte.exterior.coords), fc='#cfd8e8', ec='#33527a', lw=1.2, zorder=3))
            for furo in parte.interiors:
                ax.add_patch(Poli(np.array(furo.coords), fc='white', ec='#33527a', lw=0.8, zorder=4))
        for parte in getattr(tr(bolso), 'geoms', [tr(bolso)]):
            ax.add_patch(Poli(np.array(parte.exterior.coords), fc='none', ec='#33527a', lw=0.6,
                              hatch='///', ls='--', zorder=4))
        ax.add_patch(Circle((lado * A, 0), FURO_PLACA / 2, fc='white', ec='k', lw=0.8, zorder=5))
        for y, r in ROTULOS:
            ax.text(lado * (A - X_FORA + 2.2), y, r, ha='left' if lado > 0 else 'right', va='center',
                    fontsize=8, color='#33527a')
    # QRE-8D (por baixo dos braços) no furo escolhido
    ax.add_patch(Rectangle((-QRE_COMPR / 2, y_furo - QRE_FURO_TRAS), QRE_COMPR, QRE_FURO_TRAS + QRE_FRENTE,
                           fc='#1f6f50', ec='#0d3b2a', lw=1.0, alpha=0.55, zorder=2))
    for k in range(8):   # por baixo da QRE-8D; os das pontas ficam embaixo dos braços
        x = (k - 3.5) * QRE_PASSO
        ax.add_patch(Rectangle((x - 1.8, y_sens - 1.45), 3.6, 2.9, fc='#111', ec='none', alpha=0.75, zorder=5))
    for lado in (-1, 1):
        ax.add_patch(Circle((lado * QRE_FUROS / 2, y_furo), 1.1, fc='#f4d35e', ec='k', lw=0.6, zorder=6))
    # V1 no mesmo furo: arco de R 180 mm, 12 sensores a 2,4826 graus (firmware/testes/sim.cpp)
    a = (np.arange(12) - 5.5) * np.radians(2.4826)
    ax.plot(180 * np.sin(a), y_furo - QRE_DESLOC + V1_SENSOR_CENTRO - 180 * (1 - np.cos(a)), 'o',
            ms=4, mfc='none', mec='#c0392b', zorder=7, label='sensores da V1 no furo "%s"' % marca)
    ax.axhline(y_sens, color='#c0392b', lw=0.6, ls=':', zorder=1)
    ax.annotate('', (0, y_sens), (0, 0), arrowprops=dict(arrowstyle='<->', lw=0.8))
    def vg(v, f='%.1f'):
        return (f % v).replace('.', ',')
    ax.text(1.5, y_sens / 2, '%s mm\n(furo da placa à\nlinha dos sensores)' % vg(y_sens), fontsize=8, va='center')
    y_cota = y_furo + QRE_FRENTE + 5
    for lado in (-1, 1):
        ax.plot([lado * QRE_FUROS / 2] * 2, [y_furo, y_cota + 1], color='k', lw=0.5, zorder=7)
    ax.annotate('', (QRE_FUROS / 2, y_cota), (-QRE_FUROS / 2, y_cota),
                arrowprops=dict(arrowstyle='<->', lw=0.8), zorder=7)
    ax.text(0, y_cota + 1.2, '%s (furos da QRE-8D, a conferir)' % vg(QRE_FUROS), ha='center', fontsize=8)
    ax.annotate('', (A, -9), (-A, -9), arrowprops=dict(arrowstyle='<->', lw=0.8))
    ax.text(0, -10.8, vg(2 * A, '%.2f'), ha='center', fontsize=8)
    ax.text(0, y_furo - QRE_FURO_TRAS - 2.5, 'QRE-8D (por baixo dos braços), sensores para a frente', ha='center',
            fontsize=8, color='#0d3b2a')
    ax.plot([], [], 's', color='#cfd8e8', mec='#33527a', label='braços (rebaixo de %.0f mm tracejado)' % QRE_BOLSO)
    ax.legend(loc='center', bbox_to_anchor=(0.5, 0.36), fontsize=8)
    ax.set_aspect('equal')
    ax.set_xlim(-58, 58); ax.set_ylim(-14, FIM + 12)
    ax.set_xlabel('mm (0 = meio da placa)'); ax.set_ylabel('mm à frente dos furos da placa')
    ax.set_title('Braços para a QRE-8D, barra no furo "%s"' % marca)
    ax.grid(alpha=0.25)
    fig.tight_layout()
    fig.savefig(caminho, dpi=110)


if __name__ == '__main__':
    import sys
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'stl')   # mecanica/stl/
    if sys.argv[1:] == ['figura']:
        fig = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'docs', 'imagens',
                           'bracos_qre8d.png')
        figura_qre8d(fig)
        print(os.path.normpath(fig))
        sys.exit()
    for nome in (sys.argv[1:] or list(VERSOES)):
        usar(nome)
        esq, dir_ = braco_3d(-1), braco_3d(+1)
        for lado, m in (('esquerdo', esq), ('direito', dir_)):
            assert m.is_watertight and m.is_volume, lado
        montado = trimesh.util.concatenate([esq.copy().apply_translation([-A, 0, 0]),
                                            dir_.copy().apply_translation([A, 0, 0])])
        montado.export(os.path.join(out, REFERENCIA))
        pe_, pd_ = para_impressao(esq), para_impressao(dir_)
        pe_.apply_translation([-pe_.bounds[1][0] - 3.0, -pe_.bounds[0][1], 0])
        pd_.apply_translation([-pd_.bounds[0][0] + 3.0, -pd_.bounds[0][1], 0])
        placa = trimesh.util.concatenate([pe_, pd_])
        placa.apply_translation([-(placa.bounds[0][0] + placa.bounds[1][0]) / 2,
                                 -(placa.bounds[0][1] + placa.bounds[1][1]) / 2, 0])
        placa.export(os.path.join(out, ARQUIVO))
        vol = (esq.volume + dir_.volume) / 1000
        print('[%s] %s' % (nome, ARQUIVO))
        if FOLGA_X:
            print('  furos da barra: %d, de %.1f a %.1f mm, marcados %s a %s; oblongos (±%.2f mm), a %.2f mm um do outro'
                  % (len(DIST), min(DIST), max(DIST), ROTULOS[0][1], ROTULOS[-1][1], FOLGA_X, 2 * -XS + 2 * A))
            print('  sensores da QRE-8D (furo "n"): n×10 + %.1f mm do furo da placa, como os do centro da V1'
                  % (DIST[0] - 50 + QRE_SENSOR_A_FRENTE))
            print('  trecho reto de %.2f a %.2f mm do meio da placa; rebaixo de %.1f mm em cima da QRE-8D'
                  % (A - X_DENTRO, A - X_FORA, BOLSO))
        else:
            print('  furos da barra: %d (de %d a %d mm, a cada %d mm)'
                  % (len(DIST), min(DIST), max(DIST), DIST[1] - DIST[0]))
        print('  braço com %.1f mm do fundo do pé até a ponta (ponta a %.1f mm do furo da placa)'
              % (FIM - PE_TRAS, FIM))
        print('  frente da barra no último furo a %.1f mm do furo da placa' % (max(DIST) + FRENTE))
        print('  volume dos dois: %.2f cm3  ->  %.1f g em PLA maciço' % (vol, vol * 1.24))
        print('  ocupação na mesa (mm):', np.round(placa.bounds[1] - placa.bounds[0], 1))
