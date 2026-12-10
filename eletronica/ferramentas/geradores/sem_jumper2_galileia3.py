"""Tira o jumper do 3V3 perto da SuperMini e do KY-022 (Galiléia3, 03/12/2026).

Uso: python3 -I sem_jumper2_galileia3.py <pasta do _esc.epro extraído>
Altera o .epcb dentro da pasta; depois é só zipar de novo (ver eletronica/README.md).
Feito para o ProPrj_Galileia3_2026-12-01_esc.epro (saída do pads_esc_galileia3.py). Recusa rodar duas vezes.

O jumper (pads e262/e263, x = -39,24 mm) levava o 3V3 da barra (U5.1) até o C2, o R3, a SuperMini
(U1.14) e o KY-022 (U6.2), passando por cima da trilha de GND que vai da barra (U5.2) até eles.
Do jeito que os pinos estão, essa travessia não sai só por baixo: o GND da SuperMini e do KY-022
fica dentro de um "U" de 3V3 aberto para cima, e o 3V3 da barra chega por cima do GND.
O que muda (coordenadas em mm, como no EasyEDA):
- sai o 3V3 da barra até o jumper (e264, e265, e280, e281), o jumper (e270), os pads e262/e263 e
  o trecho do C2 até eles (e260, e261). A barra continua com o 3V3 que vem do Mini360 por cima.
- o C2, o R3, a SuperMini e o KY-022 recebem o 3V3 do lado do TB6612: trilha nova de 0,8 mm (e702 a
  e706) que sai da quina e248/e249 (perto do U2.10), passa entre as trilhas da barra e as do TB e
  chega na quina e154/e155, embaixo do U1.14. Fica a ≥ 0,83 mm das outras redes.
- para abrir essa passagem, os trechos horizontais das 4 trilhas do TB (BIN1, BIN2, AIN1, AIN2)
  descem 1,14 mm, e os das 5 da barra (S0..S3, SIG) e o GND e282 sobem 0,64 mm. As quinas andam
  sobre as diagonais que já existiam, então nada muda de forma. A AIN2 fica a 1,91 mm do furo da
  turbina (antes 3,05).
- o jumper que continua é o do 3V3 perto do ESC (e250/e251). Agora ele alimenta também a SuperMini,
  o KY-022 e o C2; a barra e o Mini360 não passam por ele.
Nenhuma rede de pad de componente muda (confere_pcb.py continua com 0 diferenças).
"""
import glob, json, sys

raiz = sys.argv[1]
arq = glob.glob(raiz + '/PCB/*.epcb')[0]
linhas = [l for l in open(arq, encoding='utf-8').read().split('\n') if l.strip()]
rows = [json.loads(l) for l in linhas]
por_id = {r[1]: r for r in rows if r[0] in ('LINE', 'PAD')}

if 'e270' not in por_id:
    sys.exit('já aplicado (o jumper e270 não existe mais)')
assert 'e701' in por_id, 'rode antes o pads_esc_galileia3.py'
novos = ['e%d' % i for i in range(702, 707)]
assert not any(i in por_id for i in novos)

# o que sai: 3V3 da barra até o jumper, o jumper, os pads dele e o trecho do C2 até eles
sai = ('e260', 'e261', 'e262', 'e263', 'e264', 'e265', 'e270', 'e280', 'e281')
assert por_id['e270'][4] == 1 and por_id['e262'][6:8] == [-1545, 1325] and por_id['e263'][6:8] == [-1545, 1485]
assert all(por_id[i][3] == '3V3' for i in sai)
rows = [r for r in rows if not (r[0] in ('LINE', 'PAD') and r[1] in sai)]
linhas_ = {r[1]: r for r in rows if r[0] == 'LINE'}

def desloca(horizontais, dy):
    """Sobe (dy > 0) ou desce um trecho horizontal; cada quina anda sobre a diagonal ligada a ela."""
    for h in horizontais:
        H = linhas_[h]
        assert H[6] == H[8], h
        for k in (0, 1):
            P = (H[5 + 2 * k], H[6 + 2 * k])
            viz = [(r, j) for r in linhas_.values() if r[1] != h for j in (0, 1)
                   if abs(r[5 + 2 * j] - P[0]) < 0.01 and abs(r[6 + 2 * j] - P[1]) < 0.01]
            assert len(viz) == 1, (h, P)
            r, j = viz[0]
            Q = (r[7 - 2 * j], r[8 - 2 * j])
            t = dy / (Q[1] - P[1])
            N = [round(P[0] + t * (Q[0] - P[0]), 4), P[1] + dy]
            r[5 + 2 * j], r[6 + 2 * j] = N
            H[5 + 2 * k], H[6 + 2 * k] = N

# y em mil antes da mudança: BIN1 1070, BIN2 1015, AIN1 955, AIN2 895; S0 1130 ... SIG 1365, GND 1420
assert [linhas_[i][6] for i in ('e195', 'e192', 'e238', 'e235')] == [1070, 1015, 955, 895]
assert [linhas_[i][6] for i in ('e226', 'e282')] == [1130, 1420]
desloca(['e195', 'e192', 'e238', 'e235'], -45)                       # TB: BIN1, BIN2, AIN1, AIN2
desloca(['e226', 'e222', 'e224', 'e219', 'e220', 'e282'], +25)       # barra: S0..SIG e o GND

# 3V3 novo (mil): quina e248/e249 -> entre os dois feixes -> quina e154/e155
assert linhas_['e249'][5:7] == [1085, 580] and linhas_['e155'][5:7] == [-1919.999, 705.001]
pts = [(1085, 580), (575, 1090), (-595, 1090), (-1090, 595), (-1919.999, 595), (-1919.999, 705.001)]
nova = [['LINE', i, 0, '3V3', 2, a[0], a[1], b[0], b[1], 31.4961, 0] for i, a, b in zip(novos, pts, pts[1:])]

ult = max(i for i, r in enumerate(rows) if r[0] == 'LINE')
saida = rows[:ult + 1] + nova + rows[ult + 1:]
open(arq, 'w', encoding='utf-8').write('\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in saida))
print('jumper do 3V3 perto da SuperMini retirado; 3V3 da SuperMini/KY-022/C2 vem do lado do TB (e702 a e706)')
