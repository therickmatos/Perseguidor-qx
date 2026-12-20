import { ConexaoCard } from "@/components/terminal/ConexaoCard";
import { ConsoleCard } from "@/components/terminal/ConsoleCard";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useRobot } from "@/hooks/useRobot";

/** Cartões Terminal + Conexão; também é a coluna da direita no computador. */
export function TerminalPanel() {
  const { robot } = useRobot();
  const desktop = useIsDesktop();
  return (
    <>
      {/* a chave zera o console ao trocar de robô */}
      <ConsoleCard key={robot.id} desktop={desktop} />
      <ConexaoCard />
    </>
  );
}

export default function TerminalPage() {
  return <TerminalPanel />;
}
