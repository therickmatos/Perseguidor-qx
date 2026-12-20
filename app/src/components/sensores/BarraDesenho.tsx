const LABEL_CLASS = "font-mono text-[9.5px]";

function describe(nome: string, values: number[]): string {
  const lit = values.flatMap((v, i) => (v > 128 ? [`S${i}`] : []));
  if (lit.length === 0) return `Barra ${nome} vista de cima, sem a linha`;
  const list =
    lit.length === 1
      ? lit[0]
      : `${lit.slice(0, -1).join(", ")} e ${lit[lit.length - 1]}`;
  return `Barra ${nome} vista de cima, com ${list} sobre a linha`;
}

/** QRE-8D: sensores em linha, furos nas pontas (medidas do design). */
function Qre8d({ values }: { values: number[] }) {
  return (
    <svg
      viewBox="0 0 326 46"
      role="img"
      aria-label={describe("QRE-8D", values)}
      className="mt-2 block h-auto w-full"
    >
      <rect
        x="1"
        y="4"
        width="324"
        height="30"
        rx="6"
        className="fill-painel stroke-borda-forte"
        strokeWidth="1"
      />
      <circle
        cx="7"
        cy="10"
        r="2.8"
        className="fill-none stroke-alerta"
        strokeWidth="1.2"
      />
      <circle
        cx="319"
        cy="10"
        r="2.8"
        className="fill-none stroke-alerta"
        strokeWidth="1.2"
      />
      {values.map((v, i) => {
        const x = 8.75 + i * 41.5;
        const on = v > 128;
        const name = `S${i}`;
        return (
          <g key={name}>
            <rect
              x={x}
              y="15"
              width="18"
              height="12"
              rx="2"
              className={on ? "fill-barra-on" : "fill-barra-off"}
            />
            <text
              x={x + 9}
              y="45"
              textAnchor="middle"
              className={`${LABEL_CLASS} ${on ? "fill-texto" : "fill-fraco"}`}
            >
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// Barra V1 (12× QRE1113, arco de R 180 mm), em mm, y para a frente.
const V1_OUTLINE: [number, number][] = [
  [48.25, -6.5],
  [43, -6.5],
  [41, -4.5],
  [41, -1],
  [27.45, 1.34],
  [12.66, 2.15],
  [9.25, -1.26],
  [6.75, -1.26],
  [5.25, -2.76],
  [-5.25, -2.76],
  [-6.75, -1.26],
  [-9.25, -1.26],
  [-12.66, 2.15],
  [-27.45, 1.34],
  [-41, -1],
  [-41, -4.5],
  [-43, -6.5],
  [-48.25, -6.5],
  [-48.25, 3.38],
  [-28.7, 7.65],
  [-19.02, 8.6],
  [-10, 9.89],
  [-5, 9.72],
  [0, 9.67],
  [5, 9.72],
  [10, 9.89],
  [19.02, 8.6],
  [28.7, 7.65],
  [48.25, 3.38],
];
const V1_SENSORS: [number, number][] = [
  [-42.504, 1.91],
  [-34.885, 3.587],
  [-27.201, 4.933],
  [-19.466, 5.944],
  [-11.694, 6.62],
  [-3.9, 6.958],
  [3.901, 6.958],
  [11.694, 6.62],
  [19.466, 5.944],
  [27.201, 4.933],
  [34.885, 3.587],
  [42.504, 1.91],
];
const V1_HOLES: [number, number][] = [
  [-44.675, -3.685],
  [44.675, -3.685],
];
const K = 3.2;
const px = (x: number) => 163 + x * K;
const py = (y: number) => 37 - y * K;
const V1_PATH = `${V1_OUTLINE.map(
  ([x, y], i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(y).toFixed(1)}`,
).join(" ")}Z`;

function BarraV1({ values }: { values: number[] }) {
  return (
    <svg
      viewBox="0 0 326 74"
      role="img"
      aria-label={describe("V1", values)}
      className="mt-2 block h-auto w-full"
    >
      <path
        d={V1_PATH}
        className="fill-painel stroke-borda-forte"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {V1_HOLES.map(([x, y]) => (
        <circle
          key={x}
          cx={px(x)}
          cy={py(y)}
          r="3.3"
          className="fill-none stroke-alerta"
          strokeWidth="1.2"
        />
      ))}
      {V1_SENSORS.map(([x, y], i) => {
        const on = (values[i] ?? 0) > 128;
        const name = `S${i}`;
        return (
          <g key={name}>
            <circle
              cx={px(x)}
              cy={py(y)}
              r="6.5"
              className={on ? "fill-barra-on" : "fill-barra-off"}
            />
            <text
              x={px(x)}
              y="72"
              textAnchor="middle"
              className={`${LABEL_CLASS} ${on ? "fill-texto" : "fill-fraco"}`}
            >
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Vista de cima da barra, com os sensores sobre a linha destacados. */
export function BarraDesenho({ values }: { values: number[] }) {
  return values.length === 8 ? (
    <Qre8d values={values} />
  ) : (
    <BarraV1 values={values} />
  );
}
