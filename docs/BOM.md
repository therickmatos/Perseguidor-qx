# Lista de componentes (BOM)

> **Provisória (pendente).** Conferida com a netlist da procopio3 de 03/12/2026, o PCB da versão com chave MOSFET (09/12) e os scripts de `mecanica/`. Falta o modelo dos motores e do ESC; a lista definitiva sai do EasyEDA depois que o esquemático da chave MOSFET for atualizado.

## Placa base (procopio3)
O circuito é o mesmo da Galiléia3; Q1, R5 e R6 só existem na versão de 09/12 (chave geral MOSFET).

| Ref. | Qtde | Componente | Observação |
|---|---|---|---|
| — | 1 | placa de fenolite 1,5 mm | furo Ø38 da EDF e 3× Ø4 do anel (`mecanica/stl/anel_turbina_placa.dxf`) |
| U1 | 1 | ESP32-C3 SuperMini | com barras de pinos |
| U2 | 1 | módulo TB6612FNG (16 pinos) | |
| U3 | 1 | módulo Mini360 (MP2307) | ajustar para 3,30 V antes de soldar (`eletronica/README.md`) |
| U4 | 1 | conector XT60PB-M (macho, para placa) | + XT60 fêmea na bateria |
| U5 | 1 | barra de pinos 1×8, 2,54 mm (fêmea no `.epro`) | cabo da barra de sensores |
| U6 | 1 | barra de pinos 1×3, 2,54 mm | KY-022 |
| U7 | 1 | barra de pinos 1×3, 2,54 mm | sinal do ESC |
| U8 | 1 | botão táctil 6×6×6 mm, 4 terminais | |
| SW1, SW2 | 2 | chave deslizante SS12D00G3 | |
| R3, R4 | 2 | resistor 10 kΩ 1206 | |
| C2 | 1 | capacitor 100 nF | |
| C3 | 1 | eletrolítico 470 µF / 25 V, 10 × 12,5 mm | + embaixo, do lado da trilha larga de VBAT |
| Q1 | 1 | MOSFET canal N IRLB3034PBF, TO-220 | **só 09/12:** chave geral no negativo da bateria; nível lógico, 40 V, ≤ 2 mΩ a 4,5 V. Consta como obsoleto em distribuidores |
| R5, R6 | 2 | resistor 10 kΩ, PTH (montado em pé) | **só 09/12:** divisor do gate do Q1 (no esquemático ainda são R1 e R2) |
| — | — | fio de cobre rígido | jumpers da face de cima: 1 na versão de 03/12 (3V3), 4 na de 09/12 (3V3, 2× GATE, GND) |

## Módulos e peças do robô
| Qtde | Item | Observação |
|---|---|---|
| 1 | sensor de refletância QRE-8D (RoboCore) | 8× QRE1113GR, 75 × 13 mm; J2 "3V3 Bypass" fechado (`eletronica/README.md`) |
| 1 | módulo CD74HC4067 (mux de 16 canais) | no conector U5; EN no GND; alimentado pelo 3V3 |
| 8 | resistor 22 kΩ (ou rede SIP 8× 22 kΩ com comum) | pull-up de cada saída da QRE-8D para o 3V3; 47 kΩ se faltar contraste. As leituras anotadas no `config.h` em 28/11 são com 10 kΩ |
| — | jumpers Dupont | U5 → módulo, módulo → QRE-8D; prender com cola quente |
| (—) | ~~barra de sensores V1 (12× QRE1113 + 74HC4067)~~ | usada de 24 a 27/11 e substituída pela QRE-8D; Gerber em `therickmatos/Seguidor-de-linha`, `hardware/barra_v1/` |
| 1 | receptor IR KY-022 + controle NEC do kit | módulo de início |
| 1 | EDF QX-Motor 30 mm, 6 pás, motor QF1611 7000 KV (a versão para 3S) | corpo do duto Ø34,0, boca Ø37,5. Tabela do fabricante, em 11,1 V e acelerador a 100%: 11,2 A, 124 W, 220 g de empuxo. Máximo de 20 A por 10 s; ESC recomendado de 20 A |
| 1 | ESC para a EDF (20 A ou mais, 3S) | potência nos pads ESC+/ESC− ao lado do XT60, fios de 14–16 AWG presos na placa; sinal e GND no U7; BEC sem ligação. Modelo a definir nesta lista |
| 2 | motores com redução | modelo a definir nesta lista |
| 2 | rodas Ø22 mm | a altura da placa nos scripts parte desse diâmetro |
| 1 | bateria LiPo 3S (11,1 V) com XT60 | a EDF de 7000 KV é feita para 3S. O TB6612 aceita até 13,5 V no VM (a 3S cheia tem 12,6 V) e o Mini360 até 23 V |

## Peças impressas e ferragens
Ver [`mecanica/README.md`](../mecanica/README.md#o-que-imprimir) (anel da EDF e braços da barra) e [ferragens](../mecanica/README.md#ferragens): 3× M3×8 + 3 parlock M3, 1× M3×12 + porca M3, 2× M2,5×8 + porca, 2× M2 + porca.
