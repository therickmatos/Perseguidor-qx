/**
 * O que o app guarda neste navegador, por robô (localStorage): perfis,
 * partidas lidas, o último registro, a senha do Bluetooth e a última aba.
 * Nada vai para a internet.
 */

import type { ParamMap, Profile, RobotId, Run, TabId } from "@/types";
import type { Registro, ResumoLido } from "./protocolo";

export interface RegistroGuardado extends Registro {
  quando: number;
}

export interface DadosLocais {
  profiles: Profile[];
  runs: Run[];
  registro: RegistroGuardado | null;
  password: string | null;
  lastTab: TabId | null;
}

const VAZIO: DadosLocais = {
  profiles: [],
  runs: [],
  registro: null,
  password: null,
  lastTab: null,
};

/** Partidas guardadas por robô. */
export const MAX_PARTIDAS = 20;

const chave = (id: RobotId) => `robos-de-linha:v1:${id}`;
const cache = new Map<RobotId, DadosLocais>();
const assinantes = new Set<() => void>();

export function lerLocal(id: RobotId): DadosLocais {
  const c = cache.get(id);
  if (c) return c;
  let d = VAZIO;
  try {
    const s = localStorage.getItem(chave(id));
    if (s) d = { ...VAZIO, ...JSON.parse(s) };
  } catch {
    // dado estragado: começa vazio
  }
  cache.set(id, d);
  return d;
}

function mudar(id: RobotId, f: (d: DadosLocais) => DadosLocais) {
  const d = f(lerLocal(id));
  cache.set(id, d);
  try {
    localStorage.setItem(chave(id), JSON.stringify(d));
  } catch {
    // sem espaço ou modo privado: vale até fechar a aba
  }
  for (const a of assinantes) a();
}

export function assinarLocal(f: () => void) {
  assinantes.add(f);
  return () => {
    assinantes.delete(f);
  };
}

// ------------------------------------------------------------ perfis

export function guardarPerfil(id: RobotId, name: string, params: ParamMap) {
  const lista = Object.entries(params).map(([n, value]) => ({ name: n, value }));
  mudar(id, (d) => ({
    ...d,
    profiles: [
      ...d.profiles.filter((p) => p.name !== name),
      { name, params: lista },
    ].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
  }));
}

export function apagarPerfil(id: RobotId, name: string) {
  mudar(id, (d) => ({ ...d, profiles: d.profiles.filter((p) => p.name !== name) }));
}

// ------------------------------------------------------------ partidas

/** Guarda um resumo; devolve false se for o mesmo da partida mais nova. */
export function guardarPartida(id: RobotId, r: ResumoLido): boolean {
  const d = lerLocal(id);
  if (d.runs[0]?.texto === r.texto) return false;
  const run: Run = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    endReason: r.endReason,
    durationSeconds: r.durationSeconds,
    summary: r.summary,
    texto: r.texto,
  };
  mudar(id, (x) => ({ ...x, runs: [run, ...x.runs].slice(0, MAX_PARTIDAS) }));
  return true;
}

export function limparPartidas(id: RobotId) {
  mudar(id, (d) => ({ ...d, runs: [], registro: null }));
}

export function guardarRegistro(id: RobotId, r: Registro) {
  mudar(id, (d) => ({ ...d, registro: { ...r, quando: Date.now() } }));
}

// ------------------------------------------------------------ outros

export function guardarSenha(id: RobotId, senha: string | null) {
  mudar(id, (d) => ({ ...d, password: senha }));
}

export function guardarAba(id: RobotId, tab: TabId) {
  if (lerLocal(id).lastTab === tab) return;
  mudar(id, (d) => ({ ...d, lastTab: tab }));
}
