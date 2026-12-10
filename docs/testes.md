# Testes

Registro do que foi medido no robô. Preencher as lacunas (`___`) e datar.

## QRE-8D + CD74HC4067 (bancada, desde 28/11/2026)
Firmware: [`firmware/teste_barra/`](../firmware/teste_barra/) (já com 8 sensores em C0..C7). Ligação em [`eletronica/README.md`](../eletronica/README.md#barra-de-sensores-qre-8d--módulo-cd74hc4067-desde-28112026).

| Item | Resultado |
|---|---|
| Pull-up usado | ___ kΩ |
| J2 (3V3 Bypass) fechado? | ___ |
| `m`: canais ativos | ___ (esperado: C0..C7) |
| `d` com a barra a 3 mm, sensor no branco / no preto | ___ mV / ___ mV (preto saturado é normal) |
| `c`: menor delta | ___ (S__) — tem de passar de 150 |
| `t`: recomendado | amostras ___, acomodação ___ µs, descarte ___; t_med ___ µs |
| Firmware principal, `?` | leitura ___ µs (< 1400 µs) |

## Barra de sensores V1 (usada de 24 a 27/11; substituída pela QRE-8D)
Firmware da época: [`firmware/teste_barra/`](../firmware/teste_barra/), hoje já com a QRE-8D; o da ESP32-S3 ficou em [`firmware/legado/`](../firmware/legado/) com o mapa e a polaridade da V1.

- **Validada na bancada** com ESP32-C3 em protoboard (pinos S0..S3 = GPIO5, 6, 7, 10; SIG = GPIO3). Os resultados não estavam nos arquivos recebidos; colar aqui a saída dos comandos:

| Comando | Resultado |
|---|---|
| `m` (canais do mux) | canais ativos: ___ — confere com o `MAPA_PADRAO` {4..15}? ___ |
| `c` (calibração) | menor delta: ___ (S__), saturados: ___ |
| `t` (varredura de tempo) | recomendado: amostras ___, acomodação ___ µs, descarte ___; t_med ___ µs, t_max ___ µs |
| `d` (diagnóstico) | maior tensão em mV: ___ (margem até 2500 mV: ___) |

- [ ] Repetir `m` e `c` com a barra ligada na placa Galiléia3 (S0..S3 = GPIO0..3, SIG = GPIO4: o `teste_barra.ino` deste repositório já está com esses pinos).
- [ ] Passar os valores do `t` para `LEITURA_*` em `firmware/principal/config.h` e conferir o tempo no `?` do firmware principal (tem de ficar abaixo de 70 % do `PERIODO_US`).

- **24/11/2026, no robô** (barra nos braços, `teste_barra`, 4 amostras, t = 2055 µs): os 12 sensores respondem. Cru sobre papel branco ≈ 1640–1690, sobre a fita preta ≈ 230–250; ruído ±10. **A leitura sobe com a reflexão** (branco alto), ao contrário do que o `barra.cpp` supunha: a inversão de cor foi corrigida (linha preta inverte). Isso valia para a V1: com a QRE-8D e os pull-ups, a leitura volta a cair no branco, e o `barra.cpp` voltou a inverter a linha branca. Nos dois casos os sensores aparecem em blocos de 4 (S0–S3, S4–S7, S8–S11): conferir com o `m` e a largura da fita.

### Barra V1 pelo Gerber (`therickmatos/Seguidor-de-linha`, `hardware/barra_v1/`), lido em 24/11/2026
- **J2 (1×8, passo 2,0):** 1 = VCC, 2 = GND, 3 = sem ligação, 4 = SIG, 5 = S3, 6 = S2, 7 = S1, 8 = S0. Mesma ordem do U5 da Galiléia3: o cabo é direto.
- **QRE1113:** coletor no VCC, emissor no SIG do canal com 4k7 para o GND (R0..R11). Por isso a leitura sobe no branco. LEDs dois a dois em série com 47 Ω (R20..R25): ~15–19 mA por LED a 3,3 V, ~110 mA no total.
- **74HC4067 em TSSOP-24 (passo 0,65 mm):** sensores S0..S11 da esquerda para a direita nos canais **2 a 13**; canais 0, 1, 14 e 15 e o E no GND. O firmware usa 4 a 15 (`MAPA_PADRAO`), e é o que o `m` mediu na barra em 26/11: o Gerber não bate com a barra montada neste ponto.
- **Pontos apertados:** pino 10 (S0) entre o 9 (GND) e o 11 (S1); pino 11 (S1) entre o 10 e o 12 (GND), com 0,19 mm de cobre a cobre. Perto da J2, a trilha do S2 passa a 0,17 mm do pad do S1.
- **24/11:** primeiro o S0 sem efeito; depois do conserto, o S1 cai a 0,5 V com a barra ligada (3,3 V sem ela): curto na barra, provável ponte de solda nos pinos 10–12 do mux.
- **25–26/11:** a entrada S1 do 74HC4067 estava danificada (0,5 → 0,65 → 1,6 V com retrabalho e limpeza; sem ponte medida). **Chip trocado:** S0..S3 a 3,2 V no J2. O `m` seguinte mostrou os canais repetidos de 4 em 4 (C0 = C4, C1 = C5…): o S2 sem efeito, provável perna 14 do chip novo sem solda. Ao repassar a fileira da direita formou-se uma ponte em vários pinos de cima (18–24): tirar antes de energizar. Pendente: `m` com os 16 canais distintos, conferir o mapa 2–13, `c` e `t`.
- **26/11, ponte tirada:** `m` com os 16 canais distintos (o S2 voltou). Parados: C0–C3 (var 73–106, ruído); ativos: **C4–C15**. Ou seja, o mapa certo é o `MAPA_PADRAO` {4..15} do firmware, e não o 2–13 que o Gerber indica. C8 e C10 com mínimo alto (~2550) com a barra virada para cima: provável luz do teto; conferir na folha.
- **27/11:** com S0..S3 consertados, os canais C14 e C15 passaram a ler ~41 no branco (GND, como no Gerber): o mapa certo é **C2..C13**, e o C4..C15 de 26/11 veio de um `m` ainda com S0/S1 travados. Para separar defeito da barra de defeito da placa, a barra foi ligada por jumpers numa ESP32-S3 ([`firmware/legado/`](../firmware/legado/)). No dia seguinte a V1 saiu do robô.

## Primeira energização (placa nova)
Fazer nesta ordem, com o multímetro, **sem a SuperMini, a barra e o KY-022 na placa** até o passo 4. Na placa com a chave MOSFET (09/12), a SW1 liga o robô inteiro: com ela desligada, entre o C3+ e o negativo do XT60 há a tensão da bateria (o corte é no negativo), mas entre o C3+ e o GND da placa, ~0 V; com ela ligada, as duas medidas dão a tensão da bateria e o V<sub>GS</sub> do Q1 fica em ~metade dela.

| # | Passo | Esperado | Medido |
|---|---|---|---|
| 1 | Continuidade VBAT–GND e 3V3–GND com tudo desligado | sem curto | ___ |
| 2 | Bateria no XT60, SW1 desligada: VBAT no C3 | tensão da bateria | ___ V |
| 3 | SW1 ligada: saída do Mini360 (rede 3V3) | 3,30 V (ajustar antes, `eletronica/README.md`) | ___ V |
| 4 | SW1 desligada, colocar a SuperMini, a barra e o KY-022 | — | — |
| 5 | SW1 ligada: 3V3 com a carga | 3,2–3,4 V | ___ V |
| 6 | Corrente da bateria parado (SW2 desligada) | ___ | ___ mA |
| 7 | SW1 desligada, USB no PC, gravar o `teste_barra` (SW2 desligada) | grava sem erro | ___ |
| 8 | `m` e `c` na pista | 8 canais (C0..C7), calibração aceita | ___ |
| 9 | Gravar o `principal`, console `?` | tempo de leitura < 70 % do ciclo | ___ µs |
| 10 | Console `motores` (rodas no ar) | esq. frente, esq. ré, dir. frente, dir. ré | ___ |
| 11 | SW2 ligada: o ESC arma (bipes do ESC) | arma sozinho | ___ |
| 12 | Console `edf` (EDF presa, mão longe) | gira 15 s no nível 0 | ___ |
| 13 | Console `ir` com o controle | `NEC end 0 cmd 69 = PARTIDA`, `cmd 70 = PARADA` | ___ |

## No robô e na pista (18/11 a 01/12)
Do que ficou registrado nos commits e nos READMEs:

| Data | O que se viu | O que mudou |
|---|---|---|
| 18/11 | leitura dos 12 sensores com 4 amostras: 2053 µs, mais que o ciclo de 2000 µs | `LEITURA_AMOSTRAS` 1 |
| 18/11 | teste das rodas com PWM 40 não movia os motores | teste com PWM 120 |
| 24/11 | barra V1: branco ≈ 1650, preto ≈ 240 (cru) | ver "Barra V1" acima |
| 27/11 | `edf` de 3 s era pouco para virar o robô de cabeça para baixo e ver a sucção | teste de 15 s |
| 28/11 | primeiros testes na pista com a QRE-8D; `vel` 40 não vencia o atrito; a EDF girou em `vent` 100 com a bateria nova; o botão 1 não funcionava | padrões `vel` 60, `vent` 100, `SEM_CALIBRACAO` e `LARGADA_AUTO` ligados |
| TRIF 2026 | **estourou a trilha do VBAT que alimenta o VM do TB6612** e o cobre do pad do ESC+ se desgastou (anel de 1,0 mm em furo de 3,5) | potência refeita em 01/12 (`eletronica/README.md`, "Potência") |

- [ ] Antes de reaproveitar o TB6612 do TRIF: medir a resistência entre VM e GND no módulo e ver se ele ainda aciona os dois motores.
- [ ] Conferir o botão 1 (GPIO21, U8) na placa: solda, continuidade até o GND com o botão apertado.

## Firmware no PC
Rodado de novo em 10/12/2026 com a QRE-8D (8 sensores, polaridade preto alto): simulador e teste do IR, "tudo certo".

Conferido em 17/11/2026, sem o robô (detalhes em [`firmware/README.md`](../firmware/README.md#testes-no-pc)):
- simulador (`firmware/testes/sim.cpp`) com `PERIODO_US` = 2000: "tudo certo";
- teste dos decodificadores IR (`firmware/testes/teste_ir.cpp`): "tudo certo";
- `principal` e `teste_barra` compilam sem erros nem avisos contra cabeçalhos que imitam o Arduino-ESP32 3.3 (a conferência real é na IDE).
