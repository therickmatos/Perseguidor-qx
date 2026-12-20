import { Card, CardTitle, Hint } from "@/components/shared/primitives";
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

export function LeituraCrua({ robot, reading, varies, running, onToggle }: LeituraCruaProps) {
  const saturn = robot.id === "saturn";
  const bits = robot.id === "qx" ? "12 bits" : "10 bits";
  return (
    <Card data-ocid="sensores.cru.card">
      <div className="flex items-center justify-between gap-2.5">
        <CardTitle>Leitura crua</CardTitle>
        <button
          type="button"
          className="btn h-[38px] rounded-[11px] text-sm"
          onClick={onToggle}
          data-ocid="sensores.cru.toggle"
        >
          {running ? "Parar" : "Começar"}
        </button>
      </div>
      <Hint className="mt-1.5">
        Os 16 canais do mux ({bits}){" "}
        {saturn ? "e os sensores de marca A5 e A6" : "e o pino do IR"}
        {robot.features.battery ? ", com a bateria" : ""}. Para a barra ao vivo enquanto
        lê. Os canais que variam ficam em verde.
      </Hint>
      <p className="m-0 mt-2 font-mono text-[11.5px] text-texto-2">
        mapa do firmware: C0–C{robot.sensorCount - 1}
      </p>

      {reading && (
        <div className="mt-2.5" data-ocid="sensores.cru.table">
          <dl className="m-0 grid grid-cols-4 gap-x-1.5 gap-y-2 font-mono text-xs sm:grid-cols-8">
            {reading.canais.map((v, c) => {
              const name = `C${c}`;
              return (
                <div key={name} className="border-b border-linha px-1.5 pb-1 text-right">
                  <dt className={cn("font-medium", varies[c] ? "text-ok-txt" : "text-fraco")}>
                    {name}
                  </dt>
                  <dd className={cn("m-0 tabular-nums", varies[c] && "font-semibold text-ok-txt")}>
                    {v}
                  </dd>
                </div>
              );
            })}
          </dl>
          <p className="m-0 mt-2 font-mono text-[11.5px] text-texto-2">
            {saturn
              ? `A5 ${reading.extras[0] ?? "—"} · A6 ${reading.extras[1] ?? "—"}`
              : `IR ${reading.extras[0] ?? "—"} ${reading.extras[0] === 1 ? "(sem portadora)" : "(portadora)"}`}
            {reading.bateriaMv !== null && ` · bateria ${reading.bateriaMv} mV`}
          </p>
        </div>
      )}
    </Card>
  );
}
