# Handoff: app dos três robôs

Situação em 16/12/2026, no branch `cursor/app-tres-robos-250d`, saído de `claude/magical-dirac-p1aqyq` (`bc9e22e`). O app continua em `Perseguidor-qx/app/`. Não mudou firmware, não foi publicado e não foi feito merge.

**Nome provisório:** “Robôs de linha” (atalho “Linha”). O Erick não escolheu o nome.

## Feito

1. **`testes/testar.js`** (Node, sem dependência). Conferências dos leitores, nomes do `p` contra `perfil.tabela`, sessão, fila, identidade, fim do `log` em `0,`, serial (SPP, 115200, sem `setSignals`; o qx manda `\n` e o Saturn não) e BLE (prefixo, pedaços de 20, senha, recusa). No fim chama `conferir_simulado.js`.
2. **`js/conexao.js`.** `TransporteSerial` (USB e HC-05 juntos), `TransporteBLE` (só o qx), `TransporteSimulado` e `Sessao` (fila, marcador de fim, `teclar`, aviso se o banner não for o robô escolhido).
3. **Telas** em `index.html`, `estilo.css` e `app.js`. Escolha dos três, Ajustes, Sensores, Partida, Testes, Terminal e o painel do simulado. No PC (a partir de 1024 px): navegação lateral e terminal ao lado. No celular: as mesmas telas e abas embaixo. O visual do redesenho foi mantido.
4. **Playwright** em `testes/navegador.js`. `file://` e `http://127.0.0.1`, 1280×800 e 390×844, os três no Simulado. O Playwright **não** estava instalado nesta máquina (o handoff anterior dizia que estava). Foi instalado fora do repositório, em `/tmp/pw`, com o Chrome do sistema (`/usr/bin/google-chrome`). Não entrou no git.
5. **Docs.** `sw.js` (`VERSAO` `linha-2` e a lista nova), `manifest.webmanifest` com o nome provisório e `orientation: any`, `app/README.md`, a linha “Onde encontrar” do `README.md` deste repositório, e o ponteiro das capturas em `docs/relatorio/relatorio.md`. As imagens estão em `docs/imagens/app/`.

Os perfis, leitores, simulado, geometria e fixtures continuam os do `bc9e22e`. Não foram regenerados. A distância dos furos da QRE-8D não foi alterada.

## Não feito

- Nenhum teste com robô, cabo USB, HC-05 ou Bluetooth de verdade.
- No qx, o app não chama `setSignals`. O `open()` do Chrome pode mesmo assim baixar o DTR (reset e gravação do ESP32-C3). Isso não foi visto em hardware.
- Publicar, mudar o GitHub Pages ou o branch padrão. O Pages continua no branch padrão `claude/quirky-planck-feldk4`, desatualizado.
- Merge.
- Link no “Onde encontrar” do Seguidor-de-linha e do Perseguidor-de-linha. Os dois README foram lidos; não há acesso de escrita daqui. A linha, igual nos dois, fica para quando houver acesso. O endereço é o deste branch e deixa de ser o certo depois do merge:

  `| ajustar os três robôs pelo computador ou pelo celular | [Perseguidor-qx/app](https://github.com/therickmatos/Perseguidor-qx/tree/cursor/app-tres-robos-250d/app) |`

- Fotos reais em `img/fotos/<id>.jpg`. Sem o arquivo, entra o SVG.
- Decisões pendentes, abaixo. Nenhuma foi tomada.

## O que foi testado (16/12/2026)

| Comando | Resultado |
|---|---|
| `node app/testes/testar.js` | 135 ok, 0 falhas, e o simulado “tudo certo” |
| `node app/testes/conferir_simulado.js` | Saturn 17, Dreamcast 15, qx 22, idênticos às fixtures |
| `NODE_PATH=/tmp/pw/node_modules node app/testes/navegador.js` | “tudo certo”. Chrome 157.0.8103.50, headless |

No navegador, para os três robôs, em `file://` e em `http://127.0.0.1`, no PC e no celular: escolha, parâmetros (`kp` preenchido), identidade sem aviso, arena só no Dreamcast e no qx, EDF só no qx, trava que arma e desarma as rodas (e a EDF no qx), `?` no terminal até a linha `comandos:`, botão 1 com tabela de calibração, `s` com valor em cima do sensor, e Partida IR no Dreamcast e no qx até o texto `PARTIDA`. As rodas, o `m` e a EDF não foram disparados.

`isSecureContext`, `navigator.serial.requestPort` e `navigator.bluetooth.requestDevice`, neste Chrome, em `file://` e em `http://127.0.0.1`:

| | file:// | http://127.0.0.1 |
|---|---|---|
| contexto seguro | sim | sim |
| serial | sim | sim |
| bluetooth | não | não |

A primeira linha da escolha mostra esses três valores. Não vale para outro navegador. O Bluetooth LE do qx continua sem ensaio real; aqui o `navigator.bluetooth` nem existia.

Capturas: `docs/imagens/app/` (escolha no PC, no celular e por `file://`; ajustes do Saturn e do Dreamcast; terminal do Saturn; sensores do qx; testes do qx no celular).

## Telas e ligações

| Conexão | Robôs | Como |
|---|---|---|
| Web Serial, USB ou HC-05 | os três | `requestPort({ allowedBluetoothServiceClassIds: ['00001101-0000-1000-8000-00805f9b34fb'] })`, 115200 |
| Web Bluetooth, Nordic UART | qx | serviço `6e400001-b5a3-f393-e0a9-e50e24dcca9e`, RX `6e400002-…`, TX `6e400003-…`, pedaços de 20, `namePrefix: 'Perseguidor-qx'`, `senha=1234`, espera “console liberado” |
| Simulado | os três | `RoboSimulado.reiniciar()` ao abrir |

Saturn e Dreamcast (`reiniciaNaUsb`): ~400 ms de silêncio, no máximo ~3 s, e lê o boot. qx: ~300 ms de silêncio e manda `\n`, sem `setSignals`.

A sessão copia a fila do app antigo. `?` acaba em `comandos:`; `res` em `fimResumo` ou `semPartida`; `log` na linha que começa com `0,`. O silêncio é reserva. Com a sessão parada, a linha solta vai para `aoOciosa` (resumo, calibração, nível, largada automática). `teclar()` manda `\n` mesmo no meio de um comando. A EDF reenvia esse `\n` a cada 0,7 s. As rodas esperam `depoisMs` (ATmega 1600, qx 2100) dentro da fila, depois de “roda DIREITA para tras”.

A trava é um interruptor na tela. Sem ela, Rodas e EDF ficam desabilitados. Não há `confirm()`.

`localStorage` usa o prefixo `linha.` (senha, perfis, histórico e aba, por robô).

## Fatos do protocolo (conferidos no código e nas capturas)

O texto exato está em `testes/fixtures/*.json`.

**Comum:** 115200. Console só com o robô parado. Linha de entrada até 27 caracteres; espaços ignorados; maiúsculas viram minúsculas. Fim de linha mistura `\r\n` e `\n`. `?` termina em `comandos:`. `p`: 5 parâmetros por linha, separados por tab. `nome=valor` ecoa ou recusa. `kp` e `kd` saem com 3 casas; nos ATmega a conta é float32. `log`: 120 linhas; a última começa com `0,`.

| | Saturn | Dreamcast | qx |
|---|---|---|---|
| Banner (1ª palavra do `?`) | `seguidor` | `perseguidor` | `Perseguidor-qx` |
| Parâmetros | 28 | 29 | 26 |
| Barra | V1, 12 | V1, 12 | QRE-8D, 8 |
| Erro máximo | ±5500 | ±5500 | ±3500 |
| Flags do `s` | L X E D | L X | L X |
| Última linha do `res` | `bateria …` | `bateria …` | `ciclo max …` |
| Sem partida | “fim: nenhuma tentativa” | “fim: nenhuma partida” | “fim: nenhuma partida” |
| Arena e NEC | não | sim | sim |
| Conexão | USB (reseta) ou HC-05 | USB (reseta) ou HC-05 | USB ou BLE com senha |

Fixtures: `saturn.json` 31 cenas (`02f30ba`), `dreamcast.json` 29 (`74b8a2b`), `qx.json` 45 (`e9ee05c`). A cena “ajuda sem calibracao” do qx fica de fora do simulado: o qx simulado começa como o firmware de hoje, `SEM_CALIBRACAO 1` (`?` diz ok, `s` diz “calibre antes” até o botão 1).

**Tempos:** rodas ATmega PWM 30 e ~1,5 s ocupado depois da última linha; qx PWM 120 e ~1,9 s. EDF 15 s. `m` 8 s. Não rodar esses três no Playwright.

**Refazer capturas** se um `console.cpp` mudar: `app/testes/firmware/capturar.sh`, depois `node app/testes/conferir_simulado.js`. Desenhos: `python3 app/img/gerar_props.py` com a pasta dos repositórios. Não regenerar para “acertar” a distância dos furos.

## Decisões pendentes (do Erick)

- **Nome do app.** O manifesto diz “Robôs de linha” / “Linha” só para não continuar “Perseguidor-qx”.
- **Fotos** em `app/img/fotos/<id>.jpg`.
- **`MAPA_MUX` da V1.** Firmware e teste de bancada: canais 4–15. Gerber: 2–13. A tela mostra os dois e não escolhe.
- **Furos da QRE-8D:** 69,9 mm, “a conferir”.
- **Comandos novos no firmware** para o que a GUI do Barrera tem e os consoles não: PWM dos motores, LEDs, botões ao vivo, slider da ventoinha.
- **Firmware do qx** (não compilado, não feito): `if (!barra.calibrado() && !temCal)` no `fluxoNormalizado()`; uma linha “modos de teste: …” no `?`.

## Do handoff anterior (ainda vale, e não foi feito aqui)

- **Branch padrão:** `claude/quirky-planck-feldk4` (20/11). O GitHub Pages por Actions só publica dele.
- **Android:** APK com Capacitor e `@capacitor-community/bluetooth-le` (o WebView não tem Web Bluetooth nem Web Serial); TWA com Bubblewrap, que precisa do site publicado e do `assetlinks.json`; ou só a página instalada pelo Chrome.
- **PCB:** juntar os 3 commits do `claude/practical-euler-ad8nmm` (procopio4 e procopio5) em `eletronica/easyeda/` e `docs/imagens/`.
- **Placa de 09/12 (chave MOSFET):** com a SW1 desligada, motores e EDF ficam sem energia. Nessa placa, os testes de rodas e de EDF vão pelo Bluetooth.

Licença AGPL-3.0, como os firmwares, derivados do EVA-RT 1.2.2 (EXOTIC TEAM MX).
