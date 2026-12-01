# Eletrônica — placa Galiléia3

Placa base do Perseguidor-qx, desenhada no EasyEDA Pro (projeto `Galiléia3`). Fenolite de 1,5 mm, componentes PTH e módulos prontos.

| Pasta | Conteúdo |
|---|---|
| [`easyeda/`](easyeda/README.md) | projeto `.epro` (fonte editável): `ProPrj_Galileia3_2026-12-01_potencia.epro`, com a potência refeita depois do TRIF |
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
| ESC+ / ESC− | pads livres de Ø5,5 mm (furo 3,5) | fios de potência do ESC, colados ao XT60 (ver "Potência") |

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
- **Os fios de potência do ESC vão só nos pads ESC+ e ESC−**, ao lado do XT60. Nunca no C3, na SW1 ou no TB: essas trilhas não aguentam a corrente da EDF (foi o que queimou no TRIF, ver "Potência").
- **Gravar e usar o console pela USB: SW1 e SW2 desligadas.**
  - SW1: com ela ligada, o 3V3 viria do Mini360 e do regulador da SuperMini (pela USB) ao mesmo tempo. Desligada, a USB alimenta a lógica sozinha; com a bateria conectada os motores e o ESC continuam funcionando, o que serve para testar na bancada pelo console.
  - SW2: o GPIO8 é pino de strapping e o modo de gravação precisa dele em 1. Com a SW2 ligada, o R4 (10 kΩ) puxa o GPIO8 para 0. Depois de gravar, a SW2 pode ser ligada para testar a EDF pelo console (`edf`).
- Não segurar o botão da placa (GPIO21) ao ligar: no boot a ROM escreve no TX da UART0, que é esse pino.

## Potência (revisão de 01/12/2026, depois do TRIF)
No TRIF 2026 a trilha do + do ESC estourou. No `.epro` de 01/12 o VBAT ia do XT60 ao C3 e ao TB por uma trilha de 1,5 mm passando por cima do Mini360 (~33 mm até o C3). Com o ESC ligado no C3, isso dá ~11 mΩ: a 15 A são ~2,4 W numa trilha fina, e a 30 A (o limite do ESC), ~10 W. O retorno também dependia só do plano de GND.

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
- **Jumpers:** nenhum novo. Os dois que já existiam são de 3V3 (corrente baixa).
- **C3 girou 180° e foi 1,5 mm para a esquerda:** o + agora fica embaixo. Assim o GND dele fica do lado do XT60 e do Mini360, sem o VBAT no meio.
- **3V3 do Mini360:** sai do OUT+ para cima e vai pela borda de cima até a diagonal do 3V3 que desce do conector da barra. Antes descia ao lado do C3 e fechava a passagem do GND.
- **Esquemático:** o fio do pino 1 do XT60 ainda se chamava `BAT`; agora é `VBAT`, como no PCB (`confere_pcb.py`: 70 pads, 0 diferenças).
- Conferido com `ferramentas/folgas_pcb.py`. Com o plano simulado (folga de 0,6 mm), todo o GND fica ligado. Os pinos de GND do TB (3) e do Mini360 (IN−) ficam numa ilha do plano ligada só por filetes. Os dois já se ligam por dentro do módulo, ao pino 9 e ao OUT−, que têm trilha.

![Antes e depois da área de potência](../docs/imagens/galileia3_potencia_antes_depois.png)

Na corrosão e na montagem:
- **Estanhar bem** as ilhas do ESC e a trilha de 2,5 mm: a solda praticamente dobra a seção de cobre de 35 µm.
- Furo dos pads do ESC e do XT60 sem folga a mais: o anel do XT60 é de 0,5 mm (a ilha de cobre em volta compensa, mas a broca maior come o anel).
- Fios do ESC de 14 AWG (ou 16 AWG), curtos, soldados por baixo nos pads ESC+/ESC−.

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
