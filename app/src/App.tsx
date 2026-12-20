import RobotShell, { RobotIndexRedirect } from "@/components/layout/RobotShell";
import { ToastViewport } from "@/components/shared/Toast";
import { isRobotId, isVia } from "@/lib/robots";
import AjustesPage from "@/pages/AjustesPage";
import EscolhaPage from "@/pages/EscolhaPage";
import PartidaPage from "@/pages/PartidaPage";
import SensoresPage from "@/pages/SensoresPage";
import TerminalPage from "@/pages/TerminalPage";
import TestesPage from "@/pages/TestesPage";
import type { Via } from "@/types";
import {
  Navigate,
  Outlet,
  RouterProvider,
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";

function Root() {
  return (
    <>
      <Outlet />
      <ToastViewport />
    </>
  );
}

const rootRoute = createRootRoute({
  component: Root,
  notFoundComponent: () => <Navigate to="/" replace />,
});

const escolhaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: EscolhaPage,
});

const roboRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/robo/$robotId",
  validateSearch: (search: Record<string, unknown>): { via: Via } => ({
    via: isVia(search.via) ? search.via : "sim",
  }),
  beforeLoad: ({ params }) => {
    if (!isRobotId(params.robotId)) throw redirect({ to: "/" });
  },
  component: RobotShell,
});

const roboIndexRoute = createRoute({
  getParentRoute: () => roboRoute,
  path: "/",
  component: RobotIndexRedirect,
});
const ajustesRoute = createRoute({
  getParentRoute: () => roboRoute,
  path: "ajustes",
  component: AjustesPage,
});
const sensoresRoute = createRoute({
  getParentRoute: () => roboRoute,
  path: "sensores",
  component: SensoresPage,
});
const partidaRoute = createRoute({
  getParentRoute: () => roboRoute,
  path: "partida",
  component: PartidaPage,
});
const testesRoute = createRoute({
  getParentRoute: () => roboRoute,
  path: "testes",
  component: TestesPage,
});
const terminalRoute = createRoute({
  getParentRoute: () => roboRoute,
  path: "terminal",
  component: TerminalPage,
});

const routeTree = rootRoute.addChildren([
  escolhaRoute,
  roboRoute.addChildren([
    roboIndexRoute,
    ajustesRoute,
    sensoresRoute,
    partidaRoute,
    testesRoute,
    terminalRoute,
  ]),
]);

// Rotas no "#" (…/#/robo/qx/ajustes): funcionam em qualquer pasta do
// GitHub Pages e abrindo o index.html direto, sem regra no servidor.
const router = createRouter({ routeTree, history: createHashHistory() });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
