import { clampParam } from "@/lib/robots";
import type { ParamMap, Profile, RobotProfile } from "@/types";

export interface NamedParams {
  name: string;
  params: ParamMap;
}

/** Valores de um perfil guardado, só os que este robô conhece. */
export function profileToMap(robot: RobotProfile, profile: Profile): ParamMap {
  const out: ParamMap = {};
  for (const p of profile.params) {
    const def = robot.defs[p.name];
    if (def && Number.isFinite(p.value)) out[p.name] = clampParam(def, p.value);
  }
  return out;
}

/** Baixa os perfis do robô como um arquivo JSON. */
export function downloadProfiles(robot: RobotProfile, profiles: Profile[]) {
  const perfis: Record<string, ParamMap> = {};
  for (const p of profiles) perfis[p.name] = profileToMap(robot, p);
  const blob = new Blob([JSON.stringify({ robo: robot.id, perfis }, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `perfis-${robot.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Mapa nome → número, ou lista de { name, value }. */
function readParams(robot: RobotProfile, raw: unknown): ParamMap {
  const pairs: [unknown, unknown][] = Array.isArray(raw)
    ? raw.filter(isRecord).map((p) => [p.name, p.value])
    : isRecord(raw)
      ? Object.entries(raw)
      : [];
  const out: ParamMap = {};
  for (const [name, value] of pairs) {
    if (typeof name !== "string" || typeof value !== "number") continue;
    const def = robot.defs[name];
    if (def && Number.isFinite(value)) out[name] = clampParam(def, value);
  }
  return out;
}

/**
 * Lê um arquivo exportado: { perfis: { nome: { param: valor } } } ou uma
 * lista de { name, params }. Devolve null se não for um arquivo de perfis.
 */
export function parseProfiles(
  robot: RobotProfile,
  text: string,
): NamedParams[] | null {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const source = isRecord(json) && "perfis" in json ? json.perfis : json;
  const raw: [unknown, unknown][] = Array.isArray(source)
    ? source.filter(isRecord).map((p) => [p.name, p.params])
    : isRecord(source)
      ? Object.entries(source)
      : [];
  const out: NamedParams[] = [];
  for (const [name, params] of raw) {
    if (typeof name !== "string" || name.trim() === "") continue;
    const map = readParams(robot, params);
    if (Object.keys(map).length > 0)
      out.push({ name: name.trim(), params: map });
  }
  return out.length > 0 ? out : null;
}
