# Perseguidor-qx

Robô perseguidor de linha com sucção por EDF (QX-Motor 30 mm), placa **Galiléia3** em fenolite, para o Perseguidor de Linha do TRIF 2026 (regras da RoboCore).

> Foto do robô: pendente, depois da montagem (vai para [`docs/imagens/`](docs/imagens/)).

- **ESP32-C3 SuperMini**, firmware próprio (`firmware/principal/`), console pela USB e pelo Bluetooth, com app para o celular (`app/`)
- **TB6612FNG** para os dois motores; rodas de Ø22 mm
- **Barra de sensores QRE-8D** (RoboCore, 8× QRE1113) lida por um módulo **CD74HC4067** no conector da barra, presa à frente da placa (desde 28/11/2026; a barra V1 de 12 sensores não foi montada)
- **EDF QX-Motor 30 mm** (7000 KV, para bateria 3S) por ESC, presa num anel impresso com a entrada a ~2 mm do chão; chave SW2 no sinal do ESC
- **Módulo de início** por IR: KY-022 (controle NEC do kit e padrão RC5 do startmodule.com)
- **Mini360** para o 3,3 V; bateria no **XT60**; chave SW1 na lógica

## Onde encontrar
| Para… | Abra |
|---|---|
| ver o mapa de pinos, as redes e ajustar o Mini360 | [`eletronica/README.md`](eletronica/README.md) |
| o projeto do EasyEDA e o Gerber | [`eletronica/easyeda/`](eletronica/easyeda/README.md) e [`eletronica/fabricacao/`](eletronica/fabricacao/README.md) (Gerber ainda falta) |
| imprimir as peças (anel da EDF, braços da barra) | [`mecanica/stl/`](mecanica/stl/) e [`mecanica/README.md`](mecanica/README.md#o-que-imprimir) |
| parafusos e ordem de montagem | [`mecanica/README.md`](mecanica/README.md#ferragens) |
| gravar o firmware (SW1 e SW2 desligadas) | [`firmware/README.md`](firmware/README.md#gravar) |
| usar o robô: botões, bipes, controle IR | [`firmware/README.md`, "Uso"](firmware/README.md#uso) |
| testar a barra na bancada | [`firmware/teste_barra/`](firmware/teste_barra/) |
| comprar os componentes | [`docs/BOM.md`](docs/BOM.md) |
| anotar medidas e testes | [`docs/testes.md`](docs/testes.md) |
| ajustar pelo celular (app Android) | [`app/README.md`](app/README.md) |

## Estado (17/11/2026)
- [x] Esquemático no EasyEDA Pro, corrigido em 17/11 (rótulos de rede no lugar dos netports; `BAT` → `VBAT` no XT60). O `.epro` entra no repositório depois de revisado
- [ ] Gerber e `esquematico.pdf`
- [x] Trilhas de potência refeitas depois do TRIF (01/12/2026), quando estourou a trilha do VBAT que alimenta o VM do TB: pads do ESC colados ao XT60, VBAT do TB com 2,5 mm, plano de GND de volta e nenhum jumper novo ([`eletronica/README.md`, "Potência"](eletronica/README.md#potência-revisão-de-01122026-depois-do-trif)). Os pads do ESC ganharam furo de 2,2 mm e mais cobre para soldar (`_esc.epro`), e o jumper do 3V3 perto da SuperMini saiu: fica um jumper só, perto do ESC (`_1jumper.epro`, 03/12). Na Scooby (a mesma placa com a potência redesenhada, 03/12), as folgas foram ajustadas para transferência térmica: plano de GND a 1,0 mm, trilhas de 0,8 mm no mínimo e ≥ 0,75 mm entre redes (`_plano1mm.epro`). Falta abrir no EasyEDA, reconstruir o plano e rodar o DRC
- [x] Anel da EDF e braços da barra: scripts e STL (`mecanica/`). O robô não usa patins
- [x] Braços para a QRE-8D, com a extensão dos de 12 cm (`mecanica/stl/bracos_qre8d_M2.5_M2.stl`). Duas medidas da QRE-8D ainda são estimadas ([`mecanica/README.md`](mecanica/README.md#braços-para-a-qre-8d))
- [x] Teste da barra de sensores, validado na bancada (`firmware/teste_barra/`)
- [x] Firmware de competição (`firmware/principal/`): passa no simulador e no teste do IR; **ainda não rodou no robô**
- [ ] Primeira energização ([`docs/testes.md`](docs/testes.md))
- [ ] Montagem e ajuste na pista

## Pendente
Depende de acesso ao EasyEDA ou da montagem:
- [ ] abrir o `procopio3` no EasyEDA, reconstruir o plano de GND (Shift+B) e rodar o DRC (21 avisos esperados) → [`eletronica/easyeda/`](eletronica/easyeda/README.md)
- [ ] medir na QRE-8D, com paquímetro, a distância entre os furos e da linha dos furos à dos sensores antes de imprimir os braços → [`mecanica/README.md`](mecanica/README.md#braços-para-a-qre-8d)
- [ ] Gerber `.zip` → [`eletronica/fabricacao/`](eletronica/fabricacao/README.md)
- [ ] `esquematico.pdf` → [`eletronica/`](eletronica/README.md)
- [ ] lista de componentes definitiva, com motores, bateria e ESC → [`docs/BOM.md`](docs/BOM.md)
- [ ] fotos do robô montado → [`docs/imagens/`](docs/imagens/)

## Estrutura
| Pasta | Conteúdo |
|---|---|
| [`eletronica/`](eletronica/README.md) | `easyeda/` (fonte editável), `fabricacao/` (Gerber), `ferramentas/` (scripts que leem o `.epro`) e o README com pinos, redes e Mini360 |
| [`mecanica/`](mecanica/README.md) | `stl/` (peças para imprimir e DXF dos furos da placa), `scripts/` (geradores em Python) e o README com ferragens, montagem e impressão |
| [`firmware/`](firmware/README.md) | `principal/` (competição), `teste_barra/` (bancada), `testes/` (simulador e teste do IR no PC) |
| [`docs/`](docs/) | `BOM.md`, `testes.md` e `imagens/` |
| [`app/`](app/README.md) | página instalável no Android (Web Bluetooth) para ajustar o robô |

Projetos irmãos: o perseguidor [RUSH - Dreamcast](https://github.com/therickmatos/Perseguidor-de-linha), de onde vem o controle do firmware, e o seguidor [RUSH - SATURN](https://github.com/therickmatos/Seguidor-de-linha), de onde vem o teste da barra.

## Licença
GNU Affero General Public License v3.0 ([`LICENSE`](LICENSE)). O firmware é derivado do [EVA-RT](https://github.com/EXOTIC-TEAM-MX/EVA-RT) (© EXOTIC TEAM MX, AGPL-3.0), pelo firmware do Dreamcast, e mantém a mesma licença.
