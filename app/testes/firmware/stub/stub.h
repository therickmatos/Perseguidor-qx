// stub.h - o que os programas de captura usam do stub.cpp
#pragma once
#include <string>
#include <stdint.h>

extern uint8_t stubPino[64];
extern int (*stubAnalogico)(uint8_t pino);

// Manda 'enviado' ao console e guarda o que ele respondeu.
// linhasAteTecla > 0: para os fluxos (s, r, ir), uma tecla chega depois de tantas linhas.
void stubCena(const char *nome, const char *enviado, int linhasAteTecla = 0, const char *nota = nullptr);
// Guarda um texto escrito fora do console (por exemplo, o fim de uma partida).
void stubTexto(const char *nome, const std::string &texto, const char *nota = nullptr);
// versao: commit do firmware (o capturar.sh passa como 2o argumento)
int stubGravar(const char *caminho, const char *robo, const char *origem, const char *versao);
