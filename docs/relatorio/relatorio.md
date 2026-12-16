---
title: "Perseguidor-qx"
subtitle: "Projeto e confecção de um robô perseguidor de linha com sucção por EDF"
author: "A completar: autores e equipe"
date: "Rascunho de 10 de dezembro de 2026"
lang: pt-BR
---

<!--
Notas para quem edita (não aparecem no PDF nem no GitHub):
- Fonte única do relatório. O .tex para o Overleaf sai de ./gerar_overleaf.sh (ver README.md desta pasta).
- "# " vira capítulo, "## " seção, "### " subseção. Não usar HTML: o pandoc descarta.
- Figuras ficam em ../imagens/ e são citadas como ![Legenda.](../imagens/arquivo.png). Formatos: png, jpg ou pdf (webp não entra no LaTeX).
- Grandezas com índice em $...$ (ex.: $V_{GS}$): o GitHub e o LaTeX mostram igual.
- O que ainda falta medir, fotografar ou decidir fica num bloco "> **A completar:** ...", que aparece no PDF de propósito.
- Fatos e números vêm do repositório (READMEs, commits, código). Ao mudar algo no robô, atualizar o README da área e este texto.
-->

# Introdução

O Perseguidor-qx é um robô autônomo para a categoria **Perseguidor de Linha** do TRIF 2026, que segue as regras da RoboCore. Na categoria, dois robôs largam em posições opostas do mesmo circuito fechado e seguem a linha; o robô é ligado e parado pelo módulo de início do juiz. Este relatório registra como o robô foi projetado e construído: as escolhas de cada subsistema, o que deu errado, o que foi refeito e o que ainda falta.

O que o regulamento impõe e foi levado em conta no projeto (regulamento do Perseguidor da RoboCore de 12/12/2023, como citado no firmware):

- pista com **linha branca em fundo preto**, de 19 mm de largura, com raio mínimo de 100 mm, que cabe numa área de 3 × 3 m;
- **linhas de partida** de 200 mm atravessando a pista, sempre em retas, com 250 mm de reta antes e depois (regra 4.8). É a única faixa que cruza a linha;
- o robô parte e para pelo **módulo de início**, sem tempo de segurança (regras 3.1.1 e 6.4). Vale um receptor IR próprio no padrão de um dos módulos recomendados (item 8.2.3);
- a partida dura 2 minutos, mais o acréscimo dado pelo juiz.

O robô reaproveita o que deu certo em dois projetos anteriores da equipe: o perseguidor **RUSH - Dreamcast**, de onde vêm o controle, o módulo de início por IR e o console do firmware, e o seguidor de linha **RUSH - SATURN**, de onde vêm a barra de sensores V1 e o programa de teste dela na bancada. O firmware do Dreamcast, por sua vez, é derivado do **EVA-RT 1.2.2** (EXOTIC TEAM MX), e por isso todo o firmware do Perseguidor-qx é distribuído sob a licença AGPL-3.0.

O que muda em relação ao Dreamcast: microcontrolador ESP32-C3 no lugar do ATmega328P, driver TB6612FNG no lugar de dois DRV8874, sucção por EDF com ESC no lugar de uma ventoinha por MOSFET, e uma placa base nova, feita em casa.

Todo o projeto está no repositório `therickmatos/Perseguidor-qx`: placa (EasyEDA Pro), peças impressas (scripts em Python que geram os STL), firmware, simulador, aplicativo do celular e os registros de teste. As referências a pastas e arquivos ao longo do texto são desse repositório.

# Visão geral do robô

> **A completar:** foto do robô montado (vista de cima e de lado) e um diagrama de blocos.

| Subsistema | Escolha | Onde está no repositório |
|---|---|---|
| Controle | ESP32-C3 SuperMini, firmware próprio em Arduino (núcleo ESP32 3.x), ciclo fixo de 2 ms | `firmware/principal/` |
| Motores | 2 motores com redução, rodas de Ø22 mm, driver TB6612FNG | `eletronica/`, `firmware/principal/hw.cpp` |
| Sensores | barra QRE-8D (8× QRE1113) lida por um mux CD74HC4067; até 27/11, a barra V1 (12 sensores) | `eletronica/README.md`, `firmware/teste_barra/` |
| Sucção | EDF QX-Motor 30 mm (motor QF1611 de 7000 KV) por ESC, presa num anel impresso | `mecanica/`, `docs/BOM.md` |
| Alimentação | LiPo 3S (11,1 V) no XT60; Mini360 (MP2307) para os 3,3 V | `eletronica/README.md` |
| Início | receptor IR KY-022: controle NEC do kit e padrão RC5 do startmodule.com | `firmware/principal/ir.cpp` |
| Interface | 2 botões, bipes nos motores, console pela USB e pelo Bluetooth LE, app para Android | `firmware/`, `app/` |
| Estrutura | placa base de fenolite de 1,5 mm; anel da EDF e braços da barra impressos em PLA | `eletronica/easyeda/`, `mecanica/stl/` |

Números de referência usados no projeto:

| Grandeza | Valor | Origem |
|---|---|---|
| Tensão da bateria | 11,1 V nominal, 12,6 V cheia (3S) | BOM |
| Altura da face de cima da placa | ~6,0 mm do chão | rodas de Ø22 mm, motores por cima da placa |
| Entrada da EDF | ~2 mm do chão | geometria do anel |
| Sensores da QRE-8D | 8, a 9,525 mm (67 mm entre os das pontas), ~2,8 mm do chão | Pololu/RoboCore e braços |
| Período do controle | 2 ms | `PERIODO_US` |
| Barra à frente do eixo, distância entre rodas | 107,1 mm e 110 mm no simulador (números do Dreamcast) | `firmware/testes/sim.cpp` |

> **A completar:** massa do robô, distância real entre as rodas e da barra ao eixo, modelo e redução dos motores, ESC e capacidade da bateria.

# Cronologia

As datas vêm do histórico do repositório (commits e registros de teste).

| Data | Etapa |
|---|---|
| até 17/11/2026 | placa **Galiléia3** desenhada no EasyEDA Pro; teste da barra V1 validado na bancada (ESP32-C3 em protoboard); anel da EDF e braços da barra modelados |
| 17/11 | repositório organizado; esquemático corrigido por script (netports trocados por rótulos, `BAT` → `VBAT` no XT60); firmware de competição adaptado do Dreamcast, aprovado no simulador e no teste do IR |
| 18/11 | robô sem patins; o anel de Ø34,4 (o da figura) entra no gerador; linha branca como padrão. Firmware no robô pela primeira vez: a leitura com 4 amostras (2053 µs) não cabia no ciclo de 2 ms e passou para 1 amostra; o teste das rodas com PWM 40 não movia os motores |
| 20/11 | console pelo Bluetooth LE e aplicativo do celular |
| 24 a 27/11 | barra V1 no robô: polaridade invertida em relação ao suposto, mux 74HC4067 danificado e trocado, pontes de solda, mapa de canais corrigido, teste numa ESP32-S3 fora da placa |
| 28/11 | V1 substituída pela **QRE-8D** com um módulo CD74HC4067; primeiros testes na pista, com modos de teste no firmware (sem calibração e largada automática) |
| TRIF 2026 | competição com a Galiléia3. **Estourou a trilha do VBAT que alimenta o TB6612** e o cobre do pad do ESC+ se desgastou |
| 01/12 | potência da placa refeita; pads do ESC reforçados; braços para a QRE-8D |
| 03/12 | jumper do 3V3 removido; placa **Scooby** (potência redesenhada) com folgas para transferência térmica; **procopio3** |
| 04/12 | procopio3 com o plano de GND em ilhas; EDF de 7000 KV e bateria 3S definidas na lista de componentes |
| 09/12 | procopio3 com **chave geral por MOSFET** |
| 10/12 | trabalho dos vários ramos do repositório consolidado; este relatório começa |

> **A completar:** data e local do TRIF 2026, resultado (voltas, tempos, colocação) e o que se observou nas partidas.

# Arquitetura e escolhas de projeto

## Microcontrolador: ESP32-C3 SuperMini

A SuperMini é pequena, tem USB nativa (gravação e console sem conversor), Bluetooth LE e ADC de 12 bits. O preço é o número de pinos: os GPIOs livres mal cobrem o robô, e vários deles têm função especial no boot. O mapa final, conferido na netlist da placa, ficou assim:

| GPIO | Uso | Cuidado |
|---|---|---|
| 0, 1, 3 | S0, S1, S3 do mux | — |
| 2 | S2 do mux | pino de *strapping*: pull-up de 10 kΩ (R3) |
| 4 | SIG, saída do mux (ADC1_CH4) | — |
| 5, 7 | BIN1, BIN2 (motor direito) | — |
| 10, 20 | AIN1, AIN2 (motor esquerdo) | o 20 é o RX da UART0, livre com o console na USB |
| 6 | receptor IR (START) | — |
| 8 | sinal do ESC, pela chave SW2 | *strapping* e LED azul da placa: precisa estar em 1 para gravar, por isso **gravar com a SW2 desligada** |
| 9 | botão BOOT da SuperMini = botão 2 | segurar no boot entra em gravação |
| 21 | botão da placa = botão 1 | é o TX da UART0: não segurar ao ligar |

Não sobra pino para LED: os avisos do firmware saem como **bipes nos próprios motores** (as rodas alternam de sentido na frequência do som, sem o robô andar).

## Driver dos motores: TB6612FNG

Com as entradas PWMA e PWMB ligadas fixas no 3,3 V, a velocidade vai em PWM direto nas entradas AIN1/AIN2 e BIN1/BIN2, a 20 kHz, no modo anda/freia. Economiza dois pinos. O VM do TB6612 trabalha até 13,5 V e queima acima de 15 V; a 3S cheia tem 12,6 V, então a margem é pequena (ver o capítulo de eletrônica).

## Alimentação

Bateria LiPo 3S no conector XT60. Um módulo Mini360 (MP2307, 4,75 a 23 V na entrada) gera os 3,3 V da lógica. A saída do Mini360 **tem de ser ajustada para 3,30 V antes de ser soldada**: o módulo costuma vir em outra tensão, e acima de 3,6 V queima a SuperMini, a barra e o receptor.

## Sucção

Uma EDF (ventoinha em duto) de 30 mm, controlada por um ESC de aeromodelo, puxa o robô contra a pista e aumenta a aderência nas curvas. O firmware manda o pulso mínimo (1000 µs) o tempo todo fora da partida, para o ESC armar sozinho quando a chave SW2 é ligada.

## Sensores e início

Barra de refletância com multiplexador analógico (um único pino de ADC para todos os sensores) e receptor IR KY-022 para o módulo de início. As duas barras usadas estão no capítulo próprio.

# Eletrônica

## Esquemático

O circuito é o mesmo desde a Galiléia3, de 17/11; o que mudou de uma versão para outra foi o desenho do cobre e, na última, a chave geral. Os blocos:

- **Potência:** XT60 → VBAT → capacitor C3 (470 µF / 25 V, perto do VM) → VM do TB6612. O ESC é alimentado direto da bateria, por dois pads ao lado do XT60.
- **Lógica:** VBAT → chave SW1 → Mini360 → 3V3, que alimenta a SuperMini, a lógica do TB6612 (VCC, STBY, PWMA, PWMB), a barra e o KY-022.
- **EDF:** GPIO8 → chave SW2 → sinal do ESC, com R4 (10 kΩ) segurando o sinal em 0 quando a chave está aberta.
- **Barra:** conector 1×8 (U5): 3V3, GND, SIG, S3..S0 (e um pino sem ligação).
- **Módulo de início:** conector 1×3 para o KY-022.

As chaves são SS12D00G3, deslizantes e pequenas, especificadas para algumas centenas de mA. Por isso a SW1 corta só a entrada do Mini360 (~0,2 A) e a SW2 corta só o sinal do ESC: a corrente dos motores e da EDF nunca passa por elas. A consequência é que o VM do TB6612 e o C3 ficam energizados sempre que a bateria está conectada; para guardar o robô, é preciso tirar a bateria. A chave geral por MOSFET, de 09/12, foi a resposta a isso.

Procedimento que vem dessa arquitetura: **gravar e usar o console pela USB com SW1 e SW2 desligadas**. Com a SW1 ligada, o 3V3 viria do Mini360 e do regulador da SuperMini ao mesmo tempo; com a SW2 ligada, o R4 puxa o GPIO8 para 0 e a SuperMini não entra em gravação.

## Galiléia3 e o que aconteceu no TRIF

A primeira placa, a Galiléia3, foi feita em fenolite de face simples, com componentes PTH e módulos prontos, e levada ao TRIF 2026. Na competição:

1. **estourou a trilha do VBAT que alimenta o VM do TB6612.** Ela ia do XT60 ao C3 e ao TB com 1,5 mm de largura, passando por cima do Mini360 (~33 mm até o C3), e o retorno dependia só do plano de GND;
2. **faltou cobre para soldar o + do ESC:** o pad tinha um anel de 1,0 mm em volta de um furo de 3,5 mm, e o cobre entre ele e o XT60 se desgastou logo.

A análise feita depois: os motores, pelo TB6612 (até ~3,2 A de pico por canal), não abrem uma trilha de 1,5 mm, que aguenta ~4 A contínuos com 20 °C de aquecimento. Para ela abrir, passou por ali uma corrente bem maior: a da EDF, se o + do ESC acabou soldado nessa trilha ou no C3, ou um curto no TB6612 ou nos motores. Com o ESC ligado no C3, a trilha tem ~11 mΩ: ~2,4 W a 15 A e ~10 W a 30 A, o limite do ESC.

![Área de potência da Galiléia3 antes e depois da revisão de 01/12. Vermelho: VBAT; verde: GND; laranja: entrada do Mini360; roxo: 3V3.](../imagens/galileia3_potencia_antes_depois.png)

> **A completar:** fotos da trilha queimada e do pad do ESC+, e o estado do TB6612 do TRIF (resistência entre VM e GND, se ainda aciona os dois motores).

## Revisões depois do TRIF

As revisões de 01 a 03/12 foram feitas em sequência, cada uma sobre o arquivo da anterior. Várias foram feitas **por script**, editando o arquivo do PCB do EasyEDA diretamente, e conferidas automaticamente (seção seguinte).

| Data | Versão | O que mudou |
|---|---|---|
| 01/12 | `_potencia` | pads ESC+/ESC− de Ø5,5 mm colados ao XT60, ligados por cobre de 5,5 mm; VBAT do TB com 2,5 mm por baixo do Mini360; GND de 2,5 mm do TB ao XT60; C3 girado 180°; plano de GND de volta (folga de 0,6 mm) |
| 01/12 | `_esc` | furo dos pads do ESC de 3,5 para 2,2 mm (anel de 1,65 mm) e mais 2,54 mm de cobre ao lado do ESC+ |
| 03/12 | `_1jumper` | sai o jumper do 3V3 perto da SuperMini: o 3V3 dela passa a vir do lado do TB6612 por uma trilha nova |
| 03/12 | Scooby | potência redesenhada à mão: VBAT de 5 mm, pads do ESC mais perto do XT60, C3, SW1 e Mini360 em outro lugar |
| 03/12 | Scooby `_plano1mm` | folgas para transferência térmica de toner: plano a 1,0 mm, trilhas de 0,8 mm no mínimo, ≥ 0,75 mm entre redes |
| 03 e 04/12 | procopio3 | plano até 0,5 mm do contorno, com ilhas de cobre mantidas (Keep Island) |
| 09/12 | procopio3 com chave MOSFET | chave geral no negativo da bateria (seção própria) |

![Pads do ESC antes e depois: furo menor e mais cobre para a solda.](../imagens/galileia3_pads_esc_antes_depois.png)

O jumper retirado em 03/12 existia porque o 3V3 da barra cruzava a trilha de GND que vai da barra à SuperMini e ao KY-022. O GND desses três ficava dentro de um "U" de 3V3 aberto para cima, e o 3V3 da barra chegava por cima; não havia como sair só mudando uma trilha.

![Jumper do 3V3 perto da SuperMini: antes e depois.](../imagens/galileia3_jumper2_antes_depois.png)

### Folgas para transferência térmica (Scooby)

Na Scooby como veio do EasyEDA, a VBAT de 5 mm passava a **0,29 mm** do pino da SW1 que leva à entrada do Mini360 e a **0,48 mm** do 3V3 do TB6612. Numa placa feita por transferência de toner, uma ponte ali liga a bateria direto no 3V3 e queima a SuperMini, a barra e o receptor. A versão `_plano1mm` levou a menor folga entre redes diferentes de 0,29 para **0,75 mm**, sem trilha abaixo de 0,8 mm e com o plano de GND a 1,0 mm de tudo.

![Potência da Scooby antes e depois do ajuste de folgas.](../imagens/scooby_potencia_antes_depois.png)

![Scooby: face inferior com o plano de GND a 1,0 mm.](../imagens/scooby_plano1mm_face_inferior.png)

As larguras foram conferidas pela IPC-2221 (cobre de 35 µm, aquecimento de 20 °C):

| Trecho | Largura | Corrente | Capacidade |
|---|---|---|---|
| XT60 → pads do ESC (+ e −) | 6 mm, ~2,4 mm de comprimento | EDF: 11,2 A a 11,1 V (~14 A com a bateria cheia); 30 A é o limite do ESC | ~0,2 mΩ, ~0,2 W a 30 A |
| VBAT XT60 → C3 / GND XT60 → TB6612 | 5 mm | TB6612 + Mini360: ~2,7 A médios, 6,4 A de pico | ~10 A |
| VBAT C3 → TB6612 e SW1 | 3,5 mm | o mesmo | ~8 A |
| motores (TB6612 → conectores) | 1,0 mm | 1,2 A médios, 3,2 A de pico por canal | ~3,2 A |
| 3V3 | 0,8 a 1,0 mm | < 0,5 A | 2,8 a 3,2 A |

### procopio3 e as ilhas do plano

Na procopio3 o plano de GND chega a 0,5 mm do contorno e as áreas cercadas por trilhas viram ilhas de cobre sem ligação. O DRC acusa 21 itens, todos analisados e mantidos: 17 "free copper region" (as ilhas, que somam 14,5 cm² e deixam menos cobre para corroer), 3 pads de GND sem ligação pelo plano (o GND do TB6612 e o IN− do Mini360, que já se ligam por dentro dos módulos) e 1 aviso de netlist sem explicação, que a conferência por script não confirma. Uma versão com as ilhas trocadas por preenchimentos fixos zerava os avisos, mas foi descartada: as ilhas do plano se ajustam sozinhas quando a placa muda.

![procopio3: o que o DRC acusa.](../imagens/procopio3_ilhas_drc.png)

## Chave geral por MOSFET

Na versão de 09/12, a SW1 deixa de ligar só a lógica e passa a ligar o robô inteiro, pelo gate de um MOSFET canal N (Q1, IRLB3034PBF, TO-220) colocado no **negativo** da bateria:

| Ligação | procopio3 de 03/12 | com a chave MOSFET |
|---|---|---|
| XT60, pino 2 | GND | BAT− (fonte do Q1) |
| Q1 | — | gate no divisor; dreno no GND do robô; fonte no BAT− |
| SW1 | VBAT → entrada do Mini360 | VBAT → R5 → gate |
| R5, R6 (10 kΩ) | — | divisor do gate: R5 da SW1 ao gate, R6 do gate ao BAT− |
| Mini360 IN+ | depois da SW1 | direto no VBAT (o GND é que é chaveado) |
| pad ESC− | GND | GND: a corrente da EDF também passa pelo Q1 |

![procopio3 com a chave MOSFET (cobre, vista de cima).](../imagens/procopio3_chave_mosfet_placa.png)

Dimensionamento:

- **Gate:** o divisor dá $V_{GS}$ = VBAT/2: 6,3 V com a 3S cheia, 5,6 V na nominal e 5,0 V no fim da carga. O IRLB3034 é de nível lógico: $V_{GS(th)}$ de 1,0 a 2,5 V e $R_{DS(on)}$ ≤ 2,0 mΩ a 4,5 V (≤ 1,7 mΩ a 10 V), segundo a folha de dados; o máximo de $V_{GS}$ é ±20 V.
- **Chave:** pela SW1 passa só a corrente do divisor, ~0,6 mA.
- **Perda:** com ~2 mΩ, 15 A dão ~0,45 W no Q1, e o TO-220 sem dissipador esquenta ~30 °C. Em 30 A (limite do ESC) seriam ~1,8 W.
- **O positivo continua vivo:** com a SW1 desligada, o VBAT segue presente no C3, no TB6612, no Mini360 e no ESC. Tirar a bateria continua sendo o jeito de guardar o robô.
- **Bancada:** com a SW1 desligada e a USB conectada, só a lógica liga. Para testar motores e EDF pelo console, a SW1 fica ligada, sem o cabo USB, e o console vai pelo Bluetooth.

![Detalhe do Q1, do R5 e do R6. Em vermelho, os fios de ligação na face de cima.](../imagens/procopio3_chave_mosfet_detalhe.png)

Até a data deste rascunho, **só o PCB tem a chave**: no esquemático o Q1 e os resistores estão soltos, e a conferência esquemático × PCB acusa 10 diferenças, todas desta mudança.

> **A completar:** decidir qual placa fabricar (procopio3 de 03/12 ou a com MOSFET), atualizar o esquemático, exportar o Gerber e registrar a fabricação.

## Avaliado e deixado de fora

- **Capacitor de 10 a 22 µF no 3V3, perto da SuperMini:** a SuperMini e o Mini360 já têm capacitores, e o C2 (100 nF) fica perto da barra. Fica como retrofit se aparecer reset por *brownout* ou o Bluetooth cair quando os motores ou a EDF partem: um cerâmico de 10 µF soldado entre os pinos 3V3 e GND da SuperMini, no lado do cobre.
- **Fusível PTC no VBAT do TB6612:** a causa provável da trilha queimada saiu com os pads do ESC junto ao XT60, e a trilha nova aguenta mais do que o TB6612 entrega. O PTC demoraria segundos para abrir e poderia parar o robô numa corrida. Para proteger a bateria contra curto, o lugar é um fusível no fio dela.
- **Receptor IR girado 180°:** cruzaria o START com o 3V3 e exigiria jumper; se for preciso, o KY-022 vai num cabo de 3 vias.

## Verificação por script

Os arquivos do EasyEDA Pro (`.epro`) são arquivos zip com o esquemático e o PCB em JSON, um objeto por linha. Isso permitiu escrever ferramentas próprias (`eletronica/ferramentas/`):

- `netlist_epro.py` monta a netlist do esquemático a partir dos fios, rótulos e símbolos;
- `confere_pcb.py` compara, pad a pad, a rede de cada pino no esquemático e no PCB. A procopio3 de 03/12 dá **70 pads, 0 diferenças**;
- `folgas_pcb.py` mede a menor folga entre redes diferentes, procura redes partidas e simula o plano de GND com a folga da regra do arquivo (biblioteca Shapely), gerando as figuras deste capítulo;
- os scripts de `ferramentas/geradores/` aplicaram cada alteração de 01 a 03/12 no arquivo do PCB e se recusam a rodar duas vezes no mesmo arquivo.

Cada versão da placa ficou guardada (`eletronica/easyeda/historico/`), junto com o script que a gerou a partir da anterior.

## Fabricação e montagem da placa

Recomendações que saíram das revisões:

- estanhar bem as ilhas do ESC e as trilhas largas de potência: a solda praticamente dobra a seção do cobre de 35 µm;
- fios do ESC de 14 ou 16 AWG, curtos, soldados por baixo nos pads e **presos à placa** com abraçadeira ou cola quente: no fenolite o cobre descola fácil, e um fio grosso balançando arranca a ilha;
- depois de corroer, conferir com lupa ou multímetro os vãos entre os sinais paralelos em cima do furo da turbina, que são os menores da placa;
- ajustar o Mini360 em 3,30 V antes de soldá-lo e seguir o roteiro de primeira energização (`docs/testes.md`) antes de colocar a SuperMini, a barra e o receptor.

> **A completar:** processo real de fabricação (impressão do toner, transferência, corrosão, furação, tempo e material), fotos de cada etapa e o que precisou de retrabalho.

# Barra de sensores

## Barra V1 (até 27/11)

A barra V1 veio do seguidor SATURN: 12 QRE1113 em arco de raio 180 mm, a 7,8 mm um do outro, e um multiplexador 74HC4067 em encapsulamento TSSOP-24 (passo de 0,65 mm) na própria barra. Em cada sensor, o coletor do fototransistor vai ao VCC e o emissor ao canal do mux, com 4,7 kΩ para o GND. Os LEDs vão dois a dois em série com 47 Ω: ~110 mA no total a 3,3 V.

A barra foi validada na bancada, com uma ESP32-C3 numa protoboard. No robô, de 24 a 27/11, ela deu trabalho:

| Data | Observação | Ação |
|---|---|---|
| 24/11 | a leitura **sobe** com a reflexão (branco ≈ 1650, preto ≈ 240), ao contrário do que o código supunha | inversão da cor corrigida |
| 24/11 | S0 sem efeito; depois do conserto, S1 cai a 0,5 V com a barra ligada | busca de ponte nos pinos 10 a 12 do mux, que ficam a 0,19 mm de cobre a cobre no Gerber |
| 25 e 26/11 | entrada S1 do 74HC4067 danificada | **chip trocado**; depois, S2 sem efeito (perna sem solda) e uma ponte na fileira oposta, retiradas |
| 26/11 | 16 canais distintos; ativos C4 a C15 | — |
| 27/11 | com S0..S3 consertados, C14 e C15 leem GND, como no Gerber: o mapa certo é **C2 a C13** | barra testada numa ESP32-S3, fora da placa, para separar defeito da barra de defeito da placa |

No dia seguinte a V1 saiu do robô. A lição principal foi o encapsulamento: um TSSOP-24 com 0,19 mm entre pads, soldado à mão, foi o ponto mais frágil de toda a montagem.

## QRE-8D com um módulo CD74HC4067 (desde 28/11)

A substituta foi a **QRE-8D da RoboCore**: 8 QRE1113GR em linha reta a 9,525 mm, placa de 75 × 13 mm (é a Pololu QTR-8RC refeita pela RoboCore). O problema é que ela é de "saída digital": cada saída é um capacitor de 10 nF que o fototransistor descarrega, e a leitura é o tempo de descarga, medido num GPIO por sensor. A SuperMini não tem pinos para isso (8 sensores + 4 do TB6612 + ESC + IR = 14, de 13 livres).

A solução foi transformá-la numa barra analógica: com um **resistor de pull-up em cada saída**, a tensão cai quando o sensor vê o branco, como numa QTR-8A. Um módulo CD74HC4067 ligado no mesmo conector da placa passa as 8 saídas para o ADC, exatamente como fazia o mux da V1. **A placa não mudou**, e o código de leitura só trocou o mapa de canais.

| Conector da placa (U5) | Módulo CD74HC4067 | QRE-8D (J4) |
|---|---|---|
| 1, 3V3 | VCC | 2, VCC |
| 2, GND | GND e EN | 1, GND |
| 3, sem ligação | — | 3, LEDON: solto (os LEDs ficam ligados) |
| 4, SIG (GPIO4) | SIG | — |
| 5 a 8, S3..S0 (GPIO3..0) | S3..S0 | — |
| — | C0 a C7 | 4 a 11, saídas 1 a 8 |

Detalhes que importam:

- **Valor do pull-up:** com o capacitor de 10 nF da própria barra, o resistor forma um filtro. 22 kΩ dão 0,22 ms de constante de tempo; se o contraste na calibração ficar pequeno, 47 kΩ (0,47 ms). As leituras anotadas em 28/11 (preto ≈ 4095, branco entre 330 e 2000, valores crus de 12 bits) foram feitas com 10 kΩ.
- **Jumper J2 "3V3 Bypass" fechado:** com VCC de 3,3 V, ele tira os 23,5 Ω do caminho dos LEDs e a corrente de cada par sobe de ~6 para ~12 mA (estimativa). Nunca fechar com 5 V.
- **Preto saturado é normal:** sem reflexo, a saída fica perto de 3,3 V, acima da faixa do ADC em 11 dB (~2,5 V). O que importa é o branco bem abaixo.
- **Polaridade:** na QRE-8D com pull-up o preto lê alto; na V1, o branco. O código de leitura inverte para a linha branca, e o simulador usa a mesma convenção.

A QRE-8D é mais estreita que a V1: 67 mm entre os sensores das pontas, contra 86 mm. No simulador, com a linha de 19 mm cobrindo dois sensores inteiros, o robô passa a balançar ~3,5 mm na reta (zona morta), e o nível mais alto de velocidade, com curvas de R100, fica no limite: variar os ganhos em ±3 % já o faz perder a linha. A V1 passava com folga nas mesmas condições. Na pista, a recomendação é subir a velocidade aos poucos.

## Leitura no firmware

A leitura é do módulo `barra.h/.cpp`, o mesmo do programa de bancada (`firmware/teste_barra/`), copiado sem mudança para o firmware de competição. Para cada sensor: troca o canal do mux, espera a acomodação (20 µs), descarta a primeira conversão (que limpa o *sample-and-hold* do ADC) e tira a média das amostras. A calibração registra o mínimo e o máximo de cada sensor com média móvel, é rejeitada se algum sensor tiver contraste menor que 150 (em contagens cruas) e fica gravada na memória não volátil (NVS). A saída é normalizada de 0 a 1000, com 1000 em cima da linha.

O tempo de leitura limitou o projeto: o ADC do ESP32-C3 é lento, e os 12 sensores da V1 com 4 amostras levavam 2053 µs no robô, mais que o ciclo de 2 ms. A leitura passou para 1 amostra por sensor.

O programa de bancada tem comandos para cada etapa: `m` confere quais canais do mux respondem, `c` calibra, `d` faz o diagnóstico (tensões e as linhas de seleção por 15 s cada, para medir com o multímetro) e `t` varre amostras, acomodação e descarte e recomenda a combinação mais rápida com ruído aceitável.

> **A completar:** resultados de `m`, `c`, `d` e `t` com a QRE-8D na placa (tabela em `docs/testes.md`) e uma foto da barra montada com o módulo e os pull-ups.

# Mecânica

## Referências

A placa base é de fenolite de 1,5 mm (contorno baseado no da placa El Barto), com os motores por cima dela e rodas de Ø22 mm: a face de cima fica a ~6,0 mm do chão. Todas as peças impressas partem dessa referência. Ângulos: 0° à direita, 90° à frente (lado da barra e da bateria). O robô não usa patins.

## Anel de fixação da EDF

O duto da EDF mede Ø34,0 mm, com uma boca alargada de Ø37,5 mm. A EDF entra **por baixo** da placa, por um furo de Ø38, e fica presa num anel impresso em PLA (~6,5 g), que é ao mesmo tempo aba de apoio e braçadeira:

- a aba (Ø44) apoia na face de cima da placa e é presa por 3 parafusos M3×8 (cabeça por baixo da placa, porca parlock em cima);
- um rebaixo de Ø38,6 por baixo recebe a boca da turbina, que assim fica com a entrada a ~2 mm do chão;
- a braçadeira tem uma fenda de 2 mm, fechada por um M3×12 com a porca presa num rebaixo sextavado. Os furos de Ø4 na placa deixam as abas andarem até ~0,8 mm quando a braçadeira fecha.

![Anel de fixação da EDF, furo de Ø34,4.](../imagens/anel_edf_qx30_furo34.4.jpg)

Foram geradas três variantes do furo (34,3; 34,4 e 34,5 mm), para escolher o aperto depois de imprimir e testar no duto; a de 34,4, a da figura, fica no meio. A montagem segue uma ordem: furar a placa pelo DXF, testar o anel no duto, apoiar o anel com as parlock soltas, encaixar a EDF por baixo, apertar o M3×12 e só então as parlock.

## Braços da barra

A barra fica à frente da placa, presa em dois braços impressos. O pé de cada braço vai num furo da frente da placa (M2,5) e tem um batente que encosta na borda da placa e impede o braço de girar; o furo do pé é oblongo, para ajuste. Os braços têm uma fileira de furos para a barra, numerados pela distância ao furo da placa, o que permite testar a barra mais perto ou mais longe do eixo.

- **V1:** versão de 12 cm (furos de 50 a 110 mm, a cada 10 mm) e versão longa (50 a 185 mm, a cada 5 mm).
- **QRE-8D (01/12):** a QRE-8D tem os furos a ~69,9 mm, e os braços da V1 a 89,25 mm. A versão nova mantém a extensão da de 12 cm: no furo marcado "n", a linha dos sensores fica onde ficavam os sensores do centro da V1 no mesmo furo. Tem furos oblongos (±0,75 mm), um rebaixo de 1 mm para os componentes da face de cima da QRE-8D e deixa 60,9 mm livres entre os braços para o conector. A QRE-8D fica pendurada por baixo, com os sensores a ~2,8 mm do chão (a Pololu indica 3 mm).

![Braços da QRE-8D com a barra no furo "10".](../imagens/bracos_qre8d.png)

Duas medidas da QRE-8D foram estimadas a partir do desenho da Pololu, sem legenda: a distância entre os furos (69,9 mm) e da linha dos furos à linha dos sensores (7,4 mm).

> **A completar:** medir essas duas distâncias com paquímetro, regerar os braços se preciso e registrar a impressão (material, tempo, ajuste).

## Ferragens

| Item | Qtde | Onde |
|---|---|---|
| M3 × 8 + porca parlock | 3 | abas do anel da EDF |
| M3 × 12 + porca | 1 | aperto da braçadeira do anel |
| M2,5 × 8 + porca | 2 | pé dos braços na placa (furos a 45,98 mm) |
| M2 × 8 + porca | 2 | barra nos braços |

## Modelagem por script

As peças não foram desenhadas num CAD interativo: cada uma é gerada por um script em Python (`mecanica/scripts/`) a partir das medidas de entrada no começo do arquivo, com as bibliotecas trimesh, Shapely e manifold3d. O script do anel também gera o DXF com os furos da placa (Ø38 da turbina e 3× Ø4), usado na furação e no PCB. Os STL do repositório saem desses scripts e são idênticos, byte a byte, aos enviados em 17/11. Mudar uma medida e regerar é mais rápido e menos sujeito a erro do que redesenhar.

> **A completar:** fixação dos motores e das rodas, da bateria e a passagem dos cabos; massa final e distribuição de peso.

# Sucção

A EDF é uma **QX-Motor de 30 mm**, de 6 pás, com motor QF1611 de 7000 KV, a versão feita para bateria 3S. Pela tabela do fabricante, com 11,1 V e acelerador a 100 %: 11,2 A, 124 W e 220 g de empuxo; o máximo é 20 A por 10 s, e o ESC recomendado é de 20 A. Com a bateria cheia, a corrente sobe para ~14 A.

O ESC recebe só sinal e GND da placa; a potência vem pelos pads ESC+ e ESC− ao lado do XT60, e o BEC do ESC fica sem ligação. A potência da EDF é um parâmetro do firmware (`vent`, de 0 a 255, que corresponde a pulsos de 1000 a 2000 µs) e pode subir junto com o nível de velocidade (`vpasso`). Nos primeiros testes na pista, em 28/11, a EDF girou com `vent` = 100 (~1390 µs) e a bateria nova.

O teste da EDF pelo console dura 15 s, tempo de virar o robô de cabeça para baixo e ver a sucção segurá-lo.

A bateria 3S casa com a EDF, mas aperta o TB6612: ele trabalha até 13,5 V e queima acima de 15 V, e picos ao conectar a bateria, na inversão dos motores e na freada do ESC podem passar disso. O C3 perto do VM segura boa parte dos picos.

> **A completar:** medida da força de sucção (por exemplo, robô de cabeça para baixo com carga), corrente da EDF em cada valor de `vent`, aquecimento do ESC e da bateria numa partida, e o modelo do ESC.

# Firmware

## Origem e organização

O firmware de competição (`firmware/principal/`) é o do Dreamcast passado para esta placa: o mesmo controle, o mesmo módulo de início e o mesmo console, com a leitura da barra validada na bancada. Os módulos:

| Arquivo | Função |
|---|---|
| `principal.ino` | estados do robô, botões e laço principal |
| `config.h` | pinos, barra, IR, motores, EDF e limiares (fixos na compilação) |
| `params.h` | ganhos, velocidades e EDF (ajustáveis pelo console, gravados na NVS) |
| `barra.h/.cpp` | leitura e calibração da barra |
| `linha.h/.cpp` | posição da linha a partir da leitura normalizada |
| `corrida.h/.cpp` | uma partida: largada, PD, reta × curva, parada |
| `ir.h/.cpp` | decodificadores NEC e RC5 e comandos do módulo de início |
| `hw.h/.cpp` | acesso ao hardware: barra, motores, EDF, IR, botões, bipe |
| `memoria.h/.cpp` | parâmetros e número da arena na NVS |
| `canal.h/.cpp`, `console.cpp` | console pela USB e pelo Bluetooth LE |

`linha`, `corrida` e `ir` são só contas, sem dependência do Arduino. Por isso compilam também no PC e rodam no simulador e no teste do IR.

## Laço de controle

O controle roda num **período fixo de 2 ms** (`PERIODO_US`), para a derivada não depender do tempo do laço. O Dreamcast rodava a 1 ms; aqui o limite é o tempo de leitura do ADC. A cada ciclo:

1. **Leitura:** os 8 sensores, normalizados e convertidos para 0..255.
2. **Posição da linha:** pelo grupo de sensores em cima da linha. Um grupo largo demais é uma faixa atravessada, ou seja, a linha de partida, e aí o erro anterior é mantido; mas só se o robô não estiver virando, porque numa curva fechada a barra fica quase paralela à linha e também vê uma faixa larga. Saltos da linha maiores do que ela pode andar num ciclo só são aceitos se durarem alguns ciclos. Se a linha some pela lateral, o erro vai ao extremo e o robô continua virando para aquele lado por até `perdido` ms.
3. **PD:** proporcional no erro e derivativo no erro filtrado (`kp`, `kd`, `fd`). O comando é somado a uma roda e subtraído da outra; se uma roda satura, o excesso sai das duas, para manter a diferença; a roda de dentro pode dar ré.
4. **Velocidade:** uma velocidade de curva (`vel`) e uma de reta (`vel + reta`), escolhidas pela curvatura estimada. Na entrada de curva (erro acima de `ecurva`), a velocidade volta para a de curva na hora, com uma freada extra curta; para acelerar de novo, o erro precisa ficar quieto por `treta` ms, e a aceleração segue uma rampa (`acel`).
5. **Saída:** PWM de 20 kHz nas entradas do TB6612 e pulso de 1000 a 2000 µs a 50 Hz para o ESC.

A partida acaba pelo comando de parada do módulo de início (com uma ré curta para frear), por um botão, pela linha perdida ou pelo tempo máximo (`tmax`, 180 s).

## Estados e interface

| Estado | Controle IR | Botão 1 | Botão 2 |
|---|---|---|---|
| Esperando (ao ligar) | partida recusada | calibrar (segurar: teste das rodas) | usar a calibração gravada (segurar: teste da EDF) |
| Calibrando | — | terminar | — |
| Pronto | partida: sai na hora; programar: grava a arena | sai em 1 s, só para teste | sobe um nível de velocidade |
| Correndo | parada: freia e volta para "pronto" | desliga | desliga |

Os avisos são bipes nos motores: 1 curto ao ligar, 2 curtos para calibração aceita, 1 longo grave para calibração rejeitada, 2 longos graves para "perdeu a linha", e assim por diante (tabela completa em `firmware/README.md`).

## Módulo de início

O receptor KY-022 entrega as bordas do sinal IR a uma interrupção, e dois decodificadores rodam juntos:

- **NEC**, do controle que vem com o KY-022: partida e parada nas teclas 0x45 e 0x46, endereço 0. Foi o aceito no TRIF em 2024 e 2025, com o controle na mão do participante;
- **RC5**, do módulo de início do startmodule.com: programar a arena (endereço 0x0B) e partida/parada (endereço 0x07, comando arena + 1 / arena), conferido contra o código oficial do módulo.

## Parâmetros, console e aplicativo

Os parâmetros de controle (ganhos, velocidades, EDF, freio, tempos, teclas do controle IR, volume do bipe) ficam numa estrutura gravada na NVS, com um número de versão: quando a estrutura ou os padrões mudam, o número muda e os valores antigos gravados deixam de valer. Os padrões atuais, ajustados para os primeiros testes na pista:

| Parâmetro | Padrão | Observação |
|---|---|---|
| `kp`, `kd` | 0,0733 / 0,4885 | os 0,06 / 0,40 da V1 convertidos para o passo da QRE-8D (mesmo PWM por mm) |
| `vel`, `reta` | 60 / 0 | 40 não vencia o atrito; sem velocidade de reta até acertar o PD |
| `passo` | 10 | PWM somado a cada nível (botão 2) |
| `vent`, `vpasso` | 100 / 0 | EDF no nível 0; o nível só muda as rodas |
| `ecurva` | 491 | erro de entrada de curva, ~4,7 mm |

O console aceita comandos de texto com o robô parado: ver e mudar parâmetros, gravar, ver os sensores ao vivo, conferir o mux, ler o resumo e o registro da última partida (os últimos 2,4 s em CSV) e testar rodas, EDF e IR. Ele funciona pela USB e pelo **Bluetooth LE**, pelo serviço UART da Nordic; pelo Bluetooth, os comandos só valem depois de uma senha.

O **aplicativo do celular** (`app/`) é uma página web instalável no Android que usa esse mesmo console pelo Web Bluetooth, sem nenhuma mudança no firmware: ajustes com botões de + e −, perfis de parâmetros guardados no celular, barra de sensores ao vivo, resumo e gráfico da última partida, testes e um terminal. Depois de instalada, abre sem internet. O número de sensores e a escala do erro vêm do próprio firmware, então o app acompanhou a troca da V1 pela QRE-8D sozinho.

> Capturas de 16/12/2026 do app dos três robôs, no modo simulado. O parágrafo acima descreve o app antigo, só do qx pelo celular. [Escolha no PC](../imagens/app/escolha-http-pc.png), [escolha no celular](../imagens/app/escolha-http-cel.png), [ajustes do Saturn](../imagens/app/saturn-ajustes-http-pc.png), [terminal](../imagens/app/saturn-terminal-http-pc.png), [ajustes do Dreamcast](../imagens/app/dreamcast-ajustes-http-pc.png), [sensores do qx](../imagens/app/qx-sensores-http-pc.png), [testes do qx no celular](../imagens/app/qx-testes-http-cel.png).

## Modos de teste

Para os primeiros testes na pista, em 28/11, dois modos foram ligados na compilação:

- `SEM_CALIBRACAO`: liga direto em "pronto", com a leitura crua em escala cheia, para ver o robô andar antes de acertar a calibração;
- `LARGADA_AUTO`: com a linha vista sem parar por 3 s, o robô larga sozinho; depois de uma partida, só arma de novo quando a linha some por 0,5 s (robô levantado). Foi a saída para o botão 1, que não estava funcionando no robô.

Os dois precisam voltar a 0 antes de competir.

## Simulação e testes no PC

O simulador (`firmware/testes/sim.cpp`), herdado do Dreamcast, roda o código real de `linha.cpp` e `corrida.cpp` num modelo do robô: barra com a geometria da QRE-8D, a mesma normalização do código de leitura, motores com atraso de primeira ordem. As pistas são um trecho de ensaio, um circuito de perseguidor inventado dentro do regulamento (7,4 m) e modelos das pistas do TRIF 2024 e 2025. Ele confere a lógica: lado do erro, roda que acelera, linha de partida, parada pelo comando do juiz, perda da linha. Não serve para escolher ganhos, porque o modelo dos motores é inventado.

Resultados que orientaram o projeto:

- com período de 2 ms ou 1 ms, todos os casos passam; com 3 ms, o robô perde a linha no nível mais alto. O período não deve passar de 2 ms;
- com a QRE-8D o robô balança ~3,5 mm na reta mesmo sem a linha de partida; o teste dela passou a comparar o desvio com e sem a faixa na mesma reta (até 2 mm a mais), em vez de um limite fixo de 3 mm;
- a QRE-8D, mais estreita, tem menos margem que a V1 no nível mais alto (ver o capítulo da barra).

O teste do IR (`firmware/testes/teste_ir.cpp`) passa quadros NEC e RC5 sintéticos pelos decodificadores. Os dois terminam com "tudo certo"; foram rodados de novo em 10/12, com a QRE-8D.

# Testes e resultados

## Bancada e primeira energização

O roteiro de primeira energização (`docs/testes.md`) foi feito para pegar os erros baratos antes dos caros: continuidade sem nada ligado, tensão da bateria, saída do Mini360 sem carga, só então os módulos, corrente parado, gravação, sensores, rodas no ar, ESC armando, EDF presa e controle IR.

> **A completar:** preencher a tabela de primeira energização com a placa nova.

## Robô e pista, antes do TRIF

| Data | Observação | Consequência |
|---|---|---|
| 18/11 | leitura de 12 sensores × 4 amostras: 2053 µs, mais que o ciclo de 2000 µs | 1 amostra por sensor |
| 18/11 | o teste das rodas com PWM 40 não movia os motores | teste com PWM 120; velocidade padrão subiu depois para 60 |
| 24 a 27/11 | barra V1: polaridade, mux danificado, mapa de canais | troca pela QRE-8D |
| 27/11 | o teste da EDF de 3 s era curto para virar o robô e ver a sucção | 15 s |
| 28/11 | primeiros testes na pista com a QRE-8D; a EDF girou em `vent` 100; o botão 1 não funcionava | padrões novos; modos de teste ligados |

## TRIF 2026

> **A completar:** como foram as partidas, voltas, tempos, adversários, colocação, o que o robô fez bem e mal, e em que momento a trilha do TB6612 abriu.

O que se sabe da placa: estourou a trilha do VBAT do TB6612 e o cobre do pad do ESC+ se desgastou. As duas coisas levaram às revisões de 01 a 03/12.

# Lições aprendidas

1. **O caminho da corrente alta tem de ser óbvio na placa.** O ESC precisa de pads próprios, grandes e colados à bateria; se o lugar natural para soldá-lo for uma trilha de sinal ou o capacitor do driver, é lá que ele vai acabar.
2. **Anel de cobre em fenolite é pouco.** Furo grande com anel fino não aguenta fio grosso; furo justo, mais cobre em volta e o fio preso mecanicamente.
3. **Folga pensada para o processo de fabricação.** Em placa caseira, 0,3 mm entre a bateria e o 3V3 é um curto esperando para acontecer. As regras de projeto (folga, largura mínima, distância do plano) devem ser as do processo real, e conferidas por script.
4. **Não supor a polaridade nem o mapa de um sensor: medir.** As duas barras tinham polaridades opostas, e o mapa de canais da V1 só ficou certo depois de consertar as linhas de seleção.
5. **Encapsulamento fino soldado à mão é risco.** O TSSOP-24 da V1 consumiu três dias; a troca por um módulo pronto foi feita em um.
6. **O tempo de leitura manda no ciclo.** O ADC do ESP32-C3 limitou o número de amostras e o período do controle.
7. **Esquemático e PCB andam juntos.** A conferência pad a pad pegou o `BAT`/`VBAT` em 17/11 e mostra hoje o que falta na versão com MOSFET.
8. **Cada mudança no robô precisa chegar ao código, ao simulador, ao app e à documentação.** A troca de barra mexeu em todos eles.

# Próximos passos

- Escolher a placa (procopio3 de 03/12 ou a com chave MOSFET), atualizar o esquemático da escolhida, reconstruir o plano, rodar o DRC, exportar Gerber e esquemático em PDF, fabricar e montar.
- Medir o TB6612 do TRIF antes de reaproveitá-lo e conferir o botão 1.
- Medir a QRE-8D e imprimir os braços definitivos.
- Fazer a primeira energização da placa nova e o teste da barra na bancada.
- Ajustar na pista: ganhos, freio, EDF, níveis de velocidade; desligar os modos de teste.
- Completar a lista de componentes (motores, ESC) e as lacunas marcadas neste relatório.

# Apêndice A — Repositório e como reproduzir

```
Perseguidor-qx/
├── app/             aplicativo do celular (Web Bluetooth)
├── docs/            BOM, roteiro de testes, imagens e este relatório
├── eletronica/
│   ├── easyeda/     projetos .epro (versões atuais e historico/)
│   ├── fabricacao/  Gerber
│   └── ferramentas/ netlist, conferência esquemático × PCB, folgas
├── firmware/
│   ├── principal/   firmware de competição
│   ├── teste_barra/ teste de bancada da barra
│   ├── testes/      simulador e teste do IR, no PC
│   └── legado/      testes da barra V1 numa ESP32-S3
└── mecanica/
    ├── scripts/     geradores do anel e dos braços
    └── stl/         peças para imprimir e DXF da placa
```

Simulador e teste do IR, no PC:

```bash
cd firmware/testes
g++ -O2 -std=c++11 -I../principal -o sim \
    sim.cpp ../principal/linha.cpp ../principal/corrida.cpp && ./sim
g++ -O2 -std=c++11 -I../principal -o teste_ir \
    teste_ir.cpp ../principal/ir.cpp && ./teste_ir
```

Conferência do esquemático com o PCB:

```bash
unzip -d pasta eletronica/easyeda/ProPrj_procopio3_2026-12-03.epro
python3 -I eletronica/ferramentas/confere_pcb.py pasta
```

Peças impressas (precisa de numpy, shapely, trimesh, manifold3d, matplotlib e ezdxf):

```bash
python3 mecanica/scripts/gerar_anel.py
python3 mecanica/scripts/gerar_bracos.py
```

Firmware: Arduino IDE com o pacote esp32 da Espressif 3.x, placa "ESP32C3 Dev Module", "USB CDC On Boot: Enabled", SW1 e SW2 desligadas para gravar.

# Apêndice B — Lista de componentes

Resumo da lista em `docs/BOM.md` (provisória: faltam motores e ESC).

| Item | Qtde | Observação |
|---|---|---|
| ESP32-C3 SuperMini | 1 | U1 |
| módulo TB6612FNG | 1 | U2 |
| módulo Mini360 (MP2307) | 1 | U3, ajustado para 3,30 V |
| conector XT60 macho de placa | 1 | U4 |
| barras de pinos 1×8 e 2× 1×3 | 3 | barra, KY-022, ESC |
| botão 6×6 mm | 1 | botão 1 |
| chave deslizante SS12D00G3 | 2 | SW1, SW2 |
| resistor 10 kΩ | 2 (+2) | R3, R4 (+ R5, R6 com MOSFET) |
| capacitores 100 nF e 470 µF / 25 V | 1 + 1 | C2, C3 |
| MOSFET IRLB3034PBF | (1) | Q1, só na versão com MOSFET |
| QRE-8D (RoboCore) | 1 | barra de sensores |
| módulo CD74HC4067 | 1 | mux da barra |
| resistor 22 kΩ (ou rede SIP) | 8 | pull-ups da QRE-8D |
| receptor IR KY-022 com controle | 1 | módulo de início |
| EDF QX-Motor 30 mm, QF1611 7000 KV | 1 | sucção |
| ESC de 20 A ou mais | 1 | a definir |
| motores com redução e rodas de Ø22 mm | 2 | a definir |
| bateria LiPo 3S com XT60 | 1 | — |
| peças impressas em PLA | — | anel da EDF, par de braços |
| parafusos M3, M2,5, M2 e porcas | — | ver "Ferragens" |
