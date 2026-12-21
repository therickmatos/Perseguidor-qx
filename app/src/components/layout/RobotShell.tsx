import "./console.css";
import { ConnectionButtons, RenderRobot } from "@/components/escolha/RobotCard";
import { ConexaoAviso, textoDoEstado } from "@/components/layout/ConexaoAviso";
import { SimulatedStrip } from "@/components/layout/SimulatedStrip";
import {
  IconChevron,
  IconTerminal,
  IconDisconnect,
  TAB_ICONS,
} from "@/components/shared/Icons";
import { useConexao, useLocal } from "@/hooks/useConexao";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useRobot } from "@/hooks/useRobot";
import { ROBOT_LIST, TAB_IDS, TAB_LABELS, isTabId } from "@/lib/robots";
import { TAB_ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { TerminalPanel } from "@/pages/TerminalPage";
import { guardarAba } from "@/robo/armazem";
import {
  sessaoAtual,
  conectar,
  desconectar,
  escolherAparelho,
} from "@/robo/gerente";
import type { TabId } from "@/types";
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const SIDE_TABS: TabId[] = ["ajustes", "sensores", "partida", "testes"];

/** Casco da área de um robô: topo, faixa do simulado, navegação e miolo. */
export default function RobotShell() {
  const { robot, via, simulated, sessao, retrato } = useConexao();
  const isDesktop = useIsDesktop();
  const navigate = useNavigate();
  const switcher = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const topo = useRef<HTMLElement>(null);
  const [terminal, setTerminal] = useState(true);

  // Altura do topo (preso no celular): o que gruda abaixo dele usa --topo.
  useLayoutEffect(() => {
    const header = topo.current;
    if (!header) return;
    const medir = () =>
      shell.current?.style.setProperty("--topo", `${header.offsetHeight}px`);
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(header);
    return () => obs.disconnect();
  }, []);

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
    const current = sessaoAtual();
    if (simulated && !(current?.robot.id === robot.id && current.via === "sim"))
      conectar(robot, "sim", escolherAparelho(robot, "sim"));
  }, [simulated, robot]);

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
    <div
      ref={shell}
      className="workbench flex min-h-dvh flex-col md:h-dvh md:overflow-hidden"
    >
      <header
        ref={topo}
        className="sticky top-0 z-30 flex flex-none items-center gap-2.5 border-b border-linha bg-fundo px-4 pt-4 pb-3 md:static md:gap-3 md:bg-barra-nav md:px-5 md:py-3.5">
        <button
          popoverTarget="robot-switcher"
          aria-label="Trocar de robô"
          className="switch-trigger flex min-w-0 items-center gap-[11px] rounded-xl text-inherit no-underline md:gap-3"
          data-ocid="shell.trocar_robo_link"
        >
          <span className="robot-thumb">
            <RenderRobot robot={robot} />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="flex min-w-0 items-center gap-1 md:gap-1.5">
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
                  ? `simulado · sem hardware`
                  : textoDoEstado(fase, retrato.transporte)}
              </span>
            </span>
          </span>
        </button>
        <div
          ref={switcher}
          id="robot-switcher"
          popover="auto"
          key={robot.id}
          aria-label="Trocar de robô"
        >
          <h2>Trocar de robô</h2>
          {ROBOT_LIST.filter((model) => model.id !== robot.id).map((model) => (
            <details name="model" key={model.id}>
              <summary>
                <span className="robot-thumb">
                  <RenderRobot robot={model} />
                </span>
                <span>
                  {model.name}
                  <small>{model.type}</small>
                </span>
                <IconChevron size={16} />
              </summary>
              <ConnectionButtons
                robot={model}
                onChoose={() => switcher.current?.hidePopover()}
              />
            </details>
          ))}
          <p>A conexão atual será encerrada ao iniciar a próxima.</p>
        </div>
        <div className="flex-1" />
        {isDesktop && (
          <button
            className="btn terminal-toggle"
            aria-pressed={terminal}
            onClick={() => setTerminal(!terminal)}
          >
            <IconTerminal size={16} /> Terminal
          </button>
        )}
        <button
          type="button"
          onClick={sair}
          aria-label="Desconectar"
          title="Desconectar"
          className="btn size-[42px] flex-none p-0 text-texto-2 md:hidden"
          data-ocid="shell.desconectar_button"
        >
          <IconDisconnect />
        </button>
        <button
          type="button"
          onClick={sair}
          className="btn hidden h-10 px-4 text-sm md:inline-flex"
          data-ocid="shell.desconectar_desktop_button"
        >
          <IconDisconnect size={16} /> Desconectar
        </button>
      </header>

      {!isDesktop && simulated && sessao && <SimulatedStrip />}

      <>
        <div
          className={cn(
            "workspace flex-1 md:grid md:min-h-0 md:grid-rows-[minmax(0,1fr)]",
            terminal && "terminal-open",
          )}
        >
          <nav
            aria-label="Seções"
            className="hidden flex-col gap-1 overflow-y-auto px-3 py-4 md:flex"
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
            {simulated && sessao && <SimulatedStrip />}
          </nav>

          <main
            key={robot.id + activeTab}
            className="pb-abas mx-auto flex w-full max-w-[720px] flex-col gap-3 px-4 pt-3.5 md:mx-0 md:max-w-none md:overflow-y-auto md:p-4"
          >
            <ConexaoAviso />
            {terminalOnDesktop ? null : <Outlet />}
          </main>

          <aside
            aria-label="Terminal"
            className={cn(
              "hidden flex-col gap-3 overflow-y-auto",
              terminal && "md:flex",
            )}
          >
            {isDesktop && <TerminalPanel />}
          </aside>
        </div>
      </>

      <nav aria-label="Seções" className="abas md:hidden">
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
