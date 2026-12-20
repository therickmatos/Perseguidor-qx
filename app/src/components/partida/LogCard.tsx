import { Card, CardTitle } from "@/components/shared/primitives";
import { formatNumber } from "@/lib/robots";
import type { RegistroGuardado } from "@/robo/armazem";
import type { RobotProfile } from "@/types";

const PANELS = "M40 22H320V132H40ZM40 162H320V272H40Z";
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

const X0 = 40;
const X1 = 320;
const yErro = (v: number, range: number) => 77 - (Math.max(-range, Math.min(range, v)) / range) * 55;
const yPwm = (v: number) => 217 - (Math.max(-255, Math.min(255, v)) / 255) * 55;

/** As séries do CSV em coordenadas do gráfico. */
function desenhar(reg: RegistroGuardado, range: number): Caminhos | null {
  const col = (nome: string) => reg.colunas.indexOf(nome);
  const [iMs, iErro, iEsq, iDir, iVista] = ["ms", "erro", "esq", "dir", "vista"].map(col);
  const iMarca = col("faixa") >= 0 ? col("faixa") : col("cruz");
  const rows = reg.linhas;
  if (rows.length < 2 || [iMs, iErro, iEsq, iDir].some((i) => i < 0)) return null;
  const t0 = rows[0][iMs];
  const t1 = rows[rows.length - 1][iMs];
  const x = (ms: number) => X0 + ((ms - t0) / (t1 - t0 || 1)) * (X1 - X0);
  const linha = (y: (r: number[]) => number) =>
    rows.map((r, i) => `${i ? "L" : "M"}${x(r[iMs]).toFixed(1)} ${y(r).toFixed(1)}`).join("");
  const passo = (X1 - X0) / (rows.length - 1);
  let sem = "";
  let marca = "";
  rows.forEach((r, i) => {
    const xa = x(r[iMs]);
    if (iVista >= 0 && r[iVista] === 0) {
      const a = (xa - passo / 2).toFixed(1);
      const b = (xa + passo / 2).toFixed(1);
      sem += `M${a} 22H${b}V132H${a}ZM${a} 162H${b}V272H${a}Z`;
    }
    if (iMarca >= 0 && r[iMarca] === 1 && (i === 0 || rows[i - 1][iMarca] !== 1)) {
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

/** Cartão "Últimos 2,4 s": erro e PWM das rodas no fim da partida. */
export function LogCard({ robot, registro }: LogCardProps) {
  const range = robot.errorRange;
  const c = registro ? desenhar(registro, range) : null;
  const loaded = c !== null;
  const dur = c ? formatNumber(c.segundos, 1) : "2,4";
  const mark = robot.features.sideMarks ? "cruzamento" : "faixa";
  const yLabels: [number, string][] = [
    [30, String(range)],
    [80, "0"],
    [132, `−${range}`],
    [170, "255"],
    [220, "0"],
    [272, "−255"],
  ];

  return (
    <Card data-ocid="partida.log.card">
      <div className="flex items-center justify-between gap-2.5">
        <CardTitle>Últimos {dur} s</CardTitle>
        {registro && (
          <span className="font-mono text-[11.5px] text-fraco">
            {registro.linhas.length} linhas · {new Date(registro.quando).toLocaleTimeString("pt-BR")}
          </span>
        )}
      </div>
      <svg
        viewBox="0 0 326 292"
        role="img"
        aria-label={`Erro e PWM das rodas nos últimos ${dur} s da ${robot.words.run}`}
        className="mt-3 block h-auto w-full"
        data-ocid="partida.log.chart"
      >
        <path d={PANELS} className="fill-painel" />
        {c && <path d={c.sem} className="fill-c-sem" />}
        <path d={PANELS} className="fill-none stroke-borda stroke-1" />
        {c && (
          <>
            <path
              d="M40 77.0H320M40 217.0H320"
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
        <text x="40" y="13" className={`${AXIS} tracking-[0.08em]`}>
          ERRO
        </text>
        <text x="40" y="153" className={`${AXIS} tracking-[0.08em]`}>
          PWM DAS RODAS
        </text>
        {yLabels.map(([y, label]) => (
          <text key={y} x="35" y={y} textAnchor="end" className={AXIS}>
            {label}
          </text>
        ))}
        <text x="40" y="289" className={AXIS}>
          −{dur} s
        </text>
        <text x="320" y="289" textAnchor="end" className={AXIS}>
          fim
        </text>
        {!loaded && (
          <g
            textAnchor="middle"
            className="fill-fraco text-[12px]"
            data-ocid="partida.log.empty_state"
          >
            <text x="180" y="74">
              Toque em “Ler registro”
            </text>
            <text x="180" y="91">
              depois de uma {robot.words.run}.
            </text>
          </g>
        )}
      </svg>
      <div className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-fraco">
        <span className="flex items-center gap-1.5">
          <i className="block h-[3px] w-3.5 rounded-sm bg-c-erro" />
          erro
        </span>
        <span className="flex items-center gap-1.5">
          <i className="block h-[3px] w-3.5 rounded-sm bg-c-esq" />
          roda esq.
        </span>
        <span className="flex items-center gap-1.5">
          <i className="block h-[3px] w-3.5 rounded-sm bg-c-dir" />
          roda dir.
        </span>
        <span className="flex items-center gap-1.5">
          <i className="block size-2.5 rounded-sm bg-c-sem" />
          sem linha
        </span>
        <span className="flex items-center gap-1.5">
          <i className="block h-2.5 w-[3px] rounded-[1px] bg-perigo" />
          {mark}
        </span>
      </div>
      <button
        type="button"
        className="btn btn-largo mt-3.5"
        disabled={!registro}
        title={registro ? undefined : `Leia o registro de uma ${robot.words.run} primeiro.`}
        onClick={() => registro && baixarCsv(robot, registro)}
        data-ocid="partida.log.download_button"
      >
        Baixar CSV
      </button>
    </Card>
  );
}
