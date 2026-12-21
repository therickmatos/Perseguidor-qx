import type { LinhaCalibracao } from "@/robo/protocolo";

interface CalibracaoProps {
  /** Última tabela que o robô escreveu nesta conexão. */
  linhas: LinhaCalibracao[] | null;
  quando: number | null;
  /** "aceita e gravada" ou "rejeitada" (pelas linhas seguintes do robô). */
  aceita: boolean | null;
}

export function Calibracao({ linhas, quando, aceita }: CalibracaoProps) {
  const temCanal = !!linhas?.some((l) => l.canal);
  return (
    <section aria-labelledby="sn-cal" data-ocid="sensores.calibracao.card">
      <div className="pn-grupo-topo">
        <span className="pn-grupo-num">03</span>
        <h2 id="sn-cal">Calibração</h2>
        <span className="pn-espaco" />
        {linhas && aceita !== null && (
          <span
            className={aceita ? "pn-grupo-ok" : "pn-grupo-perigo"}
            data-ocid="sensores.calibracao.success_state"
          >
            {aceita ? "aceita e gravada" : "rejeitada"}
          </span>
        )}
      </div>
      <div className="pn-painel">
        <p className="pn-painel-texto">
          {linhas
            ? `Chegou ${quando ? `às ${new Date(quando).toLocaleTimeString("pt-BR")}` : ""}, depois do botão 1 do robô.`
            : "Aperte o botão 1 do robô (em “esperando”), passe a barra pela linha e aperte de novo: a tabela aparece aqui."}
        </p>
        {linhas && (
          <table
            className="pn-tabela sn-tabela"
            data-ocid="sensores.calibracao.table"
          >
            <thead>
              <tr>
                <th scope="col">sensor</th>
                {temCanal && <th scope="col">canal</th>}
                <th scope="col">mín</th>
                <th scope="col">máx</th>
                <th scope="col">delta</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((r) => (
                <tr
                  key={r.sensor}
                  className={r.semContraste ? "pn-tom-perigo" : undefined}
                >
                  <th scope="row">{r.sensor}</th>
                  {temCanal && <td>{r.canal}</td>}
                  <td>{r.min}</td>
                  <td>{r.max}</td>
                  <td>
                    {r.delta}
                    {r.semContraste && " sem contraste"}
                    {r.saturado && " sat."}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
