"""Ilhas do plano de GND da procopio3 viram preenchimentos fixos, e o GND fica numa peça só (03/12/2026).

Uso: python3 -I ilhas_procopio3.py <pasta do ProPrj_procopio3_2026-12-03.epro extraído>
Altera o .epcb dentro da pasta; depois é só zipar de novo (ver eletronica/README.md).
Feito para o ProPrj_procopio3_2026-12-03.epro (a Scooby _plano1mm editada no EasyEDA, com o plano a
0,5 mm do contorno e Keep Island ligado). Recusa rodar duas vezes. Coordenadas em mil, como no .epcb.

Problema: com Keep Island o plano preenche as áreas cercadas por trilhas, mas cada uma vira uma ilha
de cobre sem ligação com o GND, e o DRC acusa 17 "free copper region". Além disso o U2.3 (GND do
TB6612) e o U3.3 (IN- do Mini360) ficam cada um num pedaço de plano separado, e o DRC acusa os pads
de GND desligados.

O que muda:
- as ilhas que o EasyEDA calculou (POURED sem nenhum pad ou trilha de GND) viram preenchimentos
  (FILL) sem rede, na face de baixo, com a mesma forma. Partes mais finas que 0,8 mm (o mínimo das
  trilhas) saem, e sobram só pedaços de pelo menos 1 mm². Como o FILL é de outra "rede", o plano
  mantém a folga dele e não volta a preencher ali. No EasyEDA, o plano tem de ficar com
  Keep Island = No.
- as ilhas saem dos POURED do arquivo (o resto do plano fica como estava até o próximo Rebuild).
- duas trilhas de GND na face de cima: U2.3 -> U2.9 e U3.3 -> U3.1. São ligações que os módulos já
  fazem por dentro (os GND do TB6612 são o mesmo; no Mini360 o IN- e o OUT- também). Servem para o
  DRC ver o GND inteiro. Não precisa soldar fio nenhum.
Nenhuma rede de pad muda (confere_pcb.py continua com 0 diferenças).
"""
import glob, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from folgas_pcb import Placa, MIL
from shapely.geometry import Polygon
from shapely.geometry.polygon import orient

MM = 1 / MIL   # mil por mm
raiz = sys.argv[1]
arq = glob.glob(raiz + '/PCB/*.epcb')[0]
texto = open(arq, encoding='utf-8').read()
rows = [json.loads(l) for l in texto.split('\n') if l.strip()]
ids = {r[1] for r in rows if len(r) > 1 and isinstance(r[1], str)}
assert 'e901' not in ids, 'já foi rodado (e901 existe)'
assert not any(r[0] == 'FILL' for r in rows), 'já tem FILL no PCB'
pour = [r for r in rows if r[0] == 'POUR']
assert len(pour) == 1 and pour[0][1] == 'e343' and pour[0][3] == 'GND' and pour[0][4] == 2, pour


def caminho(a, passo=2.0):
    """Contorno de um POURED (coordenadas em 10 mil; 'ARC', varredura em graus, x, y) em mil."""
    pts, i = [], 0
    while i < len(a):
        v = a[i]
        if v == 'L': i += 1; continue
        if v == 'ARC':
            ang, x, y = a[i + 1], a[i + 2] * 10, a[i + 3] * 10; i += 4
            x0, y0 = pts[-1]; th = math.radians(ang); c = math.hypot(x - x0, y - y0)
            if abs(th) < 1e-9 or c < 1e-9: pts.append((x, y)); continue
            R = c / 2 / math.sin(abs(th) / 2); h = math.sqrt(max(R * R - c * c / 4, 0))
            mx, my, ux, uy = (x0 + x) / 2, (y0 + y) / 2, (x - x0) / c, (y - y0) / c
            s = 1 if th > 0 else -1
            cx, cy = (mx - s * uy * h, my + s * ux * h) if abs(th) <= math.pi else (mx + s * uy * h, my - s * ux * h)
            a0, n = math.atan2(y0 - cy, x0 - cx), max(2, int(abs(ang) / passo))
            pts += [(cx + R * math.cos(a0 + th * k / n), cy + R * math.sin(a0 + th * k / n)) for k in range(1, n)]
            pts.append((x, y)); continue
        pts.append((a[i] * 10, a[i + 1] * 10)); i += 2
    return pts


def regiao(r):
    ps = [Polygon(caminho(p)).buffer(0) for p in r[5]]
    u = ps[0]
    for h in ps[1:]: u = u.difference(h)
    return u


placa = Placa(raiz)
gnd = [g for n, g, o in placa.cobre if n == 'GND']
poured = [r for r in rows if r[0] == 'POURED' and r[2] == 'e343']
ilhas = [r for r in poured if not any(regiao(r).intersects(g) for g in gnd)]
assert len(poured) == 20 and len(ilhas) == 17, (len(poured), len(ilhas))
assert sorted(r[1] for r in poured if r not in ilhas) == ['e344', 'e359', 'e361']

# forma do preenchimento: a ilha sem as partes mais finas que 0,8 mm, nunca maior que a ilha
r08 = 0.4 * MM
pedacos = []
for r in ilhas:
    u = regiao(r)
    a = u.buffer(-r08, 32).buffer(r08, 32).simplify(0.005 * MM).intersection(u)
    pedacos += [p for p in getattr(a, 'geoms', [a]) if isinstance(p, Polygon) and p.area * MIL * MIL >= 1.0]


def anel(c):
    c = [(round(x, 4), round(y, 4)) for x, y in c]
    out = [c[0][0], c[0][1], 'L']
    for x, y in c[1:]: out += [x, y]
    return out


novas, k = [], 901
for p in sorted(pedacos, key=lambda p: -p.area):
    p = orient(p, 1.0)
    novas.append(['FILL', 'e%d' % k, 0, '', 2, 0.2, 0, [anel(p.exterior.coords)] + [anel(h.coords) for h in p.interiors], 0])
    k += 1


def centro(nome):
    g = [g for n, g, o in placa.cobre if o == 'pad ' + nome]
    assert len(g) == 1, nome
    return round(g[0].centroid.x, 4), round(g[0].centroid.y, 4)


for a, b in (('U2.3', 'U2.9'), ('U3.3', 'U3.1')):
    (x1, y1), (x2, y2) = centro(a), centro(b)
    novas.append(['LINE', 'e%d' % k, 0, 'GND', 1, x1, y1, x2, y2, 31.4961, 0]); k += 1

tira = {r[1] for r in ilhas}
saida = [r for r in rows if not (r[0] == 'POURED' and r[1] in tira)]
ult = max(i for i, r in enumerate(saida) if r[0] == 'LINE')
saida = saida[:ult + 1] + novas + saida[ult + 1:]
fim = '\n' if texto.endswith('\n') else ''
open(arq, 'w', encoding='utf-8').write('\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in saida) + fim)
print('%d ilhas viraram %d preenchimentos sem rede (%.0f mm²), GND por cima: U2.3-U2.9 e U3.3-U3.1, ids e901 a e%d'
      % (len(ilhas), len(pedacos), sum(p.area for p in pedacos) * MIL * MIL, k - 1))
