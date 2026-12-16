#!/usr/bin/env bash
# Compila o console.cpp dos tres robos no PC (com o Arduino de mentira de
# stub/) e grava o texto exato das respostas em app/testes/fixtures/*.json.
# Os testes do app (app/testes/) conferem o robo simulado e os leitores
# contra esses arquivos.
#
# Rode de novo sempre que o console de um firmware mudar:
#   SATURN=../Seguidor-de-linha/firmware/seguidor \
#   DREAMCAST=../Perseguidor-de-linha/firmware/perseguidor \
#   app/testes/firmware/capturar.sh
# Sem as variaveis, procura os repositorios irmaos ao lado deste.
# Depois: node app/testes/conferir_simulado.js (tem que dar "tudo certo").
set -euo pipefail

aqui="$(cd "$(dirname "$0")" && pwd)"
raiz="$(cd "$aqui/../../.." && pwd)"          # este repositorio (Perseguidor-qx)
pai="$(cd "$raiz/.." && pwd)"
achar() {   # primeiro caminho que existe
  for c in "$@"; do [ -d "$c" ] && { echo "$c"; return; }; done
  echo ""
}
SATURN="${SATURN:-$(achar "$pai/Seguidor-de-linha/firmware/seguidor" "$pai/seguidor-de-linha/firmware/seguidor")}"
DREAMCAST="${DREAMCAST:-$(achar "$pai/Perseguidor-de-linha/firmware/perseguidor" "$pai/perseguidor-de-linha/firmware/perseguidor")}"
QX="${QX:-$raiz/firmware/principal}"

saida="$raiz/app/testes/fixtures"
obj="$(mktemp -d)"
trap 'rm -rf "$obj"' EXIT
mkdir -p "$saida"
CXX="${CXX:-g++}"
FLAGS=(-std=c++17 -O1 -w -I "$aqui/stub")

compilar() {   # nome, pasta do firmware, flags extras, arquivos do firmware...
  local nome="$1" fw="$2" extra="$3"
  shift 3
  if [ -z "$fw" ] || [ ! -d "$fw" ]; then
    echo "$nome: firmware nao encontrado (defina a variavel ${nome^^})" >&2
    return 1
  fi
  local fontes=()
  for f in "$@"; do fontes+=("$fw/$f"); done
  # shellcheck disable=SC2086
  "$CXX" "${FLAGS[@]}" $extra -I "$fw" "$aqui/stub/stub.cpp" "$aqui/captura_$nome.cpp" "${fontes[@]}" -o "$obj/$nome"
  local versao
  versao="$(git -C "$fw" log -1 --format='%h %cs' -- . 2>/dev/null || true)"
  "$obj/$nome" "$saida/$nome.json" "$versao"
}

compilar saturn "$SATURN" "-DSTUB_DOUBLE_32" console.cpp corrida.cpp linha.cpp
compilar dreamcast "$DREAMCAST" "-DSTUB_DOUBLE_32" console.cpp corrida.cpp linha.cpp ir.cpp
compilar qx "$QX" "" console.cpp corrida.cpp linha.cpp barra.cpp ir.cpp
