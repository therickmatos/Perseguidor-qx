# App "Robôs de linha" (site para o PC)

Um site para ajustar os três robôs pelo mesmo console de texto dos firmwares:

| Robô | Firmware | Jeitos de conectar |
|---|---|---|
| RUSH - Saturn (seguidor) | [`seguidor-de-linha`](https://github.com/therickmatos/seguidor-de-linha) | USB (CH340) ou HC-05 pareado |
| RUSH - Dreamcast (perseguidor) | [`perseguidor-de-linha`](https://github.com/therickmatos/perseguidor-de-linha) | USB (CH340) ou HC-05 pareado |
| Perseguidor-qx | [`firmware/principal/`](../firmware/principal/) | USB (ESP32-C3) ou Bluetooth LE |

Todos os robôs também têm o modo **Simulado**, que funciona sem hardware.

O foco agora é o **computador**. O site funciona no **Chrome** e no **Edge**, que têm Web Serial (USB e HC-05) e Web Bluetooth (Bluetooth LE do qx). Não há nada para instalar. O Firefox e o Safari não têm essas duas APIs: neles só o Simulado funciona. Um app de PC (Electron) só faria sentido para quem não pode usar o Chrome ou o Edge.

O layout também se adapta ao celular. No Chrome do Android, o qx conecta pelo Bluetooth LE; a USB e o HC-05 não funcionam no celular. O APK está [pendente](#pendente-apk-android).

## Abrir

Quando o GitHub Pages estiver ligado ([Publicar](#publicar)), o site fica em `https://therickmatos.github.io/Perseguidor-qx/`. As rotas usam `#` (por exemplo, `…/#/robo/qx/ajustes?via=usb`), então o site funciona em qualquer pasta.

**Sem internet:** `npm run build:arquivo` gera `dist-arquivo/robos-de-linha.html`, o site inteiro num arquivo só (cerca de 640 kB, com as fontes e as imagens dentro). Para usar, copie esse arquivo para o PC e abra com dois cliques no Chrome ou no Edge. A USB, o HC-05, o Bluetooth LE e o Simulado funcionam como no site. Os perfis e as partidas ficam guardados à parte dos do site publicado. O `dist/index.html` do build normal **não** abre direto do disco: o Chrome bloqueia os scripts separados fora de um servidor. Cada execução do workflow também deixa esse arquivo para baixar, em Actions → app → Artifacts → `robos-de-linha-html`.

## Usar

1. Escolha o robô e o jeito de conectar. O navegador abre a lista de portas ou de aparelhos Bluetooth:
   - **USB**: a porta do robô ("USB-SERIAL CH340" no Saturn e no Dreamcast, "USB JTAG/serial debug unit" no qx). Feche antes o Monitor Serial da IDE do Arduino, porque só um programa usa a porta por vez.
   - **HC-05**: pareie antes nas configurações de Bluetooth do Windows (a senha costuma ser 1234 ou 0000). Ele aparece como mais uma porta serial na lista.
   - **Bluetooth LE** (só o qx): escolha "Perseguidor-qx". O app manda a senha (`BLE_SENHA`, padrão `1234`) antes dos comandos. Se ela mudou no `config.h`, troque no cartão **Conexão** (aba Terminal).
2. O app lê o estado (`?`) e os parâmetros (`p`). No Saturn e no Dreamcast, abrir a USB reinicia a placa (o CH340 liga o DTR ao reset), e o app espera o texto do boot antes de perguntar.
3. Abas:
   - **Ajustes**: cada mudança vai ao robô na hora (`nome=valor`) e vale até desligar. O ponto amarelo marca o que mudou, o verde o que o robô confirmou e o vermelho o que ele recusou. **Salvar no robô** grava na memória (`salvar`). Também há perfis guardados no navegador, valores de fábrica (`padrao`), a arena do módulo de início e a calibração da bateria.
   - **Sensores**: a barra ao vivo (`s`) e a leitura crua (`r`). A barra pede o robô calibrado (botão 1).
   - **Partida**: o resumo da última partida (`res`) e o gráfico do registro (`log`, últimos 2,4 s), com "Baixar CSV". O app também guarda sozinho o resumo que o robô manda no fim de cada partida. Ficam guardadas as últimas 20.
   - **Testes**: rodas, EDF, mux, controle IR, leitura crua e cor da linha. As rodas e a EDF só funcionam com a **trava de segurança** ligada. O **PARAR** interrompe a EDF, o IR e as leituras contínuas; o teste das rodas e o do mux terminam sozinhos.
   - **Terminal**: o console completo. As setas trazem os comandos anteriores, e um Enter vazio manda `\n` (para `s`, `r`, `ir` e `edf`). No computador, o terminal fica sempre na coluna da direita.

O console só responde com o robô **parado** ("esperando" ou "pronto"). Durante a partida, o app avisa que o robô não respondeu.

O app guarda os perfis, as partidas, a senha e a última aba **neste navegador** (`localStorage`). Nada vai para a internet.

## Desenvolver

Use o Node 22.

```bash
cd app
```

```bash
npm install
```

```bash
npm run dev
```

O site abre em `http://localhost:5173/`. O Web Serial e o Web Bluetooth funcionam em `localhost` e em `https://`.

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | gera o site em `dist/` |
| `npm run build:arquivo` | gera o site num arquivo só, `dist-arquivo/robos-de-linha.html` |
| `npm run preview` | serve o `dist/` |
| `npm run typecheck` | TypeScript |
| `npm test` | testes do protocolo e da sessão (Vitest, com o robô simulado) |
| `npm run e2e` | testes no Chromium (Playwright) com USB e Bluetooth falsos |

Para o `npm run e2e`, o Chromium do Playwright precisa estar instalado (`npx playwright install chromium`).

### Como o código está dividido

| Pasta ou arquivo | O que é |
|---|---|
| `src/robo/protocolo.ts` | leitores das linhas do console (`p`, `?`, calibração, `s`, `r`, `res`, `log`). Não depende do navegador |
| `src/robo/transporte.ts` | Web Serial, Web Bluetooth (UART da Nordic, de 20 em 20 bytes) e Simulado, todos com a mesma interface |
| `src/robo/sessao.ts` | uma conexão: senha, espera do boot, fila de comandos, fluxos que param com uma tecla (`s`, `r`, `ir`, `edf`), e o que o robô manda sozinho (resumo, nível, calibração) |
| `src/robo/simulador.ts` | imita o console de cada firmware, com os mesmos textos e tempos |
| `src/robo/gerente.ts`, `armazem.ts` | a sessão atual; o que fica guardado no navegador |
| `src/lib/robots.ts` | perfil de cada robô: parâmetros (nome, faixa, passo, padrão), testes, colunas do `log` |
| `src/pages/`, `src/components/` | as telas |
| `e2e/robo-falso.ts` | `navigator.serial` e `navigator.bluetooth` falsos, que falam com o simulador |
| `legado/` | o app antigo (só celular e Bluetooth LE do qx), guardado para comparação |

Se um firmware mudar (parâmetro novo, faixa, texto de uma resposta), atualize `src/lib/robots.ts` e, se for preciso, `src/robo/protocolo.ts` e `src/robo/simulador.ts`. Depois rode os testes.

### Diferenças do Simulado para o robô

- O qx simulado começa com a calibração "falta", como `SEM_CALIBRACAO 0`. O `config.h` de hoje tem `SEM_CALIBRACAO 1`, e com ele a barra ao vivo responde "calibre antes" (o app explica e sugere a Leitura crua).
- A partida dura cerca de 3 s, e os números são inventados. Não há largada automática.

## Conferir no robô de verdade

Os testes automáticos passam pelo caminho todo do app, mas com um robô falso. Falta conferir com o hardware:

- [ ] **qx pela USB**: abrir a porta não pode reiniciar o ESP32-C3. O app não mexe no DTR nem no RTS. Ao conectar, ele manda um `\n` e espera 300 ms de silêncio, porque pode chegar saída antiga do buffer de 4 KB.
- [ ] **qx pelo Bluetooth LE**: senha, `?`, `p` e um `log` inteiro (120 linhas, que chegam de 20 em 20 bytes).
- [ ] **qx, teste da EDF**: o PARAR no primeiro segundo precisa funcionar. O firmware descarta a entrada no primeiro segundo, e o app repete o `\n` até ler "EDF desligada".
- [ ] **Saturn e Dreamcast pela USB**: o app espera o reinício (até 5 s, até ler "botao 1 = calibrar" ou "pronto:") antes do `?`.
- [ ] **HC-05**: aparece na lista de portas do Chrome no Windows, e o console responde a 115200. O HC-05 precisa estar configurado para 115200 (`AT+UART=115200,0,0`).
- [ ] **Floats**: o robô imprime 3 casas (`kd=0.4885` aparece como `0.488`). O app manda 3 casas, então um valor com 4 casas na tabela de fábrica volta arredondado.
- [ ] **Resumo automático**: no fim de uma partida, com o app conectado, a aba Partida atualiza sozinha.

## Publicar

O workflow [`.github/workflows/app.yml`](../.github/workflows/app.yml) roda o TypeScript, o Vitest, o Playwright e o build em todo push que mexe no `app/`. Ele publica no GitHub Pages quando o push é no **branch padrão**, ou à mão em **Actions → app → Run workflow**.

Para ligar o Pages, uma vez:

1. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Conferir o branch padrão (**Settings → General → Default branch**). Hoje ele é `claude/quirky-planck-feldk4`, que ainda não tem este app. Troque para o branch com o app, ou junte este branch ao padrão.
3. Se o "Run workflow" for de outro branch, o ambiente `github-pages` pode recusar a publicação. Libere o branch em **Settings → Environments → github-pages → Deployment branches**.

## Pendente: APK Android

Por enquanto, não há APK. O foco é o PC. Quando ele voltar a ser prioridade:

- O WebView do Android não tem Web Bluetooth nem Web Serial, então o APK não pode ser só "o site dentro de um app".
- **Caminho proposto**: Capacitor (`app/android/`), com `@capacitor-community/bluetooth-le` para o qx. Seria mais uma classe em `src/robo/transporte.ts` (`TransporteBleNativo`), sem mudar as telas.
  - Permissões: `BLUETOOTH_SCAN` e `BLUETOOTH_CONNECT`, mais localização até o Android 11.
  - Assinatura fixa, senão cada APK pede para desinstalar o anterior.
  - Build pelo GitHub Actions, com release numa tag `app-v*`.
- **Saturn e Dreamcast no celular**: o HC-05 é Bluetooth clássico. Precisaria de um plugin de Bluetooth Serial (SPP) no APK, ou de USB OTG com o driver do CH340.
- **Alternativa sem APK**: abrir o site no Chrome do Android e usar "Instalar app". Já funciona com o qx pelo Bluetooth LE.

## Origem

O visual veio do redesenho feito a partir do [`HANDOFF.md`](HANDOFF.md) (exportado da Caffeine.ai). Daquela versão, saíram:

- o backend na nuvem (Motoko / Internet Computer), que guardava a senha do BLE à vista;
- o login;
- as respostas inventadas.

No lugar deles, entraram a ligação de verdade com os robôs (`src/robo/`) e o armazenamento no navegador.

As fontes Archivo e JetBrains Mono estão em `src/assets/fonts/`, com a licença OFL ao lado.
