import "@/components/shared/painel.css";
import "@/components/ajustes/ajustes.css";
import { ParamGroups } from "@/components/ajustes/ParamGroups";
import { ProfilesCard } from "@/components/ajustes/ProfilesCard";
import { StatusCard } from "@/components/ajustes/StatusCard";
import {
  ArenaCard,
  BatteryCard,
  WarningsCard,
} from "@/components/ajustes/ToolCards";
import { type Ajustes, useAjustes } from "@/components/ajustes/useAjustes";
import { IconCheck, IconWarning } from "@/components/shared/Icons";
import { useToast } from "@/components/shared/Toast";
import { useConexao } from "@/hooks/useConexao";
import { cn } from "@/lib/utils";
import type { RobotProfile } from "@/types";
import { useState } from "react";

const SECTIONS = ["Parâmetros", "Perfis", "Sistema"] as const;
type Section = (typeof SECTIONS)[number];

/**
 * Abas + estado da gravação + Ler/Salvar. No desktop fica presa no topo; no
 * celular, com mudança não gravada, só Voltar/Salvar descem para uma barra
 * fixa acima das abas de baixo.
 */
function Barra({
  section,
  setSection,
  counts,
  ajustes,
}: {
  section: Section;
  setSection: (s: Section) => void;
  counts: Partial<Record<Section, number>>;
  ajustes: Ajustes;
}) {
  const avisar = useToast();
  const count = ajustes.pending.length;
  const undo = () => {
    ajustes.apply(
      Object.fromEntries(ajustes.pending.map((n) => [n, ajustes.saved[n]])),
    );
    avisar(
      count === 1
        ? "1 parâmetro de volta ao valor gravado."
        : `${count} parâmetros de volta aos valores gravados.`,
    );
  };
  return (
    <div className={cn("aj-barra", count > 0 && "aj-barra-pendente")}>
      <nav aria-label="Ajustes" className="aj-abas">
        {SECTIONS.map((label) => (
          <button
            key={label}
            type="button"
            aria-pressed={section === label}
            onClick={() => setSection(label)}
          >
            {label}
            {counts[label] !== undefined && (
              <span className="aj-abas-conta" aria-hidden="true">
                {counts[label]}
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className="aj-gravacao">
        <div role="status" className="aj-estado">
          {count ? (
            <span data-ocid="ajustes.pending.panel">
              <span className="aj-estado-ponto" aria-hidden="true" />
              <span>
                <b>
                  {count === 1
                    ? "1 mudança não gravada"
                    : count + " mudanças não gravadas"}
                </b>
                <span className="aj-estado-dica">
                  . Salve antes de desligar.
                </span>
              </span>
            </span>
          ) : (
            <span data-ocid="ajustes.pending.success_state">
              <IconCheck size={13} /> Tudo gravado no robô
            </span>
          )}
        </div>
        <div className="aj-acoes">
          {count ? (
            <button
              type="button"
              className="pn-btn"
              onClick={undo}
              title="Manda de volta ao robô os valores gravados"
              data-ocid="ajustes.undo_button"
            >
              Voltar ao gravado
            </button>
          ) : (
            <button
              type="button"
              className="pn-btn"
              onClick={() => void ajustes.revert()}
              title="Lê de novo os parâmetros (p)"
              data-ocid="ajustes.read_button"
            >
              Ler do robô
            </button>
          )}
          <button
            type="button"
            className={cn("pn-btn", count > 0 && "pn-btn-primario")}
            onClick={() => void ajustes.save()}
            disabled={ajustes.saving}
            data-ocid="ajustes.save_button"
          >
            {ajustes.saving ? "Salvando…" : "Salvar no robô"}
          </button>
        </div>
      </div>
    </div>
  );
}

function AjustesDoRobo({ robot }: { robot: RobotProfile }) {
  const [section, setSection] = useState<Section>("Parâmetros");
  const ajustes = useAjustes(robot);
  const { simulated } = useConexao();
  const { arena, battery } = robot.features;

  return (
    <div
      className={cn("pn aj", ajustes.pending.length > 0 && "aj-com-pendencia")}
      data-ocid="ajustes.page"
    >
      <header className="pn-topo">
        <h1>Ajustes</h1>
        <p>
          Cada mudança vai ao robô na hora. <b>Salvar</b> grava na memória dele.
        </p>
      </header>

      <StatusCard robot={robot} ajustes={ajustes} />
      {!simulated && robot.id === "qx" && (
        <p className="pn-aviso" role="note">
          <IconWarning size={16} />
          <span>{robot.warnings[0]}</span>
        </p>
      )}

      <Barra
        section={section}
        setSection={setSection}
        counts={{ Perfis: ajustes.local.profiles.length }}
        ajustes={ajustes}
      />

      <div hidden={section !== "Parâmetros"}>
        <ParamGroups robot={robot} ajustes={ajustes} />
      </div>
      <div hidden={section !== "Perfis"}>
        <ProfilesCard robot={robot} ajustes={ajustes} />
      </div>
      <div hidden={section !== "Sistema"}>
        <div className="pn-pilha">
          {(arena || battery) && (
            <div className="aj-sistema">
              {arena && <ArenaCard ajustes={ajustes} />}
              {battery && <BatteryCard ajustes={ajustes} />}
            </div>
          )}
          {robot.warnings.length > 0 && (
            <WarningsCard warnings={robot.warnings} />
          )}
        </div>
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
