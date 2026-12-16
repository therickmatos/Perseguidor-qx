/*
 * conexao.js - liga o app ao robo por USB, Bluetooth classico (HC-05),
 * Bluetooth LE (so o qx) ou ao robo simulado.
 *
 * Cada arquivo de js/ e um script classico: roda na pagina e no Node.
 * Nada aqui mexe no firmware. No qx a porta serial nao mexe em DTR/RTS
 * (eles comandam o reset e a gravacao do ESP32-C3).
 *
 * Licenca AGPL-3.0, como os firmwares.
 */
'use strict';

var Conexao = (function () {
  var Sim = typeof Simulado !== 'undefined' ? Simulado : require('./simulado.js');
  var Lei = typeof Leitores !== 'undefined' ? Leitores : require('./leitores.js');

  var SPP = '00001101-0000-1000-8000-00805f9b34fb';
  var NUS = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
  var NUS_RX = '6e400002-b5a3-f393-e0a9-e50e24dcca9e';
  var NUS_TX = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';
  var PEDACO = 20;

  function dormirPadrao(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function agoraPadrao() { return Date.now(); }

  // Junta bytes ou texto em linhas (o console mistura \r\n e \n).
  function JuntaLinhas(aoLinha) {
    this.resto = '';
    this.aoLinha = aoLinha || function () {};
    this.dec = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
    this.bytes = 0;
  }
  JuntaLinhas.prototype.texto = function (t) {
    this.resto += String(t);
    this._soltar();
  };
  JuntaLinhas.prototype.binario = function (valor) {
    if (!valor) return;
    var n = valor.byteLength != null ? valor.byteLength : valor.length;
    if (n) this.bytes += n;
    if (!this.dec) return;
    this.resto += this.dec.decode(valor, { stream: true });
    this._soltar();
  };
  JuntaLinhas.prototype._soltar = function () {
    var i;
    while ((i = this.resto.indexOf('\n')) >= 0) {
      var linha = this.resto.slice(0, i).replace(/\r$/, '');
      this.resto = this.resto.slice(i + 1);
      this.aoLinha(linha);
    }
  };

  // ---------------------------------------------------------------- serial
  // USB e HC-05 juntos: o Chrome lista os dois quando o pedido inclui o
  // perfil SPP (RFCOMM). 115200 fixos.
  function TransporteSerial(perfil, opcoes) {
    opcoes = opcoes || {};
    this.perfil = perfil;
    this.serial = opcoes.serial || (typeof navigator !== 'undefined' ? navigator.serial : undefined);
    this.dormir = opcoes.dormir || dormirPadrao;
    this.agora = opcoes.agora || agoraPadrao;
    this.aoLinha = function () {};
    this.aoQueda = function () {};
    this._junta = new JuntaLinhas(function (l) { this.aoLinha(l); }.bind(this));
    this._aberto = false;
    this.porta = null;
    this.setSignalsChamados = 0;
  }

  TransporteSerial.prototype.disponivel = function () {
    return !!(this.serial && this.serial.requestPort);
  };

  TransporteSerial.prototype.abrir = async function (opcoes) {
    opcoes = opcoes || {};
    this.porta = opcoes.porta || await this.serial.requestPort({
      allowedBluetoothServiceClassIds: [SPP],
    });
    await this.porta.open({ baudRate: 115200 });
    // Nao chama setSignals. No ATmega o DTR que o navegador liga ao abrir
    // ja reinicia a placa. No qx, DTR e RTS comandam reset e gravacao:
    // nao mexer neles.
    this.reader = this.porta.readable.getReader();
    this.writer = this.porta.writable.getWriter();
    this._aberto = true;
    this._lendo = this._ler();
    if (this.perfil.reiniciaNaUsb) {
      // A placa acabou de resetar: esperar o texto do boot e ~400 ms de silencio.
      await this._silencio(400, 3000);
    } else {
      // Pode chegar lixo do buffer de 4096 bytes. Esperar ~300 ms e acordar o console.
      await this._silencio(300, 3000);
      await this.escrever('\n');
    }
  };

  TransporteSerial.prototype._ler = async function () {
    try {
      while (this._aberto) {
        var lido = await this.reader.read();
        if (lido.done) break;
        if (lido.value) this._junta.binario(lido.value);
      }
    } catch (e) {
      if (this._aberto) this.aoQueda(e);
    }
  };

  TransporteSerial.prototype._silencio = async function (gap, max) {
    var t0 = this.agora();
    var ultimo = t0;
    var n = this._junta.bytes;
    while (this.agora() - t0 < max) {
      await this.dormir(20);
      if (this._junta.bytes !== n) {
        n = this._junta.bytes;
        ultimo = this.agora();
      } else if (this.agora() - ultimo >= gap) {
        return;
      }
    }
  };

  TransporteSerial.prototype.escrever = function (txt) {
    if (!this.writer) return Promise.reject(new Error('desconectado'));
    var bytes = new TextEncoder().encode(txt);
    return this.writer.write(bytes);
  };

  TransporteSerial.prototype.fechar = async function () {
    this._aberto = false;
    try { if (this.reader) await this.reader.cancel(); } catch (e) {}
    try { if (this.writer) this.writer.releaseLock && this.writer.releaseLock(); } catch (e) {}
    try { if (this.porta && this.porta.close) await this.porta.close(); } catch (e) {}
    this.reader = null;
    this.writer = null;
  };

  // ---------------------------------------------------------------- BLE (qx)
  function TransporteBLE(perfil, opcoes) {
    opcoes = opcoes || {};
    this.perfil = perfil;
    this.bluetooth = opcoes.bluetooth || (typeof navigator !== 'undefined' ? navigator.bluetooth : undefined);
    this.senha = opcoes.senha || (perfil.ble && perfil.ble.senhaPadrao) || '1234';
    this.dormir = opcoes.dormir || dormirPadrao;
    this.aoLinha = function () {};
    this.aoQueda = function () {};
    this._junta = new JuntaLinhas(function (l) { this._ouvir(l); }.bind(this));
    this._filaEscrita = Promise.resolve();
    this._ouvinte = null;
    this.disp = null;
    this.rx = null;
  }

  TransporteBLE.prototype.disponivel = function () {
    return !!(this.bluetooth && this.bluetooth.requestDevice);
  };

  TransporteBLE.prototype._ouvir = function (l) {
    this.aoLinha(l);
    if (this._ouvinte) this._ouvinte(l);
  };

  TransporteBLE.prototype.abrir = async function () {
    this.disp = await this.bluetooth.requestDevice({
      filters: [{ namePrefix: 'Perseguidor-qx' }],
      optionalServices: [NUS],
    });
    var self = this;
    if (this.disp.addEventListener) {
      this.disp.addEventListener('gattserverdisconnected', function () { self._caiu(); });
    }
    try {
      var gatt = await this.disp.gatt.connect();
      var serv = await gatt.getPrimaryService(NUS);
      this.rx = await serv.getCharacteristic(NUS_RX);
      var tx = await serv.getCharacteristic(NUS_TX);
      tx.addEventListener('characteristicvaluechanged', function (ev) {
        self._junta.binario(ev.target.value);
      });
      await tx.startNotifications();
      var linhas = await this._troca('senha=' + this.senha + '\n', function (l) {
        return /console liberado|mande senha/.test(l);
      }, 4000);
      if (!linhas.some(function (l) { return /console liberado/.test(l); })) {
        throw new Error('O robô recusou a senha.');
      }
    } catch (e) {
      await this.fechar();
      throw e;
    }
  };

  TransporteBLE.prototype._troca = function (txt, fim, max) {
    var self = this;
    return new Promise(function (resolve, reject) {
      var linhas = [];
      var tMax = setTimeout(function () { acabar(); }, max);
      var acabar = function (erro) {
        clearTimeout(tMax);
        self._ouvinte = null;
        if (erro) reject(erro); else resolve(linhas);
      };
      self._ouvinte = function (l) {
        linhas.push(l);
        if (fim(l, linhas)) acabar();
      };
      self.escrever(txt).catch(acabar);
    });
  };

  TransporteBLE.prototype.escrever = function (txt) {
    var bytes = new TextEncoder().encode(txt);
    var self = this;
    this._filaEscrita = this._filaEscrita.then(async function () {
      for (var i = 0; i < bytes.length; i += PEDACO) {
        if (!self.rx) throw new Error('desconectado');
        var pedaco = bytes.slice(i, i + PEDACO);
        self.ultimoPedaco = pedaco.byteLength;
        await self.rx.writeValueWithResponse(pedaco);
      }
    });
    return this._filaEscrita;
  };

  TransporteBLE.prototype._caiu = function () {
    this.rx = null;
    this.aoQueda();
    if (this._ouvinte) this._ouvinte(null);
  };

  TransporteBLE.prototype.fechar = async function () {
    this.rx = null;
    try {
      if (this.disp && this.disp.gatt && this.disp.gatt.connected) this.disp.gatt.disconnect();
    } catch (e) {}
  };

  // ---------------------------------------------------------------- simulado
  function TransporteSimulado(perfil, opcoes) {
    opcoes = opcoes || {};
    this.perfil = perfil;
    this.robo = new Sim.RoboSimulado(perfil, opcoes);
    this.aoLinha = function () {};
    this.aoQueda = function () {};
    this._junta = new JuntaLinhas(function (l) { this.aoLinha(l); }.bind(this));
    var self = this;
    this.robo.aoEnviar = function (t) { self._junta.texto(t); };
  }

  TransporteSimulado.prototype.disponivel = function () { return true; };

  TransporteSimulado.prototype.abrir = async function () {
    await this.robo.reiniciar();
  };

  TransporteSimulado.prototype.escrever = function (txt) {
    this.robo.receber(txt);
    return Promise.resolve();
  };

  TransporteSimulado.prototype.fechar = function () { return Promise.resolve(); };

  // ---------------------------------------------------------------- sessao
  // Fila de comandos. O fim de ?, res e log sai do marcador do perfil.
  // O silencio so fecha a resposta se o marcador nao chegar (registro vazio).
  function Sessao(perfil, transporte, opcoes) {
    opcoes = opcoes || {};
    this.perfil = perfil;
    this.transporte = transporte;
    this.dormir = opcoes.dormir || dormirPadrao;
    this.pronto = false;
    this.vez = Promise.resolve();
    this._ouvinte = null;
    this.identidade = null;
    this.aoLinha = function () {};
    this.aoOciosa = function () {};
    this.aoQueda = function () {};
    this.aoEnviado = function () {};
    this.aoIdentidade = function () {};
    var self = this;
    transporte.aoLinha = function (l) { self._linha(l); };
    transporte.aoQueda = function (e) { self._caiu(e); };
  }

  Sessao.prototype.abrir = async function () {
    await this.transporte.abrir();
    this.pronto = true;
  };

  Sessao.prototype._linha = function (l) {
    if (l === null) return this._caiu();
    this.aoLinha(l);
    this._verBanner(l);
    if (this._ouvinte) this._ouvinte(l);
    else this.aoOciosa(l);
  };

  Sessao.prototype._verBanner = function (l) {
    var m = String(l).match(/^(\S+) (\d+\.\d+\.\d+) - baseado no EVA-RT/);
    if (!m) return;
    var fw = m[1];
    var ok = fw.toLowerCase() === String(this.perfil.fw).toLowerCase();
    this.identidade = { fw: fw, versao: m[2], confere: ok };
    this.aoIdentidade(this.identidade);
  };

  Sessao.prototype._caiu = function () {
    this.pronto = false;
    var ouvir = this._ouvinte;
    this._ouvinte = null;
    if (ouvir) ouvir(null);
    this.aoQueda();
  };

  Sessao.prototype.fimPadrao = function (cmd) {
    var c = String(cmd || '').replace(/\s/g, '').toLowerCase();
    var perfil = this.perfil;
    if (c === '?') return function (l) { return l.indexOf('comandos:') === 0; };
    if (c === 'res') return function (l) { return perfil.fimResumo.test(l) || perfil.semPartida.test(l); };
    if (c === 'log') return function (l) { return l.indexOf('0,') === 0; };
    return null;
  };

  Sessao.prototype.comandoLivre = function (cmd, op) {
    op = op || {};
    var self = this;
    var fim = op.fim || this.fimPadrao(cmd);
    var silencio = op.silencio != null ? op.silencio : (fim ? 1200 : 700);
    var max = op.max != null ? op.max : 8000;
    return new Promise(function (resolve, reject) {
      var linhas = [];
      var tSil = 0;
      var tMax = setTimeout(function () { acabar(); }, max);
      var acabou = false;
      var acabar = function (erro) {
        if (acabou) return;
        acabou = true;
        clearTimeout(tSil);
        clearTimeout(tMax);
        if (self._ouvinte === ouvir) self._ouvinte = null;
        var fechar = async function () {
          if (!erro && op.depoisMs) await self.dormir(op.depoisMs);
          if (erro) reject(erro); else resolve(linhas);
        };
        fechar();
      };
      var ouvir = function (l) {
        if (l === null) return acabar(new Error('desconectado'));
        linhas.push(l);
        if (op.aoLinha) op.aoLinha(l, linhas);
        if (fim && fim(l, linhas)) return acabar();
        clearTimeout(tSil);
        if (silencio) tSil = setTimeout(function () { acabar(); }, silencio);
      };
      self._ouvinte = ouvir;
      self.aoEnviado(cmd);
      self.transporte.escrever(cmd + '\n').catch(acabar);
    });
  };

  Sessao.prototype.comando = function (cmd, op) {
    if (!this.pronto) return Promise.reject(new Error('Conecte ao robô primeiro.'));
    var self = this;
    var p = this.vez.then(function () { return self.comandoLivre(cmd, op); });
    this.vez = p.catch(function () {});
    return p;
  };

  // s, r e ir ficam mandando linhas ate uma tecla.
  Sessao.prototype.fluxo = function (cmd, aoLinha) {
    if (!this.pronto) return Promise.reject(new Error('Conecte ao robô primeiro.'));
    var self = this;
    var parar = function () {};
    var fim = new Promise(function (r) { parar = r; });
    var p = this.vez.then(async function () {
      var ouvir = function (l) {
        if (l === null) parar();
        else if (aoLinha) aoLinha(l);
      };
      self._ouvinte = ouvir;
      self.aoEnviado(cmd);
      try {
        await self.transporte.escrever(cmd + '\n');
        await fim;
        try { await self.transporte.escrever('\n'); } catch (e) {}
        await self.dormir(250);
      } finally {
        if (self._ouvinte === ouvir) self._ouvinte = null;
      }
    });
    this.vez = p.catch(function () {});
    return { parar: function () { parar(); }, fim: p };
  };

  Sessao.prototype.teclar = function () {
    return this.transporte.escrever('\n');
  };

  Sessao.prototype.fechar = function () {
    this.pronto = false;
    return this.transporte.fechar ? this.transporte.fechar() : Promise.resolve();
  };

  // A primeira palavra do banner do '?' identifica o firmware.
  function avisoIdentidade(identidade, perfil) {
    if (!identidade || identidade.confere) return '';
    return 'O robô respondeu "' + identidade.fw + '", e o escolhido é ' + perfil.nome + ' (' + perfil.fw + ').';
  }

  return {
    SPP: SPP, NUS: NUS, NUS_RX: NUS_RX, NUS_TX: NUS_TX, PEDACO: PEDACO,
    JuntaLinhas: JuntaLinhas,
    TransporteSerial: TransporteSerial,
    TransporteBLE: TransporteBLE,
    TransporteSimulado: TransporteSimulado,
    Sessao: Sessao,
    avisoIdentidade: avisoIdentidade,
    Leitores: Lei,
  };
})();

if (typeof module !== 'undefined') module.exports = Conexao;
