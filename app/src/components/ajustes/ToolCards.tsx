import { IconWarning } from "@/components/shared/Icons";
import { useToast } from "@/components/shared/Toast";
import { clamp, parseNumber } from "@/lib/robots";
import { type FormEvent, useState } from "react";
import type { Ajustes } from "./useAjustes";

/** Módulo de início: número da arena, gravado na hora. */
export function ArenaCard({ ajustes }: { ajustes: Ajustes }) {
  const avisar = useToast();
  const [isPending, setPending] = useState(false);
  const saved = ajustes.robo.arenaGravada ? ajustes.robo.arena : null;
  const [text, setText] = useState(String(ajustes.robo.arena ?? 0));
  const n = parseNumber(text);
  const valid =
    n !== null && Number.isInteger(n) && n >= 0 && n <= 126 && n % 2 === 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid || n === null) {
      avisar("A arena é um número par, de 0 a 126.");
      return;
    }
    if (!ajustes.sessao) return avisar("Conecte ao robô primeiro.");
    setPending(true);
    try {
      await ajustes.sessao.gravarArena(n);
      avisar(`Arena ${n} gravada no robô.`);
    } catch (err) {
      avisar((err as Error).message);
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="pn-grupo" data-ocid="ajustes.arena.panel">
      <header className="pn-grupo-topo">
        <h2>Módulo de início</h2>
        <span className="flex-1" />
        {saved !== null && (
          <span
            className="pn-grupo-ok"
            data-ocid="ajustes.arena.success_state"
          >
            arena {saved} gravada
          </span>
        )}
      </header>
      <form className="pn-painel" onSubmit={(e) => void submit(e)}>
        <div className="pn-painel-corpo">
          <label htmlFor="aj-arena" className="rot">
            Número da arena
          </label>
          <input
            id="aj-arena"
            type="number"
            inputMode="numeric"
            min={0}
            max={126}
            step={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-invalid={!valid}
            className="pn-campo pn-campo-num"
            data-ocid="ajustes.arena.input"
          />
          {valid && n !== null && (
            <p className="pn-painel-nota">
              partida = cmd {n + 1} · parada = cmd {n}
            </p>
          )}
          {!valid && (
            <p className="pn-painel-nota pn-tom-alerta">
              Use um número par, de 0 a 126.
            </p>
          )}
        </div>
        <footer className="pn-rodape">
          <span>Grava na hora, sem precisar de Salvar.</span>
          <button
            type="submit"
            className="pn-btn"
            disabled={isPending || !valid}
            data-ocid="ajustes.arena.submit_button"
          >
            {isPending ? "Gravando…" : "Gravar arena"}
          </button>
        </footer>
      </form>
    </section>
  );
}

/** Calibra batcal a partir da tensão medida no multímetro. */
export function BatteryCard({ ajustes }: { ajustes: Ajustes }) {
  const avisar = useToast();
  const [text, setText] = useState("");
  const batcal = ajustes.working.batcal;
  const lido = ajustes.robo.bateriaMv;
  const medido = parseNumber(text);
  const novo =
    medido !== null && medido > 0 && lido
      ? clamp(Math.round((batcal * medido) / lido), 300, 900)
      : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (medido === null || medido <= 0) {
      avisar("Digite os mV medidos no multímetro.");
      return;
    }
    if (!lido || !ajustes.sessao || novo === null) {
      avisar("O robô ainda não mandou a leitura da bateria.");
      return;
    }
    setText("");
    ajustes.setParam("batcal", novo);
    avisar(`batcal ${novo} no robô. Salvar grava.`);
    // lê de novo a bateria com o batcal novo (depois do envio)
    setTimeout(() => void ajustes.sessao?.lerEstado().catch(() => {}), 1200);
  };

  return (
    <section className="pn-grupo" data-ocid="ajustes.batcal.panel">
      <header className="pn-grupo-topo">
        <h2>Leitura da bateria</h2>
      </header>
      <form className="pn-painel" onSubmit={submit}>
        <dl className="pn-medidas">
          <div>
            <dt className="rot">Lido pelo robô</dt>
            <dd>{lido === null ? "—" : `${lido} mV`}</dd>
          </div>
          <div>
            <dt className="rot">batcal</dt>
            <dd>
              {batcal}
              {novo !== null && novo !== batcal && (
                <span className="pn-medida-novo"> → {novo}</span>
              )}
            </dd>
          </div>
        </dl>
        <div className="pn-painel-corpo">
          <label htmlFor="ajustes-batcal-medido" className="rot">
            Medido no multímetro (mV)
          </label>
          <input
            id="ajustes-batcal-medido"
            type="number"
            inputMode="numeric"
            placeholder="ex.: 7900"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="pn-campo pn-campo-num"
            data-ocid="ajustes.batcal.input"
          />
        </div>
        <footer className="pn-rodape">
          <span>batcal × medido ÷ lido (300–900). Salvar grava.</span>
          <button
            type="submit"
            className="pn-btn"
            disabled={novo === null}
            data-ocid="ajustes.batcal.submit_button"
          >
            Corrigir batcal
          </button>
        </footer>
      </form>
    </section>
  );
}

/** Avisos fixos do robô (cuidados do firmware e da placa). */
export function WarningsCard({ warnings }: { warnings: string[] }) {
  return (
    <section className="pn-grupo" data-ocid="ajustes.warnings.card">
      <header className="pn-grupo-topo">
        <h2>Avisos deste robô</h2>
        <span className="pn-grupo-conta">{warnings.length}</span>
      </header>
      <ul className="pn-painel pn-avisos">
        {warnings.map((warning) => (
          <li key={warning}>
            <IconWarning size={15} />
            <span>{warning}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
