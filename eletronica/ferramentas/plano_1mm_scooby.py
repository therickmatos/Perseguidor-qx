"""Folgas para transferência térmica na placa Scooby (03/12/2026).

Uso: python3 -I plano_1mm_scooby.py <pasta do ProPrj_Scooby_2026-12-03.epro extraído>
Altera o .epcb dentro da pasta; depois é só zipar de novo (ver eletronica/README.md).
Feito para o ProPrj_Scooby_2026-12-03.epro (a Galiléia3 com a potência redesenhada). Recusa rodar duas vezes.
Coordenadas em mil, como no .epcb (1 mil = 0,0254 mm).

O que muda:
- plano de GND: folga de 0,6 para 1,0 mm (regra Plano_GND_caseiro). Com 1,0 mm o plano deixa de passar
  em três gargalos; três trilhas de GND novas (e901 a e909) ligam o R4.2/U7.3 (SW2), o U8.4 (START) e
  o canto esquerdo pelo meio do plano, com filete de pelo menos 0,8 mm.
- VBAT do C3 até o TB6612 e a chave: 5,0 para 3,5 mm. Com 5 mm ela ficava a 0,29 mm do SW1.1 (VSW) e
  a 0,48 mm do U2.2 (3V3 do TB). 3,5 mm aguentam ~7 A contínuos; o TB6612 puxa até 2,4 A (3,2 A de
  pico por canal). Do XT60 até o C3 e os 6 mm do XT60 aos pads do ESC ficam como estavam.
- VSW (chave -> Mini360): 1,5 para 1,0 mm (passa só a entrada do Mini360, ~0,3 A) e o trecho da
  direita vai 0,25 mm para fora: ficava a 0,56 mm do U3.3 (GND).
- GND de 5 mm até o U2.9: termina 0,5 mm antes, para não chegar a 0,62 mm do U2.10 (3V3).
- GND e 3V3 que correm juntos em cima do U5 (barra): 0,8 para 0,6 mm e reespaçados (0,47 -> 0,90 mm);
  a diagonal do GND se afasta do pad do jumper e129 (0,54 -> 1,18 mm).
- sinais da barra e do TB (S0..S3, SIG, AIN1/2, BIN1/2): 0,85 para 0,6 mm, sem mexer no traçado, e o
  GND da SuperMini até a barra (e267/e268), ao lado do SIG, 0,8 para 0,6 mm.
  As folgas entre eles vão de 0,55-0,68 para 0,80-0,93 mm.
Nenhuma rede de pad muda (confere_pcb.py continua com 0 diferenças).
"""
import glob, json, sys

MM = 1 / 0.0254   # mil por mm
raiz = sys.argv[1]
arq = glob.glob(raiz + '/PCB/*.epcb')[0]
rows = [json.loads(l) for l in open(arq, encoding='utf-8').read().split('\n') if l.strip()]
L = {r[1]: r for r in rows if r[0] == 'LINE'}

if 'e901' in L:
    sys.exit('já aplicado (a trilha e901 existe)')
assert L['e327'][3] == 'VBAT' and L['e327'][5:10] == [2105, -10, 2105, 210, 196.8504], 'não é o .epro da Scooby'

def muda(i, rede, antes, depois=None, largura=None):
    """Confere a trilha (rede e pontas) e troca pontas e/ou largura."""
    r = L[i]
    assert r[3] == rede and r[4] == 2, (i, r)
    assert all(abs(a - b) < 0.01 for a, b in zip(r[5:9], antes)), (i, r[5:9], antes)
    if depois: r[5:9] = depois
    if largura: r[9] = round(largura * MM, 4)

# plano: folga de 1,0 mm
for r in rows:
    if r[0] == 'RULE' and r[2] == 'Plano_GND_caseiro':
        assert all(v == 23.622 for l in r[4][1] for v in l), r
        r[4][1] = [[39.3701] * len(l) for l in r[4][1]]

# VBAT do C3 até o TB e a chave: 3,5 mm
for i in ('e324', 'e325', 'e327', 'e328', 'e326'):
    assert L[i][3] == 'VBAT' and L[i][9] == 196.8504, i
    L[i][9] = round(3.5 * MM, 4)

# VSW: 1,0 mm e o trecho vertical da direita em x = 2650
for i in ('e330', 'e331', 'e332', 'e333', 'e334', 'e335'):
    assert L[i][3] == 'VSW' and L[i][9] == 59.0551, i
    L[i][9] = round(1.0 * MM, 4)
muda('e331', 'VSW', [2557.8346, 1282.1654, 2640, 1200], [2557.8346, 1282.1654, 2650, 1190])
muda('e332', 'VSW', [2640, 1200, 2640, 745], [2650, 1190, 2650, 755])
muda('e333', 'VSW', [2640, 745, 2505, 610], [2650, 755, 2505, 610])

# GND de 5 mm até o U2.9: termina antes, longe do U2.10
muda('e306', 'GND', [1290, 705, 1255, 670], [1290, 705, 1275, 690])

# GND e 3V3 em cima da barra (U5)
muda('e283', 'GND', [1155, 1075, 1270, 1075], [1115, 1075, 1270, 1075])
muda('e254', 'GND', [1145, 1075, 605, 1615], [1115, 1075, 579, 1611], 0.6)
muda('e255', 'GND', [605, 1615, -230, 1615], [579, 1611, -234, 1611], 0.6)
muda('e265', 'GND', [-230, 1615, -265, 1580], [-234, 1611, -265, 1580], 0.6)
muda('e288', '3V3', [1080, 1230, 645, 1665], [1080, 1230, 640, 1670])
muda('e289', '3V3', [645, 1665, -280, 1665], [640, 1670, -275, 1670], 0.6)
muda('e290', '3V3', [-280, 1665, -365, 1580], [-275, 1670, -365, 1580], 0.6)
# GND da SuperMini até a barra, ao lado do SIG: 0,6 mm (0,57 -> 0,80 mm do SIG)
muda('e267', 'GND', [-1665, 1445, -295, 1445], largura=0.6)
muda('e268', 'GND', [-295, 1445, -265, 1475], largura=0.6)

# sinais: 0,6 mm
sinais = ('S0', 'S1', 'S2', 'S3', 'SIG', 'AIN1', 'AIN2', 'BIN1', 'BIN2')
n = 0
for r in L.values():
    if r[3] in sinais:
        assert r[9] in (33.4646, 31.4961), r
        r[9] = round(0.6 * MM, 4); n += 1
assert n == 67, n

# GND novas para o plano de 1,0 mm (pontos em mil)
novas = [
    (0.7, [(-1530, 49.33), (-1440, -40), (-1440, -336.4), (-1497.6, -394), (-1850, -394)]),  # R4.2 -> esquerda
    (0.8, [(-992.05, -1228.58), (-1080.6, -1140), (-1460, -1140)]),                        # U8.4 -> esquerda
    (0.8, [(-2005.004, 1470), (-2445, 1470), (-2445, 300), (-2420, 275), (-2420, -150)]),  # canto do KY-022
]
assert L['e250'][5:9] == [-1852.6536, 1470, -2005.004, 1470]   # ponta onde começa a terceira
nova, k = [], 901
for w, pts in novas:
    for a, b in zip(pts, pts[1:]):
        nova.append(['LINE', 'e%d' % k, 0, 'GND', 2, a[0], a[1], b[0], b[1], round(w * MM, 4), 0]); k += 1

ult = max(i for i, r in enumerate(rows) if r[0] == 'LINE')
saida = rows[:ult + 1] + nova + rows[ult + 1:]
open(arq, 'w', encoding='utf-8').write('\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in saida))
print('plano com folga de 1,0 mm, VBAT do TB com 3,5 mm, VSW com 1,0 mm, sinais com 0,6 mm, GND novas e901 a e%d' % (k - 1))
