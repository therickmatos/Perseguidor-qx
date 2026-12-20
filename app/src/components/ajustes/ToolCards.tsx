import { useToast } from "@/components/shared/Toast";
import {
  Card,
  CardTitle,
  Hint,
  MicroLabel,
} from "@/components/shared/primitives";
import { clamp, parseNumber } from "@/lib/robots";
import type { RobotProfile } from "@/types";
import { type FormEvent, useState } from "react";
import type { Ajustes } from "./useAjustes";

interface ToolCardProps {
  robot: RobotProfile;
  ajustes: Ajustes;
  desktop: boolean;
}

/** Módulo de início: número da arena, gravado na hora. */
export function ArenaCard({ ajustes }: Omit<ToolCardProps, "desktop" | "robot">) {
  const avisar = useToast();
  const [isPending, setPending] = useState(false);
  const saved = ajustes.robo.arenaGravada ? ajustes.robo.arena : null;
  const [text, setText] = useState(String(ajustes.robo.arena ?? 0));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = parseNumber(text);
    if (n === null || !Number.isInteger(n) || n < 0 || n > 126 || n % 2 !== 0) {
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
    <Card data-ocid="ajustes.arena.panel">
      <CardTitle>Módulo de início</CardTitle>
      <Hint className="mt-1.5">
        Número da arena: par, de 0 a 126. Grava na hora.
      </Hint>
      <form className="mt-3 flex gap-2" onSubmit={(e) => void submit(e)}>
        <label className="min-w-0 flex-1">
          <span className="sr-only">arena</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={126}
            step={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="campo-input campo-mono w-full"
            data-ocid="ajustes.arena.input"
          />
        </label>
        <button
          type="submit"
          className="btn px-4"
          disabled={isPending}
          data-ocid="ajustes.arena.submit_button"
        >
          Gravar
        </button>
      </form>
      {saved !== null && (
        <p
          className="m-0 mt-2.5 font-mono text-[11.5px] text-ok-txt"
          data-ocid="ajustes.arena.success_state"
        >
          arena {saved} gravada
        </p>
      )}
    </Card>
  );
}

/** Calibra batcal a partir da tensão medida no multímetro. */
export function BatteryCard({
  ajustes,
  desktop,
}: Omit<ToolCardProps, "robot">) {
  const avisar = useToast();
  const [text, setText] = useState("");
  const batcal = ajustes.working.batcal;
  const lido = ajustes.robo.bateriaMv;
  const LIDO_MV = lido ?? "—";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const medido = parseNumber(text);
    if (medido === null || medido <= 0) {
      avisar("Digite os mV medidos no multímetro.");
      return;
    }
    if (!lido || !ajustes.sessao) {
      avisar("O robô ainda não mandou a leitura da bateria.");
      return;
    }
    const novo = clamp(Math.round((batcal * medido) / lido), 300, 900);
    setText("");
    ajustes.setParam("batcal", novo);
    avisar(`batcal ${novo} no robô. Salvar grava.`);
    // lê de novo a bateria com o batcal novo (depois do envio)
    setTimeout(() => void ajustes.sessao?.lerEstado().catch(() => {}), 1200);
  };

  const input = (
    <input
      id="ajustes-batcal-medido"
      type="number"
      inputMode="numeric"
      placeholder={desktop ? "mV medidos" : "ex.: 7900"}
      value={text}
      onChange={(e) => setText(e.target.value)}
      className="campo-input campo-mono w-full"
      data-ocid="ajustes.batcal.input"
    />
  );

  return (
    <Card data-ocid="ajustes.batcal.panel">
      <CardTitle>Calibrar a leitura da bateria</CardTitle>
      <Hint className="mt-1.5">
        {desktop
          ? `mV medidos no multímetro. Lido: ${LIDO_MV} mV · batcal ${batcal}.`
          : "Meça a bateria com um multímetro e digite o valor. O app calcula batcal × medido ÷ lido (faixa 300–900)."}
      </Hint>
      <form className="mt-3 flex items-end gap-2" onSubmit={(e) => void submit(e)}>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label htmlFor="ajustes-batcal-medido">
            {desktop ? (
              <span className="sr-only">mV medidos</span>
            ) : (
              <MicroLabel>mV medidos</MicroLabel>
            )}
          </label>
          {input}
        </div>
        <button
          type="submit"
          className="btn px-4"
          data-ocid="ajustes.batcal.submit_button"
        >
          Enviar
        </button>
      </form>
      {!desktop && (
        <p className="m-0 mt-2.5 font-mono text-[11.5px] text-fraco">
          lido {LIDO_MV} mV · batcal {batcal}
        </p>
      )}
    </Card>
  );
}
