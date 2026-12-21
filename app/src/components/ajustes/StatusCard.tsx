import { IconWarning } from "@/components/shared/Icons";
import { cn } from "@/lib/utils";
import type { RobotProfile } from "@/types";
import type { ReactNode } from "react";
import type { Ajustes } from "./useAjustes";

function Leitura({
  label,
  value,
  sub,
  tone,
  ocid,
}: {
  label: string;
  value: ReactNode;
  sub: ReactNode;
  tone?: "alerta" | "perigo";
  ocid: string;
}) {
  return (
    <div className="pn-leitura" data-ocid={ocid}>
      <span className="rot">{label}</span>
      <span className={cn("pn-leitura-val", tone && `pn-tom-${tone}`)}>
        {value}
      </span>
      <span className="pn-leitura-sub">{sub}</span>
    </div>
  );
}

/** Faixa de leituras do robô: calibração, nível, bateria, arena e firmware. */
export function StatusCard({
  robot,
  ajustes,
}: {
  robot: RobotProfile;
  ajustes: Ajustes;
}) {
  const { working, robo } = ajustes;
  const { battery, arena: hasArena, edf } = robot.features;
  const nivel = robo.nivel ?? working.nivel ?? 0;
  const curva = robo.curva ?? working.vel ?? 0;
  const reta = robo.reta ?? curva + (working.reta ?? 0);
  const vent = robo.vent ?? working.vent ?? 0;
  const arena = robo.arena;
  const cal = robo.calibracao;

  return (
    <>
      <section
        className="pn-leituras"
        aria-label="Estado do robô"
        data-ocid="ajustes.status.card"
      >
        <Leitura
          ocid="ajustes.calibracao.card"
          label="Calibração"
          value={cal === "falta" ? "pendente" : (cal ?? "—")}
          tone={cal === "ok" || cal === null ? undefined : "alerta"}
          sub={
            cal === "ok"
              ? robo.corLinha
                ? `em uso · linha ${robo.corLinha.toLowerCase()}`
                : "em uso"
              : cal === "gravada"
                ? "botão 2 usa a gravada"
                : "botão 1 calibra"
          }
        />
        <Leitura
          ocid="ajustes.nivel.card"
          label="Nível"
          value={nivel}
          sub={`curva ${curva} · reta ${reta} · ${edf ? "EDF" : "vent."} ${vent}`}
        />
        {battery && (
          <Leitura
            ocid="ajustes.bateria.card"
            label="Bateria"
            value={robo.bateriaMv === null ? "—" : `${robo.bateriaMv} mV`}
            tone={robo.bateriaBaixa ? "perigo" : undefined}
            sub={
              robo.bateriaBaixa
                ? "baixa: troque antes de correr"
                : robo.fatorPwm !== null
                  ? `fator do PWM ${robo.fatorPwm.toFixed(2).replace(".", ",")}`
                  : "sem leitura"
            }
          />
        )}
        {hasArena && (
          <Leitura
            ocid="ajustes.arena.card"
            label="Arena"
            value={arena ?? "—"}
            sub={
              arena === null
                ? "sem leitura"
                : `partida cmd ${arena + 1} · parada ${arena}${robo.arenaGravada ? "" : " · padrão"}`
            }
          />
        )}
        <Leitura
          ocid="ajustes.firmware.card"
          label="Firmware"
          value={robo.versao ?? "—"}
          sub={
            <>
              <span className={cn("ponto-robo", robot.colorClass)} />
              {robo.firmware ?? robot.firmware}
            </>
          }
        />
      </section>
      {robo.firmware && robo.firmware !== robot.firmware && (
        <p className="pn-aviso pn-aviso-perigo" role="alert">
          <IconWarning size={16} />
          <span>
            O firmware “{robo.firmware}” não corresponde ao {robot.shortName}.
            Confira o modelo escolhido.
          </span>
        </p>
      )}
    </>
  );
}
