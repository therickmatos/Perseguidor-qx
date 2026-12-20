import { ConexaoAviso, textoDoEstado } from "@/components/layout/ConexaoAviso";
import { SimulatedStrip } from "@/components/layout/SimulatedStrip";
import {
  IconChevron,
  IconDisconnect,
  TAB_ICONS,
} from "@/components/shared/Icons";
import { useConexao, useLocal } from "@/hooks/useConexao";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useRobot } from "@/hooks/useRobot";
import { TAB_IDS, TAB_LABELS, isTabId } from "@/lib/robots";
import { TAB_ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { TerminalPanel } from "@/pages/TerminalPage";
import { guardarAba } from "@/robo/armazem";
import { conectar, desconectar, escolherAparelho } from "@/robo/gerente";
import type { TabId } from "@/types";
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { useEffect } from "react";

const SIDE_TABS: TabId[] = ["ajustes", "sensores", "partida", "testes"];

/** Casco da área de um robô: topo, faixa do simulado, navegação e miolo. */
export default function RobotShell() {
  const { robot, via, simulated, sessao, retrato } = useConexao();
  const isDesktop = useIsDesktop();
  const navigate = useNavigate();

  const lastSegment = useLocation({
    select: (l) => l.pathname.split("/").filter(Boolean).pop() ?? "",
  });
  const activeTab: TabId | null = isTabId(lastSegment) ? lastSegment : null;
  const terminalOnDesktop = isDesktop && activeTab === "terminal";
  const params = { robotId: robot.id };
  const search = { via };

  // No computador o Terminal mora na coluna da direita.
  useEffect(() => {
    if (terminalOnDesktop) {
      void navigate({
        to: TAB_ROUTES.ajustes,
        params: { robotId: robot.id },
        search: { via },
        replace: true,
      });
    }
  }, [terminalOnDesktop, navigate, robot.id, via]);

  useEffect(() => {
    if (activeTab && !terminalOnDesktop) guardarAba(robot.id, activeTab);
  }, [activeTab, terminalOnDesktop, robot.id]);

  // O simulado conecta sozinho (não precisa de janela do navegador).
  useEffect(() => {
    if (simulated && !sessao) conectar(robot, "sim", escolherAparelho(robot, "sim"));
  }, [simulated, sessao, robot]);

  const fase = sessao ? retrato.fase : null;
  const ponto =
    fase === "pronto"
      ? "ponto-ok"
      : fase === "mudo" || fase === "erro" || fase === "caiu" || fase === null
        ? "ponto-erro"
        : "ponto-meio";
  const sair = () => {
    void desconectar();
    void navigate({ to: "/" });
  };

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <header className="sticky top-0 z-30 flex flex-none items-center gap-2.5 border-b border-linha bg-fundo px-4 pt-4 pb-3 lg:static lg:gap-3 lg:bg-barra-nav lg:px-5 lg:py-3.5">
        <Link
          to="/"
          aria-label="Trocar de robô"
          className="flex min-w-0 flex-1 items-center gap-[11px] rounded-xl text-inherit no-underline lg:gap-3"
          data-ocid="shell.trocar_robo_link"
        >
          <span
            className={cn(
              robot.colorClass,
              "flex size-10 flex-none items-center justify-center rounded-[11px] bg-painel p-1 shadow-[inset_0_-3px_0_oklch(var(--robo-cor)),0_0_0_1px_oklch(var(--linha))] lg:size-11 lg:rounded-xl",
            )}
          >
            <img
              src={robot.image}
              alt=""
              className="block size-full object-contain"
            />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="flex min-w-0 items-center gap-1 lg:gap-1.5">
              <span className="tit-app truncate !leading-[1.15]">
                {robot.name}
              </span>
              <IconChevron
                size={16}
                strokeWidth={2.2}
                className="flex-none text-fraco"
              />
            </span>
            <span
              className="mt-1 flex min-w-0 items-center gap-[7px] text-[12.5px] text-fraco"
              data-ocid="shell.status"
            >
              <span className={cn("ponto", ponto)} />
              <span className="truncate">
                {simulated && fase === "pronto"
                  ? `simulado · sem hardware · ${robot.banner}`
                  : textoDoEstado(fase, retrato.transporte)}
              </span>
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={sair}
          aria-label="Desconectar"
          title="Desconectar"
          className="btn size-[42px] flex-none p-0 text-texto-2 lg:hidden"
          data-ocid="shell.desconectar_button"
        >
          <IconDisconnect />
        </button>
        <button
          type="button"
          onClick={sair}
          className="btn hidden h-10 px-4 text-sm lg:inline-flex"
          data-ocid="shell.desconectar_desktop_button"
        >
          Desconectar
        </button>
      </header>

      {simulated && sessao && <SimulatedStrip />}

      <>
        <div className="flex-1 lg:grid lg:min-h-0 lg:grid-rows-[minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)_minmax(300px,380px)]">
          <nav
            aria-label="Seções"
            className="hidden flex-col gap-1 overflow-y-auto px-3 py-4 lg:flex"
          >
            {SIDE_TABS.map((tab) => {
              const Icon = TAB_ICONS[tab];
              const active = tab === activeTab;
              return (
                <Link
                  key={tab}
                  to={TAB_ROUTES[tab]}
                  params={params}
                  search={search}
                  aria-current={active ? "page" : undefined}
                  className={cn("lateral-item", active && "lateral-item-ativo")}
                  data-ocid={`lateral.${tab}.link`}
                >
                  <Icon />
                  {TAB_LABELS[tab]}
                </Link>
              );
            })}
          </nav>

          <main className="pb-abas mx-auto flex w-full max-w-[720px] flex-col gap-3 px-4 pt-3.5 lg:mx-0 lg:max-w-none lg:overflow-y-auto lg:p-4">
            <ConexaoAviso />
            {terminalOnDesktop ? null : <Outlet />}
          </main>

          <aside
            aria-label="Terminal"
            className="hidden flex-col gap-3 overflow-y-auto py-4 pr-4 pl-1 lg:flex"
          >
            {isDesktop && <TerminalPanel />}
          </aside>
        </div>
      </>

      <nav aria-label="Seções" className="abas lg:hidden">
        {TAB_IDS.map((tab) => {
          const Icon = TAB_ICONS[tab];
          const active = tab === activeTab;
          return (
            <Link
              key={tab}
              to={TAB_ROUTES[tab]}
              params={params}
              search={search}
              aria-current={active ? "page" : undefined}
              className={cn("nav-item", active && "nav-item-ativo")}
              data-ocid={`abas.${tab}.tab`}
            >
              <span className="nav-pilula">
                <Icon />
              </span>
              {TAB_LABELS[tab]}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/** Índice de /robo/$robotId: abre a última aba do robô, ou Ajustes. */
export function RobotIndexRedirect() {
  const { robot, via } = useRobot();
  const { lastTab } = useLocal(robot.id);
  return (
    <Navigate
      to={TAB_ROUTES[lastTab ?? "ajustes"]}
      params={{ robotId: robot.id }}
      search={{ via }}
      replace
    />
  );
}
