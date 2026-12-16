// Preferences.h de mentira (NVS do ESP32 em memoria), para a barra.cpp do qx
#pragma once
#include <map>
#include <string>
#include <vector>
#include "Arduino.h"

class Preferences {
public:
  bool begin(const char *ns, bool = false) { _ns = ns; return true; }
  void end() {}
  bool clear() { banco()[_ns].clear(); return true; }
  bool remove(const char *k) { banco()[_ns].erase(k); return true; }
  bool isKey(const char *k) { return banco()[_ns].count(k) > 0; }
  size_t putBytes(const char *k, const void *v, size_t n) {
    auto &b = banco()[_ns][k];
    b.assign((const uint8_t *)v, (const uint8_t *)v + n);
    return n;
  }
  size_t getBytes(const char *k, void *v, size_t n) {
    auto &m = banco()[_ns];
    if (!m.count(k)) return 0;
    size_t t = m[k].size() < n ? m[k].size() : n;
    memcpy(v, m[k].data(), t);
    return t;
  }
  size_t getBytesLength(const char *k) { auto &m = banco()[_ns]; return m.count(k) ? m[k].size() : 0; }
  size_t putUChar(const char *k, uint8_t v) { return putBytes(k, &v, 1); }
  uint8_t getUChar(const char *k, uint8_t d = 0) { uint8_t v = d; getBytes(k, &v, 1); return v; }
  size_t putUShort(const char *k, uint16_t v) { return putBytes(k, &v, 2); }
  uint16_t getUShort(const char *k, uint16_t d = 0) { uint16_t v = d; getBytes(k, &v, 2); return v; }
  size_t putUInt(const char *k, uint32_t v) { return putBytes(k, &v, 4); }
  uint32_t getUInt(const char *k, uint32_t d = 0) { uint32_t v = d; getBytes(k, &v, 4); return v; }
  size_t putBool(const char *k, bool v) { return putUChar(k, v); }
  bool getBool(const char *k, bool d = false) { return getUChar(k, d); }

private:
  static std::map<std::string, std::map<std::string, std::vector<uint8_t>>> &banco() {
    static std::map<std::string, std::map<std::string, std::vector<uint8_t>>> b;
    return b;
  }
  std::string _ns;
};
