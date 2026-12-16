# Handoff: preview 3D do Perseguidor-qx (16/12/2026)

Trabalho interrompido no meio. Este arquivo tem o que já foi feito, os dados levantados e o plano para quem continuar. **Nenhum código do preview foi escrito ainda.** Este arquivo pode sair quando o preview estiver pronto (o conteúdo útil vai para `mecanica/preview_3d/README.md`).

## Pedido
O usuário mandou a imagem de 4 vistas (2×2: perspectiva 3/4, explodida por material, de cima, de baixo) feita para o seguidor de linha RUSH - SATURN e pediu:

> "PReciso de uma para o perseguidor. Considere nossos componentes, placa atual, fenolite, e gere um preview preciso, assim como foi feito no em anexo."

Entregar: GLB do robô + visualizador + a imagem de 4 vistas, no mesmo formato do Saturn, com a placa atual (procopio5) em **fenolite de face simples feita em casa** (cobre só embaixo, sem máscara nem serigrafia) e os componentes reais. Mandar a imagem final ao usuário.

## Branch
`claude/elegant-hamilton-hydups` (commitar e enviar só nela; PR só se o usuário pedir).

- Avançada até `claude/brave-cerf-lttrh2` (9152aa4) e com o merge `6daed69` de `claude/practical-euler-ad8nmm` (procopio4 e procopio5, 10/12):
  - `eletronica/easyeda/ProPrj_procopio5_2026-12-10_chave_mosfet.epro` (igual ao `procopio5_chave_mosfet.epro` da raiz do practical-euler);
  - `docs/imagens/procopio5_chave_mosfet_placa.png` e `..._detalhe.png`;
  - o `ProPrj_procopio3_2026-12-09_chave_mosfet.epro` e as imagens da procopio3 continuam (o git tinha sobrescrito as imagens pela detecção de renomeação; foram restauradas).
- **Falta documentar a procopio5** em `eletronica/README.md` (tabela de versões), `eletronica/easyeda/README.md` e `docs/BOM.md`: Q1 mudou de lugar, Mini360 centrado, jumpers retos, esquemático corrigido (BAT−, SW_ON, VBAT), R5 10 kΩ e R6 100 kΩ PTH em pé, `confere_pcb.py` = 77 pads, 0 diferenças.

**Placa atual = procopio5**: é a mais nova e a única da chave MOSFET com esquemático = PCB (`python3 eletronica/ferramentas/confere_pcb.py` → "pads conferidos: 77 diferencas: 0").

## Referência (Saturn)
Repositório irmão `therickmatos/seguidor-de-linha`, branch `claude/festive-curie-40nbkt` (anexar com `add_repo`, só leitura):

- `ferramentas/pecas_3d/modelo_3d.py` (832 linhas): materiais PBR `MAT` com `_mat(nome, cor, metal, rug, alfa)`; textura da placa a partir do Gerber; `malha_placa` separa faces de cima/baixo/borda com UV planar; `suavizar` (smooth_shade 32°), `tm`, `caixa`, `cil_eixo`, `tubo` (fio Catmull-Rom), `motor_1020`, `pneu_silicone` (CrossSection.revolve); classe `Cena` (trimesh.Scene, nó raiz `robo` com z do robô → y do glTF e mm → m; `peca(no, partes, matriz, chave)` reaproveita geometria; `gravar` escreve o GLB e `pecas.json` via `descrever(no)` → `{"nome","info","material","explode":[dx,dy,dz],"grupo"}`; tabela `PECAS` por prefixo; dx troca de sinal para `_esq`).
- `mecânica/preview_3d/index.html` (473 linhas): visualizador three.js 0.160 (GLTFLoader, OrbitControls, RoomEnvironment), tema escuro, cabeçalho com fichas, lista lateral por grupo, ficha da peça, barra de comandos (vistas perspectiva/cima/baixo/lado/frente/trás, Explodir, Por material, Girar), `COR_MAT`, chão em y = −0,0040, carrega o GLB ou um .txt base64; expõe `window.vista`, `setExplode`, `limpo`, `setMaterial`, `_dbg`, `pronto` para as figuras.
- `ferramentas/pecas_3d/figuras_3d.py` (158 linhas): servidor HTTP local + Chromium com `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, viewport 1600×1000, escala 2; vistas `vista_3-4` (limpo, perspectiva), `vista_explodida_por_material` (setExplode(1), setMaterial(true), vista('tras')), `vista_cima`, `vista_baixo` (fundo `#2b2c2e`); opção `--three` para servir o three.js local no lugar do CDN; `recorte()` + `montar()` 2×2 com 8 px de espaço, fundo (14,15,16), JPEG qualidade 90.
- `mecânica/preview_3d/README.md`: modelo do README a escrever.

## Ambiente (contêiner na nuvem)
- `pip install numpy trimesh manifold3d shapely pillow scipy matplotlib playwright` (o contêiner não guarda o que foi instalado). manifold3d 4.0: `Manifold.cube(size, center)`, `Manifold.cylinder(h, r_low, r_high, segs)`, `.translate/.rotate(graus)/.mirror/.transform(3×4)/.to_mesh()` (`vert_properties[:, :3]`, `tri_verts`), `CrossSection([pts]).extrude(h)/.revolve(segs)`.
- `cdn.jsdelivr.net` e `fonts.googleapis.com` são bloqueados: para renderizar, `npm pack three@0.160.0` e servir `package/build` e `package/examples/jsm` localmente (o index.html publicado pode continuar apontando para o CDN, como no Saturn).
- Chromium: `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` (passar `executable_path`, `--no-sandbox`; não rodar `playwright install`).

## Plano de arquivos
1. `mecanica/scripts/modelo_3d.py` → `mecanica/preview_3d/perseguidor_qx.glb` + `pecas.json`.
2. `mecanica/preview_3d/index.html` (adaptar o do Saturn: título Perseguidor-qx; fichas: base 139,7 × 78,1 mm, ESP32-C3 SuperMini, TB6612FNG, EDF QX 30 mm, QRE-8D, 3S; chão em y = −0,006; vistas reajustadas; materiais PCB (fenolite) / PLA / Componente / Comprado).
3. `mecanica/scripts/figuras_3d.py` → `mecanica/preview_3d/vista_*.jpg` e `perseguidor_qx_4_vistas.jpg` (2×2 como a do anexo).
4. `mecanica/preview_3d/README.md`, links no `README.md` e no `mecanica/README.md`; documentar a procopio5 (acima); commit, push, mandar a imagem ao usuário.

Decisões: tudo desenhado no script (sem STEP do KiCad); textura da placa rasterizada do `.epcb` (não há Gerber no repositório); bateria, ESC, módulo CD74HC4067 e cabos Dupont ficam fora (posição não definida no projeto; dizer isso no README, como o Saturn fez com a bateria).

## Dados da placa (procopio5)
`.epro` é zip; PCB em `PCB/*.epcb` (JSON por linha, em **mil**), footprints em `FOOTPRINT/*.efoo`. O parser de `eletronica/ferramentas/folgas_pcb.py` (classe `Placa`, `forma_pad`) serve de base.

- `COMPONENT`: `[id, _, camada, x, y, giro]`; `ATTR` dá Designator e Footprint. Pad do footprint: `[.., num(5), px(6), py(7), giro(8), furo(9), forma(10)]`; posição na placa `x = X + px·cos a − py·sin a`, `y = Y + px·sin a + py·cos a` (px espelhado se camada 2). Formas: ELLIPSE, RECT, OVAL (OVAL é oblongo).
- `PAD` livre (camada 12): `x = r[6], y = r[7], giro r[8], furo r[9], forma r[10]`; é cobre se tem rede ou `r[16] == 1`, senão é furo sem cobre.
- `LINE` camada 2 = trilha (cobre embaixo), camada 1 = jumper de fio na face de cima; `r[5..8]` pontas, `r[9]` largura.
- `POLY` camada 11 = contorno. `POURED` (20 linhas, plano de GND): `r[5]` = lista de anéis `[x, y, 'L', x, y, ...]` em **unidades de 10 mil** (×10 → mil); anel 0 = contorno, os outros = furos (ilhas são linhas próprias). Unir POURED + trilhas + pads e tirar os furos = cobre.
- Camada 3 = serigrafia de cima (só para medir; a placa caseira não tem serigrafia).

**Referencial do robô** (mm): origem no centro da turbina (−20, 10) mil; `x_mm = (x + 20)·0,0254`, `y_mm = (y − 10)·0,0254`; +x direita, +y frente (lado do U5 e da barra), z para cima, z = 0 na face de cima, placa de 1,5 mm (z −1,5…0), chão em z = −6,0. GLB em metros com +y para cima.

Contorno (mil): `-2470,160 -2770,535 -2770,1385 -2620,1535 -1145,1535 -1045,1710 1005,1710 1105,1535 2580,1535 2730,1385 2730,535 2430,160 2430,-1140 2280,-1265 1430,-1265 1330,-1365 -1370,-1365 -1470,-1265 -2320,-1265 -2470,-1140` → x ±69,85 mm, y −34,925…43,18 mm.

| Ref. | x, y (mil) | giro | footprint / peça | notas para o modelo |
|---|---|---|---|---|
| C2 | −1755, 1320 | 180 | CAP-TH L5,0 W2,5 P5,00 | 100 nF cerâmico radial; pads ±98,42 |
| C3 | 2244,27, 520 | 180 | CAP-TH BD10,0 P5,00 | 470 µF 25 V Ø10 × 12,5; pads ±100; pad 1 = + (sinal "+" da serigrafia em −160,0 local) → depois do giro o + fica em +x (x = 2344) e a faixa do − em −x |
| R3 | −1932,165, 1035 | 0 | resistor axial 1/8 W | pads em 0 e 354,33 (9,0 mm); corpo da serigrafia 78,74…275,59 × ±39,37 |
| R4 | −1530, −305 | 90 | idem | |
| SW1 | 2245, 39,37 | 270 | SS12D00G3 | 3 pads a −98,43 / 0 / 98,42; corpo ±173,2 × ±76,8; alavanca em x −60…−20 |
| SW2 | −1950, −127,83 | 90 | idem | |
| U1 | −1770, 495 | 90 | ESP32-C3 SuperMini | pads em x ±300, y 350…−350 (1–8 à esquerda de cima para baixo, 9–16 à direita de baixo para cima); contorno x ±354,33, y −486,61…407,09 e a USB-C até 458,27 em x ±177,16 (+y local → −x na placa); BOM: "com barras de pinos" |
| U2 | 1692,91, −157,48 | 180 | módulo TB6612FNG 16 pinos | pads x −149,8 e 460,43, y 120,67…−579,33; contorno x −215…530, y 175…−635 (18,9 × 20,6 mm); marca do pino 1 em (−80, 135) |
| U3 | 2250, 1168,43 | 0 | Mini360 | pads ±299,21 × ±177,17: 4 = IN+ (VBAT, +x+y), 3 = IN− (+x−y), 2 = OUT+ 3V3 (−x+y), 1 = OUT− (−x−y); contorno ±354,33 × ±226,38 (18 × 11,5 mm) |
| U4 | 1600, 1168,43 | 90 | XT60PB-M (vertical) | pads ±141,73 (7,2 mm), furo 177 mil; pad 1 = VBAT (+x local → +y, y = 1310), pad 2 = BAT− (y = 1026,7); contorno x −313,8…316,1, y ±159,4; chanfro da serigrafia no lado −x local (pad 2) |
| U5 | −15, 1530 | 0 | 1×8 fêmea | pads −350…350 a cada 100; pino 1 em −350 |
| U6 | −2350, 1315,39 | 0 | HDR1X3 | pads em (5,5), (105,5), (205,5); KY-022 com o receptor para +y (o README diz que ele não foi virado para a SuperMini) |
| U7 | −1715, −232,835 | 90 | HDR1X3 | sinal do ESC (macho) |
| U8 | −1120, −1140 | 0 | botão 6×6×6 | pads ±127,95 × ±88,58 |
| Q1 | 1462,12, 669,29 | 0 | IRLB3034PBF TO-220 em pé | pads −100/0/100 (OVAL 59,8 × 133,9; pad 1 RECT); corpo y −59…118, aba metálica em +y (85…118) |
| R5 | 2530, 432,48 | 90 | R PTH em pé P5,08 | pads 0 e 200; corpo em pé sobre o pad 1 (círculo r 52) — 10 kΩ |
| R6 | 1929,13, 675,02 | 180 | idem | 100 kΩ |

Pads livres e furos (mil):
- ESC: VBAT (1275, 1310,16) e GND (1275, 1026,70), Ø216,5, furo 86,6.
- Motores: M_ESQ_B (−1415, −540), M_ESQ_A (−1415, −790), M_DIR_B (1385, −790), M_DIR_A (1385, −540); pad 60, furo 36.
- Jumpers de cima (LINE camada 1, 31,5 mil; "fio de cobre rígido" no BOM): GATE (1362,11, 535,43)–(1690, 535,43); GATE (1929,13, 822)–(2530, 822); GND (1440, 822)–(1825, 822); 3V3 (1085, 985)–(1085, 1230).
- Sem cobre: suporte dos motores Ø2,4 em (2281,57, −315), (2281,57, −1015,2), (−2320, −315) e (−2320, −1015,2) (18 mm entre furos); braços Ø2,05 em (885,12, 1610) e (−925,12, 1610) (45,98 mm); turbina Ø38 em (−20, 10); abas do anel Ø4 em (815,35, −472,28), (−855,35, −472,28), (−20, −954,57).
- Serigrafia dos motores: N20, eixo em y = −665 mil (−17,145 mm no robô); o esquerdo vai de x = −2470 (frente da caixa, na borda) a −1420: caixa −2470…−2095, lata −2095…−1520, tampa −1520…−1420; o direito espelhado (1381…2431). Os terminais da tampa ficam logo ao lado dos pads M_* (±3,175 mm do eixo).

## Mecânica
- **Anel**: `mecanica/stl/anel_edf_qx30_furo34.4.stl` já está no referencial da placa (z = 0 na face de cima, centro na turbina; abas a 210/270/330° e r 24,5; orelha a 300°, aperto em r 23,5, z 9,5; altura 14). Ferragens: 3× M3×8 com a cabeça por baixo da placa e parlock em cima da aba (aba de 2,5 mm); M3×12 de aperto + porca no rebaixo sextavado. Tudo em PLA (cor ilustrativa).
- **EDF QX-Motor 30 mm**, 6 pás, QF1611 7000 KV: duto Ø34, boca Ø37,5 × 5 mm de z −4 a +1 (entrada a 2 mm do chão), entra por baixo; comprimento estimado ~38 mm (não achei medida confirmada). Ar entra por baixo: rotor perto da boca (visível na vista de baixo), motor e estator em cima.
- **Braços**: `import gerar_bracos; gerar_bracos.usar('qre8d')`; `braco_3d(-1)` e `braco_3d(+1)` (malhas trimesh); origem no furo da frente da placa (x = ∓22,99, y = 40,64 mm), z = 0 na face de cima. No braço `BORDA = 3,8` (medido na Galiléia3), mas o `.epro` (Galiléia3, procopio3 e procopio5) tem o furo a **2,54 mm** da borda da frente: o batente fica ~0,7–1,3 mm à frente da borda e não encosta. Pôr o braço com o furo oblongo no fim (−0,6 mm em y) e **avisar o usuário** dessa diferença. Ferragem: M2,5×8 + porca.
- **QRE-8D** (`QRE_*` do gerar_bracos): no furo marcado "10" = 103,2 mm à frente do furo da placa; placa 75 × 12,74 × 1,6, furos em x ±34,95 a 2,54 mm da borda de trás, sensores 7,4 mm à frente dos furos, 8 a 9,525 mm; por baixo dos braços: face de cima em z = 0, placa z −1,6…0, QRE1113 até z ≈ −3,3 (2,7 mm do chão). M2×8 com a cabeça por baixo e a porca em cima do braço. J4 de 11 pinos (para cima) no meio; cor da placa ilustrativa.
- **Motores**: N20 inferido pela serigrafia (12 × 10 mm, eixo 5 mm acima da placa → roda Ø22 dá a face de cima a 6 mm do chão, como nos scripts), suporte metálico em Ω com os furos a 18 mm (inferido). Eixo D Ø3 saindo pela borda; fios vermelho/preto curtos dos terminais aos pads M_*.
- **Rodas**: Ø22 (BOM), modelo indefinido → cubo + pneu de silicone ~8 mm de largura, ilustrativo.

## Modelos dos componentes (desenhar no referencial do footprint, girar e transladar)
SuperMini (placa preta 22,5 × 18 × 1, ESP32-C3, USB-C, botões, antena) sobre barra de pinos (espaçador 2,5 mm); TB6612 (módulo vermelho, SSOP-24, capacitores) sobre barra de pinos; Mini360 (verde, ~2 mm acima, SOIC-8, indutor, trimpot); XT60 amarelo em D com os pinos dourados (altura estimada ~12–14 mm); U5 fêmea 8,5 mm; KY-022 em pé (receptor para +y); U7 macho; U8 6×6×6; SS12D00G3; R3/R4 azuis deitados; R5/R6 em pé; C2 amarelo; C3 preto com faixa e cruz no topo; Q1 TO-220 em pé com a aba em +y; jumpers de cobre nu; soldas e pontas dos terminais por baixo.

Textura da placa (~20 px/mm, supersample 2×): embaixo fenolite (marrom-claro ~#C8A165 com ruído) + cobre nu (metálico, ~(0,95, 0,60, 0,40)) de POURED ∪ trilhas ∪ pads − furos; em cima só fenolite com os furos escuros; borda marrom mais escuro. Furos de verdade na malha só para os sem cobre (turbina, anel, braços, suportes).

## Avisar o usuário no fim
- Placa escolhida: procopio5 (motivo acima).
- Braço: furo a 2,54 mm da borda no `.epro` × `BORDA = 3,8` no braço.
- BOM diz R3/R4 "1206", mas o footprint da procopio5 é axial PTH de 9 mm (conferir); README diz "C3 com o + embaixo (lado da SW1)", mas na procopio5 o + fica à direita (+x).
- XT60: o lado do chanfro segue a serigrafia do footprint (pad 2 = BAT−).
- Ilustrativo/estimado: motores N20 e suporte, rodas, cores dos módulos e da QRE-8D, altura do XT60, comprimento da EDF; fora do modelo: bateria, ESC, módulo CD74HC4067 e cabos.
