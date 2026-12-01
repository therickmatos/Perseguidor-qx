"""Reforço das trilhas de potência da Galiléia3 (depois do TRIF 2026).

Uso: python3 -I potencia_galileia3.py <pasta do .epro extraído>
Altera o .epcb dentro da pasta; depois é só zipar de novo (ver eletronica/README.md).
Feito para o ProPrj_Galil_ia3_2026-12-01.epro (sem o plano de GND). Recusa rodar duas vezes.

O que muda (coordenadas em mm, como no EasyEDA):
- ESC+ e ESC- (pads livres e111/e112) colados ao XT60, Ø5,5 mm, ligados por trilhas de 5,5 mm:
  a corrente da EDF anda ~7 mm e não passa mais pelo C3 nem pelo TB.
- VBAT do TB: XT60 -> por baixo do Mini360 -> C3 -> TB (VM) com 2,5 mm (era 1,5 mm por cima do Mini360).
  A SW1 recebe um ramo de 1,2 mm (só a lógica passa por ela).
- C3 gira 180° e vai 1,5 mm para a esquerda: o GND dele (pino 2) fica para cima, do lado do XT60.
- 3V3 do Mini360 vai pela borda de cima até a trilha do 3V3 que já desce do conector da barra
  (e327), no lugar de descer ao lado do C3. Assim o GND do C3, do Mini360, do XT60 e do ESC é uma região só.
- GND explícito de 2,5 mm do ESC-/XT60 até o GND do TB (pino 9) e de 1,5 mm do C3 até o Mini360;
  XT60 -> Mini360 passa de 1,3 para 2,0 mm.
- Plano de GND na face inferior com folga própria de 0,6 mm (regra "Plano_GND_caseiro").
- Largura máxima de trilha na regra: 7 mm (as trilhas de 5,5 mm passam no DRC).
- Marcas na serigrafia: "+", "-" e "ESC" ao lado dos pads.
Nenhum jumper novo; nenhuma rede de pad muda (confere_pcb.py continua com 0 diferenças).
"""
import glob, json, sys

MIL = 0.0254
def m(v): return round(v / MIL, 4)          # mm -> mil (unidade do .epcb)

raiz = sys.argv[1]
arq = glob.glob(raiz + '/PCB/*.epcb')[0]
linhas = [l for l in open(arq, encoding='utf-8').read().split('\n') if l.strip()]
rows = [json.loads(l) for l in linhas]
if any(r[0] == 'RULE' and r[2] == 'Plano_GND_caseiro' for r in rows):
    sys.exit('já aplicado')

REMOVER = {
    # VBAT antigo: XT60 -> por cima do Mini360 -> C3 -> SW1/TB, 1,5 mm, e o toco de 5 mm até o ESC+
    'e164', 'e165', 'e166', 'e167', 'e296', 'e297', 'e298', 'e299', 'e300',
    'e309', 'e310', 'e311', 'e312', 'e323',
    # 3V3 antigo do Mini360 descendo ao lado do C3 (x = 52,3 mm)
    'e240', 'e305', 'e306', 'e317', 'e318',
}
achados = {r[1] for r in rows if r[0] == 'LINE' and r[1] in REMOVER}
assert achados == REMOVER, REMOVER - achados

prox = [600]
def nid():
    prox[0] += 1
    return 'e%d' % prox[0]

def trilha(net, pts, larg_mm, layer=2):
    out = []
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        out.append(['LINE', nid(), 0, net, layer, m(x1), m(y1), m(x2), m(y2), m(larg_mm), 0])
    return out

def serigrafia(pts, larg_mm=0.2):
    flat = []
    for i, (x, y) in enumerate(pts):
        flat += [m(x), m(y)]
        if i == 0: flat.append('L')
    return ['POLY', nid(), 0, '', 3, m(larg_mm), flat, 0]

# posições (mm)
XT60_1 = (40.64, 32.8098)        # VBAT
XT60_2 = (40.64, 25.6102)        # GND
ESC_P = (34.036, 33.401)         # pad livre e111
ESC_N = (34.036, 24.384)         # pad livre e112
C3_X = 55.2704                   # C3 em x = 2175,94 mil, girado 90°
C3_1 = (C3_X, 12.7)              # VBAT (embaixo)
C3_2 = (C3_X, 17.78)             # GND (em cima)
U2_1 = (46.9850, -2.1768)        # VM do TB
U2_9 = (31.4886, 15.6032)        # GND do TB
U3_1 = (49.2963, 23.5661)        # GND do Mini360 (OUT-)
U3_2 = (49.2963, 32.5679)        # 3V3 do Mini360 (OUT+)
SW1_2 = (56.896, 0.889)

novas = []
# ilhas do ESC (corrente alta)
novas += trilha('VBAT', [ESC_P, XT60_1], 5.5)
novas += trilha('GND', [ESC_N, XT60_2], 5.5)
# VBAT do TB e da SW1: 2,5 mm
y_t = 28.9
d = XT60_1[1] - y_t
novas += trilha('VBAT', [XT60_1, (XT60_1[0] + d, y_t), (58.3, y_t), (58.3, C3_1[1]), C3_1,
                         (53.3, C3_1[1] - (C3_X - 53.3)), (53.3, -2.5), (51.2, -4.6), (48.9, -4.6)], 2.5)
novas += trilha('VBAT', [(48.9, -4.6), (U2_1[0], -4.6 + (48.9 - U2_1[0]))], 2.0)
novas += trilha('VBAT', [(53.3, SW1_2[1]), SW1_2], 1.2)
# GND: ESC-/XT60 -> TB (pino 9); C3 -> Mini360
novas += trilha('GND', [ESC_N, (U2_9[0], ESC_N[1] - (ESC_N[0] - U2_9[0])), (U2_9[0], 16.3)], 2.5)
novas += trilha('GND', [U3_1, (U3_1[0] + 3.62, U3_1[1] - 3.62), (C3_X, U3_1[1] - 3.62), C3_2], 1.5)
# 3V3 do Mini360 pela borda de cima até a e327 (diagonal 3V3 que vem do pad e250)
y_3 = 37.55
novas += trilha('3V3', [U3_2, (U3_2[0], y_3 - 1.2), (U3_2[0] - 1.2, y_3), (21.5, y_3)], 1.0)
# serigrafia
novas.append(serigrafia([(29.2, 33.6), (30.8, 33.6)]))
novas.append(serigrafia([(30.0, 32.8), (30.0, 34.4)]))
novas.append(serigrafia([(29.2, 24.4), (30.8, 24.4)]))
x0, y0, h = 31.9, 28.1, 1.6
novas.append(serigrafia([(x0 + 1, y0 + h), (x0, y0 + h), (x0, y0), (x0 + 1, y0)]))
novas.append(serigrafia([(x0, y0 + h / 2), (x0 + 0.8, y0 + h / 2)]))
x0 += 1.5
novas.append(serigrafia([(x0 + 1, y0 + h), (x0, y0 + h), (x0, y0 + h / 2), (x0 + 1, y0 + h / 2),
                         (x0 + 1, y0), (x0, y0)]))
x0 += 1.5
novas.append(serigrafia([(x0 + 1, y0 + h), (x0, y0 + h), (x0, y0), (x0 + 1, y0)]))
# plano de GND (a face inferior inteira; o EasyEDA recorta pelo contorno)
pour_id = nid()
novas.append(['POUR', pour_id, 0, 'GND', 2, 0.2, 'POUR1', 0,
              [['R', -2850, 1800, 5650, 3250, 0, 0]], ['SOLID', 8], 0, 0])

f = m(0.6)
regra = ['RULE', '1', 'Plano_GND_caseiro', 0, ['mm', [[f] * n for n in (1, 2, 3, 4, 5, 6, 7, 8, 8, 9)]]]
seletor = ['RULE_SELECTOR', ['POUR', pour_id], 2, {'1': 'Plano_GND_caseiro'}]

saida = []
for r in rows:
    if r[0] == 'LINE' and r[1] in REMOVER:
        continue
    if r[0] == 'PRIMITIVE' and r[1] == 'ALL':
        saida.append(seletor)
    if r[0] == 'RULE' and r[1] == '3' and r[2] == 'trackWidth2':
        r[4][3] = m(7.0)
    if r[0] == 'PAD' and r[1] in ('e111', 'e112'):
        x, y = ESC_P if r[1] == 'e111' else ESC_N
        r[6], r[7] = m(x), m(y)
        r[10] = ['ELLIPSE', m(5.5), m(5.5)]
    if r[0] == 'COMPONENT' and r[1] == 'e59':          # C3
        r[4], r[6] = m(C3_X), 90
    if r[0] == 'ATTR' and r[1] == 'e62':               # designador do C3
        r[5] = m(C3_X + 4.0)
    if r[0] == 'DIMENSION':
        saida += novas[:-1]
    saida.append(r)
    if r[0] == 'RULE' and r[2] == 'safeClearance1':
        saida.append(regra)
saida.append(novas[-1])

texto = '\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in saida)
open(arq, 'w', encoding='utf-8').write(texto)
print('removidas', len(REMOVER), 'trilhas; novas', len(novas), 'linhas; plano', pour_id)

# Esquemático: o fio do pino 1 do XT60 ainda se chama BAT (o resto do circuito é VBAT; o PCB já
# diz VBAT). Sem isso, "Update PCB from Schematic" desligaria a bateria do VBAT.
sch = glob.glob(raiz + '/SHEET/*/*.esch')[0]
srows = [json.loads(l) for l in open(sch, encoding='utf-8').read().split('\n') if l.strip()]
n = 0
for r in srows:
    if r[0] == 'ATTR' and r[3] == 'NET' and r[4] == 'BAT':
        r[4] = 'VBAT'; n += 1
open(sch, 'w', encoding='utf-8').write(
    '\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in srows))
print('esquemático: rótulos BAT -> VBAT:', n)
