import {
  RUN_KEYS,
  formatDateTime,
  formatNumber,
  summaryValue,
} from "@/lib/robots";
import { cn } from "@/lib/utils";
import type { RobotProfile, Run } from "@/types";
import type { ReactNode } from "react";

function Medida({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: "ok" | "perigo";
}) {
  return (
    <div className="pn-leitura">
      <span className="rot">{label}</span>
      <span className={cn("pn-leitura-val", tone && `pn-tom-${tone}`)}>
        {value}
      </span>
      {sub && <span className="pn-leitura-sub">{sub}</span>}
    </div>
  );
}

interface LastRunCardProps {
  robot: RobotProfile;
  /** A partida mais nova do histórico deste robô. */
  run: Run | null;
  /** Comando em andamento. */
  reading: "res" | "log" | null;
  onReadSummary: () => void;
  onReadLog: () => void;
}

/** "Última partida": quanto andou, as medidas do resumo e os botões de leitura. */
export function LastRunCard({
  robot,
  run,
  reading,
  onReadSummary,
  onReadLog,
}: LastRunCardProps) {
  const word = robot.words.run;
  const get = (name: string) => (run && summaryValue(run.summary, name)) ?? "—";
  const late = get(RUN_KEYS.late);
  const battery = run ? summaryValue(run.summary, RUN_KEYS.battery) : null;
  const factor = run ? summaryValue(run.summary, RUN_KEYS.factor) : null;

  return (
    <section aria-labelledby="pt-ultima" data-ocid="partida.last.card">
      <div className="pn-grupo-topo">
        <span className="pn-grupo-num">01</span>
        <h2 id="pt-ultima">Última {word}</h2>
        <span className="pn-espaco" />
        {run && (
          <span className="pn-etiqueta" data-ocid="partida.last.end_reason">
            {run.endReason}
          </span>
        )}
      </div>

      <div className="pn-painel">
        {run ? (
          <>
            <div className="pt-andou">
              <div>
                <span className="rot">Andou</span>
                <div className="pt-andou-num">
                  <span data-ocid="partida.last.duration">
                    {formatNumber(run.durationSeconds, 1)}
                  </span>
                  <small>s</small>
                </div>
              </div>
              {robot.id === "saturn" ? (
                <div className="pt-andou-lado">
                  <b>{get(RUN_KEYS.lap)}</b>
                  <span>volta (partida à chegada)</span>
                </div>
              ) : (
                <div className="pt-andou-lado">
                  <b>{get(RUN_KEYS.starts)}</b>
                  <span>linhas de partida · {get(RUN_KEYS.laps)}</span>
                </div>
              )}
            </div>
            <div className="pt-medidas">
              <Medida
                label="Curva · reta"
                value={`${get(RUN_KEYS.curve)} · ${get(RUN_KEYS.straight)}`}
                sub={`${robot.words.fan} ${get(RUN_KEYS.fan)}`}
              />
              <Medida
                label="Em reta"
                value={get(RUN_KEYS.inStraight)}
                sub="do tempo"
              />
              <Medida
                label="Erro máximo"
                value={get(RUN_KEYS.maxError)}
                sub={`de ${robot.errorRange}`}
              />
              <Medida
                label="Sem linha"
                value={get(RUN_KEYS.noLine)}
                sub="no total"
              />
              {robot.features.sideMarks && (
                <Medida
                  label="Marcas E / D · cruz"
                  value={summaryValue(run.summary, RUN_KEYS.marks) ?? "—"}
                />
              )}
              <Medida label="Ciclo máximo" value={get(RUN_KEYS.maxCycle)} />
              <Medida
                label="Atrasados"
                value={late}
                sub="ciclos"
                tone={late === "0" ? "ok" : late === "—" ? undefined : "perigo"}
              />
              {robot.features.battery && battery && (
                <Medida
                  label="Bateria"
                  value={battery}
                  sub={factor ? `fator ${factor}` : undefined}
                />
              )}
            </div>
          </>
        ) : (
          <p className="pn-painel-texto" data-ocid="partida.last.empty_state">
            Toque em “Ler resumo” depois de uma {word}. Quando o app está
            conectado no fim da {word}, o resumo que o robô escreve chega
            sozinho.
          </p>
        )}

        <div className="pn-rodape">
          <span>
            {run
              ? `Lida em ${formatDateTime(run.timestamp)}.`
              : `Nenhuma ${word} lida ainda.`}
          </span>
          <div className="pn-rodape-acoes">
            <button
              type="button"
              className="pn-btn"
              disabled={reading !== null}
              onClick={onReadLog}
              data-ocid="partida.read_log.secondary_button"
            >
              {reading === "log" ? "Lendo…" : "Ler registro"}
            </button>
            <button
              type="button"
              className="pn-btn pn-btn-primario"
              disabled={reading !== null}
              onClick={onReadSummary}
              data-ocid="partida.read_summary.primary_button"
            >
              {reading === "res" ? "Lendo…" : "Ler resumo"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
