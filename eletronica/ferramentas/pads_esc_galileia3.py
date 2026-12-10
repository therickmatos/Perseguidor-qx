"""Pads do ESC com mais cobre para soldar (Galiléia3, 01/12/2026).

Uso: python3 -I pads_esc_galileia3.py <pasta do _potencia.epro extraído>
Altera o .epcb dentro da pasta; depois é só zipar de novo (ver eletronica/README.md).
Feito para o ProPrj_Galileia3_2026-12-01_potencia.epro (saída do potencia_galileia3.py). Recusa rodar duas vezes.

Na placa montada faltou cobre para soldar o + do ESC, e o cobre entre ele e o XT60 se desgastou
logo. O que muda (coordenadas em mm, como no EasyEDA):
- ESC+ e ESC- (pads e111/e112, Ø5,5): furo de 3,5 para 2,2 mm. O anel de cobre vai de 1,0 para
  1,65 mm e o fio (16 ou 14 AWG) entra justo, com a solda dos dois lados do furo.
- ESC+: mais 2,54 mm de cobre de 5,5 mm de largura à esquerda do pad (até x = 28,75), para a
  solda espalhar e o fio deitar. Fica a 0,98 mm do pad do jumper do 3V3 (e250).
- ESC-: o primeiro trecho da trilha até o GND do TB (e613) passa de 2,5 para 4,5 mm.
Nenhuma rede de pad muda (confere_pcb.py continua com 0 diferenças).
"""
import glob, json, sys

raiz = sys.argv[1]
arq = glob.glob(raiz + '/PCB/*.epcb')[0]
linhas = [l for l in open(arq, encoding='utf-8').read().split('\n') if l.strip()]
rows = [json.loads(l) for l in linhas]
# PAD_NET e ATTR repetem o id do componente em r[1]: só as primitivas entram aqui
por_id = {r[1]: r for r in rows if r[0] in ('LINE', 'PAD')}

if por_id['e111'][9] != ['ROUND', 137.7953, 137.7953]:
    sys.exit('já aplicado (o furo do ESC+ não é mais de 3,5 mm)')
assert any(r[0] == 'RULE' and r[2] == 'Plano_GND_caseiro' for r in rows), 'rode antes o potencia_galileia3.py'
assert 'e701' not in por_id

for pid in ('e111', 'e112'):
    p = por_id[pid]
    assert p[0] == 'PAD' and p[6:8] in ([1340.0, 1315.0], [1340.0, 960.0]), p
    p[9] = ['ROUND', 86.6142, 86.6142]      # 2,2 mm
assert por_id['e613'][9] == 98.4252
por_id['e613'][9] = 177.1654                # 4,5 mm
# ESC+: 2,54 mm de cobre de 5,5 mm à esquerda do pad
nova = ['LINE', 'e701', 0, 'VBAT', 2, 1340.0, 1315.0, 1240.0, 1315.0, 216.5354, 0]

ult = max(i for i, r in enumerate(rows) if r[0] == 'LINE')
saida = rows[:ult + 1] + [nova] + rows[ult + 1:]
open(arq, 'w', encoding='utf-8').write('\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in saida))
print('pads do ESC com furo de 2,2 mm; ESC+ com +2,54 mm de cobre; e613 com 4,5 mm')
