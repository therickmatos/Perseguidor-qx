# Robôs de linha

Página para ajustar o **RUSH - Saturn**, o **RUSH - Dreamcast** e o **Perseguidor-qx** pelo mesmo console de texto dos firmwares. Não muda nenhum firmware.

O nome **Robôs de linha** (atalho **Linha** no `manifest.webmanifest`) é provisório. O Erick ainda não escolheu o nome do app.

Abre no computador e no celular, com as mesmas telas. No PC, a navegação fica na lateral e o terminal ao lado. No celular, as abas ficam embaixo.

Sem foto em `img/fotos/<id>.jpg`, a tela usa o desenho `img/<id>.svg`.

## No computador

Chrome ou Edge.

1. Servir a pasta `app/` por HTTP (por exemplo `python3 -m http.server` dentro de `app/`) e abrir `http://127.0.0.1:8000/`. Dá para abrir o `index.html` direto (`file://`); neste Chrome o Simulado e o Web Serial apareceram os dois. O que este navegador oferece está escrito na primeira linha da escolha.
2. Escolher o robô e **Simulado** (sem hardware), **USB ou HC-05**, ou, no qx, **Bluetooth LE**.
3. USB e HC-05 usam o Web Serial, a 115200. O HC-05 precisa estar pareado com o computador. O pedido da porta inclui o serviço SPP (`00001101-0000-1000-8000-00805f9b34fb`).
4. No Saturn e no Dreamcast, abrir a USB reinicia a placa (o DTR está ligado ao reset). O app espera o texto do boot.
5. No qx pela USB o app **não** chama `setSignals` e não mexe em DTR nem RTS. O `open()` do Chrome pode mesmo assim baixar o DTR; isso **não foi testado** num ESP32-C3 de verdade.

## No celular

Chrome. O WebView de um app comum não tem Web Serial nem Web Bluetooth.

- **qx:** Bluetooth LE (Nordic UART). O nome que o rádio anuncia é `Perseguidor-qx`. A senha padrão é `1234` (`BLE_SENHA`); o campo fica no cartão Conexão, ao lado do terminal.
- **Saturn e Dreamcast:** cabo USB, ou HC-05 pelo Web Serial, no Chrome recente do Android. Não têm BLE.
- **Simulado:** qualquer navegador.

Para instalar: menu do Chrome → Instalar app / Adicionar à tela inicial. O service worker (`sw.js`, `VERSAO`) só registra em `http` ou `https`, não em `file://`. Cada mudança nos arquivos pede uma `VERSAO` nova.

Esta pasta **não foi publicada**. O GitHub Pages deste repositório continua como estava.

## Usar

- **Ajustes:** `+` e `−`. O valor vale na hora; o verde é a confirmação do robô. **Salvar no robô** grava. **Valores de fábrica** manda `padrao` e não grava sozinho. Perfis ficam neste navegador (`linha.perfis.<robô>`), com exportar e importar JSON.
- **Arena** (número par de 0 a 126): Dreamcast e qx.
- **Bateria:** no Saturn e no Dreamcast, o ajudante calcula `batcal × mV medido / mV lido`, entre 300 e 900.
- **Sensores:** botão 1 calibra. A barra segue a quantidade de valores do `s` (12 = V1, 8 = QRE-8D); o seletor troca o desenho. A distância dos furos da QRE-8D continua **69,9 mm, a conferir**. A leitura crua compara os canais que variam com o mapa do firmware (V1: 4–15) e deixa anotado que o Gerber indica 2–13, sem escolher um dos dois.
- **Partida:** resumo, gráfico do `log`, CSV e histórico neste navegador.
- **Testes:** a trava deixa as rodas e a EDF desligadas até ser marcada. As rodas não param no meio. A EDF do qx reenvia PARAR cerca de a cada 0,7 s até “EDF desligada”.
- **Terminal:** histórico com as setas. `s`, `r` e `ir` ficam nas telas, porque não param sozinhos.
- **Simulado:** Botão 1, Botão 2, Correr e Partida IR (esta só com o teste Controle IR aberto).

Fora deste app, porque o firmware de hoje não tem o comando: slider de PWM dos motores, LEDs, botões ao vivo e slider da ventoinha.

## Testar sem robô

Na raiz do repositório:

```bash
node app/testes/testar.js
node app/testes/conferir_simulado.js
```

O primeiro confere leitores, perfis, sessão, serial (sem chamar `setSignals`) e BLE, e chama o segundo. Os dois são Node puro, sem dependência.

O teste de tela precisa de Playwright e do Chrome, que **não** entram no repositório:

```bash
NODE_PATH=/caminho/do/playwright/node_modules CHROME=/usr/bin/google-chrome node app/testes/navegador.js
```

Ele abre `file://` e `http://127.0.0.1`, em 1280×800 e 390×844, nos três robôs simulados. Não gira as rodas nem liga a EDF: só confere se a trava arma e desarma. As capturas vão para `CAPTURAS` (padrão `/opt/cursor/artifacts`).

Nada disso foi feito com robô, cabo ou Bluetooth de verdade.
