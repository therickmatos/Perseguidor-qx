export interface ParamValue {
  name: string;
  value: number;
}

export interface Profile {
  name: string;
  params: ParamValue[];
}

export interface SummaryItem {
  name: string;
  value: string;
}

export interface RunInput {
  endReason: string;
  summary: SummaryItem[];
  durationSeconds: number;
}

/** Partida guardada neste aparelho. */
export interface Run extends RunInput {
  id: string;
  /** ms desde 1970 (Date.now()). */
  timestamp: number;
  /** Texto do resumo como o robô escreveu. */
  texto: string;
}

export type RobotId = "saturn" | "dreamcast" | "qx";
export type Via = "usb" | "ble" | "sim";
export type TabId = "ajustes" | "sensores" | "partida" | "testes" | "terminal";
export type LayoutKind = "mobile" | "desktop";

/** Valores de parâmetros por nome. */
export type ParamMap = Record<string, number>;

export interface ParamDef {
  name: string;
  min: number;
  max: number;
  step: number;
  description: string;
  /** 0 para passo inteiro, 3 para passo fracionário. */
  decimals: number;
}

export interface ParamGroup {
  title: string;
  /** Grupo aberto ao entrar em Ajustes. */
  open: boolean;
  params: ParamDef[];
}

export interface RobotTest {
  id: string;
  /** Comando de console do teste. */
  cmd: string;
  label: string;
  sub: string;
  /** Gira roda ou liga ventoinha: pede a trava de segurança. */
  danger: boolean;
  /** Só para com uma tecla (fluxo contínuo). */
  stream: boolean;
}

export interface ConnectionButton {
  via: Via;
  label: string;
  primary: boolean;
}

export interface ConnectionLayout {
  /** grid-template-columns da fileira de botões. */
  columns: string;
  buttons: ConnectionButton[];
}

export interface RobotFeatures {
  /** Módulo de início IR com número de arena. */
  arena: boolean;
  battery: boolean;
  edf: boolean;
  /** Senha do Bluetooth LE. */
  blePassword: boolean;
  /** Marcas laterais (partida e chegada). */
  sideMarks: boolean;
  nec: boolean;
}

export interface RobotProfile {
  id: RobotId;
  name: string;
  shortName: string;
  type: string;
  /** Cor fixa do robô (hex do design). */
  accent: string;
  /** Classe que define --robo-cor (.robo-saturn etc.). */
  colorClass: string;
  image: string;
  imageAlt: string;
  /** Linha de descrição do cartão no celular. */
  mobileDescription: string;
  /** Lista Placa / Barra / Extras do cartão no computador. */
  specs: { label: string; value: string }[];
  connections: Record<LayoutKind, ConnectionLayout>;
  firmware: string;
  /** Texto do banner: "<firmware> 0.1.0". */
  banner: string;
  sensorCount: number;
  errorRange: number;
  mmPerThousand: number;
  restartsOnUsb: boolean;
  /** Palavras do firmware: "tentativa"/"partida" e "ventoinha"/"EDF". */
  words: { run: string; fan: string };
  features: RobotFeatures;
  groups: ParamGroup[];
  /** Definições por nome, na ordem dos grupos. */
  defs: Record<string, ParamDef>;
  order: string[];
  /** Ordem da tabela do firmware (comando p). */
  table: string[];
  defaults: ParamMap;
  logColumns: string[];
  tests: RobotTest[];
  warnings: string[];
  ble: { name: string; defaultPassword: string } | null;
}
