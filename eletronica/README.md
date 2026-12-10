# Eletrônica — placa base (Galiléia3 → Scooby → procopio3)

Placa base do Perseguidor-qx, desenhada no EasyEDA Pro. Fenolite de 1,5 mm, face simples, componentes PTH e módulos prontos, feita em casa (a partir da Scooby, com folgas pensadas para transferência térmica de toner). O circuito é o mesmo desde a Galiléia3 (17/11/2026); o que mudou de uma versão para outra foi o desenho do cobre e, na última, a chave geral.

| Pasta | Conteúdo |
|---|---|
| [`easyeda/`](easyeda/README.md) | projetos `.epro` (fonte editável): as duas versões atuais da procopio3 no topo e as anteriores em `historico/` |
| [`fabricacao/`](fabricacao/README.md) | Gerber `.zip` para fabricar ou corroer. **Ainda vazia** |
| [`ferramentas/`](ferramentas/) | scripts que leem o `.epro`: netlist, conferência esquemático × PCB e folgas para placa caseira. Em `ferramentas/geradores/`, os scripts que fizeram cada alteração de 01 a 03/12 |
| `esquematico.pdf` | **falta**: exportar do EasyEDA depois de atualizar o esquemático da chave MOSFET |

## Versões da placa
| Data | Versão (`.epro`) | O que mudou | Seção |
|---|---|---|---|
| 17/11 | Galiléia3 | primeira placa, montada e levada ao TRIF 2026. O `.epro` de 17/11 ficou fora do repositório | [Correções no esquemático](#correções-no-esquemático-17112026) |
| 01/12 | `historico/ProPrj_Galil_ia3_2026-12-01` | a Galiléia3 como veio em 01/12, sem o plano de GND (tirado para ver as trilhas): o desenho da placa do TRIF e a entrada dos scripts | [Potência](#potência-revisão-de-01122026-depois-do-trif) |
| 01/12 | `historico/…_potencia` | trilhas de potência refeitas depois do TRIF (estourou a trilha do VBAT do TB6612) | [Potência](#potência-revisão-de-01122026-depois-do-trif) |
| 01/12 | `historico/…_esc` | pads do ESC com furo de 2,2 mm e mais cobre | [Pads do ESC](#pads-do-esc-_escepro) |
| 03/12 | `historico/…_1jumper` | sai o jumper do 3V3 perto da SuperMini | [Um jumper só](#um-jumper-só-_1jumperepro-03122026) |
| 03/12 | `historico/ProPrj_Scooby_…` | Scooby: potência redesenhada à mão e folgas para transferência térmica (plano a 1,0 mm, trilhas ≥ 0,8 mm) | [Scooby](#scooby-folgas-para-transferência-térmica-_plano1mmepro-03122026) |
| 03/12 | `ProPrj_procopio3_2026-12-03` | plano até 0,5 mm do contorno, com ilhas. **Última versão com esquemático = PCB** | [procopio3](#procopio3-plano-até-05-mm-do-contorno-com-ilhas-03122026) |
| 09/12 | `ProPrj_procopio3_2026-12-09_chave_mosfet` | chave geral por MOSFET (Q1) no negativo da bateria. **Só o PCB foi alterado** | [Chave geral MOSFET](#chave-geral-mosfet-procopio3-09122026) |

## Módulos e componentes
| Ref. | Peça | Função |
|---|---|---|
| U1 | ESP32-C3 SuperMini | microcontrolador (USB-C nativa para gravar e para o console) |
| U2 | módulo TB6612FNG | driver dos dois motores |
| U3 | Mini360 (MP2307) | 3,3 V a partir da bateria, depois da SW1 (na versão com MOSFET, direto no VBAT e com o GND chaveado pelo Q1) |
| U4 | XT60PB-M | bateria |
| U5 | barra de pinos 1×8 | cabo do módulo CD74HC4067 com a QRE-8D (ver "Barra de sensores"); era a barra V1 |
| U6 | barra de pinos 1×3 | receptor IR KY-022 (módulo de início) |
| U7 | barra de pinos 1×3 | sinal do ESC da EDF |
| U8 | botão 6×6 (TSWDIP) | botão 1 do firmware |
| SW1 | SS12D00G3 | liga a lógica: VBAT → VSW (entrada do Mini360). Na versão com MOSFET, liga o robô inteiro pelo gate do Q1 |
| SW2 | SS12D00G3 | liga o sinal do ESC: GPIO8 → ESC_SIG |
| R3 | 10 kΩ 1206 | pull-up do GPIO2 (pino de strapping, usado como S2 do mux) |
| R4 | 10 kΩ 1206 | pull-down do ESC_SIG (ESC sem sinal flutuando) |
| C2 | 100 nF | desacoplamento do 3V3 |
| C3 | 470 µF / 25 V (10 × 12,5) | reservatório do VBAT, perto do VM do TB6612. Desde 01/12 o **+ fica embaixo** (lado da SW1) |
| ESC+ / ESC− | pads livres de Ø5,5 mm (furo 2,2) | fios de potência do ESC, colados ao XT60 (ver "Potência" e "Pads do ESC") |
| Q1 | IRLB3034PBF (TO-220) | **só na versão de 09/12:** chave geral, MOSFET canal N no negativo da bateria (ver "Chave geral MOSFET") |
| R5, R6 | 10 kΩ, PTH em pé | **só na versão de 09/12:** R5 do SW1 ao gate, R6 do gate ao BAT− (no esquemático ainda são R1 e R2) |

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

Na versão com MOSFET (09/12) mudam três ligações e entram três redes (ver "Chave geral MOSFET"): o pino 2 do XT60 passa a ser `BAT−`, o Mini360 IN+ vai direto no `VBAT` (some o `VSW`), e o pino 1 da SW1 vira `SW_ON`, que vai ao `GATE` do Q1 pelo R5.

## Barra de sensores: QRE-8D + módulo CD74HC4067 (desde 28/11/2026)
A barra V1 (12× QRE1113 + 74HC4067 na própria placa) foi usada nos testes de 24 a 27/11 e saiu depois de três dias de problemas no 74HC4067 (entrada S1 danificada, chip trocado, pontes de solda; ver [`docs/testes.md`](../docs/testes.md)). No lugar dela vai a **QRE-8D da RoboCore** (8× QRE1113GR a 9,525 mm, 75 × 13 mm; esquemático `QRE-8D_v1.0_schematic.pdf` da RoboCore, desenho original da Pololu) lida por um **módulo CD74HC4067** ligado no mesmo conector U5. A placa não muda.

A QRE-8D é de "saída digital": cada saída é um capacitor de 10 nF (para o VCC) que o fototransistor descarrega, com 220 Ω até o pino, e cada uma precisaria de um GPIO só para ela. A SuperMini não tem pinos para isso (8 sensores + 4 do TB6612 + ESC + IR = 14 de 13). Com um **pull-up em cada saída** ela vira analógica (como uma QTR-8A): a tensão cai quando o sensor vê o branco. O mux passa as 8 para o ADC, como fazia a barra V1, e o `barra.cpp` lê igual.

| U5 (placa) | Módulo CD74HC4067 | QRE-8D (J4, 11 pinos) |
|---|---|---|
| 1 — 3V3 | VCC | 2 — VCC |
| 2 — GND | GND e **EN** (habilita o mux) | 1 — GND |
| 3 — sem ligação | — | 3 — LEDON: **deixar solto** (R15 de 47 k liga os LEDs) |
| 4 — SIG (GPIO4) | SIG | — |
| 5 — S3 (GPIO3) | S3 | — |
| 6 — S2 (GPIO2) | S2 | — |
| 7 — S1 (GPIO1) | S1 | — |
| 8 — S0 (GPIO0) | S0 | — |
| — | C0 … C7 | 4 … 11 — saídas 1 … 8 (saída 1 no C0, saída 8 no C7) |

- **Pull-ups:** um resistor de cada saída (pinos 4 a 11 do J4, ou C0..C7 do módulo) para o VCC. Começar com **22 kΩ** (filtro de 0,22 ms com o capacitor de 10 nF). Na bancada, o branco a 3 mm tem de ficar bem abaixo do preto: se o delta da calibração (`c`) ficar pequeno, subir para 47 kΩ (0,47 ms). Uma rede SIP de 8 resistores com comum serve.
- **J2 "3V3 Bypass" fechado** (ponte de solda ou jumper): com VCC = 3,3 V, ele tira os 23,5 Ω (R13 ∥ R14) do caminho dos LEDs e a corrente de cada par sobe de ~6 para ~12 mA (estimativa). **Nunca fechar com VCC de 5 V.**
- O módulo e a QRE-8D no **3V3** (pino 1 do U5), nunca em 5 V: o SIG não pode passar de 3,3 V.
- **Preto saturado é normal:** sem reflexo, a saída fica perto de 3,3 V, acima da faixa do ADC em 11 dB (~2,5 V). O `teste_barra` mostra `[SATURADO]` no preto; o que importa é o branco bem abaixo.
- Não separar a placa no "PCB Break Point" (as saídas 7 e 8 perdem o controle dos LEDs; o J1 é para esse caso).
- Mapa no firmware: `MAPA_PADRAO {0..7}` e `NUM_SENSORS 8` (`barra.h`), `N_SENSORES 8` (`config.h`). Se a saída 1 ficar à direita do robô, `BARRA_ESPELHADA 1`.

## Chaves e cuidados
Esta seção vale para a Galiléia3, a Scooby e a procopio3 de 03/12. Na versão com MOSFET (09/12), a SW1 liga o robô inteiro: ver ["Chave geral MOSFET"](#chave-geral-mosfet-procopio3-09122026).

- **SW1** liga só a lógica (Mini360 → 3V3). O VM do TB6612 e o C3 ficam no VBAT, antes da chave: com a bateria ligada eles estão sempre energizados. Com a SW1 desligada o 3V3 cai, as entradas do TB6612 vão a 0 (pull-down interno) e os motores param. Para guardar o robô, tirar a bateria.
- **SW2** liga o sinal do ESC. Desligada, o R4 segura o ESC_SIG em 0 e a EDF não arma. O BEC do ESC fica sem ligação.
- **SW1 e SW2 são SS12D00G3**, chaves deslizantes pequenas. Chaves dessa família são especificadas para ~0,3–0,5 A. Por isso a SW1 corta só a entrada do Mini360 (~0,2 A) e a SW2 corta só o sinal do ESC. A placa El Barto passa a turbina por uma chave igual a essas (13–14,5 A em 2S): funciona em corridas curtas, mas a chave trabalha muito acima do especificado. Para desligar tudo com uma chave só, a opção é uma chave anti-faísca de aeromodelo no cabo da bateria.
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

O `easyeda/historico/ProPrj_Galileia3_2026-12-01_potencia.epro` (gerado por `ferramentas/geradores/potencia_galileia3.py`) muda só a potência:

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
`easyeda/historico/ProPrj_Galileia3_2026-12-01_esc.epro` é o `_potencia.epro` com mais cobre nos pads do ESC (gerado por `ferramentas/geradores/pads_esc_galileia3.py`; o resto da placa é igual):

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
`easyeda/historico/ProPrj_Galileia3_2026-12-01_1jumper.epro` é o `_esc.epro` sem o jumper do 3V3 que ficava perto da SuperMini e do KY-022 (pads e262/e263). Foi gerado por `ferramentas/geradores/sem_jumper2_galileia3.py`, e a potência e os pads do ESC ficam iguais. **Continua o jumper do 3V3 perto do ESC** (pads e250/e251).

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
`easyeda/historico/ProPrj_Scooby_2026-12-03.epro` é o `_1jumper` editado no EasyEDA: VBAT com 5 mm, pads do ESC mais perto do XT60, C3, SW1 e Mini360 mudados de lugar. O resto da placa é igual. `easyeda/historico/ProPrj_Scooby_2026-12-03_plano1mm.epro` é ele com as folgas ajustadas para fazer a placa por transferência térmica de toner. Foi gerado por `ferramentas/geradores/plano_1mm_scooby.py`.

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
| XT60 → pads do ESC (+ e −) | 6 mm, ~2,4 mm de comprimento entre os pads | EDF de 7000 KV: 11,2 A em 11,1 V (~14 A com a bateria cheia); 30 A é o limite do ESC | curto e entre dois pads grandes: ~0,2 mΩ, ~0,2 W a 30 A |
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

### procopio3: plano até 0,5 mm do contorno, com ilhas (03/12/2026)
`easyeda/ProPrj_procopio3_2026-12-03.epro` é o `_plano1mm` editado no EasyEDA. O plano chega a 0,5 mm do contorno (linha Board Outline da regra `Plano_GND_caseiro`) e continua a 1,0 mm das trilhas. O Keep Island está ligado, e o canto de cima da trilha de GND da esquerda foi chanfrado. Os 70 pads continuam com as mesmas redes do esquemático (`confere_pcb.py`).

**O DRC acusa 21 itens, e todos podem ficar:**
- **17 "free copper region":** o Keep Island preenche as áreas cercadas por trilhas, e cada uma vira uma ilha de cobre sem ligação com o GND. Elas somam 14,5 cm²; a maior é o anel em volta da turbina (11,5 cm²). Ficam porque deixam menos cobre para corroer. Cobre solto não faz nada no circuito. Algumas ilhas são lascas finas (menos de 0,8 mm de largura) que podem sair falhadas na corrosão, e isso não faz diferença.
- **3 pads de GND desligados:** o GND da placa fica em três pedaços, o principal, o U2.3 (GND do TB6612) e o U3.3 (IN− do Mini360). Os dois estão cercados por trilhas de outras redes, e na face de baixo não dá para chegar neles. Dentro dos módulos esses pinos são o mesmo GND: o TB6612 chega no GND da placa pelo U2.9, e o Mini360 pelo U3.1 (OUT−).
- **1 erro de netlist** ("PCB and schematic netlist does not match"), sem explicação. O `confere_pcb.py` acha os mesmos 14 componentes e as mesmas redes nos 70 pads, e a única diferença do esquemático para a Scooby é o quadro A4. Antes de aplicar o "Import Changes", ver a lista do que o EasyEDA quer mudar e cancelar se ela mexer em trilhas, no plano ou nas redes dos pads soltos (bateria, motores, 3V3).

Uma versão com as ilhas trocadas por preenchimentos fixos sem rede, e o U2.3/U3.3 ligados por trilhas na face de cima, zerava esses 20 avisos de ligação. Ela foi feita e descartada, porque as ilhas do plano se ajustam sozinhas quando a placa muda (commit `4e14c2b`).

![procopio3: o que o DRC acusa](../docs/imagens/procopio3_ilhas_drc.png)

### Chave geral MOSFET (procopio3, 09/12/2026)
`easyeda/ProPrj_procopio3_2026-12-09_chave_mosfet.epro` é a procopio3 de 03/12 com uma **chave geral no negativo da bateria**: a SW1 deixa de ligar só a lógica e passa a ligar o robô inteiro (lógica, motores e EDF) pelo gate de um MOSFET. Resolve o que ficou anotado em "Chaves e cuidados": as SS12D00G3 não aguentam a corrente da EDF, e até aqui a única forma de desligar tudo era tirar a bateria.

![procopio3 com a chave MOSFET: cobre, vista de cima](../docs/imagens/procopio3_chave_mosfet_placa.png)

| Ligação | procopio3 (03/12) | `_chave_mosfet` (09/12) |
|---|---|---|
| XT60 pino 2 | `GND` | `BAT−` (fonte do Q1) |
| Q1 (IRLB3034PBF, TO-220) | — | G = `GATE`, D = `GND` (o robô), S = `BAT−` |
| SW1 | comum no `VBAT`, pino 1 no `VSW` (Mini360) | comum no `VBAT`, pino 1 no `SW_ON` |
| R5 (10 kΩ) | — | `SW_ON` → `GATE` |
| R6 (10 kΩ) | — | `GATE` → `BAT−` (segura o Q1 desligado com a SW1 aberta) |
| Mini360 IN+ | `VSW` | `VBAT` direto (o IN− já é `GND`, agora chaveado) |
| pad ESC− | `GND` | `GND`: a corrente da EDF também passa pelo Q1 |

- **Tensão no gate:** o R5 e o R6 dividem o VBAT por 2. Com a 3S, V<sub>GS</sub> ≈ 6,3 V cheia (12,6 V), 5,6 V nominal (11,1 V) e 5,0 V no fim da carga (9,9 V). O IRLB3034 é de nível lógico (V<sub>GS(th)</sub> de 1,0 a 2,5 V; R<sub>DS(on)</sub> ≤ 2,0 mΩ a 4,5 V e ≤ 1,7 mΩ a 10 V, pela folha de dados) e o máximo de V<sub>GS</sub> é ±20 V: a divisão serve para 2S e 3S.
- **Corrente na SW1:** só a do divisor, ~0,6 mA. A SS12D00G3 fica dentro do especificado.
- **Perda no Q1:** com ~2 mΩ, 15 A (EDF a 100 % com a bateria cheia, mais os motores) dão ~0,45 W, e o TO-220 sem dissipador esquenta ~30 °C. Em 30 A (limite do ESC) seriam ~1,8 W: sustentado, pede dissipador.
- **O positivo continua vivo.** A chave corta o negativo: com a bateria no XT60 e a SW1 desligada, o VBAT segue presente no C3, no VM do TB6612, no Mini360 e no ESC+. Para guardar o robô ou mexer na placa, continuar tirando a bateria.
- **Gravar e usar o console pela USB muda.** Com a SW1 desligada, a USB alimenta só a lógica e os motores e a EDF ficam sem bateria (não há mais o teste de motores pela USB com a SW1 desligada, como na seção "Chaves e cuidados"). Para testar motores e EDF pelo console, ligar a SW1 **sem o cabo USB** e usar o console pelo Bluetooth.
- **Montagem:** Q1 em pé, alinhado aos furos do ESC; XT60 e furos do ESC subiram 1,6 mm (64 mil); R5 e R6 em pé (PTH) na borda direita, fora da área dos motores, com o R6 junto ao Q1. Três fios novos, retos (dois de `GATE` e um de `GND` do Mini360/C3 até o plano principal), além do jumper do 3V3 perto do ESC que já existia. Vermelho = fio, no detalhe abaixo.

![Detalhe do Q1, do R5 e do R6, com os fios em vermelho](../docs/imagens/procopio3_chave_mosfet_detalhe.png)

**O esquemático ainda não tem a chave.** O Q1 e os dois resistores (R1 e R2 no esquemático, R5 e R6 no PCB) estão soltos na folha, e o `confere_pcb.py` acusa 10 diferenças, todas desta mudança: Q1 (3 pinos), R5 e R6 (2 pinos cada), SW1.1 (`VSW` → `SW_ON`), U3.4 (`VSW` → `VBAT`) e U4.2 (`GND` → `BAT−`). Antes do Gerber: ligar o Q1 e os resistores no esquemático com as redes acima, renomear R1/R2 para R5/R6, conferir com `confere_pcb.py` (tem de dar 0 diferenças) e rodar o DRC.

Fica para decidir: a IRLB3034PBF aparece como obsoleta em distribuidores (ainda é fácil de achar). Um substituto precisa ser de nível lógico, ≥ 30 V e com R<sub>DS(on)</sub> de poucos mΩ a 4,5 V, no mesmo TO-220 (G-D-S).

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
python3 -I eletronica/ferramentas/geradores/potencia_galileia3.py pasta
```

`pads_esc_galileia3.py` gerou o `_esc.epro` a partir do `_potencia.epro` extraído (altera só o `.epcb` e também recusa rodar duas vezes):

```bash
python3 -I eletronica/ferramentas/geradores/pads_esc_galileia3.py pasta
```

`sem_jumper2_galileia3.py` gerou o `_1jumper.epro` a partir do `_esc.epro` extraído (altera só o `.epcb` e recusa rodar duas vezes):

```bash
python3 -I eletronica/ferramentas/geradores/sem_jumper2_galileia3.py pasta
```

`plano_1mm_scooby.py` gerou o `_plano1mm.epro` a partir do `ProPrj_Scooby_2026-12-03.epro` extraído (altera só o `.epcb` e recusa rodar duas vezes). O `folgas_pcb.py` lê a folga do plano na regra `Plano_GND_caseiro` do arquivo:

```bash
python3 -I eletronica/ferramentas/geradores/plano_1mm_scooby.py pasta
```
