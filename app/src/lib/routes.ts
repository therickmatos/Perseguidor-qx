/** Caminhos das rotas do app (TanStack Router). */
export const ROBOT_ROUTE = "/robo/$robotId" as const;

export const TAB_ROUTES = {
  ajustes: "/robo/$robotId/ajustes",
  sensores: "/robo/$robotId/sensores",
  partida: "/robo/$robotId/partida",
  testes: "/robo/$robotId/testes",
  terminal: "/robo/$robotId/terminal",
} as const;
