import { TestesPanel } from "@/components/testes/TestesPanel";
import { useRobot } from "@/hooks/useRobot";

export default function TestesPage() {
  const { robot } = useRobot();
  // A chave zera a trava, o teste e a saída ao trocar de robô.
  return <TestesPanel key={robot.id} robot={robot} />;
}
