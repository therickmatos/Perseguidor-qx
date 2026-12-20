import { Card, MicroLabel, Tile } from "@/components/shared/primitives";
import { cn } from "@/lib/utils";
import type { RobotProfile } from "@/types";
import type { Ajustes } from "./useAjustes";

interface StatusCardProps {
  robot: RobotProfile;
  ajustes: Ajustes;
  desktop: boolean;
}

/** Resumo do robô, mudanças por gravar e os botões Ler / Salvar. */
export function StatusCard({ robot, ajustes, desktop }: StatusCardProps) {
  const { working, pending, robo } = ajustes;
  const { battery, arena: hasArena } = robot.features;
  // O nível de agora é o do robô (o botão 2 sobe); o parâmetro nivel é o de ligar.
  const nivel = robo.nivel ?? working.nivel ?? 0;
  const curva = robo.curva ?? working.vel ?? 0;
  const reta = robo.reta ?? curva + (working.reta ?? 0);
  const vent = robo.vent ?? working.vent ?? 0;
  const arena = robo.arena;
  const count = pending.length;
  const tileCount = 2 + (battery ? 1 : 0) + (hasArena ? 1 : 0);
  const outroFirmware =
    robo.firmware !== null && robo.firmware !== robot.firmware ? robo.firmware : null;

  const cal = robo.calibracao;
  const calibracao = (
    <Tile
      label="Calibração"
      value={cal ?? "—"}
      sub={
        cal === "ok"
          ? robo.corLinha
            ? `linha ${robo.corLinha.toLowerCase()}`
            : "em uso"
          : cal === "gravada"
            ? "aperte o botão 2 para usar"
            : "aperte o botão 1"
      }
      tone={cal === "ok" ? undefined : "alerta"}
      className={cn(!desktop && !battery && "col-span-2")}
      data-ocid="ajustes.calibracao.card"
    />
  );
  const bateria = battery && (
    <Tile
      label="Bateria"
      value={robo.bateriaMv !== null ? `${robo.bateriaMv} mV` : "—"}
      sub={
        robo.bateriaBaixa
          ? "BAIXA"
          : robo.fatorPwm !== null
            ? `fator do PWM ${String(robo.fatorPwm.toFixed(2)).replace(".", ",")}`
            : ""
      }
      tone={robo.bateriaBaixa ? "alerta" : undefined}
      data-ocid="ajustes.bateria.card"
    />
  );

  return (
    <Card compact={!desktop} data-ocid="ajustes.status.card">
      {desktop ? (
        <div
          className="grid gap-2"
          style={{
            gridTemplateColumns: `repeat(${tileCount}, minmax(0, 1fr))`,
          }}
        >
          {calibracao}
          <Tile
            label="Nível"
            value={nivel}
            sub={`curva ${curva} · reta ${reta} · ${
              robot.features.edf ? "EDF" : "vent."
            } ${vent}`}
            data-ocid="ajustes.nivel.card"
          />
          {bateria}
          {hasArena && (
            <Tile
              label="Arena"
              value={arena ?? "—"}
              sub={
                arena === null
                  ? ""
                  : `partida cmd ${arena + 1} · parada ${arena}${robo.arenaGravada ? "" : " · padrão"}`
              }
              data-ocid="ajustes.arena.card"
            />
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {calibracao}
          {bateria}
          <div
            className="bloco col-span-2 flex items-center justify-between gap-2.5"
            data-ocid="ajustes.nivel.card"
          >
            <div>
              <MicroLabel>Nível</MicroLabel>
              <div className="bloco-val">{nivel}</div>
            </div>
            <div className="text-right font-mono text-xs leading-normal text-texto-2">
              curva {curva} · reta {reta}
              <br />
              {robot.features.edf ? "EDF" : "ventoinha"} {vent}
            </div>
          </div>
        </div>
      )}

      <div
        className={cn(
          desktop ? "mt-3 flex flex-wrap items-center gap-3" : "mt-3",
        )}
      >
        {count > 0 ? (
          <div
            className="flex flex-[1_1_260px] items-center gap-2 text-[13px] leading-[1.45] text-texto-2"
            data-ocid="ajustes.pending.panel"
          >
            <span className="h-[7px] w-[7px] flex-none rounded-full bg-alerta" />
            <span>
              <b className="font-semibold text-alerta-txt">
                {count === 1
                  ? "1 mudança não gravada."
                  : `${count} mudanças não gravadas.`}
              </b>{" "}
              Valem até desligar o robô.
            </span>
          </div>
        ) : (
          <p
            className="dica m-0 flex-[1_1_260px]"
            data-ocid="ajustes.pending.success_state"
          >
            Tudo gravado. Cada mudança vale na hora; <b>Salvar no robô</b> grava
            de vez.
          </p>
        )}
        <div
          className={cn(
            desktop ? "flex gap-2" : "mt-2.5 grid grid-cols-[1fr_1.25fr] gap-2",
          )}
        >
          <button
            type="button"
            className={cn("btn", desktop && "px-4")}
            onClick={() => void ajustes.revert()}
            data-ocid="ajustes.read_button"
          >
            Ler do robô
          </button>
          <button
            type="button"
            className={cn(
              "btn btn-primario",
              desktop && "px-[18px]",
              count > 0 && "btn-pendente",
            )}
            onClick={() => void ajustes.save()}
            disabled={ajustes.saving}
            data-ocid="ajustes.save_button"
          >
            Salvar no robô
          </button>
        </div>
      </div>

      <p className="m-0 mt-2.5 font-mono text-[11.5px] text-fraco">
        firmware {robo.firmware ? `${robo.firmware} ${robo.versao ?? ""}` : robot.banner}
      </p>
      {outroFirmware && (
        <p className="m-0 mt-1 text-[12.5px] font-semibold text-perigo-txt" role="alert">
          Este firmware é o “{outroFirmware}”, não o do {robot.shortName}. Confira se
          escolheu o robô certo.
        </p>
      )}
    </Card>
  );
}
