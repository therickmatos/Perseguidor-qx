import { Card, CardTitle, Hint } from "@/components/shared/primitives";
import { cn } from "@/lib/utils";
import type { LinhaCalibracao } from "@/robo/protocolo";

const TH = "w-1/5 border-b border-borda p-1.5 font-medium text-fraco";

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
    <Card data-ocid="sensores.calibracao.card">
      <div className="flex items-center justify-between gap-2.5">
        <CardTitle>Calibração</CardTitle>
        {linhas && aceita !== null && (
          <span
            className={cn(
              "inline-flex h-6 items-center rounded-full px-[9px] text-xs font-semibold",
              aceita ? "bg-ok-fundo text-ok-txt" : "bg-perigo-fundo text-perigo-txt",
            )}
            data-ocid="sensores.calibracao.success_state"
          >
            {aceita ? "aceita e gravada" : "rejeitada"}
          </span>
        )}
      </div>
      <Hint className="mt-1.5">
        {linhas
          ? `Chegou ${quando ? `às ${new Date(quando).toLocaleTimeString("pt-BR")}` : ""}, depois do botão 1 do robô.`
          : "Aperte o botão 1 do robô (em “esperando”), passe a barra pela linha e aperte de novo: a tabela aparece aqui."}
      </Hint>
      {linhas && (
        <table
          className="mt-2.5 w-full border-separate border-spacing-0 font-mono text-xs"
          data-ocid="sensores.calibracao.table"
        >
          <thead>
            <tr>
              <th scope="col" className={cn(TH, "text-left")}>
                sensor
              </th>
              {temCanal && (
                <th scope="col" className={cn(TH, "text-left")}>
                  canal
                </th>
              )}
              <th scope="col" className={cn(TH, "text-right")}>
                mín
              </th>
              <th scope="col" className={cn(TH, "text-right")}>
                máx
              </th>
              <th scope="col" className={cn(TH, "text-right")}>
                delta
              </th>
            </tr>
          </thead>
          <tbody className="[&_td]:border-b [&_td]:border-linha [&_td]:px-1.5 [&_td]:py-[5px] [&_th]:border-b [&_th]:border-linha [&_th]:px-1.5 [&_th]:py-[5px] [&_tr:last-child>*]:border-b-0">
            {linhas.map((r) => (
              <tr key={r.sensor} className={cn(r.semContraste && "text-perigo-txt")}>
                <th scope="row" className="text-left font-semibold">
                  {r.sensor}
                </th>
                {temCanal && <td className="text-texto-2">{r.canal}</td>}
                <td className="text-right">{r.min}</td>
                <td className="text-right">{r.max}</td>
                <td className="text-right">
                  {r.delta}
                  {r.semContraste && " ⚠"}
                  {r.saturado && " sat."}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
