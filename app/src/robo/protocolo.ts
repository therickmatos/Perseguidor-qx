/**
 * Leitura do texto que o console dos firmwares escreve (115200, linhas
 * terminadas em \n). Os formatos são os dos console.cpp:
 *   - Perseguidor-qx: firmware/principal/console.cpp (este repositório)
 *   - RUSH - Dreamcast: therickmatos/Perseguidor-de-linha, firmware/perseguidor
 *   - RUSH - Saturn: therickmatos/Seguidor-de-linha, firmware/seguidor
 * Nada aqui depende do React nem do navegador (testado em protocolo.test.ts).
 */

import type { ParamMap, RunInput, SummaryItem } from "@/types";

// ---------------------------------------------------------------- parâmetros

/** "kp=0.073\tkd=0.489\t..." (comando p, padrao e o eco de nome=valor). */
export function lerPares(linha: string): ParamMap {
  const out: ParamMap = {};
  for (const parte of linha.split("\t")) {
    const m = parte.trim().match(/^([a-z]+)=(-?\d+(?:\.\d+)?)$/);
    if (m) out[m[1]] = Number(m[2]);
  }
  return out;
}

/** Resposta de erro do nome=valor. */
export const RE_FORA_DA_FAIXA = /^nome desconhecido ou valor fora da faixa/;

/** Valor como o app manda ao robô: ponto decimal, até 3 casas. */
export function valorParaEnviar(valor: number, decimais: number): string {
  if (decimais === 0) return String(Math.round(valor));
  return String(Number(valor.toFixed(3)));
}

// ---------------------------------------------------------------- estado ("?")

export type Calibracao = "ok" | "falta" | "gravada";

/** O que o app sabe do robô pelo texto que ele escreve. */
export interface EstadoRobo {
  /** "Perseguidor-qx", "perseguidor" ou "seguidor" (FW_NOME). */
  firmware: string | null;
  versao: string | null;
  calibracao: Calibracao | null;
  corLinha: "BRANCA" | "PRETA" | null;
  nivel: number | null;
  curva: number | null;
  reta: number | null;
  vent: number | null;
  arena: number | null;
  /** false = "(padrao, nunca programada)". */
  arenaGravada: boolean | null;
  bateriaMv: number | null;
  fatorPwm: number | null;
  bateriaBaixa: boolean;
  /** Última tela anunciada pelo robô. */
  fase: "esperando" | "pronto" | "fim" | null;
}

export const ESTADO_VAZIO: EstadoRobo = {
  firmware: null,
  versao: null,
  calibracao: null,
  corLinha: null,
  nivel: null,
  curva: null,
  reta: null,
  vent: null,
  arena: null,
  arenaGravada: null,
  bateriaMv: null,
  fatorPwm: null,
  bateriaBaixa: false,
  fase: null,
};

const RE_BANNER = /^(\S+) (\d+\.\d+\.\d+) - baseado no EVA-RT/;
const RE_CALIBRACAO = /^calibracao: (ok|falta|gravada)(?:.*\| linha (BRANCA|PRETA))?/;
const RE_NIVEL = /^nivel (\d+): curva (\d+) reta (\d+) (?:EDF|ventoinha) (\d+)/;
const RE_ARENA = /^modulo de inicio: arena (\d+)( \(padrao, nunca programada\))?/;
const RE_BATERIA = /^bateria (\d+) mV, fator do PWM (\d+(?:\.\d+)?)(\s+\*\* BAIXA \*\*)?/;
const RE_BATERIA_BAIXA = /^BATERIA BAIXA: (\d+) mV/;

/**
 * Atualiza o estado com UMA linha, venha ela de um comando ou de uma tela
 * do robô (o firmware escreve sozinho ao calibrar, mudar o nível, etc.).
 * Devolve null se a linha não muda nada.
 */
export function interpretarLinha(
  estado: EstadoRobo,
  linha: string,
): EstadoRobo | null {
  let m = linha.match(RE_BANNER);
  if (m) return { ...estado, firmware: m[1], versao: m[2] };
  m = linha.match(RE_CALIBRACAO);
  if (m) {
    return {
      ...estado,
      calibracao: m[1] as Calibracao,
      corLinha: (m[2] as "BRANCA" | "PRETA" | undefined) ?? estado.corLinha,
    };
  }
  m = linha.match(RE_NIVEL);
  if (m) {
    return {
      ...estado,
      nivel: Number(m[1]),
      curva: Number(m[2]),
      reta: Number(m[3]),
      vent: Number(m[4]),
    };
  }
  m = linha.match(RE_ARENA);
  if (m) return { ...estado, arena: Number(m[1]), arenaGravada: !m[2] };
  m = linha.match(RE_BATERIA);
  if (m) {
    return {
      ...estado,
      bateriaMv: Number(m[1]),
      fatorPwm: Number(m[2]),
      bateriaBaixa: !!m[3],
    };
  }
  m = linha.match(RE_BATERIA_BAIXA);
  if (m) return { ...estado, bateriaMv: Number(m[1]), bateriaBaixa: true };
  m = linha.match(/^linha (BRANCA|PRETA) ate desligar/);
  if (m) return { ...estado, corLinha: m[1] as "BRANCA" | "PRETA" };
  if (/^calibracao (aceita|gravada em uso|gravada carregada)/.test(linha)) {
    return { ...estado, calibracao: "ok" };
  }
  if (/^SEM_CALIBRACAO:/.test(linha)) return { ...estado, calibracao: "ok" };
  if (/^pronto:/.test(linha)) return { ...estado, fase: "pronto" };
  if (/^botao 1 = calibrar/.test(linha)) return { ...estado, fase: "esperando" };
  if (/^fim: (?!nenhuma)/.test(linha)) return { ...estado, fase: "fim" };
  return null;
}

// ---------------------------------------------------------------- calibração

export interface LinhaCalibracao {
  sensor: string;
  canal: string | null;
  min: number;
  max: number;
  delta: number;
  semContraste: boolean;
  saturado: boolean;
}

/**
 * Tabela que o robô escreve ao terminar a calibração (botão 1).
 * qx: "S0\tC3\tmin\tmax\tdelta[\t<-- SEM CONTRASTE][\t[SATURADO]]";
 * Saturn/Dreamcast: "S0\tmin\tmax[\t<-- SEM CONTRASTE]".
 */
export function lerLinhaCalibracao(linha: string): LinhaCalibracao | null {
  const p = linha.split("\t");
  if (!/^S\d+$/.test(p[0] ?? "")) return null;
  const temCanal = /^C\d+$/.test(p[1] ?? "");
  const nums = (temCanal ? p.slice(2) : p.slice(1))
    .filter((x) => /^-?\d+$/.test(x))
    .map(Number);
  if (nums.length < 2) return null;
  const [min, max] = nums;
  return {
    sensor: p[0],
    canal: temCanal ? p[1] : null,
    min,
    max,
    delta: nums[2] ?? max - min,
    semContraste: linha.includes("SEM CONTRASTE"),
    saturado: linha.includes("[SATURADO]"),
  };
}

export const RE_CABECALHO_CALIBRACAO = /^(sensor\t)?canal\tmin\tmax/;

// ---------------------------------------------------------------- sensores

export interface Leitura {
  /** 0 = fundo, 255 = em cima da linha. */
  values: number[];
  error: number;
  seen: boolean;
  cross: boolean;
  markLeft: boolean;
  markRight: boolean;
}

/**
 * Uma linha do comando s: N valores, "erro E" e as letras L X (E D no
 * Saturn). Ex.: "0\t0\t179\t255\t74\t0\t0\t0\terro -707\tL-".
 */
export function lerLinhaSensores(linha: string, n: number): Leitura | null {
  const m = linha.match(/erro (-?\d+)\t([L-])([X-])([E-])?([D-])?\s*$/);
  if (!m) return null;
  const valores = linha
    .slice(0, m.index)
    .split("\t")
    .filter((x) => x.trim() !== "")
    .map(Number);
  if (valores.length !== n || valores.some((v) => !Number.isFinite(v))) {
    return null;
  }
  return {
    values: valores,
    error: Number(m[1]),
    seen: m[2] === "L",
    cross: m[3] === "X",
    markLeft: m[4] === "E",
    markRight: m[5] === "D",
  };
}

export interface LeituraCrua {
  canais: number[];
  /** Os números depois do primeiro "|": IR (qx, Dreamcast) ou A5 A6 (Saturn). */
  extras: number[];
  /** mV, se a linha trouxer (Saturn e Dreamcast). */
  bateriaMv: number | null;
}

/** Uma linha do comando r: "C0..C15\t| extras[\t| bateria]". */
export function lerLinhaCrua(linha: string): LeituraCrua | null {
  const partes = linha.split("|").map((p) =>
    p
      .split("\t")
      .map((x) => x.trim())
      .filter((x) => x !== ""),
  );
  if (partes.length < 2) return null;
  const canais = partes[0].map(Number);
  if (canais.length !== 16 || canais.some((v) => !Number.isFinite(v))) {
    return null;
  }
  const extras = partes[1].map(Number);
  const bateria = partes[2]?.[0];
  return {
    canais,
    extras,
    bateriaMv: bateria !== undefined ? Number(bateria) : null,
  };
}

// ---------------------------------------------------------------- partida

/** Nomes dos itens do resumo de uma partida (Run.summary). */
export const RUN_KEYS = {
  starts: "linhas de partida",
  laps: "voltas",
  lap: "volta",
  curve: "curva",
  straight: "reta",
  fan: "ventoinha",
  inStraight: "em reta",
  marks: "marcas",
  maxError: "erro máximo",
  noLine: "sem linha",
  maxCycle: "ciclo máximo",
  late: "atrasados",
  battery: "bateria",
  factor: "fator",
} as const;

const MOTIVOS: Record<string, string> = {
  "COMANDO DE PARADA": "comando de parada",
  "PERDEU A LINHA": "perdeu a linha",
  BOTAO: "botão",
  "TEMPO MAXIMO": "tempo máximo",
  CHEGADA: "chegada",
};

const virgula = (x: string) => x.replace(".", ",");

/** Resumo ("res" ou o que o robô escreve ao terminar), já em RunInput. */
export interface ResumoLido extends RunInput {
  /** Texto exato, para não guardar a mesma partida duas vezes. */
  texto: string;
}

/** O resumo começa sempre com "fim: ". */
export const RE_INICIO_RESUMO = /^fim: /;
export const RE_SEM_PARTIDA = /^fim: nenhuma (partida|tentativa)/;

/** Última linha do resumo: "bateria ..." nos ATmega, "ciclo max ..." no qx. */
export function fimDoResumo(temBateria: boolean): (linha: string) => boolean {
  return temBateria
    ? (l) => /^bateria /.test(l) || RE_SEM_PARTIDA.test(l)
    : (l) => /^ciclo max /.test(l) || RE_SEM_PARTIDA.test(l);
}

export function lerResumo(linhas: string[]): ResumoLido | null {
  const ini = linhas.findIndex((l) => RE_INICIO_RESUMO.test(l));
  if (ini < 0 || RE_SEM_PARTIDA.test(linhas[ini])) return null;
  const bloco = linhas.slice(ini);
  const summary: SummaryItem[] = [];
  const put = (name: string, value: string) => summary.push({ name, value });
  let motivo = "";
  let segundos = 0;

  for (const l of bloco) {
    let m = l.match(/^fim: ([A-Z ]+?) \| andou (\d+\.\d+) s \| linhas de partida (\d+) \(~(\d+) voltas\)/);
    if (m) {
      motivo = MOTIVOS[m[1]] ?? m[1].toLowerCase();
      segundos = Number(m[2]);
      put(RUN_KEYS.starts, m[3]);
      put(RUN_KEYS.laps, `~${m[4]} ${m[4] === "1" ? "volta" : "voltas"}`);
      continue;
    }
    m = l.match(/^fim: ([A-Z ]+?) \| volta (\d+\.\d+) s \| total (\d+\.\d+) s/);
    if (m) {
      motivo = MOTIVOS[m[1]] ?? m[1].toLowerCase();
      segundos = Number(m[3]);
      put(RUN_KEYS.lap, `${virgula(m[2])} s`);
      continue;
    }
    m = l.match(/^curva (\d+) reta (\d+) (?:EDF|ventoinha) (\d+) \| em reta (\d+) % do tempo/);
    if (m) {
      put(RUN_KEYS.curve, m[1]);
      put(RUN_KEYS.straight, m[2]);
      put(RUN_KEYS.fan, m[3]);
      put(RUN_KEYS.inStraight, `${m[4]} %`);
      continue;
    }
    m = l.match(/^marcas esq (\d+) dir (\d+) cruzamentos (\d+) \| erro max (\d+) \| sem linha (\d+) ms/);
    if (m) {
      put(RUN_KEYS.marks, `${m[1]} / ${m[2]} · ${m[3]}`);
      put(RUN_KEYS.maxError, m[4]);
      put(RUN_KEYS.noLine, `${m[5]} ms`);
      continue;
    }
    m = l.match(/^erro max (\d+) \| sem linha (\d+) ms/);
    if (m) {
      put(RUN_KEYS.maxError, m[1]);
      put(RUN_KEYS.noLine, `${m[2]} ms`);
      continue;
    }
    m = l.match(/^ciclo max (\d+) us.*atrasados (\d+)/);
    if (m) {
      put(RUN_KEYS.maxCycle, `${m[1]} µs`);
      put(RUN_KEYS.late, m[2]);
      continue;
    }
    m = l.match(RE_BATERIA);
    if (m) {
      put(RUN_KEYS.battery, `${m[1]} mV`);
      put(RUN_KEYS.factor, virgula(m[2]));
    }
  }
  if (!motivo) return null;
  return {
    endReason: motivo,
    durationSeconds: segundos,
    summary,
    texto: bloco.join("\n"),
  };
}

// ---------------------------------------------------------------- registro

export interface Registro {
  colunas: string[];
  linhas: number[][];
  /** CSV como o robô mandou (para baixar). */
  csv: string;
}

/** O registro começa com o cabeçalho "ms,erro,esq,dir,...". */
export const RE_CABECALHO_LOG = /^ms,erro,esq,dir/;
/** A última amostra é a de ms = 0. */
export const RE_FIM_LOG = /^0,/;

export function lerRegistro(linhas: string[]): Registro | null {
  const ini = linhas.findIndex((l) => RE_CABECALHO_LOG.test(l));
  if (ini < 0) return null;
  const colunas = linhas[ini].split(",");
  const dados: number[][] = [];
  for (const l of linhas.slice(ini + 1)) {
    const v = l.split(",").map(Number);
    if (v.length !== colunas.length || v.some((x) => !Number.isFinite(x))) {
      break;
    }
    dados.push(v);
  }
  const csv = `${[linhas[ini], ...dados.map((d) => d.join(","))].join("\n")}\n`;
  return { colunas, linhas: dados, csv };
}
