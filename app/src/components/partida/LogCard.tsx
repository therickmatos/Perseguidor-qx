import { formatNumber } from "@/lib/robots";
import type { RegistroGuardado } from "@/robo/armazem";
import type { RobotProfile } from "@/types";
import { useLayoutEffect, useRef, useState } from "react";

const AXIS = "fill-fraco font-mono text-[9.5px]";
const SERIES = "fill-none stroke-[1.6]";

interface LogCardProps {
  robot: RobotProfile;
  /** Último registro lido do robô (comando log). */
  registro: RegistroGuardado | null;
}

interface Caminhos {
  erro: string;
  esq: string;
  dir: string;
  sem: string;
  marca: string;
  segundos: number;
}

/** Margem da esquerda (rótulos do eixo) e altura fixa do desenho. */
const X0 = 40;
const ALTURA = 292;
const yErro = (v: number, range: number) =>
  77 - (Math.max(-range, Math.min(range, v)) / range) * 55;
const yPwm = (v: number) => 217 - (Math.max(-255, Math.min(255, v)) / 255) * 55;
const paineis = (x1: number) =>
  `M${X0} 22H${x1}V132H${X0}ZM${X0} 162H${x1}V272H${X0}Z`;

/** As séries do CSV em coordenadas do gráfico, até x1. */
function desenhar(
  reg: RegistroGuardado,
  range: number,
  x1: number,
): Caminhos | null {
  const col = (nome: string) => reg.colunas.indexOf(nome);
  const [iMs, iErro, iEsq, iDir, iVista] = [
    "ms",
    "erro",
    "esq",
    "dir",
    "vista",
  ].map(col);
  const iMarca = col("faixa") >= 0 ? col("faixa") : col("cruz");
  const rows = reg.linhas;
  if (rows.length < 2 || [iMs, iErro, iEsq, iDir].some((i) => i < 0))
    return null;
  const t0 = rows[0][iMs];
  const t1 = rows[rows.length - 1][iMs];
  const x = (ms: number) => X0 + ((ms - t0) / (t1 - t0 || 1)) * (x1 - X0);
  const linha = (y: (r: number[]) => number) =>
    rows
      .map(
        (r, i) => `${i ? "L" : "M"}${x(r[iMs]).toFixed(1)} ${y(r).toFixed(1)}`,
      )
      .join("");
  const passo = (x1 - X0) / (rows.length - 1);
  let sem = "";
  let marca = "";
  rows.forEach((r, i) => {
    const xa = x(r[iMs]);
    if (iVista >= 0 && r[iVista] === 0) {
      const a = (xa - passo / 2).toFixed(1);
      const b = (xa + passo / 2).toFixed(1);
      sem += `M${a} 22H${b}V132H${a}ZM${a} 162H${b}V272H${a}Z`;
    }
    if (
      iMarca >= 0 &&
      r[iMarca] === 1 &&
      (i === 0 || rows[i - 1][iMarca] !== 1)
    ) {
      marca += `M${xa.toFixed(1)} 23V31`;
    }
  });
  return {
    erro: linha((r) => yErro(r[iErro], range)),
    esq: linha((r) => yPwm(r[iEsq])),
    dir: linha((r) => yPwm(r[iDir])),
    sem,
    marca,
    segundos: (t1 - t0) / 1000,
  };
}

function baixarCsv(robot: RobotProfile, reg: RegistroGuardado) {
  const blob = new Blob([reg.csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const d = new Date(reg.quando);
  const p = (n: number) => String(n).padStart(2, "0");
  a.href = url;
  a.download = `${robot.id}-log-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Largura do elemento em px (o gráfico é desenhado 1:1, texto sem escala). */
function useLargura(padrao: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(padrao);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => setLargura(Math.max(260, Math.round(el.clientWidth)));
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, largura] as const;
}

/** "Últimos 2,4 s": erro e PWM das rodas no fim da partida. */
export function LogCard({ robot, registro }: LogCardProps) {
  const [caixa, largura] = useLargura(326);
  const x1 = largura - 6;
  const range = robot.errorRange;
  const c = registro ? desenhar(registro, range, x1) : null;
  const dur = c ? formatNumber(c.segundos, 1) : "2,4";
  const mark = robot.features.sideMarks ? "cruzamento" : "faixa";
  const meio = (X0 + x1) / 2;
  const yLabels: [number, string][] = [
    [30, String(range)],
    [80, "0"],
    [132, `−${range}`],
    [170, "255"],
    [220, "0"],
    [272, "−255"],
  ];

  return (
    <section aria-labelledby="pt-registro" data-ocid="partida.log.card">
      <div className="pn-grupo-topo">
        <span className="pn-grupo-num">02</span>
        <h2 id="pt-registro">Últimos {dur} s</h2>
        {registro && (
          <span className="pn-grupo-conta">
            {registro.linhas.length} linhas ·{" "}
            {new Date(registro.quando).toLocaleTimeString("pt-BR")}
          </span>
        )}
      </div>
      <div className="pn-painel">
        <div className="pt-grafico" ref={caixa}>
          <svg
            viewBox={`0 0 ${largura} ${ALTURA}`}
            role="img"
            aria-label={`Erro e PWM das rodas nos últimos ${dur} s da ${robot.words.run}`}
            data-ocid="partida.log.chart"
          >
            <path d={paineis(x1)} className="fill-console" />
            {c && <path d={c.sem} className="fill-c-sem" />}
            <path d={paineis(x1)} className="fill-none stroke-linha stroke-1" />
            {c && (
              <>
                <path
                  d={`M${X0} 77H${x1}M${X0} 217H${x1}`}
                  strokeDasharray="3 3"
                  className="fill-none stroke-borda-forte stroke-1"
                />
                <path
                  d={c.marca}
                  strokeLinecap="round"
                  className="fill-none stroke-perigo stroke-2"
                />
                <path
                  d={c.erro}
                  strokeLinejoin="round"
                  className={`${SERIES} stroke-c-erro`}
                />
                <path
                  d={c.esq}
                  strokeLinejoin="round"
                  className={`${SERIES} stroke-c-esq`}
                />
                <path
                  d={c.dir}
                  strokeLinejoin="round"
                  className={`${SERIES} stroke-c-dir`}
                />
              </>
            )}
            <text x={X0} y="13" className={`${AXIS} tracking-[0.08em]`}>
              ERRO
            </text>
            <text x={X0} y="153" className={`${AXIS} tracking-[0.08em]`}>
              PWM DAS RODAS
            </text>
            {yLabels.map(([y, label]) => (
              <text key={y} x={X0 - 5} y={y} textAnchor="end" className={AXIS}>
                {label}
              </text>
            ))}
            <text x={X0} y="289" className={AXIS}>
              −{dur} s
            </text>
            <text x={x1} y="289" textAnchor="end" className={AXIS}>
              fim
            </text>
            {!c && (
              <g
                textAnchor="middle"
                className="fill-fraco text-[12px]"
                data-ocid="partida.log.empty_state"
              >
                <text x={meio} y="74">
                  Toque em “Ler registro”
                </text>
                <text x={meio} y="91">
                  depois de uma {robot.words.run}.
                </text>
              </g>
            )}
          </svg>
        </div>
        <div className="pt-legenda">
          <span>
            <i className="bg-c-erro" />
            erro
          </span>
          <span>
            <i className="bg-c-esq" />
            roda esq.
          </span>
          <span>
            <i className="bg-c-dir" />
            roda dir.
          </span>
          <span>
            <i className="!h-2.5 !w-2.5 bg-c-sem" />
            sem linha
          </span>
          <span>
            <i className="!h-2.5 !w-[3px] bg-perigo" />
            {mark}
          </span>
        </div>
        <div className="pn-rodape">
          <span>Erro e PWM das rodas no fim da {robot.words.run}.</span>
          <button
            type="button"
            className="pn-btn"
            disabled={!registro}
            title={
              registro
                ? undefined
                : `Leia o registro de uma ${robot.words.run} primeiro.`
            }
            onClick={() => registro && baixarCsv(robot, registro)}
            data-ocid="partida.log.download_button"
          >
            Baixar CSV
          </button>
        </div>
      </div>
    </section>
  );
}
