import imgDreamcast from "@/assets/images/dreamcast.svg";
import imgQx from "@/assets/images/qx.svg";
import imgSaturn from "@/assets/images/saturn.svg";
import type {
  ConnectionLayout,
  ParamDef,
  ParamGroup,
  ParamMap,
  RobotId,
  RobotProfile,
  RobotTest,
  TabId,
  Via,
} from "@/types";

// [nome, mínimo, máximo, passo do + e −, descrição] — como na TABELA de cada firmware.
type Row = [string, number, number, number, string];

function group(title: string, open: boolean, rows: Row[]): ParamGroup {
  return {
    title,
    open,
    params: rows.map(([name, min, max, step, description]) => ({
      name,
      min,
      max,
      step,
      description,
      decimals: Number.isInteger(step) ? 0 : 3,
    })),
  };
}

const pd = (mm: string) =>
  group("Controle (PD)", true, [
    [
      "kp",
      0,
      2,
      0.005,
      `Ganho proporcional: PWM por unidade de erro (1000 = ${mm} mm)`,
    ],
    ["kd", 0, 20, 0.05, "Ganho derivativo: PWM por unidade de erro por ms"],
    [
      "fd",
      1,
      100,
      5,
      "Filtro da derivada: % da leitura nova por ciclo (100 = sem filtro)",
    ],
  ]);

const VELOCIDADE = group("Velocidade", true, [
  ["vel", 0, 255, 5, "PWM base nas curvas, no nível 0 (SPEED do EVA-RT)"],
  ["reta", 0, 200, 5, "PWM a mais nas retas (0 = velocidade única)"],
  ["passo", 0, 50, 1, "Aumento de vel por nível (botão 2)"],
  ["nivel", 0, 40, 1, "Nível ao ligar"],
  [
    "acel",
    10,
    20000,
    50,
    "PWM por segundo ao acelerar (também é a rampa da largada)",
  ],
  ["re", 0, 255, 5, "Ré máxima da roda de dentro (PWM)"],
]);

const CURVAS = group("Curvas e retas", false, [
  [
    "ecurva",
    50,
    5500,
    50,
    "|erro| acima disso é entrada de curva: volta para vel na hora",
  ],
  [
    "treta",
    0,
    5000,
    10,
    "ms com |erro| abaixo de ecurva/2 para poder passar de vel",
  ],
  ["rreta", 0, 200, 1, "Curvatura (% do PWM) até a qual anda em vel + reta"],
  [
    "rcurva",
    0,
    200,
    1,
    "Curvatura a partir da qual anda em vel (entre as duas, proporcional)",
  ],
  [
    "fcurva",
    0,
    200,
    5,
    "Freada ao baixar a velocidade: % da queda aplicada a mais",
  ],
  [
    "tfcurva",
    1,
    500,
    5,
    "Duração da freada (constante de tempo, ms; fcurva 0 = sem freada)",
  ],
]);

const VENTOINHA = group("Ventoinha", true, [
  ["vent", 0, 255, 5, "PWM da ventoinha no nível 0"],
  ["vpasso", 0, 50, 1, "Aumento da ventoinha por nível"],
]);

const EDF = group("EDF", true, [
  ["vent", 0, 255, 5, "EDF no nível 0 (0..255 = 1000..2000 µs no ESC)"],
  ["vpasso", 0, 50, 1, "Aumento da EDF por nível"],
]);

const MARCAS = group("Marcas e chegada", false, [
  [
    "cruz",
    0,
    2000,
    10,
    "ms: depois de um cruzamento na barra, ignora a próxima marca de cada lado",
  ],
  ["nmarcas", 1, 10, 1, "Marcas da direita até parar (2 = partida + chegada)"],
  ["tminvolta", 0, 60000, 100, "ms mínimos entre a partida e a chegada"],
]);

const parada = (seguidor: boolean) =>
  group("Parada e segurança", false, [
    ["perdido", 1, 2000, 10, "ms sem ver a linha até desligar"],
    [
      "tmax",
      0,
      600,
      10,
      seguidor
        ? "s: desliga se a volta passar disso (0 = sem limite)"
        : "s até desligar sozinho (0 = sem limite; a partida tem 2 min e o juiz pode estender)",
    ],
    [
      "freio",
      0,
      300,
      5,
      seguidor
        ? "Ré para frear na chegada: % do PWM base do momento"
        : "Ré no comando de parada: % do PWM base do momento",
    ],
    [
      "tfreio",
      0,
      1000,
      5,
      seguidor
        ? "ms de ré (voltou para trás: diminua; passou: aumente)"
        : "ms de ré (voltou para trás: diminua; demorou a parar: aumente)",
    ],
  ]);

const NEC = group("Controle IR (NEC)", false, [
  [
    "nec",
    0,
    1,
    1,
    "1 = aceita o controle NEC do kit (outro igual por perto também larga e para o robô)",
  ],
  [
    "necend",
    0,
    65535,
    1,
    'Endereço do controle (o teste "Controle IR" mostra)',
  ],
  ["necpart", 0, 255, 1, "Tecla de partida"],
  ["necpara", 0, 255, 1, "Tecla de parada"],
]);

const BATERIA = group("Bateria", false, [
  ["comp", 0, 1, 1, "1 = compensa o PWM pela tensão da bateria"],
  ["vref", 6000, 9000, 50, "mV em que os PWM acima valem como estão"],
  [
    "batcal",
    300,
    900,
    1,
    'Ajuste do divisor (décimos de mV por contagem). Use "Calibrar a leitura" abaixo',
  ],
  ["batmin", 0, 9000, 50, "mV: abaixo disso avisa antes de largar"],
]);

const AVISOS_QX = group("Avisos", false, [
  ["bipe", 0, 120, 5, "Volume do bipe nos motores (0 = mudo)"],
]);

const test = (
  id: string,
  label: string,
  sub: string,
  flags: { danger?: boolean; stream?: boolean } = {},
): RobotTest => ({
  id,
  cmd: id,
  label,
  sub,
  danger: flags.danger ?? false,
  stream: flags.stream ?? false,
});

const tMotores = (pwm: number) =>
  test(
    "motores",
    "Rodas",
    `esq. frente/ré, dir. frente/ré: PWM ${pwm}, 0,5 s cada`,
    { danger: true },
  );
const T_EDF = test(
  "edf",
  "EDF",
  "15 s no nível atual (SW2 ligada). PARAR desliga",
  { danger: true },
);
const T_MUX = test("m", "Canais do mux", "8 s: passe a mão sobre toda a barra");
const T_IR = test(
  "ir",
  "Controle IR",
  "mostra os quadros RC5 e NEC recebidos",
  {
    stream: true,
  },
);
const tCru = (sub: string) => test("r", "Leitura crua", sub, { stream: true });
const T_COR = test("cor", "Trocar a cor da linha", "só até desligar");

const DUAS: ConnectionLayout = {
  columns: "repeat(2, minmax(0, 1fr))",
  buttons: [
    { via: "usb", label: "USB ou HC-05", primary: true },
    { via: "sim", label: "Simulado", primary: false },
  ],
};

interface Seed
  extends Omit<RobotProfile, "defs" | "order" | "table" | "banner"> {
  table: string;
}

function build(seed: Seed): RobotProfile {
  const defs: Record<string, ParamDef> = {};
  const order: string[] = [];
  for (const g of seed.groups) {
    for (const p of g.params) {
      defs[p.name] = p;
      order.push(p.name);
    }
  }
  return {
    ...seed,
    defs,
    order,
    table: seed.table.split(" "),
    banner: `${seed.firmware} 0.1.0`,
  };
}

const saturn = build({
  id: "saturn",
  name: "RUSH - Saturn",
  shortName: "Saturn",
  type: "Seguidor de linha",
  accent: "#f0a830",
  colorClass: "robo-saturn",
  image: imgSaturn,
  imageAlt: "Desenho do RUSH - Saturn visto de cima",
  mobileDescription: "ATmega328P · barra V1, 12 sensores · marcas A5/A6",
  specs: [
    { label: "Placa", value: "ATmega328P" },
    { label: "Barra", value: "V1, 12 sensores" },
    { label: "Extras", value: "marcas A5/A6, bateria" },
  ],
  connections: { mobile: DUAS, desktop: DUAS },
  firmware: "seguidor",
  sensorCount: 12,
  errorRange: 5500,
  mmPerThousand: 7.8,
  restartsOnUsb: true,
  words: { run: "tentativa", fan: "ventoinha" },
  features: {
    arena: false,
    battery: true,
    edf: false,
    blePassword: false,
    sideMarks: true,
    nec: false,
  },
  groups: [
    pd("7,8"),
    VELOCIDADE,
    CURVAS,
    VENTOINHA,
    MARCAS,
    parada(true),
    BATERIA,
  ],
  table:
    "kp kd fd vel reta passo vent vpasso nivel ecurva treta rreta rcurva acel fcurva tfcurva re perdido cruz nmarcas tminvolta tmax freio tfreio comp vref batcal batmin",
  defaults: {
    kp: 0.06,
    kd: 0.4,
    fd: 50,
    vel: 40,
    reta: 10,
    passo: 5,
    vent: 180,
    vpasso: 14,
    nivel: 0,
    ecurva: 600,
    treta: 60,
    rreta: 15,
    rcurva: 40,
    acel: 300,
    fcurva: 100,
    tfcurva: 40,
    re: 255,
    perdido: 100,
    cruz: 300,
    nmarcas: 2,
    tminvolta: 2000,
    tmax: 120,
    freio: 100,
    tfreio: 75,
    comp: 1,
    vref: 7600,
    batcal: 588,
    batmin: 7000,
  },
  logColumns: [
    "ms",
    "erro",
    "esq",
    "dir",
    "vista",
    "cruz",
    "marcaE",
    "marcaD",
    "reta",
  ],
  tests: [tMotores(30), tCru("16 canais do mux, marcas A5/A6 e bateria")],
  warnings: [
    "Pela USB (CH340), abrir a porta reinicia o robô: o app espera ele voltar.",
    "O firmware lê as marcas só em A5 e A6; os QRE internos (D8/D9) ainda não são lidos.",
  ],
  ble: null,
});

const dreamcast = build({
  id: "dreamcast",
  name: "RUSH - Dreamcast",
  shortName: "Dreamcast",
  type: "Perseguidor",
  accent: "#3d8ff0",
  colorClass: "robo-dreamcast",
  image: imgDreamcast,
  imageAlt: "Desenho do RUSH - Dreamcast visto de cima",
  mobileDescription: "ATmega328P · barra V1, 12 sensores · módulo de início IR",
  specs: [
    { label: "Placa", value: "ATmega328P" },
    { label: "Barra", value: "V1, 12 sensores" },
    { label: "Extras", value: "módulo de início IR, NEC, bateria" },
  ],
  connections: { mobile: DUAS, desktop: DUAS },
  firmware: "perseguidor",
  sensorCount: 12,
  errorRange: 5500,
  mmPerThousand: 7.8,
  restartsOnUsb: true,
  words: { run: "partida", fan: "ventoinha" },
  features: {
    arena: true,
    battery: true,
    edf: false,
    blePassword: false,
    sideMarks: false,
    nec: true,
  },
  groups: [
    pd("7,8"),
    VELOCIDADE,
    CURVAS,
    VENTOINHA,
    parada(false),
    NEC,
    BATERIA,
  ],
  table:
    "kp kd fd vel reta passo vent vpasso nivel ecurva treta rreta rcurva acel fcurva tfcurva re perdido tmax freio tfreio nec necend necpart necpara comp vref batcal batmin",
  defaults: {
    kp: 0.06,
    kd: 0.4,
    fd: 50,
    vel: 40,
    reta: 10,
    passo: 5,
    vent: 180,
    vpasso: 14,
    nivel: 0,
    ecurva: 600,
    treta: 60,
    rreta: 15,
    rcurva: 40,
    acel: 300,
    fcurva: 100,
    tfcurva: 40,
    re: 255,
    perdido: 100,
    tmax: 180,
    freio: 100,
    tfreio: 75,
    nec: 1,
    necend: 0,
    necpart: 69,
    necpara: 70,
    comp: 1,
    vref: 7600,
    batcal: 588,
    batmin: 7000,
  },
  logColumns: ["ms", "erro", "esq", "dir", "vista", "faixa", "reta"],
  tests: [tMotores(30), T_IR, tCru("16 canais do mux, pino do IR e bateria")],
  warnings: [
    "Pela USB (CH340), abrir a porta reinicia o robô: o app espera ele voltar.",
  ],
  ble: null,
});

const qx = build({
  id: "qx",
  name: "Perseguidor-qx",
  shortName: "Perseguidor-qx",
  type: "Perseguidor",
  accent: "#a98bff",
  colorClass: "robo-qx",
  image: imgQx,
  imageAlt: "Desenho do Perseguidor-qx visto de cima",
  mobileDescription: "ESP32-C3 · QRE-8D, 8 sensores · EDF",
  specs: [
    { label: "Placa", value: "ESP32-C3" },
    { label: "Barra", value: "QRE-8D, 8 sensores" },
    { label: "Extras", value: "EDF, módulo de início IR, NEC" },
  ],
  connections: {
    mobile: {
      columns: "1.3fr 1fr 1fr",
      buttons: [
        { via: "ble", label: "Bluetooth LE", primary: true },
        { via: "usb", label: "USB", primary: false },
        { via: "sim", label: "Simulado", primary: false },
      ],
    },
    desktop: {
      columns: "minmax(0, 1fr) minmax(0, 1.35fr) minmax(0, 1fr)",
      buttons: [
        { via: "usb", label: "USB", primary: true },
        { via: "ble", label: "Bluetooth LE", primary: false },
        { via: "sim", label: "Simulado", primary: false },
      ],
    },
  },
  firmware: "Perseguidor-qx",
  sensorCount: 8,
  errorRange: 3500,
  mmPerThousand: 9.525,
  restartsOnUsb: false,
  words: { run: "partida", fan: "EDF" },
  features: {
    arena: true,
    battery: false,
    edf: true,
    blePassword: true,
    sideMarks: false,
    nec: true,
  },
  groups: [pd("9,525"), VELOCIDADE, CURVAS, EDF, parada(false), NEC, AVISOS_QX],
  table:
    "kp kd fd vel reta passo vent vpasso nivel ecurva treta rreta rcurva acel fcurva tfcurva re perdido tmax freio tfreio nec necend necpart necpara bipe",
  defaults: {
    kp: 0.0733,
    kd: 0.4885,
    fd: 50,
    vel: 60,
    reta: 0,
    passo: 10,
    vent: 100,
    vpasso: 0,
    nivel: 0,
    ecurva: 491,
    treta: 60,
    rreta: 15,
    rcurva: 40,
    acel: 300,
    fcurva: 100,
    tfcurva: 40,
    re: 255,
    perdido: 100,
    tmax: 180,
    freio: 100,
    tfreio: 75,
    nec: 1,
    necend: 0,
    necpart: 69,
    necpara: 70,
    bipe: 40,
  },
  logColumns: ["ms", "erro", "esq", "dir", "vista", "faixa", "reta"],
  tests: [
    tMotores(120),
    T_EDF,
    T_MUX,
    T_IR,
    tCru("16 canais do mux (12 bits) e pino do IR"),
    T_COR,
  ],
  warnings: [
    'Com LARGADA_AUTO ligada (config.h de hoje), em "pronto" o robô sai sozinho se a barra vir a linha por 3 s.',
    'Com SEM_CALIBRACAO ligada, o "?" diz "ok" mas a barra ao vivo responde "calibre antes".',
  ],
  ble: { name: "Perseguidor", defaultPassword: "1234" },
});

export const ROBOTS: Record<RobotId, RobotProfile> = { saturn, dreamcast, qx };
export const ROBOT_IDS: RobotId[] = ["saturn", "dreamcast", "qx"];
export const ROBOT_LIST: RobotProfile[] = ROBOT_IDS.map((id) => ROBOTS[id]);

export const VIAS: Via[] = ["usb", "ble", "sim"];
export const TAB_IDS: TabId[] = [
  "ajustes",
  "sensores",
  "partida",
  "testes",
  "terminal",
];
export const TAB_LABELS: Record<TabId, string> = {
  ajustes: "Ajustes",
  sensores: "Sensores",
  partida: "Partida",
  testes: "Testes",
  terminal: "Terminal",
};

export function isRobotId(value: unknown): value is RobotId {
  return value === "saturn" || value === "dreamcast" || value === "qx";
}
export function isVia(value: unknown): value is Via {
  return value === "usb" || value === "ble" || value === "sim";
}
export function isTabId(value: unknown): value is TabId {
  return typeof value === "string" && TAB_IDS.includes(value as TabId);
}
export function getRobot(id: string): RobotProfile | null {
  return isRobotId(id) ? ROBOTS[id] : null;
}

/** Nome da ligação, para a tela. */
export function linkText(robot: RobotProfile, via: Via): string {
  if (via === "sim") return "Simulado, sem hardware";
  if (via === "ble") return "Bluetooth LE (Nordic UART)";
  return robot.id === "qx" ? "USB (serial)" : "USB (CH340) ou HC-05";
}

// ---------- números ----------

/** Vírgula decimal, até 3 casas, sem zeros à direita. */
export function formatNumber(value: number, maxDecimals = 3): string {
  if (!Number.isFinite(value)) return "—";
  const fixed = value.toFixed(maxDecimals);
  const trimmed = fixed.includes(".")
    ? fixed.replace(/0+$/, "").replace(/\.$/, "")
    : fixed;
  return (trimmed === "-0" ? "0" : trimmed).replace(".", ",");
}

/** Valor de um parâmetro como a tela mostra (inteiro ou até 3 casas). */
export function formatParam(def: ParamDef, value: number): string {
  return def.decimals === 0
    ? String(Math.round(value))
    : formatNumber(value, 3);
}

/** Aceita vírgula ou ponto; devolve null se não for número. */
export function parseNumber(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  if (clean === "") return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Prende na faixa do parâmetro e arredonda (milésimos ou inteiro). */
export function clampParam(def: ParamDef, value: number): number {
  const v = clamp(value, def.min, def.max);
  return def.decimals === 0 ? Math.round(v) : Math.round(v * 1000) / 1000;
}

/** Um passo do − (dir -1) ou do + (dir 1). */
export function stepParam(def: ParamDef, value: number, dir: 1 | -1): number {
  return clampParam(def, value + dir * def.step);
}

/** Nomes em que os dois conjuntos diferem, na ordem do robô. */
export function diffParams(
  robot: RobotProfile,
  a: ParamMap,
  b: ParamMap,
): string[] {
  return robot.order.filter((n) => a[n] !== b[n]);
}

// ---------- partida ----------

export { RUN_KEYS } from "@/robo/protocolo";

/** Valor de um item do resumo, ou null se a partida não o tem. */
export function summaryValue(
  summary: { name: string; value: string }[],
  name: string,
): string | null {
  return summary.find((s) => s.name === name)?.value ?? null;
}

/** "20/12/2026 14:32" */
export function formatDateTime(timestamp: number): string {
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return "—";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** "−707", "0", "+1250" (sinal de menos tipográfico, como no design). */
export function signed(value: number): string {
  if (value < 0) return `−${Math.abs(value)}`;
  return value > 0 ? `+${value}` : "0";
}
