import { ParamGroups } from "@/components/ajustes/ParamGroups";
import { ProfilesCard } from "@/components/ajustes/ProfilesCard";
import { StatusCard } from "@/components/ajustes/StatusCard";
import { ArenaCard, BatteryCard } from "@/components/ajustes/ToolCards";
import { useAjustes } from "@/components/ajustes/useAjustes";
import { Card, CardTitle } from "@/components/shared/primitives";
import { useConexao } from "@/hooks/useConexao";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import type { RobotProfile } from "@/types";

function AjustesDoRobo({ robot }: { robot: RobotProfile }) {
  const desktop = useIsDesktop();
  const ajustes = useAjustes(robot);
  const { arena, battery } = robot.features;

  return (
    <div className="flex flex-col gap-3" data-ocid="ajustes.page">
      <StatusCard robot={robot} ajustes={ajustes} desktop={desktop} />
      <ParamGroups robot={robot} ajustes={ajustes} desktop={desktop} />

      {(arena || battery) && (
        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
          }}
        >
          {arena && <ArenaCard ajustes={ajustes} />}
          {battery && <BatteryCard ajustes={ajustes} desktop={desktop} />}
        </div>
      )}

      <ProfilesCard robot={robot} ajustes={ajustes} desktop={desktop} />

      {robot.warnings.length > 0 && (
        <Card data-ocid="ajustes.warnings.card">
          <CardTitle>Avisos deste robô</CardTitle>
          <ul className="m-0 mt-2 list-disc pl-[18px] text-[13px] leading-[1.45] text-texto-2">
            {robot.warnings.map((warning) => (
              <li key={warning} className="my-1.5">
                {warning}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

export default function AjustesPage() {
  const { robot, retrato, sessao } = useConexao();
  // Sem os parâmetros lidos do robô não há o que mostrar (o cartão de
  // conexão, acima, explica e deixa conectar).
  if (!sessao || !retrato.params) return null;
  // key: nada do estado da tela passa de um robô para outro.
  return <AjustesDoRobo key={robot.id} robot={robot} />;
}
