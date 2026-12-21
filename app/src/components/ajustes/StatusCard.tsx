import { IconChevron, IconCheck } from "@/components/shared/Icons";
import type { RobotProfile } from "@/types";
import type { Ajustes } from "./useAjustes";

export function StatusCard({
  robot,
  ajustes,
}: {
  robot: RobotProfile;
  ajustes: Ajustes;
}) {
  const { working, pending, robo } = ajustes;
  const { battery, arena: hasArena } = robot.features;
  const nivel = robo.nivel ?? working.nivel ?? 0;
  const curva = robo.curva ?? working.vel ?? 0;
  const reta = robo.reta ?? curva + (working.reta ?? 0);
  const vent = robo.vent ?? working.vent ?? 0;
  const arena = robo.arena;
  const count = pending.length;
  const cal = robo.calibracao;
  return (
    <section className="overview" data-ocid="ajustes.status.card">
      <div className="settings-heading">
        <h1>Ajustes</h1>
        <button
          className="btn"
          onClick={() => void ajustes.revert()}
          data-ocid="ajustes.read_button"
        >
          Ler do robô
        </button>
        <button
          className="btn btn-primario"
          onClick={() => void ajustes.save()}
          disabled={ajustes.saving}
          data-ocid="ajustes.save_button"
        >
          {ajustes.saving ? "Salvando…" : "Salvar no robô"}
        </button>
      </div>
      <div role="status" className="save-state">
        {count ? (
          <span data-ocid="ajustes.pending.panel" className="text-alerta-txt">
            {count === 1
              ? "1 mudança não gravada"
              : count + " mudanças não gravadas"}
            . Salve antes de desligar.
          </span>
        ) : (
          <span data-ocid="ajustes.pending.success_state">
            <IconCheck /> Tudo gravado
          </span>
        )}
      </div>
      <details className="telemetry">
        <summary>
          <span data-ocid="ajustes.calibracao.card">
            Calibração{" "}
            <b className={cal === "ok" ? "" : "text-alerta-txt"}>
              {cal === "falta" ? "pendente" : (cal ?? "—")}
            </b>
          </span>
          <span data-ocid="ajustes.nivel.card">
            Nível <b>{nivel}</b>
          </span>
          {battery && (
            <span data-ocid="ajustes.bateria.card">
              Bateria{" "}
              <b className={robo.bateriaBaixa ? "text-perigo-txt" : ""}>
                {robo.bateriaMv === null ? "—" : robo.bateriaMv + " mV"}
                {robo.bateriaBaixa && " · baixa"}
              </b>
            </span>
          )}
          {hasArena && (
            <span data-ocid="ajustes.arena.card">
              Arena <b>{arena ?? "—"}</b>
            </span>
          )}
          <IconChevron size={16} />
        </summary>
        <div>
          <p>
            {cal === "ok"
              ? "Calibração em uso" +
                (robo.corLinha ? " · linha " + robo.corLinha.toLowerCase() : "")
              : cal === "gravada"
                ? "Aperte o botão 2 para usar a calibração gravada."
                : "Aperte o botão 1 para calibrar."}
          </p>
          <p>
            Curva {curva} · Reta {reta} ·{" "}
            {robot.features.edf ? "EDF" : "Ventoinha"} {vent}
          </p>
          {battery && robo.fatorPwm !== null && (
            <p>Fator do PWM {robo.fatorPwm.toFixed(2).replace(".", ",")}</p>
          )}
          {hasArena && arena !== null && (
            <p>
              Arena · partida cmd {arena + 1} · parada {arena}
              {!robo.arenaGravada && " · padrão"}
            </p>
          )}
          <p>
            Firmware{" "}
            {robo.firmware
              ? `${robo.firmware} ${robo.versao ?? ""}`
              : robot.banner}
          </p>
        </div>
      </details>
      {robo.firmware && robo.firmware !== robot.firmware && (
        <p className="text-perigo-txt text-sm" role="alert">
          O firmware “{robo.firmware}” não corresponde ao {robot.shortName}.
          Confira o modelo escolhido.
        </p>
      )}
    </section>
  );
}
