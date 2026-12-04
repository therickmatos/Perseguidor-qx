# Projeto EasyEDA Pro (`.epro`)

| Arquivo | O que é |
|---|---|
| `ProPrj_procopio3_2026-12-03_preenchido.epro` | **usar este**: a procopio3 com as ilhas do plano trocadas por preenchimentos sem rede e o GND numa peça só para o DRC ([o que mudou](../README.md#procopio3-ilhas-do-plano-viram-preenchimentos-_preenchidoepro-03122026)) |
| `ProPrj_procopio3_2026-12-03.epro` | o `_plano1mm` editado no EasyEDA em 03/12 (plano a 0,5 mm do contorno, Keep Island ligado), como veio; é a entrada do `ferramentas/ilhas_procopio3.py` |
| `ProPrj_Scooby_2026-12-03_plano1mm.epro` | a Scooby com o plano de GND a 1,0 mm, trilhas de 0,8 mm no mínimo e VBAT do TB com 3,5 mm, para transferência térmica ([o que mudou](../README.md#scooby-folgas-para-transferência-térmica-_plano1mmepro-03122026)) |
| `ProPrj_Scooby_2026-12-03.epro` | o `_1jumper` editado no EasyEDA em 03/12 (VBAT de 5 mm, pads do ESC, C3, SW1 e Mini360 mudados de lugar), como veio; é a entrada do `ferramentas/plano_1mm_scooby.py` |
| `ProPrj_Galileia3_2026-12-01_1jumper.epro` | o `_esc` sem o jumper do 3V3 perto da SuperMini e do KY-022; fica só o de perto do ESC ([o que mudou](../README.md#um-jumper-só-_1jumperepro-03122026)) |
| `ProPrj_Galileia3_2026-12-01_esc.epro` | o `_potencia` com os pads do ESC reforçados (furo de 2,2 mm e mais cobre; [o que mudou](../README.md#pads-do-esc-_escepro)); é a entrada do `ferramentas/sem_jumper2_galileia3.py` |
| `ProPrj_Galileia3_2026-12-01_potencia.epro` | trilhas de potência refeitas depois do TRIF, plano de GND recolocado ([o que mudou](../README.md#potência-revisão-de-01122026-depois-do-trif)); é a entrada do `ferramentas/pads_esc_galileia3.py` |
| `ProPrj_Galil_ia3_2026-12-01.epro` | como veio em 01/12, sem o plano de GND (tirado para ver as trilhas); é a entrada do `ferramentas/potencia_galileia3.py` |

O revisado foi gerado por script, sem abrir o EasyEDA. Antes de exportar o Gerber:
1. Abrir o `_preenchido.epro` no EasyEDA Pro.
2. No painel do plano de GND, deixar **Keep Island = No** (as áreas das ilhas já estão ocupadas pelos preenchimentos) e **reconstruir todas as áreas de cobre** (Shift+B). O plano fica a 1,0 mm das trilhas e a 0,5 mm do contorno, pela regra `Plano_GND_caseiro` (a linha Board Outline é a do contorno). Se mudar a folga, rodar o DRC de novo: os preenchimentos não se ajustam sozinhos.
3. Olhar os pads de GND: se o plano chegar neles por raios finos, ver a nota da regra Copper Region em ["Scooby"](../README.md#scooby-folgas-para-transferência-térmica-_plano1mmepro-03122026).
4. Rodar o DRC. Não deve sobrar "free copper region" nem pad de GND desligado; o erro de netlist pode continuar (ver a lista do "Import Changes" antes de aplicar). A menor folga entre redes da placa é 0,75 mm (sinais paralelos em cima do furo da turbina), e a trilha mais fina tem 0,8 mm.
5. Conferir a polaridade do C3 pela serigrafia: o + (C3.1) fica do lado da trilha larga de VBAT, à direita.
6. Exportar o Gerber para [`../fabricacao/`](../fabricacao/README.md) e o PDF do esquemático para `../esquematico.pdf`.

A versão de 17/11 com rótulos no lugar dos netports (`ProPrj_Galileia3_2026-11-17_rotulos.epro`, entregue fora do repositório) não foi usada no arquivo de 01/12, que ainda tem os netports. Do que ela corrigia, só o `BAT` → `VBAT` do XT60 foi refeito no `_potencia.epro`.
