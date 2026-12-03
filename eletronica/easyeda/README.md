# Projeto EasyEDA Pro (`.epro`)

| Arquivo | O que é |
|---|---|
| `ProPrj_Galileia3_2026-12-01_1jumper.epro` | **usar este**: o `_esc` sem o jumper do 3V3 perto da SuperMini e do KY-022; fica só o de perto do ESC ([o que mudou](../README.md#um-jumper-só-_1jumperepro-03122026)) |
| `ProPrj_Galileia3_2026-12-01_esc.epro` | o `_potencia` com os pads do ESC reforçados (furo de 2,2 mm e mais cobre; [o que mudou](../README.md#pads-do-esc-_escepro)); é a entrada do `ferramentas/sem_jumper2_galileia3.py` |
| `ProPrj_Galileia3_2026-12-01_potencia.epro` | trilhas de potência refeitas depois do TRIF, plano de GND recolocado ([o que mudou](../README.md#potência-revisão-de-01122026-depois-do-trif)); é a entrada do `ferramentas/pads_esc_galileia3.py` |
| `ProPrj_Galil_ia3_2026-12-01.epro` | como veio em 01/12, sem o plano de GND (tirado para ver as trilhas); é a entrada do `ferramentas/potencia_galileia3.py` |

O revisado foi gerado por script, sem abrir o EasyEDA. Antes de exportar o Gerber:
1. Abrir o `_1jumper.epro` no EasyEDA Pro.
2. **Reconstruir todas as áreas de cobre** (Shift+B): o plano de GND vai sem o preenchimento calculado. Ele usa a regra de folga `Plano_GND_caseiro` (0,6 mm).
3. Rodar o DRC. Avisos esperados, que já existiam: folgas de 0,47–0,6 mm entre trilhas de sinal perto do U5 e da SuperMini.
4. Conferir o C3 na placa: girou 180°, e o + agora fica embaixo, do lado da SW1 (a serigrafia do footprint mostra a polaridade).
5. Exportar o Gerber para [`../fabricacao/`](../fabricacao/README.md) e o PDF do esquemático para `../esquematico.pdf`.

A versão de 17/11 com rótulos no lugar dos netports (`ProPrj_Galileia3_2026-11-17_rotulos.epro`, entregue fora do repositório) não foi usada no arquivo de 01/12, que ainda tem os netports. Do que ela corrigia, só o `BAT` → `VBAT` do XT60 foi refeito no `_potencia.epro`.
