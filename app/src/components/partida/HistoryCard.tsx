import { Card, CardTitle, Hint } from "@/components/shared/primitives";
import { formatDateTime, formatNumber } from "@/lib/robots";
import type { RobotProfile, Run } from "@/types";

interface HistoryCardProps {
  robot: RobotProfile;
  /** Do mais novo para o mais antigo. */
  runs: Run[];
  clearing: boolean;
  onClear: () => void;
}

/** Cartão "Histórico neste aparelho": as partidas lidas deste robô. */
export function HistoryCard({
  robot,
  runs,
  clearing,
  onClear,
}: HistoryCardProps) {
  const word = robot.words.run;

  if (runs.length === 0) {
    return (
      <Card data-ocid="partida.history.card">
        <CardTitle>Histórico neste aparelho</CardTitle>
        <Hint className="mt-1.5" data-ocid="partida.history.empty_state">
          As {word}s lidas ficam guardadas neste navegador.
        </Hint>
      </Card>
    );
  }

  return (
    <Card data-ocid="partida.history.card">
      <CardTitle>Histórico neste aparelho</CardTitle>
      <Hint className="mt-1.5">
        As {word}s lidas ficam neste navegador (até 20 por robô).
      </Hint>
      <ul className="m-0 mt-2.5 list-none p-0" data-ocid="partida.history.list">
        {runs.map((run, index) => (
          <li
            key={run.id}
            className="flex items-center gap-2.5 border-t border-linha py-2.5"
            data-ocid={`partida.history.item.${index + 1}`}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">
                {run.endReason}
              </span>
              <span className="mt-0.5 block font-mono text-[11.5px] text-fraco">
                {formatDateTime(run.timestamp)}
              </span>
            </span>
            <span className="font-mono text-[15px] font-semibold">
              {formatNumber(run.durationSeconds, 1)} s
            </span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-2.5 border-t border-linha pt-2">
        <Hint data-ocid="partida.history.count">
          {runs.length} {runs.length === 1 ? word : `${word}s`}
        </Hint>
        <button
          type="button"
          className="btn btn-texto btn-texto-perigo -mr-2.5"
          disabled={clearing}
          onClick={onClear}
          data-ocid="partida.history.delete_button"
        >
          Limpar histórico
        </button>
      </div>
    </Card>
  );
}
