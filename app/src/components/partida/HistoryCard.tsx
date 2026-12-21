import { formatDateTime, formatNumber } from "@/lib/robots";
import type { RobotProfile, Run } from "@/types";

interface HistoryCardProps {
  robot: RobotProfile;
  /** Do mais novo para o mais antigo. */
  runs: Run[];
  clearing: boolean;
  onClear: () => void;
}

/**
 * "Histórico" (deste aparelho): uma linha por partida, com uma barra do tempo
 * que o robô andou (relativa à mais longa da lista; a mais nova em azul).
 */
export function HistoryCard({
  robot,
  runs,
  clearing,
  onClear,
}: HistoryCardProps) {
  const word = robot.words.run;
  const maior = Math.max(1e-6, ...runs.map((r) => r.durationSeconds || 0));

  return (
    <section aria-labelledby="pt-historico" data-ocid="partida.history.card">
      <div className="pn-grupo-topo">
        <span className="pn-grupo-num">03</span>
        <h2 id="pt-historico">Histórico</h2>
        <span className="pn-grupo-conta" data-ocid="partida.history.count">
          {runs.length} {runs.length === 1 ? word : `${word}s`}
        </span>
        <span className="pn-espaco" />
        {runs.length > 0 && (
          <span className="pn-grupo-acoes">
            <button
              type="button"
              className="pn-link pn-link-perigo"
              disabled={clearing}
              onClick={onClear}
              data-ocid="partida.history.delete_button"
            >
              Limpar histórico
            </button>
          </span>
        )}
      </div>
      <div className="pn-painel">
        {runs.length === 0 ? (
          <p
            className="pn-vazio pn-vazio-painel"
            data-ocid="partida.history.empty_state"
          >
            As {word}s lidas ficam guardadas neste navegador.
          </p>
        ) : (
          <>
            <ol data-ocid="partida.history.list">
              {runs.map((run, index) => (
                <li
                  key={run.id}
                  className="pt-tentativa"
                  data-ocid={`partida.history.item.${index + 1}`}
                >
                  <span className="min-w-0">
                    <span className="pt-motivo">{run.endReason}</span>
                    <span className="pt-quando">
                      {formatDateTime(run.timestamp)}
                    </span>
                  </span>
                  <span className="pt-trilho" aria-hidden="true">
                    <span
                      style={{
                        width: `${(((run.durationSeconds || 0) / maior) * 100).toFixed(1)}%`,
                      }}
                    />
                  </span>
                  <span className="pt-dur">
                    {formatNumber(run.durationSeconds, 1)} s
                  </span>
                </li>
              ))}
            </ol>
            <div className="pn-rodape">
              <span>Ficam neste navegador, até 20 por robô.</span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
