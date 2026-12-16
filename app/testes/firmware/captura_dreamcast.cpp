/*
 * captura_dreamcast.cpp - roda o console.cpp do perseguidor RUSH - Dreamcast
 * no PC e grava o texto exato de cada resposta (fixtures/dreamcast.json).
 *
 * Compila com o console.cpp, corrida.cpp, linha.cpp e ir.cpp do firmware
 * (therickmatos/Perseguidor-de-linha, firmware/perseguidor). Ver capturar.sh.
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
#include <deque>

Parametros P;
Calibracao cal;
bool       temCal = false;
uint8_t    nivelAtual = 0;
Corrida    corrida;
uint16_t   cicloMaxUs = 0;
uint16_t   ciclosAtrasados = 0;
uint8_t    arena = 0;
bool       arenaGravada = false;

// Como no perseguidor.ino
RegrasIR regrasIR() {
  RegrasIR r;
  r.arena = arena;
  r.paradaQualquer = IR_PARADA_QUALQUER_ID;
  r.endPrograma = IR_END_PROGRAMA;
  r.endPartida = IR_END_PARTIDA;
  r.nec = P.nec;
  r.necEndereco = P.necend;
  r.necPartida = P.necpart;
  r.necParada = P.necpara;
  return r;
}

// ------------------------------------------------------------------ hardware de mentira
static uint8_t bruto[N_CANAIS];
static uint8_t mux[16];
static uint16_t batFiltro = 1068;
static std::deque<QuadroIR> quadros;

void hwIniciar() {}
void hwLerSensores(uint8_t b[N_CANAIS]) { memcpy(b, bruto, N_CANAIS); }
void hwLerMedia(uint8_t b[N_CANAIS], uint8_t) { memcpy(b, bruto, N_CANAIS); }
uint8_t hwLerCanalMux(uint8_t c) { return mux[c & 15]; }
uint8_t hwLerAdc(uint8_t) { return 0; }
bool hwIrQuadro(QuadroIR &q) {
  if (quadros.empty()) {
    if (stubEntrada.empty()) stubEntrada = "\n";   // acabaram os quadros: "aperta uma tecla"
    return false;
  }
  q = quadros.front();
  quadros.pop_front();
  return true;
}
bool hwIrNivel() { return true; }
void hwBateriaAtualizar() {}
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
bool memCarregarArena(uint8_t &) { return false; }
void memSalvarArena(uint8_t) {}

static void verLinha(double xLinhaMm, bool faixa) {
  for (int i = 0; i < N_SENSORES; i++) {
    double xs = (i - (N_SENSORES - 1) / 2.0) * 7.8;
    double cobre = (9.5 + 3.0 - fabs(xs - xLinhaMm)) / 6.0;
    if (faixa) cobre = 1;
    if (cobre < 0) cobre = 0;
    if (cobre > 1) cobre = 1;
    bruto[i] = (uint8_t)(230 - cobre * 205);   // linha branca: bruto baixo
  }
}

static QuadroIR quadro(uint8_t prot, uint16_t end, uint8_t cmd, uint8_t t) {
  QuadroIR q;
  q.protocolo = prot;
  q.endereco = end;
  q.comando = cmd;
  q.toggle = t;
  return q;
}

int main(int argc, char **argv) {
  const char *saida = argc > 1 ? argv[1] : "dreamcast.json";
  parametrosPadrao(P);
  nivelAtual = P.nivel;
  for (int i = 0; i < 16; i++) mux[i] = (uint8_t)(i >= 4 ? 210 - i : 3 + i);
  verLinha(1000, false);

  stubCena("ajuda", "?\n", 0, "sem calibracao, arena nunca programada");
  stubCena("lista", "p\n");
  stubCena("sensores sem calibracao", "s\n");
  stubCena("resumo sem partida", "res\n");
  stubCena("registro vazio", "log\n");
  stubCena("muda kp", "kp=0.05\n");
  stubCena("kp fora da faixa", "kp=3\n");
  stubCena("muda nivel", "nivel=2\n");
  stubCena("comando desconhecido", "abc\n");
  stubCena("salvar", "salvar\n");
  stubCena("padrao", "padrao\n");
  stubCena("arena", "arena=12\n");
  stubCena("arena impar", "arena=13\n");
  stubCena("ajuda com arena", "?\n");
  stubCena("leitura crua", "r\n", 4);
  stubCena("rodas", "motores\n");
  quadros.push_back(quadro(IR_RC5, 1, 1, 0));    // o 'ir' descarta o primeiro quadro (antigo)
  quadros.push_back(quadro(IR_RC5, 7, 13, 0));
  quadros.push_back(quadro(IR_RC5, 7, 12, 1));
  quadros.push_back(quadro(IR_NEC, 0, 0x45, 0));
  quadros.push_back(quadro(IR_RC5, 11, 20, 0));
  quadros.push_back(quadro(IR_NEC, 0, 0x16, 0));
  stubCena("controle IR", "ir\n", 0, "partida e parada da arena 12, NEC 1, programar, tecla estranha");
  P.nec = 0;
  quadros.push_back(quadro(IR_RC5, 1, 1, 0));
  quadros.push_back(quadro(IR_NEC, 0, 0x45, 0));
  stubCena("controle IR com NEC desligado", "ir\n");
  P.nec = 1;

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
  verLinha(0, true);
  stubCena("sensores na faixa", "s\n", 2, "faixa atravessada");

  // ---- uma partida: duas linhas de partida e o comando de parada
  corrida.iniciar(P, cal, 2, 0);
  nivelAtual = 2;
  Saida s;
  uint32_t t = 0;
  for (; t < 20000 && corrida.fase() != FASE_FIM; t++) {
    double seg = t / 1000.0;
    double x = 7.0 * sin(2 * M_PI * seg / 0.9) + 3.0 * sin(2 * M_PI * seg / 0.23);
    bool faixa = (seg > 0.80 && seg < 0.83) || (seg > 2.40 && seg < 2.43);
    verLinha(x, faixa);
    if (seg > 1.6 && seg < 1.65) verLinha(1000, false);   // escapada curta
    if (t == 3600) corrida.parar();
    corrida.passo(bruto, 256, s);
  }
  cicloMaxUs = 702;
  ciclosAtrasados = 0;
  printf("dreamcast: partida terminou em %u ms (fase %u, motivo %u)\n", t, corrida.fase(), corrida.resumo().motivo);
  stubSaida.clear();
  consoleResumo();
  stubTexto("fim da partida (sozinho)", stubSaida, "telaFim() chama consoleResumo()");
  stubCena("resumo", "res\n");
  stubCena("registro", "log\n");
  corrida._r.motivo = FIM_PERDEU;
  stubCena("resumo perdeu", "res\n");
  corrida._r.motivo = FIM_BOTAO;
  stubCena("resumo botao", "res\n");
  corrida._r.motivo = FIM_TEMPO;
  ciclosAtrasados = 2;
  stubCena("resumo tempo", "res\n");

  batFiltro = 900;
  stubCena("ajuda bateria baixa", "?\n");
  return stubGravar(saida, "dreamcast", "therickmatos/Perseguidor-de-linha firmware/perseguidor (console.cpp)", argc > 2 ? argv[2] : "");
}
