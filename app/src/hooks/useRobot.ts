import { ROBOTS, getRobot, isVia } from "@/lib/robots";
import type { RobotProfile, Via } from "@/types";
import { useParams, useSearch } from "@tanstack/react-router";

export interface RobotContext {
  robot: RobotProfile;
  via: Via;
  /** true quando a ligação escolhida é "Simulado". */
  simulated: boolean;
}

/** Robô da rota (/robo/$robotId) e a ligação escolhida (?via=). */
export function useRobot(): RobotContext {
  const params = useParams({ strict: false });
  const search = useSearch({ strict: false });
  const robot = getRobot(params.robotId ?? "") ?? ROBOTS.saturn;
  const via: Via = isVia(search.via) ? search.via : "sim";
  return { robot, via, simulated: via === "sim" };
}
