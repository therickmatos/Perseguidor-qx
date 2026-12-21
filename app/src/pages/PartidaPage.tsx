import "@/components/shared/painel.css";
import "@/components/partida/partida.css";
import { HistoryCard } from "@/components/partida/HistoryCard";
import { LastRunCard } from "@/components/partida/LastRunCard";
import { LogCard } from "@/components/partida/LogCard";
import { useToast } from "@/components/shared/Toast";
import { useConexao } from "@/hooks/useConexao";
import {
  guardarPartida,
  guardarRegistro,
  limparPartidas,
} from "@/robo/armazem";
import { lerRegistro } from "@/robo/protocolo";
import { useState } from "react";

export default function PartidaPage() {
  const { robot, sessao, local } = useConexao();
  const avisar = useToast();
  const [lendo, setLendo] = useState<"res" | "log" | null>(null);
  const latest = local.runs[0] ?? null;
  const word = robot.words.run;

  const readSummary = async () => {
    if (!sessao) return avisar("Conecte ao robô primeiro.");
    setLendo("res");
    try {
      const r = await sessao.lerResumo();
      if (!r) avisar(`O robô não tem ${word} desde que ligou.`);
      else
        avisar(
          guardarPartida(robot.id, r)
            ? "Resumo lido."
            : "Resumo lido (já estava guardado).",
        );
    } catch (e) {
      avisar((e as Error).message);
    } finally {
      setLendo(null);
    }
  };

  const readLog = async () => {
    if (!sessao) return avisar("Conecte ao robô primeiro.");
    setLendo("log");
    try {
      const reg = lerRegistro(await sessao.lerRegistro());
      if (!reg) avisar("O robô não respondeu ao log.");
      else if (reg.linhas.length === 0)
        avisar(`O robô não tem registro: nenhuma ${word} desde que ligou.`);
      else {
        guardarRegistro(robot.id, reg);
        avisar("Registro lido.");
      }
    } catch (e) {
      avisar((e as Error).message);
    } finally {
      setLendo(null);
    }
  };

  const clearHistory = () => {
    limparPartidas(robot.id);
    avisar("Histórico limpo.");
  };

  return (
    <div className="pn" data-ocid="partida.page">
      <header className="pn-topo">
        <h1>Partida</h1>
        <p>
          O que o robô conta de cada {word}: o <b>resumo</b> (res) e o{" "}
          <b>registro</b> dos últimos segundos (log).
        </p>
      </header>
      <div className="pn-pilha">
        <LastRunCard
          key={robot.id}
          robot={robot}
          run={latest}
          reading={lendo}
          onReadSummary={() => void readSummary()}
          onReadLog={() => void readLog()}
        />
        <LogCard robot={robot} registro={local.registro} />
        <HistoryCard
          robot={robot}
          runs={local.runs}
          clearing={false}
          onClear={clearHistory}
        />
      </div>
    </div>
  );
}
