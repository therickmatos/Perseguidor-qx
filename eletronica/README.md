# Eletrônica — placa Galiléia3

Placa base do Perseguidor-qx, desenhada no EasyEDA Pro (projeto `Galiléia3`). Fenolite de 1,5 mm, componentes PTH e módulos prontos.

| Pasta | Conteúdo |
|---|---|
| [`easyeda/`](easyeda/README.md) | projeto `.epro` (fonte editável): `ProPrj_procopio3_2026-12-03_preenchido.epro`, a placa Scooby (Galiléia3 com a potência redesenhada) com folgas para transferência térmica: plano de GND a 1,0 mm das trilhas e 0,5 mm do contorno, trilhas de 0,8 mm no mínimo, ≥ 0,75 mm entre redes e as ilhas do plano trocadas por preenchimentos |
| [`fabricacao/`](fabricacao/README.md) | Gerber `.zip` para fabricar ou corroer. **Ainda vazia** |
| [`ferramentas/`](ferramentas/) | scripts que leem o `.epro`: netlist, conferência esquemático × PCB, folgas para placa caseira e as alterações feitas por script |
| `esquematico.pdf` | **falta**: exportar do EasyEDA depois de abrir o `.epro` corrigido |

## Módulos e componentes
| Ref. | Peça | Função |
|---|---|---|
| U1 | ESP32-C3 SuperMini | microcontrolador (USB-C nativa para gravar e para o console) |
| U2 | módulo TB6612FNG | driver dos dois motores |
| U3 | Mini360 (MP2307) | 3,3 V a partir da bateria, depois da SW1 |
| U4 | XT60PB-M | bateria |
| U5 | barra de pinos 1×8 | cabo da barra de sensores V1 (12× QRE1113 + 74HC4067) |
| U6 | barra de pinos 1×3 | receptor IR KY-022 (módulo de início) |
| U7 | barra de pinos 1×3 | sinal do ESC da EDF |
| U8 | botão 6×6 (TSWDIP) | botão 1 do firmware |
| SW1 | SS12D00G3 | liga a lógica: VBAT → VSW (entrada do Mini360) |
| SW2 | SS12D00G3 | liga o sinal do ESC: GPIO8 → ESC_SIG |
| R3 | 10 kΩ 1206 | pull-up do GPIO2 (pino de strapping, usado como S2 do mux) |
| R4 | 10 kΩ 1206 | pull-down do ESC_SIG (ESC sem sinal flutuando) |
| C2 | 100 nF | desacoplamento do 3V3 |
| C3 | 470 µF / 25 V (10 × 12,5) | reservatório do VBAT, perto do VM do TB6612. Desde 01/12 o **+ fica embaixo** (lado da SW1) |
| ESC+ / ESC− | pads livres de Ø5,5 mm (furo 2,2) | fios de potência do ESC, colados ao XT60 (ver "Potência" e "Pads do ESC") |

## Mapa de pinos do ESP32-C3 SuperMini
Conferido na netlist do `.epro` (`ferramentas/netlist_epro.py`). É o mesmo do `firmware/principal/config.h`.

| GPIO | Rede | Vai para | Observação |
|---|---|---|---|
| 0 | S0 | barra, pino 8 | seleção do mux |
| 1 | S1 | barra, pino 7 | seleção do mux |
| 2 | S2 | barra, pino 6 | strapping; pull-up de 10 kΩ (R3) |
| 3 | S3 | barra, pino 5 | seleção do mux |
| 4 | SIG | barra, pino 4 | saída do mux, ADC1_CH4 |
| 5 | BIN1 | TB6612 BI1 | motor direito |
| 6 | START | KY-022, sinal | módulo de início (IR) |
| 7 | BIN2 | TB6612 BI2 | motor direito |
| 8 | ESC_SW | SW2 → ESC_SIG → ESC | strapping e LED azul da SuperMini; R4 puxa o ESC_SIG para o GND |
| 9 | — | — | botão BOOT da SuperMini (botão 2 do firmware) |
| 10 | AIN1 | TB6612 AI1 | motor esquerdo |
| 20 | AIN2 | TB6612 AI2 | motor esquerdo (é o RX da UART0, livre com o console na USB) |
| 21 | BTN | U8 (botão) → GND | botão 1 do firmware (é o TX da UART0: não segurar o botão ao ligar) |
| 3V3 | 3V3 | Mini360 OUT+ | alimentação da lógica (ver "Mini360") |
| 5V | NC_5V | — | sem ligação |

TB6612: PWMA, PWMB, STBY e VCC no 3V3; VM no VBAT. Por isso o PWM vai nas entradas IN1/IN2 (modo anda/freia, ver `firmware/README.md`).
Saídas: AO1/AO2 = `M_ESQ_A`/`M_ESQ_B` (motor esquerdo), BO1/BO2 = `M_DIR_A`/`M_DIR_B` (motor direito).

## Redes
| Rede | Pinos |
|---|---|
| VBAT | XT60 pino 1, pad ESC+, SW1 comum, C3 +, TB6612 VM |
| VSW | SW1 pino 1, Mini360 IN+ |
| 3V3 | Mini360 OUT+, ESP 3V3, TB6612 VCC/STBY/PWMA/PWMB, R3, C2, barra pino 1, KY-022 pino 2 |
| GND | XT60 pino 2, pad ESC−, Mini360 IN−/OUT−, ESP GND, TB6612 GND (pinos 3 e 9), C2, C3, R4, barra pino 2, KY-022 pino 3, ESC pino 3, botão |
| ESC_SW | ESP GPIO8, SW2 comum |
| ESC_SIG | SW2 pino 1, R4, ESC pino 1 |
| START | ESP GPIO6, KY-022 pino 1 |
| BTN | ESP GPIO21, botão pino 1 |
| S0..S3, SIG | ESP GPIO0..4, barra pinos 8..4 |
| AIN1, AIN2, BIN1, BIN2 | ESP GPIO10, 20, 5, 7 → TB6612 |
| M_ESQ_A/B, M_DIR_A/B | saídas do TB6612 (os fios dos motores) |
| sem ligação | ESP 5V (`NC_5V`), BEC do ESC (`NC_ESC_BEC`), SW1 pino 3, SW2 pino 3, pinos 2 e 3 do botão, barra pino 3 (`P6`), ESP GPIO9, TB6612 pino 8 (GND) |

Conector da barra (U5): 1 = 3V3, 2 = GND, 3 = `P6` (sem ligação), 4 = SIG, 5 = S3, 6 = S2, 7 = S1, 8 = S0.

## Chaves e cuidados
- **SW1** liga só a lógica (Mini360 → 3V3). O VM do TB6612 e o C3 ficam no VBAT, antes da chave: com a bateria ligada eles estão sempre energizados. Com a SW1 desligada o 3V3 cai, as entradas do TB6612 vão a 0 (pull-down interno) e os motores param. Para guardar o robô, tirar a bateria.
- **SW2** liga o sinal do ESC. Desligada, o R4 segura o ESC_SIG em 0 e a EDF não arma. O BEC do ESC fica sem ligação.
- **Os fios de potência do ESC vão só nos pads ESC+ e ESC−**, ao lado do XT60. Nunca no C3, na SW1 ou no TB: essas trilhas não aguentam a corrente da EDF (ver "Potência").
- **Gravar e usar o console pela USB: SW1 e SW2 desligadas.**
  - SW1: com ela ligada, o 3V3 viria do Mini360 e do regulador da SuperMini (pela USB) ao mesmo tempo. Desligada, a USB alimenta a lógica sozinha; com a bateria conectada os motores e o ESC continuam funcionando, o que serve para testar na bancada pelo console.
  - SW2: o GPIO8 é pino de strapping e o modo de gravação precisa dele em 1. Com a SW2 ligada, o R4 (10 kΩ) puxa o GPIO8 para 0. Depois de gravar, a SW2 pode ser ligada para testar a EDF pelo console (`edf`).
- Não segurar o botão da placa (GPIO21) ao ligar: no boot a ROM escreve no TX da UART0, que é esse pino.

## Potência (revisão de 01/12/2026, depois do TRIF)
No TRIF 2026, na placa montada:
- **estourou a trilha do VBAT que alimenta o VM do TB6612**. No `.epro` de 01/12 ela ia do XT60 ao C3 e ao TB com 1,5 mm, passando por cima do Mini360 (~33 mm até o C3);
- **faltou cobre para soldar o + do ESC**: o pad tinha anel de 1,0 mm em volta de um furo de 3,5. O cobre entre ele e o XT60 se desgastou logo.

Os motores, pelo TB6612 (até ~3,2 A de pico por canal), não estouram uma trilha de 1,5 mm (~4 A contínuos com 20 °C de aquecimento). Para ela abrir, passou por ali uma corrente bem maior: a da EDF, se o + do ESC acabou soldado nessa trilha ou no C3 (com o ESC no C3 são ~11 mΩ: ~2,4 W a 15 A e ~10 W a 30 A, o limite do ESC), ou um curto no TB6612 ou nos motores. **Antes de reaproveitar o TB6612 do TRIF, medir a resistência entre VM e GND no módulo** e ver se ele ainda aciona os dois motores. O retorno também dependia só do plano de GND.

O `easyeda/ProPrj_Galileia3_2026-12-01_potencia.epro` (gerado por `ferramentas/potencia_galileia3.py`) muda só a potência:

| Caminho | Antes | Depois |
|---|---|---|
| XT60 ↔ ESC+ e XT60 ↔ ESC− (corrente da EDF, até 30 A) | toco de 5 mm no +; o − só pelo plano | pads ESC+/ESC− de Ø5,5 mm colados ao XT60, cada um ligado por cobre de **5,5 mm × ~7 mm** (~0,6 mΩ: 0,24 W a 20 A) |
| XT60 → C3 → VM do TB6612 | 1,5 mm, por cima do Mini360 | **2,5 mm**, por baixo do Mini360 (~6 A pela IPC-2221 com 20 °C de aquecimento; o TB pede até ~3 A) |
| VBAT → SW1 (só a lógica) | 1,5 mm, a 0,48 mm do pino do VSW | 1,2 mm, a 1,1 mm dos pinos vizinhos |
| GND do TB (pino 9) → XT60 | só pelo plano | trilha de **2,5 mm** até o ESC−/XT60 |
| GND do C3 e do Mini360 → XT60 | plano (C3 isolado atrás do VBAT) e 1,3 mm | 1,5 mm (C3 → Mini360) e 2,0 mm (Mini360 → XT60) |
| Plano de GND | tirado do arquivo | face inferior inteira, folga de **0,6 mm** (regra `Plano_GND_caseiro`) |

- **Folga:** toda trilha nova de potência fica a ≥ 0,9 mm de outra rede. O vão entre os pinos do XT60 (1,7 mm) é do conector. As folgas menores da placa (0,47–0,6 mm) são de trilhas de sinal perto do U5 e da SuperMini, que não mudaram.
- **Jumpers:** nenhum novo. Os dois que já existiam são de 3V3 (corrente baixa). O de perto da SuperMini saiu depois, no `_1jumper.epro` (ver "Um jumper só").
- **C3 girou 180° e foi 1,5 mm para a esquerda:** o + agora fica embaixo. Assim o GND dele fica do lado do XT60 e do Mini360, sem o VBAT no meio.
- **3V3 do Mini360:** sai do OUT+ para cima e vai pela borda de cima até a diagonal do 3V3 que desce do conector da barra. Antes descia ao lado do C3 e fechava a passagem do GND.
- **Esquemático:** o fio do pino 1 do XT60 ainda se chamava `BAT`; agora é `VBAT`, como no PCB (`confere_pcb.py`: 70 pads, 0 diferenças).
- Conferido com `ferramentas/folgas_pcb.py`. Com o plano simulado (folga de 0,6 mm), todo o GND fica ligado. Os pinos de GND do TB (3) e do Mini360 (IN−) ficam numa ilha do plano ligada só por filetes. Os dois já se ligam por dentro do módulo, ao pino 9 e ao OUT−, que têm trilha.

![Antes e depois da área de potência](../docs/imagens/galileia3_potencia_antes_depois.png)

Na corrosão e na montagem:
- **Estanhar bem** as ilhas do ESC e a trilha de 2,5 mm: a solda praticamente dobra a seção de cobre de 35 µm.
- Furo dos pads do ESC e do XT60 sem folga a mais: o anel do XT60 é de 0,5 mm (a ilha de cobre em volta compensa, mas a broca maior come o anel).
- Fios do ESC de 14 AWG (ou 16 AWG), curtos, soldados por baixo nos pads ESC+/ESC−.

### Pads do ESC (`_esc.epro`)
`easyeda/ProPrj_Galileia3_2026-12-01_esc.epro` é o `_potencia.epro` com mais cobre nos pads do ESC (gerado por `ferramentas/pads_esc_galileia3.py`; o resto da placa é igual):

| | `_potencia` | `_esc` |
|---|---|---|
| furo do ESC+ e do ESC− | 3,5 mm (anel de 1,0 mm) | **2,2 mm** (anel de 1,65 mm): fio de 16 ou 14 AWG justo no furo |
| cobre do ESC+ | pad de Ø5,5 + ligação de 5,5 mm até o XT60 | o mesmo + **2,54 mm de cobre de 5,5 mm à esquerda do pad**, para a solda espalhar e o fio deitar |
| ESC− → GND do TB (e613) | 2,5 mm | **4,5 mm** no primeiro trecho |

- Folgas e plano de GND iguais aos do `_potencia` (`folgas_pcb.py`). O cobre novo do ESC+ fica a 0,98 mm do pad do jumper do 3V3 (e250) e a 0,90 mm da trilha do 3V3 de cima (e620). `confere_pcb.py`: 70 pads, 0 diferenças.
- Se os fios do ESC forem de 12 AWG, abrir o furo para 2,5 mm na hora de furar.
- **Prender os fios do ESC na placa** (abraçadeira ou cola quente, perto dos pads): no fenolite o cobre descola fácil, e um fio grosso balançando arranca a ilha. É o que desgastou o cobre do + no TRIF.

![Pads do ESC antes e depois](../docs/imagens/galileia3_pads_esc_antes_depois.png)

### Um jumper só (`_1jumper.epro`, 03/12/2026)
`easyeda/ProPrj_Galileia3_2026-12-01_1jumper.epro` é o `_esc.epro` sem o jumper do 3V3 que ficava perto da SuperMini e do KY-022 (pads e262/e263). Foi gerado por `ferramentas/sem_jumper2_galileia3.py`, e a potência e os pads do ESC ficam iguais. **Continua o jumper do 3V3 perto do ESC** (pads e250/e251).

O jumper saiu porque o 3V3 da barra cruzava ali a trilha de GND que vai da barra até a SuperMini e o KY-022. Não dava para tirar só mudando aquela trilha: o GND da SuperMini, do KY-022 e do C2 fica dentro de um "U" de 3V3 (KY-022 → por baixo da SuperMini → U1.14 → R3 → C2), aberto para cima, e o 3V3 da barra chegava por cima.

| | `_esc` | `_1jumper` |
|---|---|---|
| 3V3 da SuperMini, do KY-022, do C2 e do R3 | vem da barra (U5.1) pela borda de cima e passa pelo jumper e262/e263 | vem do lado do TB6612: trilha nova de 0,8 mm que sai do 3V3 do U2.10, passa entre as trilhas da barra e as do TB e chega embaixo do U1.14 |
| 3V3 da barra | do Mini360 pela borda de cima | igual |
| GND da barra até a SuperMini e o KY-022 | trilha e282 por baixo do jumper | a mesma trilha, e o plano em volta dela fica mais largo (saiu o 3V3 que corria ao lado) |
| trechos horizontais das trilhas do TB (BIN1, BIN2, AIN1, AIN2) | — | 1,14 mm mais para baixo; a AIN2 fica a 1,91 mm do furo da turbina (antes 3,05) |
| trechos horizontais das trilhas da barra (S0..S3, SIG) e do GND e282 | — | 0,64 mm mais para cima |

- **O jumper que ficou agora alimenta também a SuperMini, o KY-022 e o C2.** Antes ele levava só o 3V3 do TB6612. Se ele estiver solto ou mal soldado, a barra continua acesa e o resto da lógica fica sem 3V3. Na primeira energização, medir 3,3 V no U1.14 (SuperMini) e no U2.10 (TB), não só na barra.
- O 3V3 chega à SuperMini por ~15 cm de trilha e o jumper (antes ~12 cm): ~84 mΩ em vez de ~67 mΩ. A diferença dá ~6 mV com o ESP32-C3 puxando 350 mA. A recomendação do capacitor de 10 µF (em "Avaliado e deixado de fora") continua a mesma.
- Conferido com `folgas_pcb.py`. A trilha nova fica a ≥ 0,83 mm das outras redes. Nenhuma folga ficou menor que no `_esc`, e a de 0,67 mm entre S0 e BIN1 subiu para 0,83. Com o plano simulado, todo o GND fica ligado, como antes. Some o aviso de cobre a 0,51 mm da borda (era o pad e263). `confere_pcb.py`: 70 pads, 0 diferenças.
- O pedaço de plano entre as trilhas da barra e as do TB, perto da SuperMini, continua sem ligação ao GND, como já era (o EasyEDA pode removê-lo ao reconstruir o plano, se a opção de tirar ilhas estiver ligada).

![Jumper perto da SuperMini: antes e depois](../docs/imagens/galileia3_jumper2_antes_depois.png)

### Scooby: folgas para transferência térmica (`_plano1mm.epro`, 03/12/2026)
`easyeda/ProPrj_Scooby_2026-12-03.epro` é o `_1jumper` editado no EasyEDA: VBAT com 5 mm, pads do ESC mais perto do XT60, C3, SW1 e Mini360 mudados de lugar. O resto da placa é igual. `easyeda/ProPrj_Scooby_2026-12-03_plano1mm.epro` é ele com as folgas ajustadas para fazer a placa por transferência térmica de toner. Foi gerado por `ferramentas/plano_1mm_scooby.py`.

Na Scooby como veio, a VBAT de 5 mm ficava a **0,29 mm** do SW1.1 (VSW) e a **0,48 mm** do U2.2 (3V3 do TB6612). Uma ponte de toner nesse ponto liga a bateria direto no 3V3 e queima a SuperMini, a barra e o KY-022.

| | Scooby | `_plano1mm` |
|---|---|---|
| plano de GND (regras `Plano_GND_caseiro` e Copper Region) | folga de 0,6 mm (e 0,254 mm na Copper Region) | folga de **1,0 mm**, com três trilhas de GND novas (e901 a e910) onde o plano ficaria fino: R4.2/U7.3 (SW2), U8.4 (START) e o canto esquerdo |
| VBAT do C3 até o TB6612 e a SW1 | 5 mm | 3,5 mm: o SW1.1 vai de 0,29 para 0,98 mm do VBAT, e o U2.2 de 0,48 para 0,93 mm (as duas agora são o vão entre pinos vizinhos) |
| VBAT do XT60 até o C3, cobre do XT60 aos pads do ESC | 5 mm / 6 mm | igual |
| VSW (SW1 → Mini360) | 1,5 mm | 1,0 mm; o trecho da direita foi 0,25 mm para fora (0,56 → 1,06 mm do U3.3) |
| GND de 5 mm até o U2.9 | chegava a 0,62 mm do U2.10 (3V3) | termina 0,5 mm antes e continua sobre o pad; o U2.10 fica a 0,84 mm do GND, o vão até o U2.9 |
| GND e 3V3 em cima da barra (U5) | 0,47 mm entre eles | reespaçados entre os pads do U5 e a borda (0,75 mm); o GND passa a 1,08 mm do pad do jumper e129 (era 0,54) |
| sinais da barra e do TB (S0..S3, SIG, AIN1/2, BIN1/2) | 0,85 mm, 0,55–0,68 mm entre si | 0,8 mm. As 11 trilhas que correm paralelas em cima do furo da turbina (AIN2 até o GND da barra) ficam com passo igual, e as quinas andam sobre as diagonais (a forma não muda): 0,75–0,85 mm entre si. A AIN2 fica a 1,68 mm do furo da turbina (era 1,91) |
| largura das trilhas | 0,8–0,85 mm nos sinais e no 3V3/GND finos | **nenhuma abaixo de 0,8 mm**; onde cabe com ≥ 0,8 mm das outras redes, 1,0 mm (53 trechos alargados, a maioria perto dos pads) |

A menor folga entre redes diferentes ficou **0,75 mm** (antes 0,29 mm), só entre trilhas de sinal paralelas e no GND/3V3 em cima da barra. Nenhum cobre fica a menos de 0,6 mm da borda. Com o plano simulado em 1,0 mm, todo o GND fica ligado com filete de pelo menos 0,8 mm. Os pinos de GND do TB (3) e do Mini360 (IN−) ficam fora do plano, como antes, e se ligam por dentro do módulo. `confere_pcb.py`: 70 pads, 0 diferenças.

**As larguras aguentam a corrente** (IPC-2221, cobre de 35 µm, aquecimento de 20 °C):

| Trecho | Largura | Corrente | Aguenta |
|---|---|---|---|
| XT60 → pads do ESC (+ e −) | 6 mm, ~2,4 mm de comprimento entre os pads | EDF: 15–30 A | curto e entre dois pads grandes: ~0,2 mΩ, ~0,2 W a 30 A |
| VBAT XT60 → C3 / GND XT60 → U2.9 | 5 mm | TB6612 + Mini360: ~2,7 A médios, 6,4 A de pico | ~10 A |
| VBAT C3 → TB6612 e SW1 | 3,5 mm | o mesmo | ~8 A |
| GND XT60 → Mini360 e C3 | 1,5 mm | < 0,5 A | ~4,4 A |
| VSW (SW1 → Mini360) | 1,0 mm | ~0,3 A | ~3,2 A |
| motores (TB6612 → conectores) | 1,0 mm | 1,2 A médios, 3,2 A de pico por canal | ~3,2 A |
| 3V3 | 0,8–1,0 mm | < 0,5 A | 2,8–3,2 A |
| sinais | 0,8–1,0 mm | mA | — |

- A EDF continua indo da bateria ao ESC só pelo cobre entre o XT60 e os pads do ESC. **O ESC não pode ser soldado no C3 nem na trilha de VBAT do TB** (foi a causa provável da trilha queimada no TRIF). Estanhar esse cobre entre os pads ajuda.
- As trilhas dos motores do lado esquerdo têm ~12 cm. São ~57 mΩ por trilha, ~0,14 V de queda no motor com 1,2 A. Não precisa alargar.
- Trilha de 0,8 mm e folga de 0,75 mm saem bem na transferência térmica. Depois de corroer, conferir com lupa (ou multímetro) os vãos entre os sinais paralelos em cima do furo da turbina, que são os menores.
- **Bateria 3S (até 12,6 V):** as trilhas e as folgas não sentem a tensão; o ponto fraco é o TB6612 (funciona até 13,5 V no VM e queima acima de 15 V). Picos ao ligar a bateria, na inversão dos motores (bipe, ré curta) e na freada do ESC podem passar disso. O TB6612 queimado costuma ficar em curto, e aí a bateria abre qualquer trilha que caiba na placa (a de 3,5 mm abre com ~35 A em 1 s). O C3 (470 µF / 25 V) perto do VM segura boa parte dos picos. Proteção de verdade: fusível rápido de 5 A em série com o VM do TB (ainda não está na placa). Conferir também se o ESC e a EDF são para 3S e se os motores são de 12 V.
- **A folga do plano está em dois lugares, e os dois estão em 1,0 mm:** na regra de espaçamento `Plano_GND_caseiro` (painel do plano → Rule Setting → Custom Spacing, engrenagem ao lado) e na regra **Copper Region** (Network Spacing e Distance To Border, que aparecem em cinza no painel do plano). Na Scooby como veio, a Copper Region estava com 0,254 mm nas duas, e era isso que o painel mostrava. Para mudar a folga, trocar nas duas e reconstruir o plano (Shift+B).
- Depois de reconstruir, olhar os pads de GND. Se estiverem ligados ao plano por raios finos (alívio térmico), trocar a ligação dos pads para direta na regra Copper Region ou engrossar os raios para ≥ 0,5 mm: raios de 0,25 mm costumam sumir na corrosão.

![Potência da Scooby: antes e depois](../docs/imagens/scooby_potencia_antes_depois.png)

![Scooby: face inferior com o plano de 1,0 mm](../docs/imagens/scooby_plano1mm_face_inferior.png)

### procopio3: ilhas do plano viram preenchimentos (`_preenchido.epro`, 03/12/2026)
`easyeda/ProPrj_procopio3_2026-12-03.epro` é o `_plano1mm` editado no EasyEDA: o plano chega a 0,5 mm do contorno (linha Board Outline da regra `Plano_GND_caseiro`), o Keep Island está ligado e o canto de cima da trilha de GND da esquerda foi chanfrado. `easyeda/ProPrj_procopio3_2026-12-03_preenchido.epro` é ele com as ilhas trocadas por preenchimentos. Foi gerado por `ferramentas/ilhas_procopio3.py`.

Com o Keep Island, o plano preenche as áreas cercadas por trilhas, mas cada área vira uma ilha sem ligação com o GND. O DRC acusava 17 "free copper region": 14,5 cm², um terço do plano. A maior é o anel em volta da turbina (11,5 cm²). Além disso, o U2.3 e o U3.3 ficavam cada um num pedaço de plano separado, e o DRC acusava 3 pads de GND desligados.

| | procopio3 | `_preenchido` |
|---|---|---|
| ilhas do plano | 17 ilhas do plano, sem ligação com o GND | 11 preenchimentos (Fill Region) sem rede, com a forma das ilhas (14,2 cm²). Saíram as partes mais finas que 0,8 mm e os pedaços menores que 1 mm² |
| U2.3 (GND do TB6612) e U3.3 (IN− do Mini360) | cada um num pedaço de plano separado | trilha de GND na face de cima, do U2.3 até o U2.9 e do U3.3 até o U3.1. Os módulos já ligam esses pinos por dentro, então **não se solda fio nenhum**: a trilha só mostra ao DRC uma ligação que já existe |

- No EasyEDA, o plano tem de ficar com **Keep Island = No**. Agora quem ocupa as áreas das ilhas são os preenchimentos. Com o Keep Island ligado, as lascas que saíram voltam como ilhas e o DRC volta a acusar.
- Os preenchimentos ficam a ≥ 1,1 mm de qualquer cobre, a 0,6 mm da linha do contorno e a 1,1 mm dos furos. Eles não acompanham mudanças na placa: se uma trilha mudar de lugar perto de um deles, o DRC acusa, e o preenchimento tem de ser redesenhado ou apagado.
- Preenchimento sem rede é cobre solto, como eram as ilhas: não faz nada no circuito, só deixa menos cobre para corroer.
- O erro de netlist ("PCB and schematic netlist does not match") continua sem explicação. O `confere_pcb.py` acha os mesmos 14 componentes e as mesmas redes nos 70 pads, e a única diferença do esquemático para a Scooby é o quadro A4. Antes de aplicar o "Import Changes", ver a lista do que o EasyEDA quer mudar.

![procopio3 com preenchimentos](../docs/imagens/procopio3_preenchimentos.png)

### Avaliado e deixado de fora (01/12/2026)
- **Capacitor de 10–22 µF no 3V3, perto da SuperMini:** não é necessário de saída. A SuperMini já tem capacitores no 3V3 (o regulador dela precisa de um na saída; o fabricante não publica o esquemático, então os valores não são conhecidos), o Mini360 tem os dele e o C2 (100 nF) fica perto da barra. A Espressif recomenda ≥ 10 µF na entrada de alimentação do ESP32-C3, e aqui o 3V3 chega por ~15 cm de trilha e um jumper. **Se aparecer reset por brownout** no console (`Brownout detector was triggered`) ou o Bluetooth cair quando os motores ou a EDF partem: soldar um capacitor cerâmico de 10 µF (X5R/X7R, ≥ 6,3 V, 0805 ou 1206) no lado do cobre, entre os pinos 3V3 e GND da SuperMini (U1.14 e U1.15, um ao lado do outro). Não precisa mudar a placa.
- **Fusível PTC (ex.: MF-R400, 4 A) no VBAT do TB e da SW1:** não é necessário. A causa provável da trilha queimada (corrente da EDF passando por ela) saiu com os pads do ESC colados ao XT60, e a trilha de 2,5 mm aguenta ~6 A contínuos, mais do que o TB6612 entrega (1,2 A médios e 3,2 A de pico por canal). O PTC só protegeria contra um curto no TB ou nos motores, e devagar: o MF-R400 segura 4 A, só garante abrir a partir de 8 A e, mesmo com 20 A, leva alguns segundos. Ainda ocuparia espaço perto do XT60 e, se abrisse numa corrida, pararia o robô por alguns segundos. Se a ideia for proteger a bateria contra curto, o lugar é um fusível no fio da bateria, que cobre também o ESC.
- **KY-022 girado 180° (receptor virado para a SuperMini):** ficou como está. Com o conector girado, o START e o 3V3 trocam de lado e as trilhas se cruzam. Sem jumper novo, todo caminho deixava o GND da SuperMini (U1.15) ou o do KY-022 dependendo de uma ilha do plano. Se o receptor precisar olhar para a SuperMini, ligar o KY-022 por um cabo de 3 vias e prender o módulo virado.

## Mini360
O MP2307 aceita 4,75–23 V na entrada e regula de 1 a 17 V na saída. **A saída tem de estar em 3,3 V antes de encostar no 3V3 da placa:** o módulo costuma vir regulado em outro valor, e mais de 3,6 V queima a SuperMini, a barra e o KY-022.
1. Antes de soldar o Mini360 (ou com o ESP, a barra e o KY-022 fora da placa), ligar a bateria na entrada (IN+/IN−).
2. Girar o trimpot devagar, medindo, até a saída marcar **3,30 V** no multímetro.
3. Soldar, ligar a SW1 sem a SuperMini e medir de novo no pino 3V3 antes de colocar os módulos.
4. Anotar a tensão em [`docs/testes.md`](../docs/testes.md).

## Correções no esquemático (17/11/2026)
Feitas por `ferramentas/netports_para_rotulos.py` no `.epro` de 17/11 (`ProPrj_Galil_ia3_2026-11-17.epro`), entregue fora do repositório como `ProPrj_Galileia3_2026-11-17_rotulos.epro`:
- os 66 netports (as setas grandes) viraram fios curtos com o rótulo de rede em cima, como o da bateria. Cada lado de componente tem o fio do comprimento do maior nome dele;
- o rótulo do pino 1 do XT60 era `BAT`, e o resto do circuito usa `VBAT`: no esquemático, a bateria não ligava em nada. No PCB o pad já estava em `VBAT`. Agora o esquemático também diz `VBAT`;
- nenhuma outra ligação mudou. A netlist nova bate com os 70 pads do PCB (`ferramentas/confere_pcb.py`).

Fica para o Erick decidir:
- o pino 8 (GND) do módulo TB6612 está sem ligação no esquemático e no PCB. O módulo liga os GND por dentro, então funciona; ligar ao GND só reforça o retorno da corrente dos motores;
- trocar os rótulos `NC_*` por marcadores de "sem ligação" do EasyEDA (hoje cada pino livre tem uma rede própria com um pino só).

## Ferramentas
Os scripts leem o `.epro` extraído (é um zip): `unzip -d pasta projeto.epro`.

```bash
python3 -I eletronica/ferramentas/netlist_epro.py pasta pasta/SHEET/*/1.esch
```

```bash
python3 -I eletronica/ferramentas/confere_pcb.py pasta
```

```bash
python3 -I eletronica/ferramentas/netports_para_rotulos.py pasta
```

O último altera o `.esch` dentro da pasta; depois é só zipar de novo com a mesma estrutura.

Folgas para placa caseira, redes partidas e plano de GND simulado (precisa de `pip install shapely matplotlib`):

```bash
python3 -I eletronica/ferramentas/folgas_pcb.py pasta --min 0.8 --png placa.png
```

`potencia_galileia3.py` é o que gerou o `_potencia.epro` a partir do `ProPrj_Galil_ia3_2026-12-01.epro` extraído (altera o `.epcb` e o `.esch` da pasta e recusa rodar duas vezes):

```bash
python3 -I eletronica/ferramentas/potencia_galileia3.py pasta
```

`pads_esc_galileia3.py` gerou o `_esc.epro` a partir do `_potencia.epro` extraído (altera só o `.epcb` e também recusa rodar duas vezes):

```bash
python3 -I eletronica/ferramentas/pads_esc_galileia3.py pasta
```

`sem_jumper2_galileia3.py` gerou o `_1jumper.epro` a partir do `_esc.epro` extraído (altera só o `.epcb` e recusa rodar duas vezes):

```bash
python3 -I eletronica/ferramentas/sem_jumper2_galileia3.py pasta
```

`plano_1mm_scooby.py` gerou o `_plano1mm.epro` a partir do `ProPrj_Scooby_2026-12-03.epro` extraído (altera só o `.epcb` e recusa rodar duas vezes). O `folgas_pcb.py` lê a folga do plano na regra `Plano_GND_caseiro` do arquivo:

```bash
python3 -I eletronica/ferramentas/plano_1mm_scooby.py pasta
```

`ilhas_procopio3.py` gerou o `_preenchido.epro` a partir do `ProPrj_procopio3_2026-12-03.epro` extraído (altera só o `.epcb` e recusa rodar duas vezes). Ele lê as ilhas no plano que o EasyEDA já calculou, então o arquivo de entrada precisa ter o plano reconstruído com Keep Island ligado:

```bash
python3 -I eletronica/ferramentas/ilhas_procopio3.py pasta
```
