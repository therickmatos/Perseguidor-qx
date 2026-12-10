# Relatório de confecção

[`relatorio.md`](relatorio.md) conta como o Perseguidor-qx foi projetado, montado e testado. O texto é escrito em Markdown, que o GitHub mostra direto, e convertido para LaTeX quando for para o Overleaf.

| Arquivo | Para quê |
|---|---|
| `relatorio.md` | texto do relatório (fonte única) |
| `gerar_overleaf.sh` | gera o `.tex` e o `.zip` para o Overleaf em `saida/` |
| `pandoc.yaml` | opções do pandoc (classe `report`, A4, sumário, capítulos numerados) |
| `cabecalho.tex` | entra no preâmbulo: símbolos (Ω, ≈, ≤, −), árvore de pastas, figuras fixas no lugar |
| `filtros.lua` | troca `../imagens/` por `imagens/` e transforma os capítulos "Apêndice X — ..." em apêndices do LaTeX |
| `saida/` | resultado gerado; fica fora do git |

## Como escrever

- `#` é capítulo, `##` seção, `###` subseção. A numeração é automática: não escrever números nos títulos.
- Figuras ficam em [`../imagens/`](../imagens/) e entram como `![Legenda terminada em ponto.](../imagens/arquivo.png)`, sozinhas no parágrafo. Formatos: png, jpg ou pdf (webp não entra no LaTeX).
- Grandezas com índice vão entre cifrões: `$V_{GS}$`, `$R_{DS(on)}$`. O GitHub e o LaTeX mostram igual.
- O que falta medir, fotografar ou decidir fica num bloco `> **A completar:** ...`. Ele aparece no PDF de propósito, para não sumir.
- Os capítulos de apêndice ficam no fim e começam com `Apêndice A — `, `Apêndice B — `...
- Fatos e números vêm do repositório (READMEs de cada pasta, commits, código). Quando algo mudar no robô, atualizar primeiro o README da área e depois o relatório.
- HTML não entra no PDF. Comentários `<!-- -->` servem para notas de quem edita.

## Como gerar para o Overleaf

Precisa do [pandoc](https://pandoc.org/installing.html) 3.x. No Windows, rodar pelo Git Bash.

```bash
docs/relatorio/gerar_overleaf.sh
```

O script gera `docs/relatorio/saida/relatorio_overleaf.zip`, com `relatorio.tex` e só as figuras usadas. No Overleaf: **New Project → Upload Project** e escolher o zip. O compilador padrão (pdfLaTeX) serve; LuaLaTeX e XeLaTeX também.

Sem bash, o mesmo `.tex` sai com:

```bash
cd docs/relatorio
pandoc relatorio.md --defaults pandoc.yaml -o relatorio.tex
```

Aí é só subir o `relatorio.tex` e a pasta `docs/imagens/` inteira, com o nome `imagens`.

O script avisa se faltar alguma figura ou se o texto tiver um caractere que o pdfLaTeX não conhece. Nesse caso, acrescentar o caractere em `cabecalho.tex` com `\newunicodechar`.

Conferido em 10/12/2026 com pandoc 3.1.3 e TeX Live 2023: compila sem erro no pdfLaTeX e no LuaLaTeX (36 páginas).

## Markdown ou Overleaf?

Enquanto o robô ainda muda, é mais fácil manter o texto aqui, junto do resto do repositório, e gerar o `.tex` de novo a cada versão. Cada geração sobrescreve o projeto do Overleaf, então o que for editado lá se perde.

Quando o conteúdo estabilizar, o Overleaf passa a ser a fonte: sobe-se o zip uma última vez e o acabamento (capa, modelo da instituição, referências) é feito lá. Nesse ponto, anotar aqui que o `.md` foi congelado.
