/*
 * captura_qx.cpp - roda o console.cpp do Perseguidor-qx no PC e grava o
 * texto exato de cada resposta (fixtures/qx.json).
 *
 * Compila com o console.cpp, corrida.cpp, linha.cpp, barra.cpp e ir.cpp do
 * firmware (firmware/principal). O canal.cpp (BLE) fica de fora: aqui o
 * console fala so pela "USB". Ver capturar.sh.
 * Licenca AGPL-3.0, como o firmware.
 */
#define private public   // so aqui: para ler o registro da corrida
#include "corrida.h"
#undef private
#include "canal.h"
#include "estado.h"
#include "hw.h"
#include "memoria.h"
#include "stub.h"

#include <math.h>
#include <deque>

Parametros P;
bool       temCal = false;
uint8_t    nivelAtual = 0;
Corrida    corrida;
uint32_t   cicloMaxUs = 0;
uint32_t   ciclosAtrasados = 0;
uint8_t    arena = 0;
bool       arenaGravada = false;
Barra      barra;

// Como no principal.ino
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
void bipe(uint8_t, uint16_t, uint16_t) {}

// ------------------------------------------------------------------ canal (so "USB")
static bool bleConectadoAgora = false;
static bool bleLiberadoAgora = false;

Canal Con;
void Canal::iniciar() {}
int Canal::available() { return Serial.available(); }
int Canal::read() { return Serial.read(); }
int Canal::peek() { return Serial.peek(); }
size_t Canal::write(uint8_t c) { return Serial.write(c); }
size_t Canal::write(const uint8_t *buf, size_t n) { return Serial.write(buf, n); }
void Canal::flush() {}
bool Canal::bleLigado() const { return true; }
bool Canal::bleConectado() const { return bleConectadoAgora; }
bool Canal::bleLiberado() const { return bleLiberadoAgora; }
void Canal::bombear() {}

// ------------------------------------------------------------------ hardware de mentira
// QRE-8D (8 sensores, 9,525 mm) em C0..C7 do mux, com pull-up: a leitura cai
// com a reflexao (preto ~3900, branco ~600). C8..C15 soltos.
static uint16_t canal[NUM_CANAIS];
static bool maoPassando = false;      // 'm': os canais da barra variam
static int canalMorto = -1;           // 'm': um canal que nao responde
static uint32_t pararEdfEmMs = 0;     // 'edf': uma tecla chega neste instante

static int lerAdc(uint8_t pino) {
  if (pino != PINO_SIG) return 0;
  const uint8_t ch = (uint8_t)(stubPino[PINO_S0] | (stubPino[PINO_S1] << 1) |
                               (stubPino[PINO_S2] << 2) | (stubPino[PINO_S3] << 3));
  if (maoPassando && ch < N_SENSORES && ch != canalMorto) {
    // a mao passa de um lado ao outro a cada 0,4 s
    const uint32_t fase = (uint32_t)(stubUs / 400000u);
    return ((fase + ch) & 1) ? 600 : 3900;
  }
  return canal[ch];
}

static std::deque<QuadroIR> quadros;

void hwIniciar() {}
// Como no hw.cpp (BARRA_ESPELHADA 0)
void hwLerBarra(uint8_t norm[N_SENSORES]) {
  barra.atualizar();
  for (uint8_t i = 0; i < N_SENSORES; i++) {
    const uint32_t v = barra.normalizado(i);
    norm[i] = (uint8_t)((v * 255UL + 500UL) / 1000UL);
  }
}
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
void hwMotores(int16_t, int16_t) {}
void hwVentoinha(uint8_t) {
  if (pararEdfEmMs && millis() >= pararEdfEmMs) {
    stubEntrada += "\n";
    pararEdfEmMs = 0;
  }
}
void hwBipe(uint16_t ms, uint16_t, uint8_t) { delay(ms); }
bool hwBotao(uint8_t) { return false; }

bool memCarregarParametros(Parametros &) { return false; }
bool memSalvarParametros(const Parametros &) { return true; }
bool memCarregarArena(uint8_t &) { return false; }
bool memSalvarArena(uint8_t) { return true; }

static void verLinha(double xLinhaMm, bool faixa) {
  for (int i = 0; i < N_SENSORES; i++) {
    const double xs = (i - (N_SENSORES - 1) / 2.0) * 9.525;
    double cobre = (9.5 + 3.0 - fabs(xs - xLinhaMm)) / 6.0;
    if (faixa) cobre = 1;
    if (cobre < 0) cobre = 0;
    if (cobre > 1) cobre = 1;
    canal[i] = (uint16_t)(3900 - cobre * 3300);   // linha branca: leitura baixa
  }
  for (int c = N_SENSORES; c < NUM_CANAIS; c++) canal[c] = (uint16_t)(40 + 3 * c);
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
  const char *saida = argc > 1 ? argv[1] : "qx.json";
  stubAnalogico = lerAdc;
  parametrosPadrao(P);
  nivelAtual = P.nivel;
  verLinha(1000, false);

  // Como o setup() com SEM_CALIBRACAO 1 (o config.h de hoje)
  const PinosBarra pinos = {{PINO_S0, PINO_S1, PINO_S2, PINO_S3}, PINO_SIG};
  barra.begin(pinos, COR_LINHA_PADRAO);
  barra.carregarNVS();
  barra.setCorLinha(COR_LINHA_PADRAO);
  barra.descartarCalibracao();
  temCal = true;

  stubCena("ajuda", "?\n", 0, "SEM_CALIBRACAO 1: 'ok' sem calibrar; arena nunca programada; BLE esperando");
  stubCena("lista", "p\n");
  stubCena("sensores sem calibracao", "s\n", 0, "com SEM_CALIBRACAO 1 o 's' tambem responde isto");
  stubCena("resumo sem partida", "res\n");
  stubCena("registro vazio", "log\n");
  stubCena("muda kp", "kp=0.05\n");
  stubCena("muda kp maiusculo", "KP = 0.055\n");
  stubCena("kp fora da faixa", "kp=3\n");
  stubCena("nome desconhecido", "xyz=1\n");
  stubCena("muda nivel", "nivel=2\n");
  stubCena("muda bipe", "bipe=0\n");
  stubCena("comando desconhecido", "abc\n");
  stubCena("linha longa demais", "kp=0.0500000000000000000000001\n", 0, "mais de 27 caracteres: descartada sem resposta");
  stubCena("salvar", "salvar\n");
  stubCena("padrao", "padrao\n");
  stubCena("arena", "arena=12\n");
  stubCena("arena impar", "arena=13\n");
  stubCena("cor", "cor\n");
  stubCena("cor de volta", "cor\n");
  stubCena("leitura crua", "r\n", 4);
  maoPassando = true;
  stubCena("conferir canais", "m\n", 0, "8 s com a mao passando sobre a barra");
  canalMorto = 5;
  stubCena("conferir canais com C5 parado", "m\n");
  maoPassando = false;
  canalMorto = -1;
  stubCena("rodas", "motores\n");
  stubCena("edf", "edf\n", 0, "15 s sem tecla");
  stubCena("edf com tecla no primeiro segundo", "edf\n", 1, "a tecla chega antes de o teste olhar: e descartada, roda os 15 s");
  pararEdfEmMs = (uint32_t)millis() + 1000 + 50 + 3000;
  stubCena("edf parada com tecla", "edf\n", 0, "tecla 3 s depois de a EDF ligar");
  pararEdfEmMs = 0;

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

  bleConectadoAgora = true;
  stubCena("ajuda com celular sem senha", "?\n");
  bleLiberadoAgora = true;
  stubCena("ajuda com celular liberado", "?\n");
  bleConectadoAgora = bleLiberadoAgora = false;

  barra.configurarLeitura(4, 200, true);
  stubCena("ajuda com leitura lenta", "?\n", 0, "acomodacao de 200 us: passa de 70 % do ciclo");
  barra.configurarLeitura(AMOSTRAS_PADRAO, ACOMODACAO_US_PADRAO, DESCARTE_PADRAO);

  // ---- calibracao (botao 1 na tela de espera, com SEM_CALIBRACAO 0)
  temCal = false;
  stubCena("ajuda sem calibracao", "?\n", 0, "SEM_CALIBRACAO 0, antes de calibrar");
  barra.iniciarCalibracao();
  for (int k = 0; k < 400; k++) {
    verLinha(-45 + 90.0 * k / 399, false);
    barra.amostrarCalibracao();
  }
  {
    ResultadoCalibracao r = barra.finalizarCalibracao();
    stubSaida.clear();
    consoleCalibracao(r);
    stubTexto("tabela da calibracao (sozinho)", stubSaida, "o robo escreve depois do botao 1");
  }
  stubCena("ajuda com calibracao gravada", "?\n", 0, "calibrado, mas ainda sem apertar o botao 2");
  temCal = true;
  stubCena("ajuda calibrado", "?\n");
  verLinha(-6, false);
  stubCena("sensores", "s\n", 3, "linha a 6 mm para a esquerda");
  verLinha(30, false);
  stubCena("sensores a direita", "s\n", 2, "linha a 30 mm para a direita");
  verLinha(0, true);
  stubCena("sensores na faixa", "s\n", 2, "faixa de partida sob a barra inteira");
  verLinha(200, false);
  stubCena("sensores sem linha", "s\n", 2);

  // ---- uma partida curta: 2 linhas de partida, uma escapada, parada do juiz
  nivelAtual = 2;
  corrida.iniciar(P, nivelAtual, 0);
  cicloMaxUs = 0;
  ciclosAtrasados = 0;
  uint8_t norm[N_SENSORES];
  Saida s;
  uint32_t ciclo = 0;
  const uint32_t porSeg = 1000000u / PERIODO_US;
  while (corrida.fase() != FASE_FIM && ciclo < 20 * porSeg) {
    const double t = (double)ciclo / porSeg;
    const double x = 6 * sin(t * 2.1) + (t > 1.6 && t < 1.7 ? 40 : 0);
    const bool faixa = (t > 0.8 && t < 0.82) || (t > 2.4 && t < 2.42);
    verLinha(x, faixa);
    if (ciclo == (uint32_t)(3.6 * porSeg)) corrida.parar();
    const uint64_t inicio = stubUs;
    hwLerBarra(norm);
    corrida.passo(norm, 256, s);
    hwMotores(s.esq, s.dir);
    hwVentoinha(s.vent);
    const uint32_t gasto = (uint32_t)(stubUs - inicio);
    if (gasto > cicloMaxUs) cicloMaxUs = gasto;
    stubUs = inicio + PERIODO_US;
    ciclo++;
  }
  fprintf(stderr, "qx: partida terminou em %u ciclos (fase %u, motivo %u)\n", (unsigned)ciclo,
          (unsigned)corrida.fase(), (unsigned)corrida.resumo().motivo);
  stubSaida.clear();
  consoleResumo();
  stubTexto("fim da partida (sozinho)", stubSaida, "o robo escreve isto ao parar (telaFim)");
  stubCena("resumo", "res\n");
  stubCena("registro", "log\n");
  corrida._r.motivo = FIM_PERDEU;
  stubCena("resumo perdeu", "res\n");
  corrida._r.motivo = FIM_BOTAO;
  stubCena("resumo botao", "res\n");
  corrida._r.motivo = FIM_TEMPO;
  stubCena("resumo tempo", "res\n");

  return stubGravar(saida, "qx", "therickmatos/Perseguidor-qx firmware/principal (console.cpp)", argc > 2 ? argv[2] : "");
}
