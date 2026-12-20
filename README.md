# Perseguidor-qx

Robô perseguidor de linha com sucção por EDF (QX-Motor 30 mm), placa base própria em fenolite, feito para o Perseguidor de Linha do TRIF 2026 (regras da RoboCore).

> Foto do robô: pendente (vai para [`docs/imagens/`](docs/imagens/)).

- **ESP32-C3 SuperMini**, firmware próprio (`firmware/principal/`), console pela USB e pelo Bluetooth, com app para o PC (`app/`)
- **TB6612FNG** para os dois motores; rodas de Ø22 mm
- **Barra de sensores QRE-8D** (RoboCore, 8× QRE1113) lida por um módulo **CD74HC4067** no conector da barra, presa em braços impressos à frente da placa (desde 28/11/2026; até 27/11 era a barra V1, de 12 sensores)
- **EDF QX-Motor 30 mm** (motor QF1611 de 7000 KV, para 3S) por ESC, presa num anel impresso com a entrada a ~2 mm do chão; chave SW2 no sinal do ESC
- **Módulo de início** por IR: KY-022 (controle NEC do kit e padrão RC5 do startmodule.com)
- **Mini360** para o 3,3 V; bateria LiPo 3S no **XT60**; chave SW1 na lógica ou, na placa de 09/12, chave geral por MOSFET

**Como o robô foi feito**, da primeira placa ao pós-TRIF: [`docs/relatorio/`](docs/relatorio/README.md) (rascunho do relatório, em Markdown, para virar PDF no Overleaf).

## Onde encontrar
| Para… | Abra |
|---|---|
| ver o mapa de pinos, as redes e ajustar o Mini360 | [`eletronica/README.md`](eletronica/README.md) |
| saber qual versão da placa usar e como exportar o Gerber | [`eletronica/easyeda/`](eletronica/easyeda/README.md) e [`eletronica/fabricacao/`](eletronica/fabricacao/README.md) (Gerber ainda falta) |
| imprimir as peças (anel da EDF, braços da barra) | [`mecanica/stl/`](mecanica/stl/) e [`mecanica/README.md`](mecanica/README.md#o-que-imprimir) |
| parafusos e ordem de montagem | [`mecanica/README.md`](mecanica/README.md#ferragens) |
| gravar o firmware (SW1 e SW2 desligadas) | [`firmware/README.md`](firmware/README.md#gravar) |
| usar o robô: botões, bipes, controle IR | [`firmware/README.md`, "Uso"](firmware/README.md#uso) |
| testar a barra na bancada | [`firmware/teste_barra/`](firmware/teste_barra/) |
| comprar os componentes | [`docs/BOM.md`](docs/BOM.md) |
| anotar medidas e testes | [`docs/testes.md`](docs/testes.md) |
| ajustar pelo PC (site no Chrome ou Edge: USB, Bluetooth, simulado) | [`app/README.md`](app/README.md) |

## Estado (10/12/2026)
- [x] Placa **Galiléia3** (17/11) montada e levada ao TRIF 2026. Lá estourou a trilha do VBAT que alimenta o TB6612 e o cobre do pad do ESC+ se desgastou
- [x] Placa refeita depois do TRIF, de 01 a 03/12: potência com trilhas largas e pads do ESC colados ao XT60 → **Scooby** (folgas para transferência térmica) → **procopio3** (plano de GND com ilhas). Esquemático e PCB conferidos ([`eletronica/README.md`, "Versões da placa"](eletronica/README.md#versões-da-placa))
- [x] procopio3 com **chave geral por MOSFET** (Q1, 09/12): só no PCB; o esquemático ainda não tem o Q1 ligado
- [x] Barra trocada da V1 para a **QRE-8D** (28/11), com firmware, simulador, app e braços impressos acompanhando
- [x] Anel da EDF e braços da barra (V1 e QRE-8D): scripts e STL (`mecanica/`). O robô não usa patins
- [x] Firmware de competição rodando no robô desde 18/11; passa no simulador e no teste do IR (de novo em 10/12, com a QRE-8D)
- [x] App do celular (Web Bluetooth) com o número de sensores vindo do firmware
- [x] Site para o PC (20/12): os três robôs pela USB, HC-05 ou Bluetooth LE, com simulado e testes automáticos ([`app/`](app/README.md))
- [ ] Gerber, `esquematico.pdf` e a placa nova montada
- [ ] Ajuste na pista (ganhos, freio, EDF) e os modos de teste do firmware desligados

## Pendente
Decisões e tarefas que dependem do EasyEDA, da bancada ou da pista:
- [ ] escolher a placa a fabricar: procopio3 de 03/12 (completa) ou a de 09/12 com a chave MOSFET (falta ligar o Q1, o R5 e o R6 no esquemático) → [`eletronica/easyeda/`](eletronica/easyeda/README.md)
- [ ] abrir a escolhida no EasyEDA, reconstruir o plano de GND (Shift+B), rodar o DRC e exportar Gerber e `esquematico.pdf` → [`eletronica/fabricacao/`](eletronica/fabricacao/README.md)
- [ ] medir na QRE-8D, com paquímetro, a distância entre os furos e da linha dos furos à dos sensores antes de imprimir os braços → [`mecanica/README.md`](mecanica/README.md#braços-para-a-qre-8d)
- [ ] medir o TB6612 do TRIF (VM–GND) antes de reaproveitar; conferir o botão 1 da placa → [`docs/testes.md`](docs/testes.md)
- [ ] voltar `SEM_CALIBRACAO` e `LARGADA_AUTO` para 0 antes de competir → [`firmware/README.md`](firmware/README.md#modos-de-teste-configh)
- [ ] lista de componentes definitiva, com motores e ESC → [`docs/BOM.md`](docs/BOM.md)
- [ ] fotos do robô montado → [`docs/imagens/`](docs/imagens/)
- [ ] conferir o site com o robô de verdade e ligar o GitHub Pages → [`app/README.md`](app/README.md#conferir-no-robô-de-verdade)
- [ ] APK Android (depois do PC) → [`app/README.md`](app/README.md#pendente-apk-android)

## Estrutura
```
Perseguidor-qx/
├── app/             site para ajustar os robôs pelo PC (Web Serial e Web Bluetooth)
├── docs/
│   ├── BOM.md       lista de componentes
│   ├── testes.md    roteiro e registro do que foi medido
│   ├── imagens/     figuras usadas nos READMEs e no relatório
│   └── relatorio/   relatório da confecção do robô (Markdown → Overleaf)
├── eletronica/
│   ├── easyeda/     projetos .epro: versões atuais no topo, anteriores em historico/
│   ├── fabricacao/  Gerber (falta)
│   └── ferramentas/ scripts que leem o .epro; geradores/ = alterações feitas por script
├── firmware/
│   ├── principal/   firmware de competição (ESP32-C3)
│   ├── teste_barra/ teste de bancada da barra, na placa
│   ├── testes/      simulador e teste do IR, no PC
│   └── legado/      testes da barra V1 numa ESP32-S3
└── mecanica/
    ├── scripts/     geradores em Python do anel da EDF e dos braços
    └── stl/         peças para imprimir e DXF dos furos da placa
```

Projetos irmãos: o perseguidor [RUSH - Dreamcast](https://github.com/therickmatos/Perseguidor-de-linha), de onde vem o controle do firmware, e o seguidor [RUSH - SATURN](https://github.com/therickmatos/Seguidor-de-linha), de onde vêm o teste da barra e a barra V1.

## Licença
GNU Affero General Public License v3.0 ([`LICENSE`](LICENSE)). O firmware é derivado do [EVA-RT](https://github.com/EXOTIC-TEAM-MX/EVA-RT) (© EXOTIC TEAM MX, AGPL-3.0), pelo firmware do Dreamcast, e mantém a mesma licença.
