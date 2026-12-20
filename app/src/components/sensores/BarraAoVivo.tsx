import { Card, CardTitle, Hint } from "@/components/shared/primitives";
import { signed } from "@/lib/robots";
import { cn } from "@/lib/utils";
import type { Leitura as Reading } from "@/robo/protocolo";
import type { RobotProfile } from "@/types";
import { useState } from "react";
import { BarraDesenho } from "./BarraDesenho";

interface FlagTileProps {
  label: string;
  flag: string;
  value: string;
  lit: boolean;
  /** valor em vermelho (linha perdida). */
  danger?: boolean;
  ocid: string;
}

function FlagTile({ label, flag, value, lit, danger, ocid }: FlagTileProps) {
  return (
    <div className={cn("bloco", lit && "bloco-ok")} data-ocid={ocid}>
      <div className="rot flex items-center justify-between">
        {label}
        <b className="font-bold">{flag}</b>
      </div>
      <div
        className={cn(
          "mt-1.5 text-base font-semibold",
          lit && "text-ok-txt",
          danger && "text-perigo-txt",
        )}
      >
        {value}
      </div>
    </div>
  );
}

interface BarraAoVivoProps {
  robot: RobotProfile;
  reading: Reading;
  live: boolean;
  /** Já chegou ao menos uma linha do robô. */
  hasData: boolean;
  /** linha branca ou preta, como o robô informou. */
  lineColor: string | null;
  onToggle: () => void;
}

export function BarraAoVivo({
  robot,
  reading,
  live,
  hasData,
  lineColor,
  onToggle,
}: BarraAoVivoProps) {
  const [drawing, setDrawing] = useState(true);
  const n = robot.sensorCount;
  const isQre = n === 8;
  const range = robot.errorRange;
  const ratio = Math.max(-1, Math.min(1, reading.error / range));

  return (
    <Card data-ocid="sensores.vivo.card">
      <div className="flex items-center justify-between gap-2.5">
        <CardTitle>Barra ao vivo</CardTitle>
        {live && (
          <span
            className="flex items-center gap-[7px] font-mono text-[10.5px] font-semibold tracking-[0.1em] text-perigo-txt"
            data-ocid="sensores.vivo.loading_state"
          >
            <span className="ponto ponto-vivo" />
            AO VIVO
          </span>
        )}
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <Hint>
          {isQre ? "QRE-8D · 8 sensores" : `Barra V1 · ${n} sensores`}
          {lineColor ? ` · linha ${lineColor.toLowerCase()}` : ""}
        </Hint>
        <button
          type="button"
          className="btn btn-texto h-8 flex-none px-2 text-[13px]"
          aria-pressed={drawing}
          onClick={() => setDrawing((d) => !d)}
          data-ocid="sensores.desenho.toggle"
        >
          Trocar desenho
        </button>
      </div>

      <div
        className="mt-3 grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
        data-ocid="sensores.barras.list"
      >
        {reading.values.map((v, i) => {
          const on = v > 128;
          const name = `S${i}`;
          return (
            <div
              key={name}
              className="flex min-w-0 flex-col items-center gap-1.5"
              title={name}
            >
              <span
                className={cn(
                  "h-3 font-mono text-[10px] leading-3",
                  on ? "text-texto" : "text-fraco",
                )}
              >
                {v}
              </span>
              <div className="relative h-[150px] w-full overflow-hidden rounded-[7px] bg-campo">
                <div
                  className={cn(
                    "absolute inset-x-0 bottom-0 rounded-md",
                    on ? "bg-barra-on" : "bg-barra-off",
                  )}
                  style={{ height: `${((v / 255) * 100).toFixed(1)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {drawing && (
        <>
          <BarraDesenho values={reading.values} />
          {isQre && (
            <p className="m-0 mt-1 text-xs text-fraco">
              Furos (em laranja) a 69,9 mm: medida a conferir.
            </p>
          )}
        </>
      )}
      <Hint className="mt-2">
        0 = fundo, 255 = em cima da linha.
        {!hasData && " Toque em Começar: a leitura vem do comando s do robô."}
      </Hint>

      <div className="mt-4">
        <div className="relative h-4">
          <div className="absolute inset-x-0 top-[5px] h-1.5 rounded-[3px] bg-campo" />
          <div className="absolute inset-y-0 left-1/2 w-px bg-borda-forte" />
          <div
            className="absolute top-px -ml-[7px] h-3.5 w-3.5 rounded-full bg-c-erro shadow-[0_0_0_4px_var(--c-erro-anel)]"
            style={{ left: `${(50 + ratio * 50).toFixed(1)}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-fraco">
          <span>−{range}</span>
          <span>erro</span>
          <span>+{range}</span>
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-3 gap-2">
        <div className="bloco" data-ocid="sensores.erro.card">
          <div className="rot">Erro</div>
          <div className="mt-1.5 font-mono text-lg font-semibold">
            {signed(reading.error)}
          </div>
        </div>
        <FlagTile
          label="Linha"
          flag="L"
          value={reading.seen ? "vista" : "perdida"}
          lit={reading.seen}
          danger={!reading.seen}
          ocid="sensores.linha.card"
        />
        <FlagTile
          label="Faixa"
          flag="X"
          value={reading.cross ? "sim" : "não"}
          lit={reading.cross}
          ocid="sensores.faixa.card"
        />
        {robot.features.sideMarks && (
          <>
            <FlagTile
              label="Marca E"
              flag="E"
              value={reading.markLeft ? "sim" : "não"}
              lit={reading.markLeft}
              ocid="sensores.marca_e.card"
            />
            <FlagTile
              label="Marca D"
              flag="D"
              value={reading.markRight ? "sim" : "não"}
              lit={reading.markRight}
              ocid="sensores.marca_d.card"
            />
          </>
        )}
      </div>

      <button
        type="button"
        className={cn(
          "btn btn-largo mt-3.5 h-[46px] text-[15px] font-[650]",
          !live && "btn-primario",
        )}
        onClick={onToggle}
        data-ocid="sensores.vivo.toggle"
      >
        {live ? "Parar" : "Começar"}
      </button>
    </Card>
  );
}
