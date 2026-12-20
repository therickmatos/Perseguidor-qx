# Handoff: app do robô (site para PC + Android)

> **Atualização de 20/12/2026.** O app foi feito a partir deste handoff e está em [`README.md`](README.md):
> - site para o PC com os três robôs (Saturn, Dreamcast e qx);
> - USB, HC-05 e Bluetooth LE;
> - robô simulado;
> - testes automáticos.
>
> O APK Android ficou **pendente** (o foco agora é o PC; ver "Pendente: APK Android" no README). Os itens 1 a 6 das "Diferenças a corrigir" abaixo foram tratados no app novo. Ainda vale conferir no robô de verdade a lista "Conferir no robô de verdade" do README. O resto deste arquivo é o registro de 16/12.


Situação em 16/12/2026. O trabalho parou a pedido, **antes de qualquer mudança no código** do app ou do firmware. Este arquivo é o ponto de partida para quem continuar.

## Pedido
- A partir do redesenho enviado (`Perseguidor-qx_redesign.zip`, com `Perseguidor-qx App.dc.html`, `icones/icone.svg` e `github.md`), deixar o app praticamente pronto, com precisão.
- Duas versões: **PC (site)** e **celular (Android)**.
- Tudo no GitHub.

## O redesenho já tem commit
- `f5b829a` "App do celular: novo visual das 5 abas" (24/11), no branch `claude/pensive-hawking-eb2xi1`.
- Juntado em `claude/kind-brahmagupta-gxlvv2` pelo merge `b6fcf6c` (10/12).
- Confere com o zip (estrutura, textos, cores e medidas): 5 abas (Ajustes, Sensores, Partida, Testes, Terminal), tema claro com noturno automático (segue o modo escuro do telefone), Archivo + JetBrains Mono guardadas em `app/fontes/` (OFL), ícones de navegação em traço.
- Do zip, o app **não** copia de propósito os números de exemplo do protótipo (12 sensores, erro ±5500, ciclo de 1000 µs). O firmware atual é da QRE-8D: 8 sensores, erro ±3500 (`ERRO_MAX` = (N − 1) × 500) e ciclo de 2000 µs, e o app lê isso do robô.
- O texto "3 s" do teste da EDF vem do próprio protótipo; o firmware usa 15 s (ver abaixo).
- **Ainda não existem**: versão para PC e APK Android. O app é uma página instalável (PWA) pensada para o celular, só com Web Bluetooth.

## Branches (16/12)
| Branch | Último commit | Observação |
|---|---|---|
| `claude/quirky-planck-feldk4` (**padrão**) | `f302412`, 20/11 | desatualizado: app antigo, barra V1 |
| `claude/kind-brahmagupta-gxlvv2` | `874f2f9`, 10/12 | o mais completo: juntou `lucid-turing`, `pensive-hawking` (visual do app), `ccr-5dbed775-2qxfbg` (QRE-8D), `sharp-davinci` (com `inspiring-faraday`) e `practical-euler` até `0f58388` |
| `claude/practical-euler-ad8nmm` | `aaf7b2d`, 10/12 | 3 commits **fora** do kind-brahmagupta: PCB procopio4 e procopio5, com os arquivos na raiz (`procopio5_chave_mosfet.epro`, `pcb_chave_mosfet_placa.png`, `pcb_chave_mosfet_zoom.png`). Para juntar, mover para `eletronica/easyeda/` e `docs/imagens/` como fez o `e9ee05c` |
| `claude/brave-cerf-lttrh2` | este | igual ao kind-brahmagupta + este arquivo |

Feito nesta sessão:
- `claude/brave-cerf-lttrh2` avançado (fast-forward) de `f302412` para `874f2f9` e este arquivo adicionado. Nenhum outro arquivo mudou.
- Ambiente de nuvem pessoal **"Perseguidor-qx"** criado no Claude Code: igual ao padrão, mais `dl.google.com` (de onde vem o SDK do Android), para compilar o APK numa sessão na nuvem. O SDK ainda não foi baixado.

## Conferência do protocolo (firmware `874f2f9` × `app/app.js`)
O app não tem protocolo próprio: manda os comandos de texto do console (`firmware/principal/console.cpp`) e lê as respostas. Conferido linha a linha.

**Confere (não mexer):** os 26 parâmetros (nomes e faixas da `TABELA`); `p` (5 por linha, separados por tab); `nome=valor` (eco `nome=valor` ou "nome desconhecido ou valor fora da faixa"); `salvar`; `padrao`; `arena=n`; `cor`; `?` (calibração, nível, módulo de início, leitura da barra, versão "Perseguidor-qx 0.1.0"); `res` (4 linhas); `m`; `ir`; `r`; senha do BLE ("console liberado" / "mande senha=..."); UUIDs do serviço UART da Nordic; escrita em pedaços de 20 bytes. A linha do console aceita 27 caracteres, e todos os comandos cabem.

**Diferenças a corrigir no app:**
1. **O teste da EDF dura 15 s** (`testeEdf()`, desde `bb6fa78`). O app ainda diz 3 s (cartão e confirmação) e espera no máximo 9000 ms: solta a espera com a EDF ligada e esconde o PARAR. Corrigir os textos e esperar ~20 s (≈1,3 s de bipes e pausa + 15 s).
2. **PARAR no primeiro segundo da EDF se perde**: depois do `delay(1000)` o firmware chama `esvaziarEntrada()` e descarta o que chegou. Mandar `\n` de novo a cada ~0,7 s até chegar "EDF desligada" (o console ignora linhas vazias).
3. **Teste das rodas**: depois de "roda DIREITA para tras" ainda roda ~1,85 s (4 bipes de 50 ms com pausas, 300 + 500 + 700 ms). O app espera 1,3 s; usar ~2 s. Esse teste não para no meio.
4. **`log`**: a última linha é a de `ms` = 0 (começa com `0,`). Usar isso como fim da resposta e o silêncio só de reserva. São até 120 amostras de 20 ms (`LOG_TAMANHO`, `LOG_PERIODO_MS`).
5. **Sensores com `SEM_CALIBRACAO 1`** (o `config.h` atual): `fluxoNormalizado()` testa `barra.calibrado()`, que fica falso depois de `descartarCalibracao()`, e responde "calibre antes". A aba Sensores não funciona nesse modo, e o aviso do app ("calibre pelo botão 1") engana. Opções: (a) aviso certo no app, citando o `SEM_CALIBRACAO`; (b) no firmware, trocar a condição por `if (!barra.calibrado() && !temCal)` (uma linha; precisa regravar o robô; não foi compilado).
6. Descrições: `fd` ganha "(100 = sem filtro)"; `treta` fica "ms com |erro| abaixo de ecurva/2 para poder passar de vel".

**Linhas que o robô manda sozinho (o app pode aproveitar):**
- `nivel N: curva … reta … EDF … (… us)` quando o botão 2 muda o nível → atualizar o bloco Nível.
- `fim: …` e mais 3 linhas no fim de cada partida (`telaFim()` chama `consoleResumo()`) → atualizar a aba Partida e avisar.
- `largada automatica: linha vista por 3000 ms = sai` ao entrar em "pronto" → aviso de segurança: o robô sai sozinho.
- `calibracao aceita e gravada`, `calibracao gravada em uso`, `REJEITADA…` → bloco Calibração.
- O `?` não diz se `SEM_CALIBRACAO` e `LARGADA_AUTO` estão ligados. Opcional no firmware: uma linha "modos de teste: …" no `consoleEstado()`.

**USB (para a versão de PC):**
- Sem senha: o console escreve sempre na USB.
- `Serial.setTxBufferSize(4096)` com timeout 0: ao abrir a porta pode chegar saída antiga. Esperar ~300 ms de silêncio antes do primeiro comando e mandar um `\n` para limpar a linha.
- ESP32-C3 (USB Serial/JTAG): não mexer em DTR/RTS depois de abrir a porta; essas linhas comandam o reset e o modo de gravação do chip.
- Placa de 09/12 (chave MOSFET): com a SW1 desligada, motores e EDF ficam sem energia. Os testes de rodas e EDF, nessa placa, vão pelo Bluetooth (`firmware/README.md`, "Gravar", passo 5).

**Bluetooth:**
- O robô anuncia o nome "Perseguidor-qx"; o UUID de 128 bits não cabe no anúncio junto do nome, então a busca filtra por `namePrefix`.
- Senha padrão `1234` (`BLE_SENHA`). Como na USB, o console só responde com o robô parado.

## Plano proposto (não começado)
1. **Uma base de código, três jeitos de conectar**, em `app/`:
   - Web Bluetooth: Chrome no Android e no PC (Windows, macOS, ChromeOS);
   - Web Serial: Chrome ou Edge no PC, pelo cabo USB;
   - BLE nativo no APK: `@capacitor-community/bluetooth-le` (o WebView do Android não tem Web Bluetooth).

   Separar transporte, protocolo (leitores de linha, testáveis no Node) e telas.
2. **Site (PC)**: o mesmo app com layout de tela larga (a partir de ~1024 px): navegação lateral, Ajustes em colunas, Sensores e gráfico maiores, terminal ao lado; botão "USB" quando houver `navigator.serial`. Publicado no GitHub Pages por Actions (só do branch padrão, e manual por `workflow_dispatch`).
3. **Android**: projeto Capacitor em `app/android/` (`app/package.json` e `capacitor.config.json`), permissões do BLE (SCAN e CONNECT; localização até o Android 11), ícones a partir do `icone.svg` e assinatura fixa (sem ela, cada APK do CI exige desinstalar o anterior). APK pelo GitHub Actions: artefato a cada push e release numa tag `app-v*`.
4. **Testes**: robô simulado que responde como o `console.cpp` (EDF de 15 s, `log` de 120 linhas, "calibre antes"); testes dos leitores no Node; Playwright no Chromium, telas de celular e de PC. Daí saem as capturas que o relatório pede (`docs/relatorio/relatorio.md`, "A completar: capturas de tela do aplicativo").
5. **Docs**: `app/README.md` (site, APK, publicar, testar), `README.md` (estrutura e estado), link no `firmware/README.md` e, no relatório, a seção "Parâmetros, console e aplicativo" e o Apêndice A.

## Decisões pendentes (do dono do repositório)
- **Branch padrão**: hoje é `claude/quirky-planck-feldk4` (20/11). Trocar para um que tenha o kind-brahmagupta (ou criar um `main`); o Pages por Actions só publica do branch padrão.
- **GitHub Pages**: Settings → Pages → Source: **GitHub Actions**.
- **Firmware**: manter sem mudança ou aceitar as duas mudanças opcionais (item 5 e "modos de teste").
- **PCB**: juntar os 3 commits do `claude/practical-euler-ad8nmm` (procopio4 e procopio5).
- **Android**: APK próprio (Capacitor, como no plano), TWA (Bubblewrap: precisa do site publicado e de um `assetlinks.json` na raiz do domínio) ou só a página instalada pelo Chrome.

## Para retomar
- Partir de `claude/brave-cerf-lttrh2` (ou de `claude/kind-brahmagupta-gxlvv2`).
- Ler `app/app.js` (lógica e leitores), `app/index.html`, `app/estilo.css` e, no firmware, `console.cpp`, `canal.cpp`, `principal.ino`, `config.h` e `corrida.h`.
- O zip do redesenho não está no repositório: o visual dele já está no `app/`. Se precisar do arquivo original, reenviar.
- Numa sessão do Claude Code na nuvem, usar o ambiente "Perseguidor-qx" para baixar o SDK do Android.
