/*
 * simulado.js - robo de mentira que responde como o console.cpp de cada
 * firmware (mesmos textos, mesmas pausas). Serve para usar e testar o app
 * sem o robo: os testes conferem as respostas dele contra as do firmware
 * compilado no PC (testes/fixtures/*.json).
 *
 * Nao simula a fisica: a barra ve uma linha que se mexe sozinha, e
 * "correr uma volta" inventa um resumo e um registro com cara de verdade.
 *
 * Licenca AGPL-3.0, como os firmwares.
 */
'use strict';

var Simulado = (function () {
  const fr = Math.fround;
  const FLOATS = { kp: true, kd: true };
  const IR_END_PARTIDA = 7;
  const VEL_MAXIMA = 140;

  // Print::printFloat do Arduino. f32: contas em float, como no ATmega (double = float)
  function printFloat(n, digitos, f32) {
    const r = f32 ? fr : (x) => x;
    n = r(n);
    if (Number.isNaN(n)) return 'nan';
    if (!Number.isFinite(n)) return 'inf';
    if (n > 4294967040 || n < -4294967040) return 'ovf';
    let s = '';
    if (n < 0) { s = '-'; n = r(-n); }
    let arred = 0.5;
    for (let i = 0; i < digitos; i++) arred = r(arred / 10);
    n = r(n + arred);
    const inteiro = Math.floor(n);
    let resto = r(n - inteiro);
    s += String(inteiro);
    if (digitos > 0) s += '.';
    while (digitos-- > 0) {
      resto = r(resto * 10);
      const t = Math.floor(resto);
      s += String(t);
      resto = r(resto - t);
    }
    return s;
  }

  // atof/atol do C: le o comeco numerico (0 se nao houver)
  const atof = (s) => { const v = parseFloat(s); return Number.isNaN(v) ? 0 : v; };
  const atol = (s) => { const v = parseInt(s, 10); return Number.isNaN(v) ? 0 : v; };

  // Gerador pseudoaleatorio com semente (as "voltas" se repetem iguais)
  function aleatorio(semente) {
    let s = semente >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  class RoboSimulado {
    constructor(perfil, opcoes) {
      opcoes = opcoes || {};
      this.perfil = perfil;
      this.id = perfil.id;
      this.qx = perfil.id === 'qx';
      this.f32 = !!perfil.float32;
      this.aoEnviar = () => {};
      this.dormir = opcoes.dormir || ((ms) => new Promise((r) => setTimeout(r, ms)));
      this.agora = opcoes.agora || (() => Date.now());
      this.P = {};
      this.padrao();
      this.nivelAtual = this.P.nivel;
      // Como ao ligar: os ATmega esperam a calibracao (botao 1 ou 2); o qx
      // de hoje tem SEM_CALIBRACAO 1 ("ok" no '?', mas a barra nao calibrada)
      this.temCal = this.qx;
      this.calibrado = false;
      this.calGravada = true;           // ha uma calibracao na EEPROM/NVS
      this.arena = 0;
      this.arenaGravada = false;
      this.cor = 'BRANCA';
      this.batAdc = 1068;               // media do ADC da bateria (7849 mV com batcal 588)
      this.resumo = null;
      this.registro = [];
      this.cicloMax = 0;
      this.atrasados = 0;
      this.entrada = '';
      this.ocupado = false;
      this.correndo = false;
      this.quadrosIR = [];
      this.t0 = this.agora();
      this.ultimoErro = 0;
      this.voltas = 0;
    }

    // ---------------------------------------------------------------- saida
    escrever(t) { this.aoEnviar(t); }
    println(t) { this.escrever((t || '') + '\r\n'); }

    // ---------------------------------------------------------------- entrada
    // Bytes que chegam do app (USB ou Bluetooth)
    receber(txt) {
      this.entrada += txt;
      if (!this.ocupado && !this.correndo) this.processar();
    }

    get interrompido() { return this.entrada.length > 0; }

    async esvaziarEntrada() {
      await this.dormir(20);
      this.entrada = '';
      await this.dormir(30);
    }

    // consoleProcessar(): junta a linha, ignora espacos, descarta lixo e
    // linhas de mais de 27 caracteres
    async processar() {
      if (this.ocupado) return;
      this.ocupado = true;
      try {
        let i;
        while (!this.correndo && (i = this.entrada.search(/[\r\n]/)) >= 0) {
          const bruta = this.entrada.slice(0, i);
          this.entrada = this.entrada.slice(i + 1);
          let linha = '';
          let estourou = false;
          for (const ch of bruta) {
            if (ch === ' ') continue;
            if (ch < ' ' || ch > '~') { estourou = true; continue; }
            if (linha.length < 27) linha += ch.toLowerCase();
            else estourou = true;
          }
          if (linha && !estourou) await this.executar(linha);
        }
      } finally {
        this.ocupado = false;
      }
    }

    async executar(cmd) {
      const igual = cmd.indexOf('=');
      if (igual >= 0) return this.definir(cmd.slice(0, igual), cmd.slice(igual + 1));
      const tem = (c) => this.perfil.testes.some((t) => t.cmd === c);
      switch (cmd) {
        case '?': this.estado(); return this.println(this.linhaComandos());
        case 'p': return this.listar();
        case 'salvar': return this.println('parametros gravados');
        case 'padrao': this.padrao(); this.nivelAtual = this.P.nivel; return this.listar();
        case 's': return this.fluxoSensores();
        case 'r': return this.fluxoCru();
        case 'res': return this.imprimirResumo();
        case 'log': return this.imprimirLog();
        case 'motores': return this.testeMotores();
        default:
          if (cmd === 'ir' && tem('ir')) return this.fluxoIR();
          if (cmd === 'm' && tem('m')) return this.conferirCanais();
          if (cmd === 'edf' && tem('edf')) return this.testeEdf();
          if (cmd === 'cor' && tem('cor')) return this.trocarCor();
      }
      this.println('? para ajuda');
    }

    // ---------------------------------------------------------------- parametros
    padrao() {
      for (const [k, v] of Object.entries(this.perfil.padrao)) this.P[k] = FLOATS[k] ? fr(v) : v;
    }

    valor(nome) {
      const v = this.P[nome];
      return FLOATS[nome] ? printFloat(v, 3, this.f32) : String(v);
    }

    listar() {
      const t = this.perfil.tabela;
      let s = '';
      t.forEach((nome, i) => { s += nome + '=' + this.valor(nome) + ((i % 5 === 4 || i === t.length - 1) ? '\n' : '\t'); });
      this.escrever(s);
    }

    definir(nome, valor) {
      if (nome === 'arena' && this.perfil.recursos.arena) {
        const v = atol(valor);
        if (v < 0 || v > 126 || (v & 1)) return this.println('arena: numero par de 0 a 126');
        this.arena = v;
        this.arenaGravada = true;
        return this.consoleArena();
      }
      const d = this.perfil.def[nome];
      if (d && this.perfil.tabela.includes(nome)) {
        let ok;
        if (FLOATS[nome]) {
          const f = fr(atof(valor));
          ok = f >= d.min && f <= d.max;
          if (ok) this.P[nome] = f;
        } else {
          const v = atol(valor);
          ok = v >= d.min && v <= d.max;
          if (ok) this.P[nome] = v;
        }
        if (ok) {
          if (nome === 'nivel') this.nivelAtual = this.P.nivel;
          if (this.nivelAtual > this.nivelMaximo()) this.nivelAtual = this.nivelMaximo();
          return this.println(nome + '=' + this.valor(nome));
        }
      }
      this.println("nome desconhecido ou valor fora da faixa ('p' lista)");
    }

    // ---------------------------------------------------------------- niveis
    velCurva(n) {
      const v = this.P.vel + this.P.passo * n;
      const teto = Math.max(this.P.vel, VEL_MAXIMA);
      return Math.min(v, teto);
    }
    velReta(n) { return Math.min(this.velCurva(n) + this.P.reta, 255); }
    ventNivel(n) {
      const v = this.P.vent + this.P.vpasso * n;
      const teto = Math.max(this.P.vent, this.qx ? 255 : 245);
      return Math.min(v, teto);
    }
    nivelMaximo() {
      if (this.P.passo === 0 || this.P.vel >= VEL_MAXIMA) return 0;
      return Math.floor((VEL_MAXIMA - this.P.vel + this.P.passo - 1) / this.P.passo);
    }

    // ---------------------------------------------------------------- relatorios
    consoleNivel() {
      const n = this.nivelAtual;
      if (this.qx) {
        const v = this.ventNivel(n);
        this.escrever(`nivel ${n}: curva ${this.velCurva(n)} reta ${this.velReta(n)} EDF ${v} (${1000 + Math.floor(v * 1000 / 255)} us)\n`);
      } else {
        this.println(`nivel ${n}: curva ${this.velCurva(n)} reta ${this.velReta(n)} ventoinha ${this.ventNivel(n)}`);
      }
    }

    consoleArena() {
      const fim = this.qx ? '\n' : '\r\n';
      this.escrever(`modulo de inicio: arena ${this.arena}${this.arenaGravada ? '' : ' (padrao, nunca programada)'}` +
        ` -> partida = end ${IR_END_PARTIDA} cmd ${this.arena | 1}, parada = end ${IR_END_PARTIDA} cmd ${this.arena}${fim}`);
      if (this.P.nec) {
        this.escrever(`controle NEC ligado: end ${this.P.necend}, partida cmd ${this.P.necpart}, parada cmd ${this.P.necpara}${fim}`);
      }
    }

    bateriaMv() { return Math.floor(this.batAdc * this.P.batcal / 80) & 0xffff; }

    linhaBateria() {
      const mv = this.bateriaMv();
      let e = 256;
      if (this.P.comp && mv >= 5500 && mv <= 9000) e = Math.min(384, Math.max(205, Math.floor(this.P.vref * 256 / mv)));
      return `bateria ${mv} mV, fator do PWM ${printFloat(e / 256, 2, this.f32)}${mv < this.P.batmin ? '  ** BAIXA **' : ''}`;
    }

    estado() {
      this.println(`${this.perfil.fw} 0.1.0 - baseado no EVA-RT (c) EXOTIC TEAM MX, AGPL-3.0`);
      if (this.qx) {
        const cal = this.temCal ? 'ok' : (this.calibrado ? 'gravada (botao 2 para usar)' : 'falta');
        this.escrever(`calibracao: ${cal} | linha ${this.cor === 'BRANCA' ? 'BRANCA em fundo preto' : 'PRETA em fundo branco'}\n`);
      } else {
        this.println(`calibracao: ${this.temCal ? 'ok' : 'falta'}`);
      }
      this.consoleNivel();
      if (this.perfil.recursos.arena) this.consoleArena();
      if (this.qx) {
        this.escrever('leitura da barra: 180 us (max 180) com 4 amostras, 20 us, descarte sim; ciclo de 2000 us\n');
        this.escrever('bluetooth: "Perseguidor-qx", esperando conexao\n');
      }
      if (this.perfil.recursos.bateria) this.println(this.linhaBateria());
    }

    linhaComandos() {
      if (this.qx) return 'comandos: ?  p  nome=valor  salvar  padrao  arena=n  cor  ir  s  r  m  res  log  motores  edf';
      if (this.perfil.recursos.arena) return 'comandos: ?  p  nome=valor  salvar  padrao  arena=n  ir  s  r  res  log  motores';
      return 'comandos: ?  p  nome=valor  salvar  padrao  s  r  res  log  motores';
    }

    // ---------------------------------------------------------------- barra simulada
    // Posicao (mm) de cada sensor na barra: V1 em arco de R 180 mm, QRE-8D em linha
    posicoesSensores() {
      const n = this.perfil.nSensores;
      if (this.perfil.barra === 'v1') {
        const passo = 2.4826 * Math.PI / 180;
        return Array.from({ length: n }, (_, i) => 180 * Math.sin((i - (n - 1) / 2) * passo));
      }
      return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 9.525);
    }

    // A linha (19 mm) passeia sob a barra; de vez em quando uma faixa e, no
    // seguidor, uma marca de cada lado
    cena(t) {
      const x = 15 * Math.sin(2 * Math.PI * t / 4.7) + 5 * Math.sin(2 * Math.PI * t / 1.3);
      const ciclo = t % 9;
      return { x, faixa: ciclo > 7.0 && ciclo < 7.25, marcaE: ciclo > 3 && ciclo < 3.3, marcaD: ciclo > 5.5 && ciclo < 5.8 };
    }

    cobertura(xs, c) {
      if (c.faixa) return 1;
      const v = (9.5 + 3.0 - Math.abs(xs - c.x)) / 6;
      return Math.max(0, Math.min(1, v));
    }

    leituraNormalizada(c) {
      const piso = this.qx ? 0 : 1;
      const valores = this.posicoesSensores().map((xs) => Math.max(piso, Math.round(255 * this.cobertura(xs, c))));
      const n = valores.length;
      let soma = 0, peso = 0;
      valores.forEach((v, i) => { if (v >= 13) { soma += v; peso += v * i * 1000; } });
      const vista = soma > 0;
      let erro;
      if (c.faixa) erro = this.ultimoErro;
      else if (vista) erro = Math.round(peso / soma - (n - 1) * 500);
      else erro = this.ultimoErro >= 0 ? (n - 1) * 500 : -(n - 1) * 500;
      this.ultimoErro = erro;
      return { valores, erro, vista, cruz: c.faixa };
    }

    async fluxoSensores() {
      const pronto = this.qx ? this.calibrado : this.temCal;
      if (!pronto) return this.println('calibre antes');
      while (!this.interrompido) {
        await this.dormir(this.qx ? 110 : 130);
        if (this.interrompido) break;
        const c = this.cena((this.agora() - this.t0) / 1000);
        const l = this.leituraNormalizada(c);
        let s = l.valores.join('\t') + '\t' + 'erro ' + l.erro + '\t' + (l.vista ? 'L' : '-') + (l.cruz ? 'X' : '-');
        if (this.perfil.recursos.marcas) s += (c.marcaE ? 'E' : '-') + (c.marcaD ? 'D' : '-');
        if (this.qx) this.escrever(s + '\n'); else this.println(s);
      }
      await this.esvaziarEntrada();
    }

    linhaCru(t) {
      const c = this.cena(t);
      const xs = this.posicoesSensores();
      const can = new Array(16);
      if (this.qx) {
        for (let k = 0; k < 16; k++) can[k] = 40 + 3 * k + ((k * 7 + Math.floor(t * 10)) % 5);
        xs.forEach((x, i) => { can[i] = Math.round(3900 - 3300 * this.cobertura(x, c)); });   // QRE-8D em C0..C7
        return can.join('\t').replace(/\t(\d+)$/, '\t$1\t| ') + (this.qx ? '1' : '');
      }
      for (let k = 0; k < 16; k++) can[k] = (k * 5 + Math.floor(t * 10)) % 4;
      xs.forEach((x, i) => { can[4 + i] = Math.round(230 - 205 * this.cobertura(x, c)); });   // MAPA_MUX 4..15
      let s = can.join('\t') + '\t| ';
      if (this.perfil.recursos.marcas) s += (c.marcaE ? 225 : 31) + '\t' + (c.marcaD ? 222 : 29) + '\t| ';
      else s += '1\t| ';
      return s + this.bateriaMv();
    }

    async fluxoCru() {
      const cab = this.qx ? 'C0..C15 (12 bits) | IR (1 = sem portadora)'
        : this.perfil.recursos.marcas ? 'C0..C15 | A5 (marca E) A6 (marca D) | bateria mV'
          : 'C0..C15 | IR (1 = sem portadora) | bateria mV';
      this.println(cab);
      while (!this.interrompido) {
        this.println(this.linhaCru((this.agora() - this.t0) / 1000));
        for (let k = 0; k < 4 && !this.interrompido; k++) await this.dormir(50);
      }
      await this.esvaziarEntrada();
    }

    async fluxoIR() {
      this.consoleArena();
      this.println('aperte os botoes do controle (qualquer tecla para)');
      this.quadrosIR = [];
      while (!this.interrompido) {
        const q = this.quadrosIR.shift();
        if (!q) { await this.dormir(30); continue; }
        const head = `${q.protocolo} end ${q.end} cmd ${q.cmd} T ${q.t}`;
        let sig;
        if (q.protocolo === 'RC5' && q.end === IR_END_PARTIDA && q.cmd === (this.arena | 1)) sig = '  = PARTIDA';
        else if (q.protocolo === 'RC5' && q.end === IR_END_PARTIDA && q.cmd === this.arena) sig = '  = PARADA';
        else if (q.protocolo === 'NEC' && this.P.nec && q.end === this.P.necend && q.cmd === this.P.necpart) sig = '  = PARTIDA';
        else if (q.protocolo === 'NEC' && this.P.nec && q.end === this.P.necend && q.cmd === this.P.necpara) sig = '  = PARADA';
        else sig = q.protocolo === 'NEC' && !this.P.nec ? '  (NEC desligado: nec=1 para usar)' : '  (outra arena ou outro aparelho)';
        if (this.qx) this.escrever(head); else this.escrever(head);
        this.println(sig);
      }
      await this.esvaziarEntrada();
    }

    // Um botao do controle (o app mostra no modo simulado)
    apertarControle(protocolo, end, cmd) {
      this.quadrosIR.push({ protocolo, end, cmd, t: 0 });
    }

    async testeMotores() {
      if (this.qx) this.println('teste das rodas: PWM 120 de 255, 0,5 s cada');
      for (let k = 0; k < 4; k++) {
        const esq = k < 2;
        this.println(`roda ${esq ? 'ESQUERDA' : 'DIREITA'} ${k & 1 ? 'para tras' : 'para a frente'}`);
        if (this.qx) {
          await this.dormir((k + 1) * 100 + 300);
          await this.dormir(500);
          await this.dormir(700);
        } else {
          await this.dormir(500);
          await this.dormir(1000);
        }
      }
    }

    async testeEdf() {
      const alvo = this.ventNivel(this.nivelAtual);
      this.escrever(`EDF em ${alvo} (de 255) por 15 s em 1 s; SW2 tem de estar ligada. Qualquer tecla para.\n`);
      await this.dormir(360);
      await this.dormir(1000);
      await this.esvaziarEntrada();
      const t0 = this.agora();
      while (this.agora() - t0 < 15000 && !this.interrompido) await this.dormir(25);
      await this.esvaziarEntrada();
      this.println('EDF desligada');
    }

    async conferirCanais() {
      this.println('passe a mao sobre TODA a barra por 8 s...');
      await this.dormir(8000);
      const cs = Array.from({ length: this.perfil.nSensores }, (_, i) => ' C' + i).join('');
      this.escrever('canais ativos:' + cs + '\nmapa (barra.h):' + cs);
      this.println('\nOK: os canais ativos sao os do mapa');
    }

    trocarCor() {
      this.cor = this.cor === 'BRANCA' ? 'PRETA' : 'BRANCA';
      this.escrever(`linha ${this.cor} ate desligar (para mudar de vez: COR_LINHA_PADRAO no config.h)\n`);
    }

    // ---------------------------------------------------------------- partida
    imprimirResumo() {
      const r = this.resumo;
      if (!r) return this.println(this.id === 'saturn' ? 'fim: nenhuma tentativa' : 'fim: nenhuma partida');
      const f3 = (ms) => printFloat(ms / 1000, 3, this.f32);
      const pct = r.totalMs ? Math.floor(r.retaMs * 100 / r.totalMs) : 0;
      const vent = this.qx ? 'EDF' : 'ventoinha';
      if (this.id === 'saturn') {
        this.println(`fim: ${r.motivo} | volta ${f3(r.voltaMs)} s | total ${f3(r.totalMs)} s`);
        this.println(`curva ${r.curva} reta ${r.reta} ${vent} ${r.vent} | em reta ${pct} % do tempo`);
        this.println(`marcas esq ${r.marcasE} dir ${r.marcasD} cruzamentos ${r.cruzamentos} | erro max ${r.erroMax} | sem linha ${r.perdidoMs} ms`);
        this.println(`ciclo max ${this.cicloMax} us, atrasados ${this.atrasados}`);
        return this.println(this.linhaBateria());
      }
      const andou = this.qx ? (r.totalMs / 1000).toFixed(3) : f3(r.totalMs);
      const fim = this.qx ? '\n' : '\r\n';
      this.escrever(`fim: ${r.motivo} | andou ${andou} s | linhas de partida ${r.faixas} (~${Math.floor(r.faixas / 2)} voltas)${fim}`);
      this.escrever(`curva ${r.curva} reta ${r.reta} ${vent} ${r.vent} | em reta ${pct} % do tempo${fim}`);
      this.escrever(`erro max ${r.erroMax} | sem linha ${r.perdidoMs} ms${fim}`);
      if (this.qx) return this.escrever(`ciclo max ${this.cicloMax} us (periodo 2000), atrasados ${this.atrasados}\n`);
      this.println(`ciclo max ${this.cicloMax} us, atrasados ${this.atrasados}`);
      this.println(this.linhaBateria());
    }

    imprimirLog() {
      this.println(this.perfil.log.join(','));
      const n = this.registro.length;
      this.registro.forEach((a, i) => {
        const l = [-(n - 1 - i) * 20].concat(a).join(',');
        if (this.qx) this.escrever(l + '\n'); else this.println(l);
      });
    }

    // Botoes do robo (o app mostra no modo simulado)
    async botao(n) {
      if (this.correndo) return;
      if (n === 1) {
        this.println(this.qx || this.perfil.recursos.arena ? 'calibrando: passe a barra inteira pela linha; botao 1 termina'
          : 'calibrando: passe a barra e os dois bracos pela linha; botao 1 termina');
        await this.dormir(1500);
        const ls = [];
        if (this.qx) {
          ls.push('sensor\tcanal\tmin\tmax\tdelta');
          for (let i = 0; i < 8; i++) ls.push(`S${i}\tC${i}\t${590 + i * 7}\t${3880 + i * 3}\t${3880 + i * 3 - 590 - i * 7}`);
        } else {
          ls.push('canal\tmin\tmax');
          for (let i = 0; i < 12; i++) ls.push(`S${i}\t${24 + (i % 3)}\t${228 + (i % 4)}`);
          if (this.perfil.recursos.marcas) ls.push('marca E\t30\t224', 'marca D\t29\t221');
        }
        for (const l of ls) this.println(l);
        this.temCal = true;
        this.calibrado = true;
        this.println('calibracao aceita e gravada');
        if (!this.qx) { this.consoleNivel(); this.println(this.prontoTexto()); }
      } else if (n === 2) {
        if (!this.temCal || (this.qx && !this.calibrado)) {
          this.temCal = true;
          this.calibrado = true;
          this.println(this.qx ? 'calibracao gravada em uso' : 'calibracao gravada carregada');
          if (!this.qx) { this.consoleNivel(); this.println(this.prontoTexto()); }
        } else if (this.nivelAtual < this.nivelMaximo()) {
          this.nivelAtual++;
          this.consoleNivel();
        } else {
          this.consoleNivel();
        }
      }
    }

    prontoTexto() {
      return this.id === 'saturn' ? 'pronto: botao 1 = largar | botao 2 = sobe o nivel'
        : 'pronto: controle = partida | botao 1 = largar em 1 s (teste) | botao 2 = sobe o nivel';
    }

    // Ao abrir a porta USB do ATmega (o DTR reinicia a placa): o que o setup() escreve
    async reiniciar() {
      this.temCal = this.qx;
      this.calibrado = false;
      this.nivelAtual = this.P.nivel;
      this.entrada = '';
      await this.dormir(this.qx ? 50 : 900);
      this.estado();
      if (this.qx) {
        this.println('largada automatica: linha vista por 3000 ms = sai');
      } else {
        this.println('botao 1 = calibrar | botao 2 = usar a calibracao gravada');
      }
    }

    // Uma tentativa (seguidor) ou partida (perseguidor) inventada, no nivel atual
    async correr() {
      if (this.correndo || this.ocupado) return false;
      if (!(this.qx ? this.calibrado || this.temCal : this.temCal)) {
        this.println(this.perfil.recursos.arena ? 'partida ignorada: calibre antes' : 'calibre antes');
        return false;
      }
      this.correndo = true;
      this.voltas++;
      const rnd = aleatorio(1234 + this.voltas * 77 + this.nivelAtual);
      const n = this.nivelAtual;
      const curva = this.velCurva(n), reta = this.velReta(n), vent = this.ventNivel(n);
      const volta = Math.round((11500 - 160 * (curva - 30) - 40 * (reta - curva) + rnd() * 400));
      const duracao = this.id === 'saturn' ? 1200 : 1600;
      await this.dormir(duracao);
      const erroMax = this.perfil.erroMax;
      const r = {
        curva, reta, vent,
        erroMax: Math.min(erroMax, Math.round(erroMax * (0.35 + 0.08 * n / 5 + rnd() * 0.1))),
        perdidoMs: Math.round(rnd() * 20),
        retaMs: 0,
      };
      if (this.id === 'saturn') {
        Object.assign(r, { motivo: 'CHEGADA', voltaMs: volta, totalMs: volta + 512 + Math.round(rnd() * 80), marcasE: 6, marcasD: 2, cruzamentos: 1 });
      } else {
        const v = 3;
        Object.assign(r, { motivo: 'COMANDO DE PARADA', totalMs: v * volta + 900 + Math.round(rnd() * 300), faixas: 2 * v + 1 });
      }
      r.retaMs = Math.round(r.totalMs * (reta > curva ? 0.32 + rnd() * 0.08 : 0));
      this.resumo = r;
      this.cicloMax = this.qx ? 230 + Math.round(rnd() * 40) : 600 + Math.round(rnd() * 30);
      this.atrasados = 0;
      this.registro = this.inventarRegistro(rnd, curva, reta);
      this.correndo = false;
      this.imprimirResumo();
      if (this.id !== 'saturn') {
        this.consoleNivel();
        if (this.perfil.recursos.arena) this.consoleArena();
        this.println(this.prontoTexto());
      }
      if (this.entrada) this.processar();
      return true;
    }

    // Os ultimos 2,4 s (120 amostras de 20 ms) como o firmware guarda:
    // erro/50, PWM/2 (com o fator de escala de volta), bits
    inventarRegistro(rnd, curva, reta) {
      const n = 120;
      const em = this.perfil.erroMax;
      const linhas = [];
      const saturn = this.id === 'saturn';
      for (let i = 0; i < n; i++) {
        const t = i * 0.02;
        const naCurva = (t > 0.5 && t < 1.3) || (t > 1.8 && t < 2.2);
        const base = naCurva ? curva : reta;
        let erro = Math.round((naCurva ? 0.38 * em * Math.sin((t - 0.5) * 5.2) : 0.06 * em * Math.sin(t * 17)) + (rnd() - 0.5) * 0.05 * em);
        erro = Math.max(-em, Math.min(em, Math.round(erro / 50) * 50));
        const u = Math.round(this.P.kp * erro * 1.6);
        let esq = Math.max(-this.P.re, Math.min(255, base + u));
        let dir = Math.max(-this.P.re, Math.min(255, base - u));
        if (saturn && i >= n - 4) { esq = -base; dir = -base; }   // freio na chegada
        esq = Math.round(esq / 2) * 2;
        dir = Math.round(dir / 2) * 2;
        const vista = t > 1.52 && t < 1.56 ? 0 : 1;
        const faixa = !saturn && i === 31 ? 1 : 0;
        const retaBit = !naCurva && reta > curva && t > 0.1 ? 1 : 0;
        if (saturn) {
          const cruz = i === 60 ? 1 : 0;
          const mE = i === 18 || i === 90 ? 1 : 0;
          const mD = i === n - 8 ? 1 : 0;
          linhas.push([erro, esq, dir, vista, cruz, mE, mD, retaBit]);
        } else {
          linhas.push([erro, esq, dir, vista, faixa, retaBit]);
        }
      }
      return linhas;
    }
  }

  return { RoboSimulado, printFloat };
})();

if (typeof module !== 'undefined') module.exports = Simulado;
