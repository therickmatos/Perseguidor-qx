/*
 * Arduino.h de mentira: so o necessario para compilar o console.cpp dos
 * tres robos no PC e capturar o texto exato que eles mandam.
 *
 * Usado por app/testes/firmware/capturar.sh. Nao vai para nenhum robo.
 * Licenca AGPL-3.0, como os firmwares.
 */
#pragma once

#include <stdint.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdarg.h>
#include <math.h>
#include <string>

// ------------------------------------------------------------------ PROGMEM / F()
#define PROGMEM
#define PSTR(s) (s)
#define F(s) (s)
#define FPSTR(s) (s)
#define strcmp_P strcmp
#define strncmp_P strncmp
#define memcpy_P memcpy
#define strlen_P strlen
#define pgm_read_byte(p) (*(const uint8_t *)(p))
#define pgm_read_word(p) (*(const uint16_t *)(p))
typedef char __FlashStringHelper;

#define HIGH 1
#define LOW 0
#define INPUT 0
#define OUTPUT 1
#define INPUT_PULLUP 2
#define DEC 10
#define HEX 16
#define ADC_11db 3

typedef uint8_t byte;
typedef bool boolean;

// ------------------------------------------------------------------ tempo
// O tempo anda sozinho: cada chamada de micros() soma um pouco, e delay()
// soma o pedido. Assim os lacos "ate passar X ms" terminam.
extern uint64_t stubUs;
inline unsigned long micros() { stubUs += 20; return (unsigned long)stubUs; }
inline unsigned long millis() { stubUs += 20; return (unsigned long)(stubUs / 1000); }
inline void delay(unsigned long ms) { stubUs += (uint64_t)ms * 1000; }
inline void delayMicroseconds(unsigned int us) { stubUs += us; }
inline void yield() {}

// ------------------------------------------------------------------ pinos (so a barra do qx usa)
void pinMode(uint8_t pino, uint8_t modo);
void digitalWrite(uint8_t pino, uint8_t valor);
int digitalRead(uint8_t pino);
int analogRead(uint8_t pino);
uint32_t analogReadMilliVolts(uint8_t pino);
inline void analogReadResolution(uint8_t) {}
inline void analogSetAttenuation(int) {}
inline void analogSetPinAttenuation(uint8_t, int) {}

// ------------------------------------------------------------------ Print / Stream
// A conta do float e a do Print.cpp do Arduino (AVR e ESP32 iguais). No AVR
// o double tem 32 bits: STUB_DOUBLE_32 faz a conta em float, como la.
#ifdef STUB_DOUBLE_32
typedef float stub_real;
#else
typedef double stub_real;
#endif

class Print {
public:
  virtual ~Print() {}
  virtual size_t write(uint8_t c) = 0;
  virtual size_t write(const uint8_t *buf, size_t n) {
    size_t k = 0;
    while (n--) k += write(*buf++);
    return k;
  }
  size_t write(const char *s) { return s ? write((const uint8_t *)s, strlen(s)) : 0; }

  size_t print(const char *s) { return write(s); }
  size_t print(const std::string &s) { return write(s.c_str()); }
  size_t print(char c) { return write((uint8_t)c); }
  size_t print(unsigned char b, int base = DEC) { return print((unsigned long)b, base); }
  size_t print(int n, int base = DEC) { return print((long)n, base); }
  size_t print(unsigned int n, int base = DEC) { return print((unsigned long)n, base); }
  size_t print(short n, int base = DEC) { return print((long)n, base); }
  size_t print(unsigned short n, int base = DEC) { return print((unsigned long)n, base); }
  size_t print(long n, int base = DEC) {
    if (base == DEC && n < 0) return print('-') + numero((unsigned long)(-n), 10);
    return numero((unsigned long)n, base);
  }
  size_t print(unsigned long n, int base = DEC) { return numero(n, base); }
  size_t print(long long n, int base = DEC) { return print((long)n, base); }
  size_t print(unsigned long long n, int base = DEC) { return numero((unsigned long)n, base); }
  size_t print(double x, int digitos = 2) { return real((stub_real)x, digitos); }
  size_t print(float x, int digitos = 2) { return real((stub_real)x, digitos); }
  size_t print(bool b) { return print((unsigned long)b); }

  size_t println() { return write((const uint8_t *)"\r\n", 2); }   // como o Print.cpp do Arduino
  template <typename T> size_t println(T v) { size_t n = print(v); return n + println(); }
  template <typename T> size_t println(T v, int b) { size_t n = print(v, b); return n + println(); }

  size_t printf(const char *fmt, ...) __attribute__((format(printf, 2, 3))) {
    char buf[512];
    va_list ap;
    va_start(ap, fmt);
    int n = vsnprintf(buf, sizeof(buf), fmt, ap);
    va_end(ap);
    return write((const uint8_t *)buf, n < 0 ? 0 : (size_t)n);
  }

private:
  size_t numero(unsigned long n, int base) {
    char buf[8 * sizeof(long) + 1];
    char *s = &buf[sizeof(buf) - 1];
    *s = 0;
    if (base < 2) base = 10;
    do {
      unsigned long m = n;
      n /= base;
      char c = (char)(m - base * n);
      *--s = c < 10 ? c + '0' : c + 'A' - 10;
    } while (n);
    return write(s);
  }
  size_t real(stub_real number, int digits) {
    size_t n = 0;
    if (isnan(number)) return print("nan");
    if (isinf(number)) return print("inf");
    if (number > (stub_real)4294967040.0) return print("ovf");
    if (number < (stub_real)-4294967040.0) return print("ovf");
    if (number < (stub_real)0.0) {
      n += print('-');
      number = -number;
    }
    stub_real rounding = (stub_real)0.5;
    for (uint8_t i = 0; i < digits; ++i) rounding /= (stub_real)10.0;
    number += rounding;
    unsigned long int_part = (unsigned long)number;
    stub_real remainder = number - (stub_real)int_part;
    n += print(int_part);
    if (digits > 0) n += print('.');
    while (digits-- > 0) {
      remainder *= (stub_real)10.0;
      unsigned int toPrint = (unsigned int)remainder;
      n += print(toPrint);
      remainder -= toPrint;
    }
    return n;
  }
};

class Stream : public Print {
public:
  virtual int available() = 0;
  virtual int read() = 0;
  virtual int peek() = 0;
  virtual void flush() {}
};

// ------------------------------------------------------------------ saida e entrada capturadas
// stubSaida junta tudo o que o firmware escreve. stubEntrada e o que o
// "computador" mandou e ainda nao foi lido. stubLinhasAteTecla > 0: depois
// de tantas linhas escritas, uma tecla chega sozinha (para os fluxos s, r, ir).
extern std::string stubSaida;
extern std::string stubEntrada;
extern int stubLinhasAteTecla;
void stubEscreveu(uint8_t c);

class StubSerial : public Stream {
public:
  void begin(unsigned long) {}
  int available() override { return (int)stubEntrada.size(); }
  int read() override {
    if (stubEntrada.empty()) return -1;
    int c = (uint8_t)stubEntrada[0];
    stubEntrada.erase(0, 1);
    return c;
  }
  int peek() override { return stubEntrada.empty() ? -1 : (uint8_t)stubEntrada[0]; }
  size_t write(uint8_t c) override { stubEscreveu(c); return 1; }
  using Print::write;
  operator bool() const { return true; }
};
extern StubSerial Serial;

// min/max/constrain do Arduino como modelos (macros quebrariam a STL)
#include <algorithm>
template <typename A, typename B> inline auto min(A a, B b) -> decltype(a < b ? a : b) { return a < b ? a : b; }
template <typename A, typename B> inline auto max(A a, B b) -> decltype(a > b ? a : b) { return a > b ? a : b; }
template <typename X, typename A, typename B> inline X constrain(X x, A a, B b) { return x < a ? a : (x > b ? b : x); }
