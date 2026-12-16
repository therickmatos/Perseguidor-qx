/*
 * captura_saturn.cpp - roda o console.cpp do seguidor RUSH - SATURN no PC e
 * grava o texto exato de cada resposta (fixtures/saturn.json).
 *
 * Compila com o console.cpp, corrida.cpp e linha.cpp do firmware
 * (therickmatos/Seguidor-de-linha, firmware/seguidor). O hardware e a EEPROM
 * sao de mentira (abaixo). Ver capturar.sh.
 * Licenca AGPL-3.0, como o firmware.
 */
#define private public   // so aqui: para ler o registro da corrida
#include "corrida.h"
#undef private
#include "estado.h"
#include "hw.h"
#include "memoria.h"
#include "stub.h"

#include <math.h>

Parametros P;
Calibracao cal;
bool       temCal = false;
uint8_t    nivelAtual = 0;
Corrida    corrida;
uint16_t   cicloMaxUs = 0;
uint16_t   ciclosAtrasados = 0;

// ------------------------------------------------------------------ hardware de mentira
static uint8_t bruto[N_CANAIS];          // o que a barra e os bracos "veem" agora
static uint8_t mux[16];                  // leitura crua dos 16 canais (comando r)
static uint16_t batFiltro = 1068;        // com batcal 588: 7850 mV

void hwIniciar() {}
void hwLerSensores(uint8_t b[N_CANAIS]) { memcpy(b, bruto, N_CANAIS); }
void hwLerMedia(uint8_t b[N_CANAIS], uint8_t) { memcpy(b, bruto, N_CANAIS); }
uint8_t hwLerCanalMux(uint8_t c) { return mux[c & 15]; }
uint8_t hwLerAdc(uint8_t adc) { return adc == ADC_MARCA_E ? 214 : adc == ADC_MARCA_D ? 33 : 0; }
void hwBateriaAtualizar() {}
// As duas abaixo sao as do hw.cpp do firmware
uint16_t hwBateriaMv(const Parametros &p) { return (uint16_t)(((uint32_t)batFiltro * p.batcal) / 80UL); }
uint16_t hwEscalaBateria(const Parametros &p) {
  if (!p.comp) return 256;
  uint16_t mv = hwBateriaMv(p);
  if (mv < 5500 || mv > 9000) return 256;
  uint16_t e = (uint16_t)(((uint32_t)p.vref * 256UL) / mv);
  if (e < 205) e = 205;
  else if (e > 384) e = 384;
  return e;
}
void hwMotores(int16_t, int16_t) {}
void hwVentoinha(uint8_t) {}
void hwLedA(bool) {}
void hwLedB(bool) {}
void hwLedC(bool) {}
void hwLeds(bool) {}
bool hwBotao(uint8_t) { return false; }

bool memCarregarParametros(Parametros &) { return false; }
void memSalvarParametros(const Parametros &) {}
bool memCarregarCalibracao(Calibracao &) { return false; }
void memSalvarCalibracao(const Calibracao &) {}

// ------------------------------------------------------------------ pista de mentira
// Linha branca (bruto baixo) em fundo preto (bruto alto), como no TRIF.
// Sensores da barra a 7,8 mm; a linha tem 19 mm.
static void verLinha(double xLinhaMm, bool faixa) {
  for (int i = 0; i < N_SENSORES; i++) {
    double xs = (i - (N_SENSORES - 1) / 2.0) * 7.8;
    double cobre = (9.5 + 3.0 - fabs(xs - xLinhaMm)) / 6.0;
    if (faixa) cobre = 1;
    if (cobre < 0) cobre = 0;
    if (cobre > 1) cobre = 1;
    bruto[i] = (uint8_t)(230 - cobre * 205);
  }
}

int main(int argc, char **argv) {
  const char *saida = argc > 1 ? argv[1] : "saturn.json";
  parametrosPadrao(P);
  nivelAtual = P.nivel;
  for (int i = 0; i < 16; i++) mux[i] = (uint8_t)(i >= 4 ? 210 - i : 3 + i);   // C0..C3 sem sensor
  verLinha(1000, false);
  // Nos bracos (QRE1113 da placa base) o bruto e alto no branco
  bruto[CANAL_MARCA_E] = 30;
  bruto[CANAL_MARCA_D] = 30;

  // ---- antes de calibrar
  stubCena("ajuda", "?\n", 0, "sem calibracao");
  stubCena("lista", "p\n");
  stubCena("sensores sem calibracao", "s\n");
  stubCena("resumo sem tentativa", "res\n");
  stubCena("registro vazio", "log\n");
  stubCena("muda kp", "kp=0.05\n");
  stubCena("muda kp com espacos e maiuscula", "KP = 0.055\n");
  stubCena("kp fora da faixa", "kp=3\n");
  stubCena("vel fora da faixa", "vel=300\n");
  stubCena("nome desconhecido", "xyz=1\n");
  stubCena("muda nivel", "nivel=2\n");
  stubCena("muda batcal", "batcal=600\n");
  stubCena("comando desconhecido", "abc\n");
  stubCena("salvar", "salvar\n");
  stubCena("padrao", "padrao\n");
  stubCena("linha longa demais", "kp=0.0500000000000000000000000001\n");
  stubCena("leitura crua", "r\n", 4);
  stubCena("rodas", "motores\n");

  // ---- calibrado (como depois do botao 1)
  for (int i = 0; i < N_CANAIS; i++) {
    cal.mn[i] = 25;
    cal.mx[i] = 230;
  }
  {
    Calibracao ruim = cal;
    ruim.mn[3] = 120;
    ruim.mx[3] = 150;
    stubSaida.clear();
    consoleCalibracao(ruim, (uint16_t)(1u << 3));
    stubTexto("tabela da calibracao (sozinho)", stubSaida, "o robo escreve depois do botao 1; S3 sem contraste");
  }
  temCal = true;
  stubCena("ajuda calibrado", "?\n");
  verLinha(-6, false);
  stubCena("sensores", "s\n", 3, "linha 6 mm a esquerda do centro");
  verLinha(50, false);
  bruto[CANAL_MARCA_D] = 225;
  stubCena("sensores na ponta e marca direita", "s\n", 2, "linha 50 mm a direita; branco no braco direito");
  bruto[CANAL_MARCA_D] = 30;
  verLinha(0, true);
  stubCena("sensores na faixa", "s\n", 2, "faixa atravessada");

  // ---- uma tentativa: partida, marcas, cruzamento e chegada
  corrida.iniciar(P, cal, 3);
  nivelAtual = 3;
  Saida s;
  uint32_t t = 0;
  for (; t < 20000 && corrida.fase() != FASE_FIM; t++) {
    double seg = t / 1000.0 - 1.0;   // LARGADA_MS: o robo so sai depois de 1 s
    double x = 7.0 * sin(2 * M_PI * seg / 0.9) + 3.0 * sin(2 * M_PI * seg / 0.23);
    bool faixa = seg > 1.60 && seg < 1.625;
    verLinha(x, faixa);
    bool d = (seg > 0.50 && seg < 0.53) || (seg > 3.00 && seg < 3.03) || faixa;
    bool e = (seg > 1.20 && seg < 1.23) || (seg > 2.20 && seg < 2.23) || faixa;
    if (seg > 2.6 && seg < 2.7) verLinha(1000, false);   // escapada curta
    bruto[CANAL_MARCA_D] = d ? 225 : 30;
    bruto[CANAL_MARCA_E] = e ? 225 : 30;
    corrida.passo(bruto, 256, s);
  }
  cicloMaxUs = 618;
  ciclosAtrasados = 0;
  printf("saturn: tentativa terminou em %u ms (fase %u, motivo %u)\n", t, corrida.fase(), corrida.resumo().motivo);
  stubSaida.clear();
  consoleResumo();
  stubTexto("fim da tentativa (sozinho)", stubSaida, "telaFim() chama consoleResumo()");
  stubCena("resumo", "res\n");
  stubCena("registro", "log\n");

  // ---- outros finais
  corrida._r.motivo = FIM_PERDEU;
  corrida._r.voltaMs = 0;
  stubCena("resumo perdeu", "res\n");
  corrida._r.motivo = FIM_BOTAO;
  stubCena("resumo botao", "res\n");
  corrida._r.motivo = FIM_TEMPO;
  ciclosAtrasados = 3;
  cicloMaxUs = 1012;
  stubCena("resumo tempo", "res\n");

  // ---- bateria baixa e compensacao desligada
  batFiltro = 900;
  stubCena("ajuda bateria baixa", "?\n");
  P.comp = 0;
  stubCena("ajuda sem compensacao", "?\n");

  return stubGravar(saida, "saturn", "therickmatos/Seguidor-de-linha firmware/seguidor (console.cpp)", argc > 2 ? argv[2] : "");
}
