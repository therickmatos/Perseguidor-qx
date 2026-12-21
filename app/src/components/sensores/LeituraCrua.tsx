import { cn } from "@/lib/utils";
import type { LeituraCrua as Crua } from "@/robo/protocolo";
import type { RobotProfile } from "@/types";

interface LeituraCruaProps {
  robot: RobotProfile;
  /** null enquanto a leitura crua não está rodando. */
  reading: Crua | null;
  /** Canais que já variaram desde Começar. */
  varies: boolean[];
  running: boolean;
  onToggle: () => void;
}

export function LeituraCrua({
  robot,
  reading,
  varies,
  running,
  onToggle,
}: LeituraCruaProps) {
  const saturn = robot.id === "saturn";
  const bits = robot.id === "qx" ? "12 bits" : "10 bits";
  return (
    <section aria-labelledby="sn-cru" data-ocid="sensores.cru.card">
      <div className="pn-grupo-topo">
        <span className="pn-grupo-num">02</span>
        <h2 id="sn-cru">Leitura crua</h2>
        <span className="pn-grupo-conta">16 canais · {bits}</span>
        <span className="pn-espaco" />
        {running && (
          <span className="pn-vivo">
            <span className="ponto ponto-vivo" />
            lendo
          </span>
        )}
      </div>
      <div className="pn-painel">
        <p className="pn-painel-texto">
          Os 16 canais do mux{" "}
          {saturn ? "e os sensores de marca A5 e A6" : "e o pino do IR"}
          {robot.features.battery ? ", com a bateria" : ""}. Para a barra ao
          vivo enquanto lê. Os canais que variam ficam em verde.
        </p>

        {reading && (
          <div data-ocid="sensores.cru.table">
            <dl className="sn-canais">
              {reading.canais.map((v, c) => {
                const name = `C${c}`;
                return (
                  <div key={name} className={cn(varies[c] && "sn-varia")}>
                    <dt>{name}</dt>
                    <dd>{v}</dd>
                  </div>
                );
              })}
            </dl>
            <p className="sn-extras pn-painel-nota">
              {saturn
                ? `A5 ${reading.extras[0] ?? "—"} · A6 ${reading.extras[1] ?? "—"}`
                : `IR ${reading.extras[0] ?? "—"} ${reading.extras[0] === 1 ? "(sem portadora)" : "(portadora)"}`}
              {reading.bateriaMv !== null &&
                ` · bateria ${reading.bateriaMv} mV`}
            </p>
          </div>
        )}

        <div className="pn-rodape">
          <span className="pn-painel-nota">
            mapa do firmware: C0–C{robot.sensorCount - 1}
          </span>
          <button
            type="button"
            className="pn-btn"
            onClick={onToggle}
            data-ocid="sensores.cru.toggle"
          >
            {running ? "Parar" : "Começar"}
          </button>
        </div>
      </div>
    </section>
  );
}
