/**
 * Robô simulado: imita o console de cada firmware (mesmos textos e tempos
 * dos console.cpp), para usar o app sem hardware. O app fala com ele pelo
 * mesmo caminho da USB e do Bluetooth (transporte.ts), então tudo o que
 * funciona aqui passou pelos mesmos leitores de texto.
 *
 * Diferenças conhecidas para o robô de verdade:
 *  - o qx simulado começa com calibração "falta" (como SEM_CALIBRACAO 0);
 *    o config.h de hoje tem SEM_CALIBRACAO 1;
 *  - a partida dura ~3 s e os números são inventados;
 *  - não há largada automática.
 */

import type { ParamMap, RobotProfile } from "@/types";

export interface MemoriaSimulada {
  ler(): { params?: ParamMap; arena?: number; cal?: boolean } | null;
  gravar(dados: { params: ParamMap; arena: number | null; cal: boolean }): void;
}

type Ocupado =
  | null
  /** Para com qualquer tecla (s, r, ir, edf depois do primeiro segundo). */
  | { tipo: "fluxo"; parar: () => void; ignorarAte?: number; ir?: boolean }
  /** Não lê a entrada (motores, m, a partida): o que chegar fica na fila. */
  | { tipo: "bloqueado" };

const FW: Record<string, { nome: string; comandos: string }> = {
  qx: {
    nome: "Perseguidor-qx",
    comandos:
      "comandos: ?  p  nome=valor  salvar  padrao  arena=n  cor  ir  s  r  m  res  log  motores  edf",
  },
  dreamcast: {
    nome: "perseguidor",
    comandos:
      "comandos: ?  p  nome=valor  salvar  padrao  arena=n  ir  s  r  res  log  motores",
  },
  saturn: {
    nome: "seguidor",
    comandos: "comandos: ?  p  nome=valor  salvar  padrao  s  r  res  log  motores",
  },
};

const VEL_MAXIMA = 140;
const BAT_ADC = 1068;
const LOG_PERIODO_MS = 20;
const LOG_TAMANHO = 120;

interface ResumoSim {
  motivo: string;
  totalMs: number;
  voltaMs: number;
  faixas: number;
  curva: number;
  reta: number;
  vent: number;
  retaPct: number;
  erroMax: number;
  perdidoMs: number;
  cicloMax: number;
  marcasE: number;
  marcasD: number;
  cruz: number;
}

export class Simulador {
  private readonly r: RobotProfile;
  private readonly mem: MemoriaSimulada;
  private saida: ((texto: string) => void) | null = null;
  private P: ParamMap;
  private nivel: number;
  private arena = 0;
  private arenaGravada = false;
  private calGravada = false;
  private temCal = false;
  private corBranca = true;
  private fase: "esperando" | "pronto" | "correndo" = "esperando";
  private ocupado: Ocupado = null;
  private linha = "";
  private estourou = false;
  private fila = "";
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private resumo: ResumoSim | null = null;
  private log: number[][] = [];
  private t = 0;

  constructor(robot: RobotProfile, mem: MemoriaSimulada) {
    this.r = robot;
    this.mem = mem;
    const gravado = mem.ler();
    this.P = { ...robot.defaults, ...(gravado?.params ?? {}) };
    if (gravado?.arena !== undefined) {
      this.arena = gravado.arena;
      this.arenaGravada = true;
    }
    this.calGravada = !!gravado?.cal;
    this.nivel = this.P.nivel;
  }

  /** Liga o robô: escreve o texto do boot. */
  ligar(saida: (texto: string) => void) {
    this.saida = saida;
    const qx = this.r.id === "qx";
    this.depois(30, () => {
      if (qx) {
        this.println("");
        this.println(
          `NVS da barra: calibracao ${this.calGravada ? "carregada (botao 2 para usar)" : "nenhuma"}`,
        );
      }
      this.estado();
      this.telaEspera();
    });
  }

  desligar() {
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    this.saida = null;
  }

  /** Bytes que chegam do app. */
  receber(texto: string) {
    const oc = this.ocupado;
    if (oc?.tipo === "fluxo") {
      if (oc.ignorarAte && Date.now() < oc.ignorarAte) return;
      oc.parar();
      return; // esvaziarEntrada(): o resto da linha é descartado
    }
    if (oc?.tipo === "bloqueado") {
      this.fila += texto;
      return;
    }
    for (let i = 0; i < texto.length; i++) {
      this.caractere(texto[i]);
      if (this.ocupado) {
        // um comando começou: o resto espera, como no buffer da serial
        this.fila += texto.slice(i + 1);
        return;
      }
    }
  }

  // ---------------------------------------------------------- botões

  /** Botão 1: calibra (esperando) ou larga em 1 s (pronto). */
  botao1() {
    if (this.ocupado?.tipo === "fluxo") return this.ocupado.parar();
    if (this.ocupado) return;
    if (this.fase === "esperando") this.calibrar();
    else if (this.fase === "pronto") this.correr(1000);
  }

  /** Botão 2: usa a calibração gravada (esperando) ou sobe o nível (pronto). */
  botao2() {
    if (this.ocupado?.tipo === "fluxo") return this.ocupado.parar();
    if (this.ocupado) return;
    if (this.fase === "esperando") {
      if (this.calGravada) {
        this.temCal = true;
        this.println(
          this.r.id === "saturn" || this.r.id === "dreamcast"
            ? "calibracao gravada carregada"
            : "calibracao gravada em uso",
        );
        this.telaPronto();
      } else {
        this.println("nao ha calibracao gravada para esta barra");
      }
    } else if (this.fase === "pronto") {
      if (this.nivel < this.nivelMaximo()) this.nivel++;
      this.consoleNivel();
    }
  }

  /** Controle IR: partida (no teste ir, só mostra o quadro). */
  irPartida() {
    const cmd = this.arena | 1;
    if (this.ocupado?.tipo === "fluxo" && this.ocupado.ir) {
      this.println(`RC5 end 7 cmd ${cmd} T 0  = PARTIDA`);
      return;
    }
    if (this.ocupado) return;
    if (this.fase === "esperando") this.println("partida ignorada: calibre antes");
    else if (this.fase === "pronto") this.correr(0);
  }

  // ---------------------------------------------------------- console

  private caractere(ch: string) {
    if (ch === "\r" || ch === "\n") {
      if (this.linha.length > 0 && !this.estourou) this.executar(this.linha);
      this.linha = "";
      this.estourou = false;
    } else if (ch === " ") {
      // ignora espaços
    } else if (ch < " " || ch > "~") {
      this.estourou = true;
    } else if (this.linha.length < 27) {
      this.linha += ch.toLowerCase();
    } else {
      this.estourou = true;
    }
  }

  private executar(cmd: string) {
    if (this.fase === "correndo") return; // não acontece: a fila espera
    const igual = cmd.indexOf("=");
    if (igual >= 0) return this.definir(cmd.slice(0, igual), cmd.slice(igual + 1));
    const qx = this.r.id === "qx";
    const arena = this.r.features.arena;
    switch (cmd) {
      case "?":
        this.estado();
        this.println(FW[this.r.id].comandos);
        return;
      case "p":
        return this.listar();
      case "salvar":
        this.gravar();
        this.println("parametros gravados");
        return;
      case "padrao":
        this.P = { ...this.r.defaults };
        this.nivel = this.P.nivel;
        return this.listar();
      case "s":
        return this.fluxoSensores();
      case "r":
        return this.fluxoCru();
      case "res":
        return this.consoleResumo();
      case "log":
        return this.imprimirLog();
      case "motores":
        return this.testeMotores();
    }
    if (arena && cmd === "ir") return this.fluxoIR();
    if (qx && cmd === "cor") {
      this.corBranca = !this.corBranca;
      this.println(
        `linha ${this.corBranca ? "BRANCA" : "PRETA"} ate desligar (para mudar de vez: COR_LINHA_PADRAO no config.h)`,
      );
      return;
    }
    if (qx && cmd === "m") return this.conferirCanais();
    if (qx && cmd === "edf") return this.testeEdf();
    this.println("? para ajuda");
  }

  private definir(nome: string, valor: string) {
    if (nome === "arena" && this.r.features.arena) {
      const v = Number.parseInt(valor, 10) || 0;
      if (v < 0 || v > 126 || v & 1) {
        this.println("arena: numero par de 0 a 126");
        return;
      }
      this.arena = v;
      this.arenaGravada = true;
      this.gravar();
      this.consoleArena();
      return;
    }
    const def = this.r.defs[nome];
    if (def && this.r.table.includes(nome)) {
      const float = def.decimals > 0;
      const v = float ? Number.parseFloat(valor) || 0 : Number.parseInt(valor, 10) || 0;
      if (v >= def.min && v <= def.max) {
        this.P[nome] = v;
        if (nome === "nivel") this.nivel = v;
        if (this.nivel > this.nivelMaximo()) this.nivel = this.nivelMaximo();
        this.println(`${nome}=${this.fmt(nome)}`);
        return;
      }
    }
    this.println("nome desconhecido ou valor fora da faixa ('p' lista)");
  }

  private listar() {
    const t = this.r.table;
    let s = "";
    t.forEach((nome, i) => {
      s += `${nome}=${this.fmt(nome)}`;
      s += i % 5 === 4 || i === t.length - 1 ? "\n" : "\t";
    });
    this.print(s);
  }

  private fmt(nome: string): string {
    const v = this.P[nome];
    return this.r.defs[nome]?.decimals ? v.toFixed(3) : String(Math.trunc(v));
  }

  private gravar() {
    const params: ParamMap = {};
    for (const n of this.r.table) params[n] = this.P[n];
    this.mem.gravar({
      params,
      arena: this.arenaGravada ? this.arena : null,
      cal: this.calGravada,
    });
  }

  // ---------------------------------------------------------- relatórios

  private velCurva() {
    const v = this.P.vel + this.P.passo * this.nivel;
    const teto = Math.max(this.P.vel, VEL_MAXIMA);
    return Math.min(v, teto);
  }
  private velReta() {
    return Math.min(255, this.velCurva() + this.P.reta);
  }
  private ventNivel() {
    const teto = Math.max(this.r.id === "qx" ? 255 : 245, this.P.vent);
    return Math.min(this.P.vent + this.P.vpasso * this.nivel, teto);
  }
  private nivelMaximo() {
    if (this.P.passo === 0 || this.P.vel >= VEL_MAXIMA) return 0;
    return Math.floor((VEL_MAXIMA - this.P.vel + this.P.passo - 1) / this.P.passo);
  }

  private consoleNivel() {
    const n = `nivel ${this.nivel}: curva ${this.velCurva()} reta ${this.velReta()}`;
    if (this.r.id === "qx") {
      const v = this.ventNivel();
      this.println(`${n} EDF ${v} (${1000 + Math.floor((v * 1000) / 255)} us)`);
    } else {
      this.println(`${n} ventoinha ${this.ventNivel()}`);
    }
  }

  private consoleArena() {
    const a = this.arena;
    this.println(
      `modulo de inicio: arena ${a}${this.arenaGravada ? "" : " (padrao, nunca programada)"} -> partida = end 7 cmd ${a | 1}, parada = end 7 cmd ${a}`,
    );
    if (this.P.nec) {
      this.println(
        `controle NEC ligado: end ${this.P.necend}, partida cmd ${this.P.necpart}, parada cmd ${this.P.necpara}`,
      );
    }
  }

  private bateriaMv() {
    return Math.floor((BAT_ADC * this.P.batcal) / 80);
  }

  private imprimirBateria() {
    const mv = this.bateriaMv();
    let f = 256;
    if (this.P.comp && mv >= 5500 && mv <= 9000) {
      f = Math.min(384, Math.max(205, Math.floor((this.P.vref * 256) / mv)));
    }
    this.println(
      `bateria ${mv} mV, fator do PWM ${(f / 256).toFixed(2)}${mv < this.P.batmin ? "  ** BAIXA **" : ""}`,
    );
  }

  private estado() {
    const qx = this.r.id === "qx";
    this.println(
      `${FW[this.r.id].nome} 0.1.0 - baseado no EVA-RT (c) EXOTIC TEAM MX, AGPL-3.0`,
    );
    if (qx) {
      const cal = this.temCal
        ? "ok"
        : this.calGravada
          ? "gravada (botao 2 para usar)"
          : "falta";
      this.println(
        `calibracao: ${cal} | linha ${this.corBranca ? "BRANCA em fundo preto" : "PRETA em fundo branco"}`,
      );
    } else {
      this.println(`calibracao: ${this.temCal ? "ok" : "falta"}`);
    }
    this.consoleNivel();
    if (this.r.features.arena) this.consoleArena();
    if (qx) {
      this.println(
        "leitura da barra: 180 us (max 186) com 4 amostras, 20 us, descarte sim; ciclo de 2000 us",
      );
      this.println('bluetooth: "Perseguidor-qx", esperando conexao');
    }
    if (this.r.features.battery) this.imprimirBateria();
  }

  private consoleResumo() {
    const r = this.resumo;
    if (!r) {
      this.println(
        this.r.id === "saturn" ? "fim: nenhuma tentativa" : "fim: nenhuma partida",
      );
      return;
    }
    const s = (ms: number) => (ms / 1000).toFixed(3);
    if (this.r.id === "saturn") {
      this.println(`fim: ${r.motivo} | volta ${s(r.voltaMs)} s | total ${s(r.totalMs)} s`);
    } else {
      this.println(
        `fim: ${r.motivo} | andou ${s(r.totalMs)} s | linhas de partida ${r.faixas} (~${Math.floor(r.faixas / 2)} voltas)`,
      );
    }
    const fan = this.r.id === "qx" ? "EDF" : "ventoinha";
    this.println(
      `curva ${r.curva} reta ${r.reta} ${fan} ${r.vent} | em reta ${r.retaPct} % do tempo`,
    );
    if (this.r.id === "saturn") {
      this.println(
        `marcas esq ${r.marcasE} dir ${r.marcasD} cruzamentos ${r.cruz} | erro max ${r.erroMax} | sem linha ${r.perdidoMs} ms`,
      );
    } else {
      this.println(`erro max ${r.erroMax} | sem linha ${r.perdidoMs} ms`);
    }
    if (this.r.id === "qx") {
      this.println(`ciclo max ${r.cicloMax} us (periodo 2000), atrasados 0`);
    } else {
      this.println(`ciclo max ${r.cicloMax} us, atrasados 0`);
      this.imprimirBateria();
    }
  }

  private imprimirLog() {
    this.println(this.r.logColumns.join(","));
    const n = this.log.length;
    let s = "";
    this.log.forEach((a, i) => {
      s += `${-(n - 1 - i) * LOG_PERIODO_MS},${a.join(",")}\n`;
    });
    if (s) this.print(s);
  }

  // ---------------------------------------------------------- telas

  private telaEspera() {
    this.fase = "esperando";
    this.println(
      this.r.id === "qx"
        ? "botao 1 = calibrar | botao 2 = usar a calibracao gravada | segurar 1 = teste das rodas | segurar 2 = teste da EDF"
        : "botao 1 = calibrar | botao 2 = usar a calibracao gravada",
    );
  }

  private telaPronto() {
    this.fase = "pronto";
    this.consoleNivel();
    if (this.r.features.arena) this.consoleArena();
    this.println(
      this.r.id === "saturn"
        ? "pronto: botao 1 = largar | botao 2 = sobe o nivel"
        : "pronto: controle = partida | botao 1 = largar em 1 s (teste) | botao 2 = sobe o nivel",
    );
  }

  private calibrar() {
    const qx = this.r.id === "qx";
    this.println(
      this.r.id === "saturn"
        ? "calibrando: passe a barra e os dois bracos pela linha; botao 1 termina"
        : "calibrando: passe a barra inteira pela linha; botao 1 termina",
    );
    this.ocupado = { tipo: "bloqueado" };
    this.depois(1500, () => {
      const n = this.r.sensorCount;
      if (qx) {
        this.println("sensor\tcanal\tmin\tmax\tdelta");
        for (let i = 0; i < n; i++) {
          const mn = 380 + 23 * i;
          const mx = 3820 + 11 * i;
          this.println(`S${i}\tC${i}\t${mn}\t${mx}\t${mx - mn}`);
        }
      } else {
        this.println("canal\tmin\tmax");
        for (let i = 0; i < n; i++) this.println(`S${i}\t${38 + i}\t${905 - 3 * i}`);
      }
      this.temCal = true;
      this.calGravada = true;
      this.gravar();
      this.println("calibracao aceita e gravada");
      this.livre();
      this.telaPronto();
    });
  }

  private correr(esperaMs: number) {
    this.fase = "correndo";
    this.ocupado = { tipo: "bloqueado" };
    const duracao = 2600 + Math.round(Math.random() * 1200);
    this.depois(esperaMs + duracao, () => {
      this.inventarPartida(duracao);
      this.consoleResumo();
      this.livre();
      this.telaPronto();
    });
  }

  private inventarPartida(totalMs: number) {
    const range = this.r.errorRange;
    const curva = this.velCurva();
    const reta = this.velReta();
    this.log = [];
    let erroMax = 0;
    let perdido = 0;
    const n = LOG_TAMANHO;
    const marca = 60 + Math.floor(Math.random() * 30);
    const fase = Math.random() * 6;
    for (let i = 0; i < n; i++) {
      const t = i / 12 + fase;
      const e = Math.round(
        (range * (0.55 * Math.sin(t) + 0.2 * Math.sin(3.1 * t))) / 50,
      );
      const semLinha = i > 30 && i < 34;
      const err = semLinha ? Math.sign(e || 1) * Math.round(range / 50) : e;
      const corr = Math.round((this.P.kp * err * 50) / 2);
      const base = Math.round(curva / 2);
      const esq = Math.max(-127, Math.min(127, base + corr));
      const dir = Math.max(-127, Math.min(127, base - corr));
      erroMax = Math.max(erroMax, Math.abs(err * 50));
      if (semLinha) perdido += LOG_PERIODO_MS;
      const vista = semLinha ? 0 : 1;
      const mk = i === marca ? 1 : 0;
      const emReta = Math.abs(err * 50) < this.P.ecurva / 2 ? 1 : 0;
      const row =
        this.r.id === "saturn"
          ? [err * 50, esq * 2, dir * 2, vista, mk, 0, i === n - 1 ? 1 : 0, emReta]
          : [err * 50, esq * 2, dir * 2, vista, mk, emReta];
      this.log.push(row);
    }
    this.resumo = {
      motivo: this.r.id === "saturn" ? "CHEGADA" : "COMANDO DE PARADA",
      totalMs,
      voltaMs: totalMs - 410,
      faixas: 2 + 2 * Math.floor(Math.random() * 2),
      curva,
      reta,
      vent: this.ventNivel(),
      retaPct: Math.round(this.P.reta ? 20 + Math.random() * 20 : 0),
      erroMax: Math.min(erroMax, range),
      perdidoMs: perdido,
      cicloMax: this.r.id === "qx" ? 214 : 702,
      marcasE: 2,
      marcasD: 2,
      cruz: 1,
    };
  }

  // ---------------------------------------------------------- ao vivo

  private fluxo(periodoMs: number, linha: () => string, primeiras: string[] = []) {
    for (const l of primeiras) this.println(l);
    const id = setInterval(() => this.println(linha()), periodoMs);
    this.ocupado = {
      tipo: "fluxo",
      parar: () => {
        clearInterval(id);
        this.ocupado = { tipo: "bloqueado" };
        this.depois(50, () => this.livre(true));
      },
    };
  }

  private leituraBarra(): { v: number[]; erro: number; vista: boolean; cruz: boolean } {
    this.t += 0.11;
    const n = this.r.sensorCount;
    const c = (n - 1) / 2;
    const pos = c + c * 0.86 * (0.7 * Math.sin(this.t * 0.9) + 0.3 * Math.sin(this.t * 2.3 + 1));
    const ciclo = this.t % 9;
    const cruz = ciclo > 7 && ciclo < 7.3;
    const v = Array.from({ length: n }, (_, i) => {
      if (cruz) return 255;
      const d = i - pos;
      const x = Math.round(255 * Math.exp(-(d * d) / 1.1));
      return x < 12 ? 0 : x;
    });
    let soma = 0;
    let peso = 0;
    v.forEach((x, i) => {
      soma += x;
      peso += x * i * 1000;
    });
    const erro = soma ? Math.round(peso / soma - (n - 1) * 500) : 0;
    return { v, erro, vista: v.some((x) => x > 128), cruz };
  }

  private fluxoSensores() {
    if (!this.temCal) {
      this.println("calibre antes");
      return;
    }
    const saturn = this.r.id === "saturn";
    this.fluxo(this.r.id === "qx" ? 110 : 120, () => {
      const b = this.leituraBarra();
      const ciclo = this.t % 9;
      const e = saturn && ciclo > 3 && ciclo < 3.3 ? "E" : "-";
      const d = saturn && ciclo > 5.5 && ciclo < 5.8 ? "D" : "-";
      const letras = `${b.vista ? "L" : "-"}${b.cruz ? "X" : "-"}${saturn ? e + d : ""}`;
      return `${b.v.join("\t")}\terro ${b.erro}\t${letras}`;
    });
  }

  private fluxoCru() {
    const n = this.r.sensorCount;
    const id = this.r.id;
    const cab =
      id === "qx"
        ? "C0..C15 (12 bits) | IR (1 = sem portadora)"
        : id === "saturn"
          ? "C0..C15 | A5 (marca E) A6 (marca D) | bateria mV"
          : "C0..C15 | IR (1 = sem portadora) | bateria mV";
    this.fluxo(
      200,
      () => {
        const b = this.leituraBarra();
        const ch = Array.from({ length: 16 }, (_, c) => {
          if (c >= n) return 14 + ((c * 7) % 11);
          return id === "qx"
            ? Math.round(400 + (b.v[c] / 255) * 3400)
            : Math.round(40 + (b.v[c] / 255) * 860);
        });
        const s = `${ch.join("\t")}\t| `;
        if (id === "qx") return `${s}1`;
        if (id === "saturn") return `${s}31\t29\t| ${this.bateriaMv()}`;
        return `${s}1\t| ${this.bateriaMv()}`;
      },
      [cab],
    );
  }

  private fluxoIR() {
    this.consoleArena();
    this.println("aperte os botoes do controle (qualquer tecla para)");
    this.ocupado = {
      tipo: "fluxo",
      ir: true, // no teste ir, irPartida só mostra o quadro
      parar: () => {
        this.ocupado = { tipo: "bloqueado" };
        this.depois(50, () => this.livre(true));
      },
    };
  }

  private conferirCanais() {
    this.println("passe a mao sobre TODA a barra por 8 s...");
    this.ocupado = { tipo: "bloqueado" };
    this.depois(8000, () => {
      const cs = Array.from({ length: this.r.sensorCount }, (_, i) => ` C${i}`).join("");
      this.print(`canais ativos:${cs}\nmapa (barra.h):${cs}\nOK: os canais ativos sao os do mapa\n`);
      this.livre();
    });
  }

  private testeMotores() {
    const qx = this.r.id === "qx";
    const pwm = qx ? 120 : 30;
    if (qx) this.println(`teste das rodas: PWM ${pwm} de 255, 0,5 s cada`);
    this.ocupado = { tipo: "bloqueado" };
    const passo = qx ? 1600 : 1500;
    const nomes = [
      "roda ESQUERDA para a frente",
      "roda ESQUERDA para tras",
      "roda DIREITA para a frente",
      "roda DIREITA para tras",
    ];
    nomes.forEach((l, k) => this.depois(k * passo, () => this.println(l)));
    this.depois(4 * passo, () => this.livre());
  }

  private testeEdf() {
    const alvo = this.ventNivel();
    this.println(
      `EDF em ${alvo} (de 255) por 15 s em 1 s; SW2 tem de estar ligada. Qualquer tecla para.`,
    );
    let fim: ReturnType<typeof setTimeout> | null = null;
    const desligar = () => {
      if (fim) clearTimeout(fim);
      this.ocupado = { tipo: "bloqueado" };
      this.depois(50, () => {
        this.println("EDF desligada");
        this.livre(true);
      });
    };
    // o primeiro segundo (bipes + delay(1000)) descarta a entrada
    this.ocupado = { tipo: "fluxo", parar: desligar, ignorarAte: Date.now() + 1100 };
    fim = this.depois(1100 + 15000, desligar);
  }

  // ---------------------------------------------------------- base

  private livre(descartar = false) {
    this.ocupado = null;
    const resto = this.fila;
    this.fila = "";
    if (!descartar && resto) this.receber(resto);
  }

  private depois(ms: number, f: () => void) {
    const t = setTimeout(() => {
      this.timers.delete(t);
      if (this.saida) f();
    }, ms);
    this.timers.add(t);
    return t;
  }

  private print(texto: string) {
    const s = this.saida;
    if (s) queueMicrotask(() => s(texto));
  }

  private println(texto: string) {
    this.print(`${texto}\n`);
  }
}
