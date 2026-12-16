/*
 * stub.cpp - o "Arduino" de mentira (ver Arduino.h) e o gravador das cenas.
 * Licenca AGPL-3.0, como os firmwares.
 */
#include "Arduino.h"
#include "stub.h"

#include <vector>

uint64_t stubUs = 0;
std::string stubSaida;
std::string stubEntrada;
int stubLinhasAteTecla = 0;
StubSerial Serial;

uint8_t stubPino[64];
int (*stubAnalogico)(uint8_t pino) = nullptr;

void stubEscreveu(uint8_t c) {
  stubSaida.push_back((char)c);
  if (c == '\n' && stubLinhasAteTecla > 0 && --stubLinhasAteTecla == 0) stubEntrada += "\n";
}

void pinMode(uint8_t, uint8_t) {}
void digitalWrite(uint8_t pino, uint8_t valor) { if (pino < 64) stubPino[pino] = valor ? 1 : 0; }
int digitalRead(uint8_t pino) { return pino < 64 ? stubPino[pino] : 0; }
int analogRead(uint8_t pino) { return stubAnalogico ? stubAnalogico(pino) : 0; }
uint32_t analogReadMilliVolts(uint8_t pino) { return (uint32_t)analogRead(pino) * 3300u / 4095u; }

// ------------------------------------------------------------------ cenas
struct Cena {
  std::string nome, enviado, recebido, nota;
};
static std::vector<Cena> cenas;

void consoleProcessar();

void stubCena(const char *nome, const char *enviado, int linhasAteTecla, const char *nota) {
  stubSaida.clear();
  stubEntrada = enviado;
  stubLinhasAteTecla = linhasAteTecla;
  for (int volta = 0; volta < 50 && !stubEntrada.empty(); volta++) consoleProcessar();
  stubLinhasAteTecla = 0;
  cenas.push_back({nome, enviado, stubSaida, nota ? nota : ""});
}

void stubTexto(const char *nome, const std::string &texto, const char *nota) {
  cenas.push_back({nome, "", texto, nota ? nota : ""});
}

static void json(FILE *f, const std::string &s) {
  fputc('"', f);
  for (unsigned char c : s) {
    switch (c) {
      case '"': fputs("\\\"", f); break;
      case '\\': fputs("\\\\", f); break;
      case '\n': fputs("\\n", f); break;
      case '\r': fputs("\\r", f); break;
      case '\t': fputs("\\t", f); break;
      default:
        if (c < 0x20) fprintf(f, "\\u%04x", c);
        else fputc(c, f);
    }
  }
  fputc('"', f);
}

int stubGravar(const char *caminho, const char *robo, const char *origem, const char *versao) {
  FILE *f = fopen(caminho, "w");
  if (!f) {
    perror(caminho);
    return 1;
  }
  fprintf(f, "{\n  \"robo\": ");
  json(f, robo);
  fprintf(f, ",\n  \"origem\": ");
  json(f, origem);
  fprintf(f, ",\n  \"versao\": ");
  json(f, versao ? versao : "");
  fprintf(f, ",\n  \"cenas\": [\n");
  for (size_t i = 0; i < cenas.size(); i++) {
    fprintf(f, "    {\"nome\": ");
    json(f, cenas[i].nome);
    fprintf(f, ", \"enviado\": ");
    json(f, cenas[i].enviado);
    if (!cenas[i].nota.empty()) {
      fprintf(f, ", \"nota\": ");
      json(f, cenas[i].nota);
    }
    fprintf(f, ",\n     \"recebido\": ");
    json(f, cenas[i].recebido);
    fprintf(f, "}%s\n", i + 1 < cenas.size() ? "," : "");
  }
  fprintf(f, "  ]\n}\n");
  fclose(f);
  printf("%s: %zu cenas em %s\n", robo, cenas.size(), caminho);
  return 0;
}
