import { useConexao } from "@/hooks/useConexao";
import { TransporteSimulado } from "@/robo/transporte";

const BTN = "btn btn-pequeno border-alerta-borda bg-cartao hover:bg-campo-hover";

/** Faixa âmbar com os botões físicos do robô simulado. */
export function SimulatedStrip() {
  const { robot, sessao } = useConexao();
  const t = sessao?.transporte;
  const sim = t instanceof TransporteSimulado ? t.sim : null;
  const arena = robot.features.arena;

  return (
    <div
      className="faixa-simulado flex flex-none flex-wrap items-center gap-x-3.5 gap-y-2.5 px-4 py-2.5 lg:px-5"
      data-ocid="simulado.panel"
    >
      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-alerta-txt">
        Robô simulado
      </span>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          className={BTN}
          title="Calibra (esperando) ou larga em 1 s (pronto)"
          onClick={() => sim?.botao1()}
          disabled={!sim}
          data-ocid="simulado.botao1_button"
        >
          Botão 1
        </button>
        <button
          type="button"
          className={BTN}
          title="Usa a calibração gravada (esperando) ou sobe o nível (pronto)"
          onClick={() => sim?.botao2()}
          disabled={!sim}
          data-ocid="simulado.botao2_button"
        >
          Botão 2
        </button>
        {arena && (
          <button
            type="button"
            className={BTN}
            title="Quadro de partida do módulo de início"
            onClick={() => sim?.irPartida()}
            disabled={!sim}
            data-ocid="simulado.partida_ir_button"
          >
            Partida IR
          </button>
        )}
      </div>
      <span className="text-[12.5px] text-texto-2">
        Botão 1 calibra e, em “pronto”, larga · Botão 2 usa a calibração gravada ou sobe o nível
        {arena && " · Partida IR larga (ou aparece no teste Controle IR)"}
      </span>
    </div>
  );
}
