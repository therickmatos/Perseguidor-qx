"""Folgas para transferência térmica na placa Scooby (03/12/2026).

Uso: python3 -I plano_1mm_scooby.py <pasta do ProPrj_Scooby_2026-12-03.epro extraído>
Altera o .epcb dentro da pasta; depois é só zipar de novo (ver eletronica/README.md).
Feito para o ProPrj_Scooby_2026-12-03.epro (a Galiléia3 com a potência redesenhada). Recusa rodar duas vezes.
Coordenadas em mil, como no .epcb (1 mil = 0,0254 mm).

O que muda:
- nenhuma trilha fica abaixo de 0,8 mm. Onde cabe (>= 0,8 mm das outras redes), 1,0 mm.
- plano de GND: folga de 0,6 para 1,0 mm (regra Plano_GND_caseiro) e, na regra Copper Region, Network
  Spacing e Distance To Border de 0,254 para 1,0 mm. Com 1,0 mm o plano deixa de passar
  em três gargalos; três trilhas de GND novas (e901 a e910) ligam o R4.2/U7.3 (SW2), o U8.4 (START) e
  o canto esquerdo pelo meio do plano, com filete de pelo menos 0,8 mm.
- VBAT do C3 até o TB6612 e a chave: 5,0 para 3,5 mm. Com 5 mm ela ficava a 0,29 mm do SW1.1 (VSW) e
  a 0,48 mm do U2.2 (3V3 do TB). 3,5 mm aguentam ~8 A contínuos; o TB6612 puxa até 2,4 A (3,2 A de
  pico por canal). Do XT60 até o C3 e os 6 mm do XT60 aos pads do ESC ficam como estavam.
- VSW (chave -> Mini360): 1,5 para 1,0 mm (passa só a entrada do Mini360, ~0,3 A) e o trecho da
  direita vai 0,25 mm para fora: ficava a 0,56 mm do U3.3 (GND).
- GND de 5 mm até o U2.9: termina 0,5 mm antes, para não chegar a 0,62 mm do U2.10 (3V3).
- GND e 3V3 que correm juntos em cima do U5 (barra): reespaçados (0,47 -> 0,75 mm); a diagonal do
  GND se afasta do pad do jumper e129 (0,54 -> 1,1 mm).
- sinais da barra e do TB (S0..S3, SIG, AIN1/2, BIN1/2): 0,85 para 0,8 mm, e os trechos paralelos
  redistribuídos com passo igual (as quinas andam sobre as diagonais, a forma não muda). As folgas
  entre eles vão de 0,55-0,68 para 0,75-0,85 mm. A AIN2 fica a 1,68 mm do furo da turbina (era 1,91).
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
# a regra do plano (Copper Region) também tem folga própria: "Network Spacing" (outras redes) e
# "Distance To Border" (borda), que no painel do plano aparecem com 0,254 mm. Vão para 1,0 mm também.
cr = [r for r in rows if r[0] == 'RULE' and r[1] == '7' and r[2] == 'copperRegion']
assert len(cr) == 1 and cr[0][4][:3] == ['mm', 10, 10], cr
cr[0][4][1:3] = [39.3701, 39.3701]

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

# GND e 3V3 em cima da barra (U5): reespaçados entre os pads do U5 e a borda
muda('e283', 'GND', [1155, 1075, 1270, 1075], [1115, 1075, 1270, 1075])
muda('e254', 'GND', [1145, 1075, 605, 1615], [1115, 1075, 581, 1609])
muda('e255', 'GND', [605, 1615, -230, 1615], [581, 1609, -236, 1609])
muda('e265', 'GND', [-230, 1615, -265, 1580], [-236, 1609, -265, 1580])
muda('e288', '3V3', [1080, 1230, 645, 1665], [1080, 1230, 640, 1670])
muda('e289', '3V3', [645, 1665, -280, 1665], [640, 1670, -275, 1670])
muda('e290', '3V3', [-280, 1665, -365, 1580], [-275, 1670, -365, 1580])

# sinais: 0,85 -> 0,8 mm (nenhuma trilha abaixo de 0,8 mm)
sinais = ('S0', 'S1', 'S2', 'S3', 'SIG', 'AIN1', 'AIN2', 'BIN1', 'BIN2')
n = 0
for r in L.values():
    if r[3] in sinais:
        assert r[9] in (33.4646, 31.4961), r
        r[9] = 31.4961; n += 1
assert n == 67, n

def desloca(h, dy):
    """Sobe (dy > 0) ou desce um trecho horizontal; cada quina anda sobre a diagonal ligada a ela."""
    H = L[h]
    assert H[4] == 2 and H[6] == H[8], h
    for k in (0, 1):
        P = (H[5 + 2 * k], H[6 + 2 * k])
        viz = [(r, j) for r in L.values() if r[1] != h and r[4] == 2 for j in (0, 1)
               if abs(r[5 + 2 * j] - P[0]) < 0.01 and abs(r[6 + 2 * j] - P[1]) < 0.01]
        assert len(viz) == 1, (h, P)
        r, j = viz[0]
        Q = (r[7 - 2 * j], r[8 - 2 * j])
        assert abs(abs(Q[0] - P[0]) - abs(Q[1] - P[1])) < 0.5, (h, r[1])   # diagonal de 45°
        t = dy / (Q[1] - P[1])
        N = [round(P[0] + t * (Q[0] - P[0]), 4), round(P[1] + dy, 4)]
        r[5 + 2 * j], r[6 + 2 * j] = N
        H[5 + 2 * k], H[6 + 2 * k] = N

# as 11 trilhas que correm paralelas em cima do furo da turbina, de baixo para cima, com passo igual
# (1,547 mm: 0,77 mm entre trilhas de 0,8). A AIN2 desce 0,25 mm (1,68 mm do furo) e o GND da
# barra sobe 0,1 mm (0,82 mm do U5.1); o resto se distribui entre elas.
pilha = ['e234', 'e237', 'e201', 'e204', 'e295', 'e225', 'e221', 'e223', 'e218', 'e219', 'e267']
antes = [850, 910, 970, 1025, 1090, 1155, 1215, 1270, 1330, 1390, 1445]
assert [L[i][6] for i in pilha] == antes, [L[i][6] for i in pilha]
assert [L[i][3] for i in pilha] == ['AIN2', 'AIN1', 'BIN2', 'BIN1', '3V3', 'S0', 'S1', 'S2', 'S3', 'SIG', 'GND']
for k, (i, y) in enumerate(zip(pilha, antes)):
    desloca(i, round(840 + k * 60.9 - y, 4))

# perto da SuperMini: AIN1/BIN2 embaixo e SIG/3V3 em cima ficam no meio das vizinhas
assert [L[i][6] for i in ('e188', 'e195', 'e231', 'e251')] == [405, 470, 1180, 1240]
desloca('e188', -3)      # AIN1
desloca('e195', -4)      # BIN2
desloca('e231', 1.5)     # SIG, entre o S3 (preso pelo R3.2) e o 3V3
desloca('e251', 3)       # 3V3, até 0,76 mm do C2.2

# duas diagonais que corriam a 1,52 mm (eixo a eixo) da vizinha vão um pouco para fora
yA2, yS3 = L['e234'][6], L['e218'][6]
muda('e235', 'AIN2', [415 + 10, yA2, 890, 375], [1255 - yA2, yA2, 890, 365])      # x + y = 1265 -> 1255
L['e234'][7] = 1255 - yA2
muda('e285', 'AIN2', [890, 375, 890, 70], [890, 365, 890, 70])
muda('e273', 'S3', [yS3 - 1415, yS3, 35, 1450], [round(yS3 - 1420, 4), yS3, 35, 1455])  # y - x = 1415 -> 1420
L['e218'][7] = round(yS3 - 1420, 4)
muda('e272', 'S3', [35, 1530, 35, 1450], [35, 1530, 35, 1455])
y1, y2 = L['e231'][6], L['e219'][6]
muda('e232', 'SIG', [y1 - 2770, y1, y2 - 2770, y2], [round(y1 - 2775, 4), y1, round(y2 - 2775, 4), y2])  # y - x = 2770 -> 2775
L['e231'][7], L['e219'][5] = round(y1 - 2775, 4), round(y2 - 2775, 4)

# GND novas para o plano de 1,0 mm (pontos em mil)
novas = [
    (0.8, [(-1530, 49.33), (-1440, -40), (-1440, -336.4), (-1497.6, -394), (-1850, -394)]),  # R4.2 -> esquerda
    (0.8, [(-992.05, -1228.58), (-1080.6, -1140), (-1460, -1140)]),                        # U8.4 -> esquerda
    (0.8, [(-2005.004, 1470), (-2445, 1470), (-2445, 300), (-2420, 275), (-2420, -150)]),  # canto do KY-022
]
assert L['e250'][5:9] == [-1852.6536, 1470, -2005.004, 1470]   # ponta onde começa a terceira
nova, k = [], 901
for w, pts in novas:
    for a, b in zip(pts, pts[1:]):
        nova.append(['LINE', 'e%d' % k, 0, 'GND', 2, a[0], a[1], b[0], b[1], round(w * MM, 4), 0]); k += 1

# 1,0 mm onde cabe: trilhas de 0,8 mm que, com 1,0, ficam a >= 0,8 mm das outras redes e a >= 0,6 mm
# da borda e dos furos (calculado com folgas_pcb.py, todas alargadas juntas)
largas = ['e177', 'e178', 'e179', 'e180', 'e182', 'e185', 'e186', 'e190', 'e191', 'e192', 'e193', 'e196',
          'e198', 'e206', 'e217', 'e226', 'e239', 'e240', 'e241', 'e242', 'e243', 'e244', 'e245', 'e248',
          'e249', 'e250', 'e253', 'e256', 'e257', 'e260', 'e261', 'e262', 'e264', 'e269', 'e271', 'e274',
          'e277', 'e279', 'e280', 'e282', 'e283', 'e284', 'e286', 'e287', 'e294', 'e299', 'e300',
          'e901', 'e905', 'e907', 'e908', 'e909', 'e910']
T = dict(L, **{r[1]: r for r in nova})
for i in largas:
    assert T[i][9] == 31.4961, (i, T[i][9])
    T[i][9] = 39.3701
assert min(r[9] for r in T.values() if r[4] == 2) == 31.4961

ult = max(i for i, r in enumerate(rows) if r[0] == 'LINE')
saida = rows[:ult + 1] + nova + rows[ult + 1:]
open(arq, 'w', encoding='utf-8').write('\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in saida))
print('plano com folga de 1,0 mm, trilhas de 0,8 mm no mínimo (%d alargadas para 1,0), VBAT do TB com 3,5 mm, VSW com 1,0 mm, GND novas e901 a e%d' % (len(largas), k - 1))
