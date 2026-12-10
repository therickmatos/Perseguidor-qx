# Mecânica — peças para imprimir e montar

| Seção | O que tem |
|---|---|
| [O que imprimir](#o-que-imprimir) | STL de `stl/`, quantidades e versões |
| [Configuração de impressão](#configuração-de-impressão) | como colocar cada peça na mesa |
| [Ferragens](#ferragens) | parafusos e porcas |
| [Ordem de montagem](#ordem-de-montagem) | anel da EDF e braços da barra |
| [Braços para a QRE-8D](#braços-para-a-qre-8d) | versão dos braços para a barra da RoboCore e o que medir nela |
| [Gerar de novo](#gerar-de-novo) | scripts de `scripts/` |

Referências usadas nos scripts: base de fenolite de 1,5 mm, motores por cima da placa, rodas de Ø22 mm (face de cima da placa a ~6,0 mm do chão). Ângulos do anel: 0° = direita (+x), 90° = frente (+y, lado da barra e da bateria).

## O que imprimir
Tudo em PLA.

| Arquivo (`stl/`) | Qtde | Função |
|---|---|---|
| `anel_edf_qx30_furo34.4.stl` | 1 | anel de fixação da EDF QX-Motor 30 mm, furo Ø34,4, sem entalhe (a versão da figura abaixo) |
| `anel_edf_qx30_A_furo34.3.stl` | 1 | o mesmo anel com furo Ø34,3, 1 entalhe de identificação na orelha |
| `anel_edf_qx30_B_furo34.5.stl` | 1 | o mesmo anel com furo Ø34,5, 2 entalhes |
| `placa_impressao_anel_A_e_B.stl` | — | A e B lado a lado, para imprimir os dois de uma vez |
| `bracos_barra_12cm_M2.5_M2.stl` | 1 par | braços da barra V1, 120 mm, furos para a barra de 50 a 110 mm a cada 10 mm (a V1 saiu em 28/11) |
| `bracos_barra_M2.5_M2.stl` | 1 par | barra V1, versão longa: furos de 50 a 185 mm a cada 5 mm |
| `bracos_qre8d_M2.5_M2.stl` | 1 par | braços para a **QRE-8D da RoboCore**, com a extensão da de 12 cm: 121 mm, furos marcados 5 a 11 (ver [QRE-8D](#braços-para-a-qre-8d)) |

- O corpo do duto da EDF mede Ø34,0 (folha de dados = medido). O anel A aperta mais que o B; o de 34,4 fica no meio. Imprimir um, testar o encaixe e só então escolher.
- Cada anel pesa ~6,5 g em PLA. Os braços: 11,4 g (12 cm), 16,9 g (longo) ou 10,6 g (QRE-8D), maciços.
- Os números na lateral dos braços são a distância do furo da placa ao furo da barra, em cm. Nos da QRE-8D, o número é o furo equivalente da V1 (os sensores ficam no mesmo lugar).
- `anel_turbina_placa.dxf`: furo Ø38 da turbina, os 3 furos Ø4 das abas e o contorno do anel, para a placa (ver `eletronica/fabricacao/`).

![Anel de fixação da EDF, furo Ø34,4](../docs/imagens/anel_edf_qx30_furo34.4.webp)

## Configuração de impressão
- **Anel:** com a aba na mesa, sem suporte (o rebaixo da boca da turbina tem chanfro de 45°).
- **Braços:** já saem na posição de impressão: face de cima do braço na mesa, batente para cima, sem suporte. Nos da QRE-8D o rebaixo e os apoios também ficam para cima.
- Os furos já têm folga para o PLA: Ø3,4 nas abas do anel (M3), Ø3,5 no aperto, Ø2,9 no pé dos braços (M2,5) e Ø2,4 nos furos da barra (M2; a impressora fecha uns 0,1–0,2 mm).
- Sugestão, a conferir na primeira peça: bico de 0,4 mm, camada de 0,16–0,2 mm, 4 perímetros e preenchimento alto no anel (a orelha trabalha sob o aperto do M3×12).

## Ferragens
| Item | Qtde | Onde |
|---|---|---|
| Parafuso M3 × 8 | 3 | abas do anel: cabeça por baixo da placa |
| Porca M3 parlock | 3 | em cima das abas |
| Parafuso M3 × 12 | 1 | aperto da braçadeira (orelha do anel) |
| Porca M3 | 1 | presa no rebaixo sextavado da orelha |
| Parafuso M2,5 × 8 + porca | 2 | pé dos braços nos furos da frente da placa (45,98 mm entre furos) |
| Parafuso M2 + porca | 2 | barra nos braços (braço de 4 mm + barra de 1,6 mm + porca: ~8 mm). Na QRE-8D também: M2 × 8 |

## Ordem de montagem
**Anel da EDF** (pela geometria do `gerar_anel.py`):
1. Furar a placa pelo DXF: Ø38 para a turbina e 3× Ø4 para as abas.
2. Testar o anel no duto antes de montar: tem de entrar justo e travar com o M3×12.
3. Pôr a porca M3 no rebaixo sextavado da orelha.
4. Apoiar o anel na placa (aba na face de cima) e colocar os 3 M3×8 por baixo, com as parlock **sem apertar**.
5. Encaixar a EDF por baixo da placa, pelo furo de Ø38, até a boca alargada (Ø37,5) assentar no rebaixo do anel. A entrada da turbina fica a ~2 mm do chão.
6. Apertar o M3×12: a braçadeira fecha e puxa as abas (até ~0,5 mm no A, ~0,8 mm no B; os furos de Ø4 da placa dão essa folga).
7. Só então apertar as 3 parlock.

**Braços da barra** (barra V1; para a QRE-8D, ver [Braços para a QRE-8D](#braços-para-a-qre-8d)):
1. Pé de cada braço no furo da frente da placa, com M2,5 × 8. O furo do pé é oblongo (±0,6 mm): empurrar o braço para trás até o batente encostar na borda da frente da placa e apertar. O batente impede o braço de girar.
2. Barra nos dois braços, no mesmo furo dos dois lados, com M2. Os 12 sensores ficam à frente dos furos da barra.
3. Ligar o cabo da barra no conector 1×8 da placa (ordem em `eletronica/README.md`).

Falta escrever: motores e rodas, bateria e a passagem dos cabos.

## Braços para a QRE-8D
Em 28/11 a nota era que a QRE-8D, de 75 mm, não cabia nos furos dos braços de 12 cm (89,25 mm entre eles) e precisaria de uma travessa. Os braços abaixo (01/12) resolvem isso sem travessa. A recomendação de 28/11 continua: sensores a ~3 mm do chão e na posição planejada para a V1 (o simulador usa 107 mm do eixo; mais perto piorou).

Desde 28/11/2026 a barra é a **QRE-8D da RoboCore** (8 sensores em linha reta a 9,525 mm, placa de 75 × 13 mm), no lugar da V1. Ela tem 2 furos para M2 nas pontas, a ~69,9 mm um do outro: os braços de 12 cm (furos a 89,25 mm) não servem. `bracos_qre8d_M2.5_M2.stl` é a versão de 12 cm refeita para ela:
- **mesma extensão:** no furo marcado "n", a linha dos sensores fica a n × 10 + 10,6 mm do furo da placa, onde ficavam os sensores do centro da V1 no mesmo furo (110,6 mm no "10"). Como os sensores da QRE-8D ficam ~7,4 mm à frente dos furos dela, os furos do braço andam 10,6 − 7,4 = **3,2 mm** para a frente (53,2 a 113,2 mm). O braço tem 121 mm do fundo do pé à ponta (1 mm a mais que o de 12 cm);
- **mesmo pé:** furo oblongo para M2,5, batente na borda da frente da placa;
- o trecho reto fica em cima da ponta da QRE-8D, de 30,5 a 40,5 mm do meio da placa. Entre os braços sobram **60,9 mm** livres para o J4 e os fios;
- **furos oblongos** (±0,75 mm para os lados): entram furos de 68,4 a 71,4 mm um do outro;
- **rebaixo de 1 mm** por baixo do trecho reto, em cima da QRE-8D, para não apertar os componentes da face de cima. Ela encosta só num apoio na frente de cada furo e no trilho de fora (2,5 mm, na ponta da placa, com 0,5 mm de folga);
- **altura:** a QRE-8D fica pendurada por baixo dos braços, como a V1. Face de cima da placa a ~6,0 mm do chão, QRE-8D de 1,6 mm e sensores de ~1,6 mm: sensores a ~2,8 mm do chão (a Pololu indica 3 mm).

![Braços da QRE-8D, barra no furo "10"](../docs/imagens/bracos_qre8d.png)

Montagem:
1. Pé de cada braço no furo da frente da placa, como nos outros (M2,5 × 8, batente encostado na borda).
2. QRE-8D **por baixo** dos braços, com os sensores para baixo e **para a frente** (furos dela atrás da linha dos sensores), no mesmo furo dos dois lados. M2 × 8 com a cabeça por baixo da QRE-8D e a porca em cima do braço (ou o contrário; o que ficar por baixo desce ~1,6 mm, à altura dos sensores, e não pode ter arruela).
3. O J4 com os pinos **para cima** (lado dos componentes) ou com os fios soldados direto: pino para baixo bate no chão. Ligação em `eletronica/README.md`.

**A conferir com paquímetro** na QRE-8D antes de imprimir (parâmetros `QRE_*` no começo do `gerar_bracos.py`; depois rodar `python3 mecanica/scripts/gerar_bracos.py qre8d`):
| Medida | Adotado | De onde veio |
|---|---|---|
| distância entre os furos (centro a centro) | 69,9 mm | desenho da Pololu QTR-8x, cota 69,9 [2750 mil] sem legenda; = 74,9 − 2 × 2,5 |
| da linha dos furos à linha dos sensores | 7,4 mm | leitura das cotas sem legenda da Pololu: 12,7 − 2,54 (furos à borda de trás) − 2,8 [109] (sensores à borda da frente). Se os furos estiverem no meio da largura, fica ~3,8 e a barra vai ~3,6 mm mais para trás que a V1 no mesmo furo |
| da linha dos furos à borda de trás / da frente | 2,54 / 10,2 mm | mesma leitura |
| componentes da face de cima perto dos furos | ≤ 1 mm | não achei; o rebaixo é de 1 mm |
| comprimento × largura | 75 × 13 mm | RoboCore (a Pololu dá 74,9 × 12,7) |
| entre sensores / da ponta ao 1º sensor | 9,525 / 4,1 mm | Pololu (0,375" e cota 4,1 [162]) |
| onde fica o J4 | entre os braços | não achei; precisa caber nos 60,9 mm do meio |

## Gerar de novo
Precisa de `numpy`, `shapely`, `trimesh`, `manifold3d`, `matplotlib` e, para o DXF, `ezdxf`.

```bash
pip install numpy shapely trimesh manifold3d matplotlib ezdxf
```

```bash
python3 mecanica/scripts/gerar_anel.py
```

```bash
python3 mecanica/scripts/gerar_bracos.py
```

Os dois gravam em `mecanica/stl/` (o do anel aceita outra pasta como argumento; o dos braços aceita `longo`, `12cm` ou `qre8d` para gerar só uma versão). `python3 mecanica/scripts/gerar_bracos.py figura` refaz a figura dos braços da QRE-8D em `docs/imagens/bracos_qre8d.png`. As medidas de entrada estão no começo de cada script. Os arquivos de referência que os scripts também gravam (`bracos_montados_referencia*.stl`, braços na posição montada, e `anel_2d.json`) ficam fora do git.

Os STL atuais saíram desses scripts e são idênticos, byte a byte, aos enviados em 17/11/2026: o anel de 34,4 (variante `figura` do `gerar_anel.py`: folga 0,4, sem entalhe) e os braços de 12 cm. Os da QRE-8D são de 01/12/2026; a versão `qre8d` não muda os outros STL. O DXF muda só a data e os identificadores internos a cada execução.
