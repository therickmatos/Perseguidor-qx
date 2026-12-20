import {
  Card,
  CardTitle,
  Hint,
  MicroLabel,
  Tile,
} from "@/components/shared/primitives";
import { RUN_KEYS, formatNumber, summaryValue } from "@/lib/robots";
import type { RobotProfile, Run } from "@/types";

interface LastRunCardProps {
  robot: RobotProfile;
  /** A partida mais nova do histórico deste robô. */
  run: Run | null;
  /** Comando em andamento. */
  reading: "res" | "log" | null;
  onReadSummary: () => void;
  onReadLog: () => void;
}

/** Cartão "Última partida": resumo da partida mais nova e os botões de leitura. */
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
    <Card data-ocid="partida.last.card">
      <div className="flex items-center justify-between gap-2.5">
        <CardTitle>Última {word}</CardTitle>
        {run && (
          <span
            className="whitespace-nowrap rounded-full border border-borda bg-campo px-2.5 py-1 text-xs text-texto-2"
            data-ocid="partida.last.end_reason"
          >
            {run.endReason}
          </span>
        )}
      </div>

      {run ? (
        <>
          <div className="mt-4 flex items-end justify-between gap-3 border-b border-linha pb-4">
            <div>
              <MicroLabel>Andou</MicroLabel>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="num-grande" data-ocid="partida.last.duration">
                  {formatNumber(run.durationSeconds, 1)}
                </span>
                <span className="text-[17px] text-fraco">s</span>
              </div>
            </div>
            {robot.id === "saturn" ? (
              <div className="text-right">
                <div className="font-mono text-2xl leading-none font-semibold">
                  {get(RUN_KEYS.lap)}
                </div>
                <div className="mt-[5px] text-xs leading-[1.35] text-fraco">
                  volta
                  <br />
                  (partida à chegada)
                </div>
              </div>
            ) : (
              <div className="text-right">
                <div className="font-mono text-2xl leading-none font-semibold">
                  {get(RUN_KEYS.starts)}
                </div>
                <div className="mt-[5px] text-xs leading-[1.35] text-fraco">
                  linhas de partida
                  <br />
                  {get(RUN_KEYS.laps)}
                </div>
              </div>
            )}
          </div>
          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <Tile
              label="Curva · reta"
              value={`${get(RUN_KEYS.curve)} · ${get(RUN_KEYS.straight)}`}
              sub={`${robot.words.fan} ${get(RUN_KEYS.fan)}`}
            />
            <Tile
              label="Em reta"
              value={get(RUN_KEYS.inStraight)}
              sub="do tempo"
            />
            <Tile
              label="Erro máximo"
              value={get(RUN_KEYS.maxError)}
              sub={`de ${robot.errorRange}`}
            />
            <Tile
              label="Sem linha"
              value={get(RUN_KEYS.noLine)}
              sub="no total"
            />
            {robot.features.sideMarks && (
              <Tile
                label="Marcas E / D · cruz"
                value={summaryValue(run.summary, RUN_KEYS.marks) ?? "—"}
                className="col-span-2"
              />
            )}
            <Tile label="Ciclo máximo" value={get(RUN_KEYS.maxCycle)} />
            <Tile label="Atrasados">
              <div className="mt-[5px] flex items-baseline gap-1.5">
                <span
                  className={
                    late === "0"
                      ? "font-mono text-[17px] font-semibold text-ok-txt"
                      : "font-mono text-[17px] font-semibold text-perigo-txt"
                  }
                >
                  {late}
                </span>
                <span className="text-xs text-fraco">ciclos</span>
              </div>
            </Tile>
            {robot.features.battery && battery && (
              <div className="bloco col-span-2 flex items-center justify-between gap-2.5">
                <MicroLabel>Bateria</MicroLabel>
                <div className="font-mono text-sm font-semibold">
                  {battery}
                  {factor && (
                    <span className="text-xs font-normal text-fraco">
                      {" "}
                      · fator {factor}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        <Hint className="mt-2.5" data-ocid="partida.last.empty_state">
          Toque em “Ler resumo” depois de uma {word}. Quando o app está conectado no fim da{" "}
          {word}, o resumo que o robô escreve chega sozinho.
        </Hint>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          className="btn btn-primario"
          disabled={reading !== null}
          onClick={onReadSummary}
          data-ocid="partida.read_summary.primary_button"
        >
          {reading === "res" ? "Lendo…" : "Ler resumo"}
        </button>
        <button
          type="button"
          className="btn"
          disabled={reading !== null}
          onClick={onReadLog}
          data-ocid="partida.read_log.secondary_button"
        >
          {reading === "log" ? "Lendo…" : "Ler registro"}
        </button>
      </div>
    </Card>
  );
}
