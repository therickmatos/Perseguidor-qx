> **Console** — A partir de 768 px, a navegação fica à esquerda e o terminal pode ser recolhido. Clique no nome do robô para escolher outro modelo e a conexão. Ajustes reúne Parâmetros, Perfis e Sistema.

> **Atualização visual Trifásicos** — O site usa exclusivamente o tema escuro. A tela inicial usa as renderizações dos três robôs. Selecione um modelo para abrir a ficha e escolher a conexão ou o modo simulado. As notas abaixo registram o design anterior.

# Design Brief

## Direction

Robôs de linha — console de ajuste (pt-BR) de três robôs; tradução fiel do design anexado (`.platform/extracted-attachments/rob_s_de_linha…/*.dc.html` é a autoridade visual e de textos; `estilo.css` do outro zip é a referência de comportamento). A prévia gerada é só ilustrativa.

## Tone

Utilitário de bancada: plano, denso, sem sombras nem gradientes; cor só para estado e ação.

## Differentiation

Archivo com largura expandida (font-stretch 112–118%) nos títulos + micro-rótulos mono em caixa alta, e uma cor fixa por robô.

## Color Palette

Tokens em `index.css` como trincas OKLCH; escuro via `@media (prefers-color-scheme: dark)` (tailwind `darkMode: "media"`, sem alternador, não usar classe `.dark`).

| Token (classe tailwind) | Claro | Escuro | Papel |
| --- | --- | --- | --- |
| fundo (`bg-fundo` = background) | #f2f4f7 | #0d1015 | página, topo móvel, coluna do terminal |
| cartao (= card) | #ffffff | #151a22 | cartões |
| linha (= border) | #e5e9ef | #1f2630 | borda de cartão, divisores |
| campo / campo-hover | #f3f5f8 / #e9edf2 | #1b212b / #222935 | blocos, botões, inputs / hover |
| borda / borda-forte | #d7dce4 / #b4bcc8 | #2a313c / #3a4350 | borda de botão e input / tracejado, eixo |
| texto / texto-2 / fraco | #18202b / #3a4554 / #5d6878 | #e8ecf2 / #c3cad6 / #8a94a6 | texto / secundário / apagado |
| painel, barra-nav, console | #f7f8fa, #fff, #f6f7f9 | #11151b, #11151b, #0a0d11 | foto do robô e gráfico, navegação, terminal |
| primario (+txt, hover, claro) | #0b6bcb, #fff, #0a5fb4, #0b6bcb | #3d8ff0, #06121f, #5a9ff2, #7db6f7 | ação principal; `claro` = texto/ícone ativo |
| pilula | primário 11% | primário 16% | fundo do item ativo |
| ok / ok-txt / ok-fundo | #1b8a4b / #16773f / 10% | #4cc27e / #4cc27e / 14% | gravado, conectado |
| alerta / -txt / -fundo / -borda | #c27400 / #8a5200 | #f0a830 / #f5bd5c | não salvo, simulado |
| perigo / -txt / -fundo / -borda | #d32f2f / #c62828 | #ef5350 / #ff7a77 | destrutivo, erro |
| c-erro, c-esq, c-dir, c-sem | #7b3fe4, #0b8a8a, #d9590b | #a98bff, #3cc8c8, #ff9a4d | séries do gráfico (= chart-1..3), faixa sem linha |
| barra-on / barra-off | #0b6bcb / #b9d3f0 | #3d8ff0 / #24446b | barras dos sensores |
| robo-saturn / -dreamcast / -qx | #f0a830 / #3d8ff0 / #a98bff | iguais | cor do robô (`.robo-saturn` etc. definem `--robo-cor`) |
| parar (+hover, txt) | #d92d33 / #ec5a5f / #fff | iguais | botão PARAR |

Tokens com transparência (`pilula`, `*-fundo`, `*-borda`, `c-erro-anel`, `c-sem`) são cores completas: usar sem modificador `/NN`.

## Typography

- Sans: Archivo variável (`font-sans`/`font-body`/`font-display`), wdth 62–125, wght 100–900. Mono: JetBrains Mono (`font-mono`).
- Corpo 15px/1.4. `.tit-app` 700 18px (19 desktop, 21 na escolha) stretch 118% tracking -0.01em; `.tit-secao` 650 15px stretch 112% ("Escolha o robô" 17px); `.tit-robo` 650 18px.
- `.rot` mono 10.5px 500 caixa alta 0.08em fraco; `.bloco-val` mono 600 17px; `.num-grande` mono 600 46px; `.dica` 13px/1.45 fraco; botões 14.5px 600 (primário 650); console mono 11.5px/1.55; estado 12.5px fraco.

## Elevation & Depth

Plano: hierarquia por superfície (fundo → cartao → campo) e borda de 1px; sombras só em PARAR (`shadow-parar`), toast (`shadow-toast`) e anel de salvar pendente (`shadow-pendente`).

## Structural Zones

| Zone | Background | Border | Notes |
| --- | --- | --- | --- |
| Topo (móvel) | fundo, sticky | border-b linha | ícone 11px radius, `.tit-app`, linha de estado com `.ponto`, botão 40px |
| Topo (desktop app) | barra-nav | border-b linha | padding 14px 20px; miniatura 44px do robô com faixa inferior de 3px na cor do robô; "Desconectar" |
| Faixa "Robô simulado" | alerta-fundo (`.faixa-simulado`) | border-b alerta-borda | rótulo mono alerta-txt + `.btn .btn-pequeno` com borda alerta-borda |
| Conteúdo | fundo | — | móvel: coluna max 720px, padding 14px 16px, gap 12px, `.pb-abas` |
| Abas inferiores (<1024) | barra-nav (`.abas`) | border-t linha | 5 itens `.nav-item`: Ajustes, Sensores, Partida, Testes, Terminal |
| Lateral (≥1024) | sem fundo próprio | — | 220px, padding 16px 12px, `.lateral-item` (Ajustes, Sensores, Partida, Testes) |
| Coluna terminal (≥1024) | fundo | — | 300–380px, sticky: cartões Terminal + Conexão |

## Spacing & Rhythm

Cartões padding 16 (18 nos de robô), gap 12 entre cartões e 8 entre blocos/botões; grade de robôs 1 coluna → 3 colunas em `trio:` (900px), gap 16, max 1100px; casco desktop `lg:` (1024px) `grid-cols-[220px_minmax(0,1fr)_minmax(300px,380px)]`, altura 100vh com rolagem só no miolo.

## Component Patterns

- Cartão: `.cartao` (radius 18, 1px linha, sem sombra); `.cartao-robo` (radius 20) com `.foto-robo` 170px + faixa interna de 4px na cor do robô.
- Bloco: `.bloco` > `.rot` + `.bloco-val` + `.bloco-sub`; variante `.bloco-ok`. Grades de 2 ou 3 colunas, gap 8.
- Botões: `.btn` (44px, radius 12, campo + borda) · `.btn-primario` · `.btn-perigo` (contorno) · `.btn-texto` / `.btn-texto-perigo` (38px) · `.btn-indisponivel` (tracejado) · `.btn-pequeno` · `.btn-largo` · `.btn-pendente` · `.btn-parar` (56px, 800, tracking 0.14em).
- Campos: `.campo-input` (+`.campo-mono`, `.campo-select`), `.prompt` (terminal, "›" em primario-claro).
- Painel de instrumento (`components/shared/painel.css`, prefixo `.pn-`), usado em Ajustes, Sensores, Partida e Testes: rótulos mono em caixa alta, painéis de 1px, cor só para estado.
  - Página: `.pn` (máx. 860px, container de consulta) com `.pn-topo` (h1 + uma frase) e `.pn-pilha` entre os grupos.
  - Leituras: `.pn-leituras` > `.pn-leitura` (`.rot` + `.pn-leitura-val` + `.pn-leitura-sub`), células separadas por 1px de linha; `.pn-leituras-embutida` dentro de um painel; tons `.pn-tom-alerta/-perigo/-ok`.
  - Grupo: `.pn-grupo-topo` (número mono "01" + h2 fora do painel + `.pn-grupo-conta`; `.pn-espaco` empurra estado ou ação para a direita: `.pn-grupo-ok/-mudou/-perigo`, `.pn-vivo`, `.pn-link`) > `.pn-painel` > linhas; rodapé `.pn-rodape` (nota à esquerda, `.pn-rodape-acoes` à direita).
  - Controles: `.pn-btn` (+`-primario`, `-perigo`), `.pn-link` (+`-perigo`), `.pn-campo` (+`-num`); `.pn-aviso` (+`-perigo`), `.pn-etiqueta` (motivo, nome do teste), `.pn-tabela`, `.pn-vazio`.
- Ajustes (`components/ajustes/ajustes.css`, prefixo `.aj-`, só o que é dos Ajustes):
  - Barra: `.aj-barra` fixa no topo a partir de 768px (abas `.aj-abas` + `.aj-gravacao` com estado e Voltar ao gravado / Salvar); a borda fica âmbar com mudanças pendentes. No celular a barra rola com a página e, só com pendência, Voltar / Salvar ficam presos acima das abas inferiores.
  - Parâmetro: `.aj-param` (grade nome/descrição · régua · valor; barra âmbar de 2px à esquerda quando mudou) com `.aj-marca-mudou/-ok/-falhou` e `.aj-gravado` (volta ao valor gravado). Segurar − / + repete o passo (400 ms, depois acelera até 40 ms).
  - Régua: `.aj-regua`, um range com cursor retangular, marcas a cada 10% e entalhe âmbar no valor gravado. Os gradientes de cantos duros são só o preenchimento da faixa e as marcas, não decoração. Em tela de toque a régua só mostra; o valor muda por − / + ou tocando no número.
- Sensores (`sensores.css`, `.sn-`): barras verticais por sensor com linhas a 25% (`.sn-barras`), desenho da barra, régua de erro −/+ com cursor de fader (`.sn-erro`), grade de 16 canais crus com os que variam em verde (`.sn-canais`).
- Partida (`partida.css`, `.pt-`): número grande "Andou" (`.pt-andou`), grade de medidas com linhas de 1px (`.pt-medidas`), gráfico de erro e PWM desenhado na largura real, histórico em linhas com barra de duração relativa à mais longa (`.pt-tentativa`, a mais nova em azul).
- Testes (`testes.css`, `.ts-`): lista em linhas com ícone · nome/descrição · estado (`.ts-teste`); a trava de segurança é uma linha com interruptor (`.ts-chave`), e o teste rodando ganha fundo de perigo e barra à esquerda (`.ts-rodando`); saída em `.ts-saida`.
- Pílulas: `.selo` (28px, `.selo-ok`, `.selo-primario`); `.chip` (34px mono, `.chip-ativo`); `.interruptor` 46×28 (`aria-checked`).
- Avisos: `.atencao` (âmbar), `.aviso-perigo`, `.nota` (campo, radius 14), `.toast-rl` (fundo texto, texto fundo, radius 14).
- Estado: `.ponto` + `.ponto-ok` (pulso verde) / `.ponto-meio` (pisca âmbar) / `.ponto-erro` / `.ponto-vivo`.
- Console: `.saida-console` (linhas enviadas com `.eu`).

## Motion

- Entrance: só o toast (`toast-entra` 0.28s).
- Hover: troca de fundo/borda em 0.15s, apenas em `@media (hover: hover)`.
- Decorative: `pulso` (ponto conectado), `pisca` (âmbar / ao vivo); tudo desligado em `prefers-reduced-motion`.

## Constraints

- Textos exatos do design, em pt-BR; nada de gradientes, sombras de cartão ou cores fora dos tokens.
- Dois temas, escuro (padrão) e claro, trocados pelo botão do sol/lua no canto superior direito (`components/shared/TemaBotao.tsx`, `lib/tema.ts`). A escolha fica em `localStorage["tema"]` e vira `<html data-tema="claro">`; um script no `index.html` aplica antes da primeira pintura. Os tokens claros ficam em `:root[data-tema="claro"]` no `index.css`; nada de variantes `dark:`.
- Tema claro: painéis brancos sobre fundo cinza-frio (`--fundo` 0.972), linhas finas, tinta azul-marinho e tons `-txt` mais escuros para ler no branco. As fotos dos robôs são renders em fundo de estúdio escuro, então no claro viram um quadro escuro arredondado (sem a máscara radial). O logo usa `trifasicos-claro.webp`: letras em azul-marinho, as três ondas mantidas e sem o contorno azul do escudo.
- Fontes locais em `/assets/fonts/` (Archivo.woff2, JetBrainsMono.woff2); fotos dos robôs e logo em WebP em `src/assets/images/` (saturn, dreamcast, qx, trifasicos; ~250 KB no total) e o ícone em SVG.

## Signature Detail

A cor do robô (âmbar Saturn, azul Dreamcast, violeta qx) aparece só como faixa fina sob o desenho e ponto ao lado do tipo, identificando a área de cada um.

Nos Ajustes, a assinatura é a régua: cursor de fader e um entalhe âmbar marcando onde está o valor gravado.
