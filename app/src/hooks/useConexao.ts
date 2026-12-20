import { assinarLocal, type DadosLocais, lerLocal } from "@/robo/armazem";
import { assinarGerente, sessaoAtual } from "@/robo/gerente";
import { ESTADO_VAZIO } from "@/robo/protocolo";
import type { Retrato, Sessao } from "@/robo/sessao";
import type { RobotId } from "@/types";
import { useCallback, useSyncExternalStore } from "react";
import { useRobot } from "./useRobot";

const SEM_SESSAO: Retrato = {
  fase: "caiu",
  mensagem: null,
  transporte: null,
  aparelho: null,
  robo: ESTADO_VAZIO,
  params: null,
  gravados: null,
  calibracao: null,
  terminal: [],
  ocupado: null,
};

const nada = () => () => {};

/** A conexão aberta, se for com este robô e por esta ligação. */
export function useSessao(): Sessao | null {
  const { robot, via } = useRobot();
  const s = useSyncExternalStore(assinarGerente, sessaoAtual);
  return s && s.robot.id === robot.id && s.via === via ? s : null;
}

/** O que a conexão sabe do robô agora (atualiza a cada linha). */
export function useRetrato(sessao: Sessao | null): Retrato {
  return useSyncExternalStore(
    sessao ? sessao.assinar : nada,
    sessao ? sessao.ler : () => SEM_SESSAO,
  );
}

/** Perfis, partidas, registro, senha e última aba deste robô (neste navegador). */
export function useLocal(id: RobotId): DadosLocais {
  const ler = useCallback(() => lerLocal(id), [id]);
  return useSyncExternalStore(assinarLocal, ler);
}

/** Atalho: sessão, retrato e dados locais do robô da rota. */
export function useConexao() {
  const { robot, via, simulated } = useRobot();
  const sessao = useSessao();
  const retrato = useRetrato(sessao);
  const local = useLocal(robot.id);
  const pronto = !!sessao && (retrato.fase === "pronto" || retrato.fase === "mudo");
  return { robot, via, simulated, sessao, retrato, local, pronto };
}
