#!/usr/bin/env bash
# Gera o .tex do relatorio para o Overleaf a partir de relatorio.md.
#
# Saida em saida/ (fora do git):
#   saida/relatorio.tex      documento completo (preambulo incluido)
#   saida/imagens/           so as figuras citadas no texto
#   saida/relatorio_overleaf.zip   os dois acima, para "New Project > Upload Project"
#
# Precisa de pandoc 3.x (testado com 3.1.3); python3 e zip sao opcionais.
set -euo pipefail
cd "$(dirname "$0")"

saida=saida
rm -rf "$saida"
mkdir -p "$saida/imagens"

pandoc relatorio.md --defaults pandoc.yaml -o "$saida/relatorio.tex"

# Copia so as figuras usadas (filtros.lua ja trocou ../imagens/ por imagens/).
grep -o '{imagens/[^}]*}' "$saida/relatorio.tex" | tr -d '{}' | sort -u |
while read -r fig; do
  if [ -f "../$fig" ]; then
    cp "../$fig" "$saida/imagens/"
  else
    echo "aviso: figura nao encontrada: docs/$fig" >&2
  fi
done

# Caracteres fora do Latin-1 que o cabecalho.tex nao trata quebram o pdfLaTeX.
if command -v python3 >/dev/null; then
  python3 - "$saida/relatorio.tex" cabecalho.tex <<'PY'
import re, sys
tex = open(sys.argv[1], encoding='utf-8').read()
tratados = set(re.findall(r'newunicodechar\{(.)\}', open(sys.argv[2], encoding='utf-8').read()))
faltam = sorted({c for c in tex if ord(c) > 0xFF and c not in tratados})
if faltam:
    print('aviso: caracteres sem traducao para o pdfLaTeX:', ' '.join(faltam), file=sys.stderr)
    print('       acrescente-os em cabecalho.tex ou compile com XeLaTeX/LuaLaTeX.', file=sys.stderr)
PY
fi

if command -v zip >/dev/null; then
  (cd "$saida" && zip -qr relatorio_overleaf.zip relatorio.tex imagens)
  echo "pronto: docs/relatorio/$saida/relatorio_overleaf.zip"
else
  echo "pronto: docs/relatorio/$saida/ (zip nao instalado: compacte relatorio.tex e imagens/ a mao)"
fi
