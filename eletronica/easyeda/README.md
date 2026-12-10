# Projeto EasyEDA Pro (`.epro`)

O `.epro` é um zip: para os scripts de [`../ferramentas/`](../ferramentas/), extrair antes (`unzip -d pasta arquivo.epro`).

## Versões atuais
| Arquivo | O que é |
|---|---|
| `ProPrj_procopio3_2026-12-09_chave_mosfet.epro` | **a mais nova:** a procopio3 com a chave geral por MOSFET (Q1) no negativo da bateria. **Só o PCB foi alterado**: o esquemático ainda não tem o Q1 ligado ([o que mudou e o que falta](../README.md#chave-geral-mosfet-procopio3-09122026)) |
| `ProPrj_procopio3_2026-12-03.epro` | a última com esquemático e PCB iguais (`confere_pcb.py`: 0 diferenças): o `_plano1mm` editado no EasyEDA em 03/12, com o plano a 0,5 mm do contorno e as ilhas do plano ligadas (Keep Island) ([o que o DRC acusa](../README.md#procopio3-plano-até-05-mm-do-contorno-com-ilhas-03122026)) |

## Histórico (`historico/`)
Cada arquivo é a entrada do script que gerou o seguinte (`../ferramentas/geradores/`), ou foi editado à mão no EasyEDA. Da mais nova para a mais antiga:

| Arquivo | O que é |
|---|---|
| `ProPrj_Scooby_2026-12-03_plano1mm.epro` | a Scooby com o plano de GND a 1,0 mm, trilhas de 0,8 mm no mínimo e VBAT do TB com 3,5 mm, para transferência térmica ([o que mudou](../README.md#scooby-folgas-para-transferência-térmica-_plano1mmepro-03122026)). Saída do `plano_1mm_scooby.py` |
| `ProPrj_Scooby_2026-12-03.epro` | o `_1jumper` editado no EasyEDA em 03/12 (VBAT de 5 mm, pads do ESC, C3, SW1 e Mini360 mudados de lugar), como veio; entrada do `plano_1mm_scooby.py` |
| `ProPrj_Galileia3_2026-12-01_1jumper.epro` | o `_esc` sem o jumper do 3V3 perto da SuperMini e do KY-022; fica só o de perto do ESC ([o que mudou](../README.md#um-jumper-só-_1jumperepro-03122026)). Saída do `sem_jumper2_galileia3.py` |
| `ProPrj_Galileia3_2026-12-01_esc.epro` | o `_potencia` com os pads do ESC reforçados (furo de 2,2 mm e mais cobre; [o que mudou](../README.md#pads-do-esc-_escepro)). Saída do `pads_esc_galileia3.py` |
| `ProPrj_Galileia3_2026-12-01_potencia.epro` | trilhas de potência refeitas depois do TRIF, plano de GND recolocado ([o que mudou](../README.md#potência-revisão-de-01122026-depois-do-trif)). Saída do `potencia_galileia3.py` |
| `ProPrj_Galil_ia3_2026-12-01.epro` | a Galiléia3 como veio em 01/12, sem o plano de GND (tirado para ver as trilhas): o desenho da placa do TRIF. Entrada do `potencia_galileia3.py` |

A versão de 17/11 com rótulos no lugar dos netports (`ProPrj_Galileia3_2026-11-17_rotulos.epro`, entregue fora do repositório) não foi usada no arquivo de 01/12, que ainda tem os netports. Do que ela corrigia, só o `BAT` → `VBAT` do XT60 foi refeito no `_potencia.epro`.

## Antes de exportar o Gerber
Se for a versão com MOSFET, primeiro **ligar o Q1, o R5 e o R6 no esquemático** e conferir com `python3 -I ../ferramentas/confere_pcb.py pasta` até dar 0 diferenças ([detalhes](../README.md#chave-geral-mosfet-procopio3-09122026)). Depois, para qualquer uma das duas:

1. Abrir o `.epro` no EasyEDA Pro.
2. **Reconstruir todas as áreas de cobre** (Shift+B), com Keep Island = Yes no plano de GND. O plano fica a 1,0 mm das trilhas e a 0,5 mm do contorno, pela regra `Plano_GND_caseiro` (a linha Board Outline é a do contorno).
3. Olhar os pads de GND: se o plano chegar neles por raios finos, ver a nota da regra Copper Region em ["Scooby"](../README.md#scooby-folgas-para-transferência-térmica-_plano1mmepro-03122026).
4. Rodar o DRC. Na procopio3 de 03/12 são esperados 17 "free copper region" (as ilhas), 3 pads de GND desligados (U2.3 e U3.3, ligados por dentro dos módulos) e 1 erro de netlist ([por quê](../README.md#procopio3-plano-até-05-mm-do-contorno-com-ilhas-03122026)). Qualquer outro erro precisa ser olhado. A menor folga entre redes da placa é 0,75 mm (sinais paralelos em cima do furo da turbina), e a trilha mais fina tem 0,8 mm. Na versão com MOSFET a lista pode mudar: conferir item por item.
5. Conferir a polaridade do C3 pela serigrafia: o + (C3.1) fica do lado da trilha larga de VBAT, à direita.
6. Exportar o Gerber para [`../fabricacao/`](../fabricacao/README.md) e o PDF do esquemático para `../esquematico.pdf`.
