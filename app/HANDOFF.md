# Handoff: app dos três robôs (PC primeiro, celular depois)

Situação em 16/12/2026, no branch `claude/magical-dirac-p1aqyq`, que saiu de `claude/brave-cerf-lttrh2` (`9152aa4`). O trabalho parou a pedido no meio da base (passo 2 de 5).

**Pronto:**
- perfis dos três robôs;
- leitores das respostas;
- robô simulado;
- desenhos dos robôs e das barras;
- respostas reais dos três consoles, gravadas com o firmware compilado no PC.

**Falta:** a conexão, as telas, os testes no navegador e a documentação.

**Nada foi testado com os robôs de verdade nem com porta serial ou Bluetooth reais.** A referência é o firmware compilado no PC.

**Nenhuma página carrega os arquivos novos ainda.** O `index.html`, o `estilo.css` e o `app.js` continuam o app antigo (só o qx, só pelo Bluetooth LE), sem nenhuma mudança. O `sw.js`, o `manifest.webmanifest` e o `README.md` também não mudaram.

Este arquivo substitui o handoff anterior. O que dele ainda vale está no fim, em "Do handoff anterior".

## Pedido (Erick, 16/12)
- **App para o PC primeiro.** O celular vem depois, com as mesmas telas ou quase.
- **Escolha do robô ao abrir**, entre os três abaixo, com foto. Por enquanto pode ser um desenho no lugar da foto.

  | Robô | Tipo | Repositório |
  |---|---|---|
  | RUSH - Saturn | seguidor | `therickmatos/Seguidor-de-linha` |
  | RUSH - Dreamcast | perseguidor | `therickmatos/Perseguidor-de-linha` |
  | Perseguidor-qx | perseguidor | este repositório |

- **Manter o visual do redesenho** (o do zip, que já está no `estilo.css`).
- **Desenho da barra com os canais ao vivo**, se fizer sentido: V1 ou QRE-8D da RoboCore, escolhendo qual.
- **Avaliar a tela da "GUI BARRERA.INO"** que ele mandou e adotar o que fizer sentido, **sem fazer perguntas**. A tela tem:
  - escolha da porta e do baud;
  - teste de LEDs e de motores, com slider de PWM;
  - foto do robô e estado dos botões;
  - barras dos 16 sensores, com botão Test;
  - slider da ventoinha, com chave de risco;
  - estado do módulo de início.

## Decisões tomadas (sem perguntar, como pedido)
- **Um app só para os três robôs.** O que muda de um para outro fica em `js/perfis.js`. Os três firmwares vêm do EVA-RT 1.2.2 e falam o mesmo console de texto, com pequenas diferenças.
- **Layout:** no PC (a partir de ~1024 px), navegação lateral e terminal ao lado. No celular, as mesmas telas com as abas embaixo, como no redesenho.
- **JavaScript puro, sem build.** Cada arquivo de `js/` é um script clássico (`var X = (function(){…})()`), terminado em `if (typeof module !== 'undefined') module.exports = X;`. Ele roda na página por `<script>` e no Node nos testes.
- **Quatro jeitos de conectar:**

  | Conexão | Robôs | Navegador |
  |---|---|---|
  | Web Serial pelo cabo USB | os três | Chrome ou Edge no PC |
  | Web Serial pelo Bluetooth clássico (RFCOMM/SPP), com o HC-05 pareado | Saturn e Dreamcast | Chrome 117+ no PC; Chrome 138+ no Android, que só tem essa |
  | Web Bluetooth (Nordic UART, BLE) | qx | Chrome |
  | Simulado (sem robô, para usar e testar o app) | os três | qualquer um |

  No perfil, `conexoes: ['serial', 'simulado']` cobre o USB e o HC-05 juntos.
- **Desenho da barra: sim**, com os valores sobre os sensores, na posição real.
  - V1 (12 sensores) no Saturn e no Dreamcast; QRE-8D (8 sensores) no qx.
  - As duas barras saem de `js/geometria.js`, gerado dos arquivos de fabricação.
  - A barra é escolhida pelo número de valores do `s`, com um seletor para trocar.
- **Da GUI do Barrera, entra o que os firmwares de hoje já permitem:**

  | Na GUI do Barrera | No app |
  |---|---|
  | porta e baud | botão Conectar, a 115200 fixos |
  | barras com Test | aba Sensores, com o desenho da barra |
  | teste de motores | Testes → Rodas |
  | ventoinha com chave de risco | Testes → EDF, atrás de uma chave de segurança |
  | módulo de início | Testes → IR (Dreamcast e qx) |

  **Fica de fora**, porque precisa de comandos novos no firmware: slider de PWM dos motores, LEDs, estado dos botões ao vivo e slider da ventoinha. Quem decide é o Erick.
- **Chave de segurança na tela, no lugar do `confirm()`.** Os testes que giram as rodas ou ligam a ventoinha só ficam ativos com ela ligada.
- **Desenhos no lugar das fotos**, gerados do Gerber e do `.epro` reais (`img/<id>.svg`). Quando existir `img/fotos/<id>.jpg`, a tela deve usar a foto (ainda não feito).

## Estado dos arquivos novos
| Arquivo | O que é | Conferido |
|---|---|---|
| `js/perfis.js` | `PERFIS.saturn`, `.dreamcast` e `.qx`: o que muda de um robô para outro (detalhes abaixo) | No Node: nomes e faixas iguais à `TABELA` de cada firmware; os grupos cobrem a tabela; os padrões conferem |
| `js/leitores.js` | `Leitores`: leitura das respostas, sem DOM (detalhes abaixo) | **Só à mão**, contra as fixtures (lista abaixo). **Falta virar teste** (passo 1) |
| `js/simulado.js` | `Simulado.RoboSimulado(perfil, {dormir, agora})`: robô de mentira que responde como o firmware (detalhes abaixo) | `node app/testes/conferir_simulado.js` dá "tudo certo": 17 respostas no Saturn, 15 no Dreamcast e 22 no qx, **idênticas** às do firmware |
| `js/geometria.js` | `GEOMETRIA.v1` e `.qre8d`: contorno, furos `[x, y, d]`, sensores `[x, y]` e passo, em mm | Gerado por `img/gerar_props.py`; conferido no desenho |
| `img/saturn.svg`, `dreamcast.svg`, `qx.svg` | vista de cima de cada robô, saída do Gerber ou do `.epro`, com barra e varetas | Vistos renderizados |
| `img/gerar_props.py` | gera os SVG e o `geometria.js` (detalhes abaixo) | — |
| `testes/firmware/` | `stub/` (Arduino de mentira: tempo que anda sozinho, `Serial`, pinos), `captura_{saturn,dreamcast,qx}.cpp` (as cenas) e `capturar.sh` | Rodado nos três |
| `testes/fixtures/*.json` | texto exato de cada resposta, com o commit do firmware (tabela abaixo) | — |
| `testes/conferir_simulado.js` | compara o simulado com as fixtures | Passa |

Leitores conferidos à mão:
- `?`;
- `p`: 28 de 28 parâmetros no Saturn, 29 de 29 no Dreamcast e 26 de 26 no qx;
- `s`, `r`, `res` e `log` (120 linhas);
- calibração;
- `m`, com C5 faltando (`confere` falso);
- `ir`;
- leitura lenta.

Fixtures gravadas:

| Arquivo | Cenas | Commit do firmware |
|---|---|---|
| `saturn.json` | 31 | `02f30ba`, 17/11 |
| `dreamcast.json` | 29 | `74b8a2b`, 17/11 |
| `qx.json` | 45 | `e9ee05c`, 10/12 |

**Campos de cada perfil em `js/perfis.js`:**
- `grupos`: os parâmetros por grupo, cada um `[nome, mín, máx, passo, descrição]`;
- `def` e `ordem`, calculados dos grupos;
- `tabela`: a ordem da `TABELA` do firmware;
- `padrao`: os valores de `parametrosPadrao`;
- `recursos`, `testes` (com `fim`, `perigo` e `depoisMs`) e `log` (as colunas);
- `fimResumo`, `semPartida`, `reiniciaNaUsb`, `ble` e `float32`.

**Funções de `js/leitores.js`:**
- `linhas`, `pares`, `estado`, `nivel`, `arena` e `bateria`;
- `sensores`, `cru`, `resumo`, `registro`, `calibracao`, `mapa` e `quadroIR`;
- `espontanea`: classifica as linhas que o robô manda sozinho (fim de partida, nível, calibração, largada automática, pronto e outras).

**O que `js/simulado.js` simula:**
- o console, com as regras do firmware: 27 caracteres, espaços ignorados, maiúsculas viram minúsculas;
- os parâmetros, com `kp` e `kd` em float32 nos ATmega;
- os fluxos `s`, `r` e `ir`;
- os testes, com as mesmas pausas;
- `res` e `log`;
- os botões (`botao(1|2)`), uma partida inventada (`correr()`) e o reset da USB (`reiniciar()`).

Ele não simula a física: a barra vê uma linha que se mexe sozinha.

**Como `img/gerar_props.py` trabalha:**
- lê o contorno do GKO, com os arcos G02/G03 e sem os segmentos repetidos;
- acha os sensores da V1 pelos pads da pasta de baixo: 12 num arco de raio 180 mm, com passo de 7,80 mm.

Para rodar: `python3 app/img/gerar_props.py /home/user` (o argumento é a pasta que tem os repositórios).

**Uma cena fica de fora da conferência do simulado:** "ajuda sem calibracao" do qx, porque na captura o `temCal` foi zerado por fora do console. No simulado, o qx começa como o firmware de hoje: `SEM_CALIBRACAO 1`, `temCal` verdadeiro e barra não calibrada.

## Próximos passos (em ordem)
1. **`testes/testar.js`** (Node, sem dependências):
   - transformar em asserções as conferências dos leitores feitas à mão;
   - comparar os nomes do perfil com a resposta do `p`;
   - chamar o `conferir_simulado.js`, ou juntar os dois.
2. **`js/conexao.js`:**
   - **`TransporteSerial`:**
     - abrir com `navigator.serial.requestPort({ allowedBluetoothServiceClassIds: ['00001101-0000-1000-8000-00805f9b34fb'] })`, a 115200;
     - **Saturn e Dreamcast** (`reiniciaNaUsb`): abrir a porta reseta o ATmega, porque o DTR está ligado ao reset. Esperar ~400 ms de silêncio (no máximo ~3 s) e ler o texto do boot;
     - **qx:** **não mexer em DTR/RTS**, que comandam o reset e a gravação do ESP32-C3. Esperar ~300 ms de silêncio, porque pode chegar saída antiga do buffer de 4096 bytes, e mandar `\n`.
   - **`TransporteBLE`** (qx):
     - serviço `6e400001-b5a3-f393-e0a9-e50e24dcca9e`; RX (escrita) `6e400002-…`; TX (notificação) `6e400003-…`;
     - escrever em pedaços de 20 bytes;
     - procurar por `namePrefix: 'Perseguidor-qx'`;
     - mandar `senha=1234` (`BLE_SENHA`) e esperar "console liberado".
   - **`TransporteSimulado`:** envolve o `RoboSimulado` e chama `reiniciar()` ao abrir.
   - **`Sessao`:**
     - fila de comandos, copiando `comandoLivre`, `comando` e `fluxo` do `app.js` antigo;
     - fim de cada resposta pelo marcador: `fimResumo` do perfil, última linha do `log` começando com `0,`, linha "comandos:" do `?`. O silêncio fica só de reserva;
     - com a sessão parada, as linhas soltas vão para `Leitores.espontanea`;
     - `teclar()` para o PARAR;
     - identificar o robô pela primeira palavra do banner do `?` (`seguidor`, `perseguidor`, `Perseguidor-qx`) e avisar se não for o escolhido.
3. **Telas** (`index.html`, `estilo.css`, `app.js` novos, reaproveitando o CSS do zip):
   - **Escolha do robô:** foto, ou o SVG quando não houver foto; nome, tipo e conexões possíveis; Simulado sempre disponível.
   - **Ajustes:**
     - estado vindo do `?`;
     - parâmetros por grupo com `+`/`−`, marcando os que o robô confirmou;
     - Salvar e Padrão;
     - perfis locais, com exportar e importar JSON;
     - arena e NEC (Dreamcast e qx);
     - ajudante do `batcal` (ATmega): `batcal_novo = batcal × mV_medido / mV_lido`, na faixa 300–900.
   - **Sensores:**
     - barra desenhada com o `s` ao vivo, o erro e as flags (L X E D no Saturn, L X nos outros);
     - leitura crua `r`, comparada com o `MAPA_MUX` (quais canais variam);
     - tabela da calibração.
   - **Partida:** `res` do perfil, gráfico do `log` com as colunas do perfil, CSV e histórico.
   - **Testes:**
     - chave de segurança;
     - Rodas, esperando `depoisMs` depois de "roda DIREITA para tras";
     - EDF (qx), com o PARAR reenviado a cada ~0,7 s até "EDF desligada";
     - `m`, `ir`, `r` e `cor`.
   - **Terminal**, com histórico.
   - **Painel do robô simulado:** botão 1, botão 2, correr e controle IR.
4. **Playwright no Chromium**, já instalado (`require('playwright')`; não instalar de novo):
   - abrir por file:// e por http;
   - telas de PC e de celular;
   - os três robôs no Simulado;
   - conferir `isSecureContext` e `navigator.serial` no file://.

   As capturas servem para o relatório (`docs/relatorio/relatorio.md`, "capturas de tela do aplicativo").
5. **Documentação e publicação:**
   - `sw.js`: lista nova de arquivos e nova `VERSAO`;
   - `manifest.webmanifest`: nome neutro para os três robôs;
   - `app/README.md`: PC, celular e como testar;
   - link no "Onde encontrar" do `README.md` do Seguidor-de-linha e, se houver acesso, no do Perseguidor-de-linha.

## Fatos do protocolo (conferidos no código e nas capturas)
O texto exato de cada resposta está em `testes/fixtures/*.json`. Use as fixtures em vez de reler os `console.cpp`.

**Comum aos três:**
- 115200 baud. O console só responde com o robô parado; a tela do fim e a de "pronto" também o atendem.
- **Linha:** até 27 caracteres. A mais longa é descartada sem aviso. Espaços são ignorados e maiúsculas viram minúsculas.
- **Fim de linha:** o console mistura `\r\n` e `\n`.
- **`?`:** termina na linha "comandos:".
- **`p`:** 5 parâmetros por linha, separados por tab.
- **`nome=valor`:** ecoa `nome=valor` ou "nome desconhecido ou valor fora da faixa ('p' lista)".
- **`kp` e `kd`:** saem com 3 casas (`Print::printFloat`). Nos ATmega, as contas são em float32.
- **`log`:** 120 linhas; a última começa com `0,`.

**Diferenças entre os robôs:**

| | Saturn | Dreamcast | qx |
|---|---|---|---|
| Banner (1ª palavra do `?`) | `seguidor` | `perseguidor` | `Perseguidor-qx` |
| Barra | V1, 12 sensores | V1, 12 sensores | QRE-8D, 8 sensores |
| Erro máximo | ±5500 | ±5500 | ±3500 |
| 1000 de erro = | 7,8 mm | 7,8 mm | 9,525 mm |
| Flags do `s` | L X E D | L X | L X |
| Linha do `r` | 16 canais \| A5 A6 \| mV | 16 canais \| ir \| mV | 16 canais (12 bits) \| ir |
| Colunas do `log` | ms, erro, esq, dir, vista, cruz, marcaE, marcaD, reta | ms, erro, esq, dir, vista, faixa, reta | igual ao Dreamcast |
| Última linha do `res` | `bateria …` | `bateria …` | `ciclo max …` |
| `res` sem partida | "fim: nenhuma tentativa" | "fim: nenhuma partida" | "fim: nenhuma partida" |
| Arena e NEC | não | sim | sim |
| Conexão | USB (reseta ao abrir) ou HC-05 | USB (reseta ao abrir) ou HC-05 | USB ou BLE com senha |

**Tempos dos testes:**
- **Rodas** (não param no meio):
  - ATmega: PWM 30, 0,5 s em cada sentido; fica ocupado ~1,5 s depois da última linha;
  - qx: PWM 120, com uma linha de cabeçalho e bipes; fica ocupado ~1,9 s depois da última linha.
- **EDF (qx):** 15 s, começando 1 s depois. A tecla que chega antes de o teste olhar é descartada (`esvaziarEntrada`), por isso o PARAR tem de ser reenviado.
- **`m` (qx):** 8 s.
- **`ir`:** descarta o primeiro quadro e segue até uma tecla.
- **`s` e `r`:** seguem até uma tecla.
- **Arena:** número par de 0 a 126.

**qx com `SEM_CALIBRACAO 1`** (o `config.h` de hoje):
- o `?` diz "ok", mas o `s` responde "calibre antes".
- Com `LARGADA_AUTO 1`, em "pronto" o robô sai sozinho se vir a linha por 3 s. Ele avisa numa linha solta, e o app deve mostrar esse aviso.

## Refazer as capturas e os desenhos
**Capturas:** refazer sempre que um `console.cpp` mudar. O `capturar.sh` procura os firmwares nos repositórios irmãos; para um firmware em outro lugar, indique a pasta numa variável de ambiente. Nesta sessão, o do Dreamcast estava fora:

```bash
DREAMCAST=/home/user/therickmatos/perseguidor-de-linha/firmware/perseguidor app/testes/firmware/capturar.sh
```

Depois, conferir o simulado:

```bash
node app/testes/conferir_simulado.js
```

Se o firmware mudou, o simulado tem de mudar junto.

**Desenhos:**

```bash
python3 app/img/gerar_props.py /home/user
```

**Repositórios nesta sessão:**
- `/home/user/perseguidor-qx` (este);
- `/home/user/Seguidor-de-linha`;
- `/home/user/therickmatos/perseguidor-de-linha` (Dreamcast, só leitura).

## Decisões pendentes (do Erick)
- **Nome do app.** O manifest ainda diz "Perseguidor-qx".
- **Comandos novos no firmware** para o que a GUI do Barrera tem e os consoles não: PWM dos motores, LEDs, botões ao vivo e ventoinha.
- **Firmware do qx:**
  - correção de uma linha do `SEM_CALIBRACAO`: `if (!barra.calibrado() && !temCal)` no `fluxoNormalizado()` (não compilada);
  - uma linha "modos de teste: …" no `?`.
- **`MAPA_MUX` do Saturn:** o firmware segue o teste de bancada (canais 4–15); o Gerber da barra V1 indica 2–13.
- **Fotos reais** em `app/img/fotos/<id>.jpg`.
- **Furos da QRE-8D:** 69,9 mm entre furos, "a conferir" (de `docs/imagens/bracos_qre8d.png`).

## Do handoff anterior (ainda vale)
- **Branch padrão deste repositório:** é `claude/quirky-planck-feldk4` (20/11, desatualizado). O GitHub Pages por Actions só publica do branch padrão.
- **GitHub Pages:** Settings → Pages → Source: GitHub Actions.
- **Android**, três caminhos:
  - APK com Capacitor e `@capacitor-community/bluetooth-le` (o WebView não tem Web Bluetooth nem Web Serial);
  - TWA, com o Bubblewrap (precisa do site publicado e do `assetlinks.json`);
  - só a página instalada pelo Chrome.

  O ambiente de nuvem pessoal "Perseguidor-qx" já libera `dl.google.com`, de onde vem o SDK.
- **PCB:** juntar os 3 commits do `claude/practical-euler-ad8nmm` (procopio4 e procopio5), movendo os arquivos para `eletronica/easyeda/` e `docs/imagens/`.
- **As 6 diferenças do app antigo com o firmware.** Os perfis e o simulado novos já as tratam; falta levar às telas. São elas:
  - EDF de 15 s;
  - PARAR reenviado;
  - rodas com ~2 s de espera;
  - fim do `log` em `0,`;
  - "calibre antes" com `SEM_CALIBRACAO`;
  - descrições de `fd` e `treta`.
- **Placa de 09/12 (chave MOSFET):** com a SW1 desligada, motores e EDF ficam sem energia. Nessa placa, os testes de rodas e de EDF vão pelo Bluetooth.

Licença AGPL-3.0, como os firmwares, derivados do EVA-RT 1.2.2 (EXOTIC TEAM MX).
