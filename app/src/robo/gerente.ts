/**
 * Uma conexão por vez: trocar de robô ou de ligação fecha a anterior.
 */

import type { RobotProfile, Via } from "@/types";
import { guardarPartida, lerLocal } from "./armazem";
import { Sessao } from "./sessao";
import {
  type Transporte,
  TransporteBle,
  TransporteSerial,
  TransporteSimulado,
} from "./transporte";

let atual: Sessao | null = null;
const assinantes = new Set<() => void>();

export function sessaoAtual() {
  return atual;
}

export function assinarGerente(f: () => void) {
  assinantes.add(f);
  return () => {
    assinantes.delete(f);
  };
}

/**
 * Pede o aparelho ao navegador. Chamar DIRETO no clique (sem await antes):
 * o navegador só abre a janela de escolha com um gesto da pessoa.
 */
export function escolherAparelho(robot: RobotProfile, via: Via): Promise<Transporte> {
  if (via === "sim") return Promise.resolve(new TransporteSimulado(robot));
  if (via === "ble") return TransporteBle.escolher(robot.ble?.name ?? robot.name);
  return TransporteSerial.escolher();
}

/** Abre uma conexão nova (fecha a anterior). */
export function conectar(robot: RobotProfile, via: Via, escolha: Promise<Transporte>): Sessao {
  const anterior = atual;
  const s = new Sessao(robot, via);
  s.aoResumo = (r) => {
    guardarPartida(robot.id, r);
  };
  atual = s;
  for (const f of assinantes) f();
  void (async () => {
    if (anterior) await anterior.fechar();
    await s.conectar(escolha, lerLocal(robot.id).password ?? undefined);
  })();
  return s;
}

export async function desconectar() {
  const s = atual;
  atual = null;
  for (const f of assinantes) f();
  if (s) await s.fechar();
}
