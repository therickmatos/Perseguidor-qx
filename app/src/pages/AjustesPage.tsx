import { useState } from "react";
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
  const [section, setSection] = useState("Parâmetros");
  const desktop = useIsDesktop();
  const ajustes = useAjustes(robot);
  const { simulated } = useConexao();
  const { arena, battery } = robot.features;

  return (
    <div className="settings" data-ocid="ajustes.page">
      <StatusCard robot={robot} ajustes={ajustes} />
      {!simulated && robot.id === "qx" && (
        <p className="mt-3 text-[13px] text-alerta-txt" role="note">
          {robot.warnings[0]}
        </p>
      )}
      <nav aria-label="Ajustes" className="settings-tabs">
        {["Parâmetros", "Perfis", "Sistema"].map((label) => (
          <button
            key={label}
            aria-pressed={section === label}
            onClick={() => setSection(label)}
          >
            {label}
          </button>
        ))}
      </nav>
      <div hidden={section !== "Parâmetros"}>
        <ParamGroups robot={robot} ajustes={ajustes} />
      </div>
      <div hidden={section !== "Perfis"}>
        <ProfilesCard robot={robot} ajustes={ajustes} desktop={desktop} />
      </div>
      <div hidden={section !== "Sistema"}>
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
