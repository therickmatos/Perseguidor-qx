import { IconX } from "@/components/shared/Icons";
import { formatParam, parseNumber } from "@/lib/robots";
import { cn } from "@/lib/utils";
import type { ParamDef, ParamGroup, RobotProfile } from "@/types";
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Ajustes } from "./useAjustes";

/** Posição (0 a 1) do valor na faixa do parâmetro. */
function pos(def: ParamDef, value: number): number {
  if (def.max === def.min) return 0;
  return Math.min(1, Math.max(0, (value - def.min) / (def.max - def.min)));
}

/** Régua: a faixa do firmware, o valor atual e uma marca no valor gravado. */
function Regua({
  def,
  value,
  saved,
  ajustes,
}: {
  def: ParamDef;
  value: number;
  saved: number | undefined;
  ajustes: Ajustes;
}) {
  const mudou = saved !== undefined && saved !== value;
  return (
    <div
      className="aj-regua"
      style={{ "--p": pos(def, value) } as CSSProperties}
    >
      <div className="aj-regua-trilho">
        <input
          type="range"
          min={def.min}
          max={def.max}
          step={def.step}
          value={value}
          aria-label={`${def.name}, de ${formatParam(def, def.min)} a ${formatParam(def, def.max)}`}
          aria-valuetext={formatParam(def, value)}
          onChange={(e) => ajustes.setParam(def.name, Number(e.target.value))}
        />
        {mudou && (
          <span
            className="aj-regua-gravado"
            style={{ "--g": pos(def, saved) } as CSSProperties}
            title={`gravado ${formatParam(def, saved)}`}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="aj-regua-faixa" aria-hidden="true">
        <span>{formatParam(def, def.min)}</span>
        <span>{formatParam(def, def.max)}</span>
      </div>
    </div>
  );
}

/**
 * Segurar − ou + repete o passo: um no toque, outro depois de 400 ms e daí
 * cada vez mais rápido (de 8 a 25 por segundo). Para ao soltar, ao sair do
 * botão, quando a página rola (pointercancel) ou no limite da faixa.
 * Teclado (Enter/Espaço) continua dando um passo por clique.
 */
function useSegurar(acao: () => void, ativo: boolean) {
  const timer = useRef<number | undefined>(undefined);
  const vivo = useRef(ativo);
  const ultima = useRef(acao);
  vivo.current = ativo;
  ultima.current = acao;

  const parar = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  };
  useEffect(() => parar, []);

  return {
    onPointerDown(e: PointerEvent<HTMLButtonElement>) {
      if (e.button !== 0 || !vivo.current) return;
      parar();
      ultima.current();
      let espera = 120;
      const tique = () => {
        if (!vivo.current) return parar();
        ultima.current();
        espera = Math.max(40, espera * 0.88);
        timer.current = window.setTimeout(tique, espera);
      };
      timer.current = window.setTimeout(tique, 400);
      // soltar fora do botão também para
      window.addEventListener("pointerup", parar, { once: true });
      window.addEventListener("pointercancel", parar, { once: true });
    },
    onPointerLeave: parar,
    onClick(e: MouseEvent<HTMLButtonElement>) {
      // o clique de ponteiro já deu o passo no pointerdown
      if (e.detail === 0) ultima.current();
    },
    onContextMenu(e: MouseEvent<HTMLButtonElement>) {
      e.preventDefault();
    },
  };
}

/** − valor +, com o valor editável ao clicar (Enter grava, Esc desiste). */
function Valor({
  def,
  value,
  index,
  ajustes,
}: {
  def: ParamDef;
  value: number;
  index: number;
  ajustes: Ajustes;
}) {
  const [text, setText] = useState<string | null>(null);
  const mark = ajustes.marks[def.name];
  const menos = useSegurar(() => ajustes.step(def.name, -1), value > def.min);
  const mais = useSegurar(() => ajustes.step(def.name, 1), value < def.max);

  const commit = () => {
    if (text === null) return;
    const n = parseNumber(text);
    if (n !== null) ajustes.setParam(def.name, n);
    setText(null);
  };
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") commit();
    else if (e.key === "Escape") setText(null);
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      ajustes.step(def.name, e.key === "ArrowUp" ? 1 : -1);
      setText(null);
    }
  };

  return (
    <div className={cn("aj-valor", mark && `aj-valor-${mark}`)}>
      <button
        type="button"
        aria-label={`diminuir ${def.name}`}
        {...menos}
        disabled={value <= def.min}
        data-ocid={`ajustes.param.dec_button.${index}`}
      >
        −
      </button>
      {text === null ? (
        <button
          type="button"
          className="aj-valor-num"
          aria-label={`${def.name}: ${formatParam(def, value)}. Clique para digitar`}
          onClick={() => setText(formatParam(def, value))}
          data-ocid={`ajustes.param.value.${index}`}
        >
          {formatParam(def, value)}
        </button>
      ) : (
        <input
          // biome-ignore lint/a11y/noAutofocus: abre a pedido, no clique
          autoFocus
          className="aj-valor-num"
          inputMode="decimal"
          aria-label={`${def.name}, de ${formatParam(def, def.min)} a ${formatParam(def, def.max)}`}
          value={text}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={keys}
        />
      )}
      <button
        type="button"
        aria-label={`aumentar ${def.name}`}
        {...mais}
        disabled={value >= def.max}
        data-ocid={`ajustes.param.inc_button.${index}`}
      >
        +
      </button>
    </div>
  );
}

const MARK_TEXT = {
  mudou: "enviando",
  ok: "no robô",
  falhou: "recusado",
} as const;

function ParamRow({
  def,
  index,
  ajustes,
}: {
  def: ParamDef;
  index: number;
  ajustes: Ajustes;
}) {
  const value = ajustes.working[def.name] ?? def.min;
  const saved = ajustes.saved[def.name];
  const mark = ajustes.marks[def.name];
  const mudou = saved !== undefined && value !== saved;
  return (
    <li
      className={cn("aj-param", mudou && "aj-param-mudou")}
      data-ocid={`ajustes.param.item.${index}`}
    >
      <div className="aj-param-info">
        <div className="aj-param-nome">
          <span>{def.name}</span>
          {mark && (
            <span className={`aj-marca aj-marca-${mark}`}>
              {MARK_TEXT[mark]}
            </span>
          )}
          {mudou && (
            <button
              type="button"
              className="aj-gravado"
              onClick={() => ajustes.setParam(def.name, saved)}
              title="Voltar ao valor gravado"
            >
              gravado {formatParam(def, saved)}
              <IconX size={10} />
            </button>
          )}
        </div>
        <p className="aj-param-desc">{def.description}</p>
      </div>
      <Regua def={def} value={value} saved={saved} ajustes={ajustes} />
      <Valor def={def} value={value} index={index} ajustes={ajustes} />
    </li>
  );
}

interface Entry {
  group: ParamGroup;
  /** Posição (a partir de 1) do grupo e do primeiro parâmetro dele. */
  position: number;
  firstParam: number;
}

function matches(def: ParamDef, q: string): boolean {
  return (
    def.name.toLowerCase().includes(q) ||
    def.description.toLowerCase().includes(q)
  );
}

/** Todos os grupos abertos, em réguas, na ordem do firmware. */
export function ParamGroups({
  robot,
  ajustes,
}: {
  robot: RobotProfile;
  ajustes: Ajustes;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const entries: Entry[] = useMemo(() => {
    let count = 0;
    return robot.groups.map((group, i) => {
      const entry = { group, position: i + 1, firstParam: count + 1 };
      count += group.params.length;
      return entry;
    });
  }, [robot]);

  const total = entries.reduce((n, e) => n + e.group.params.length, 0);
  let shown = 0;

  const sections = entries.map(({ group, position, firstParam }) => {
    const rows = group.params
      .map((def, i) => ({ def, index: firstParam + i }))
      .filter(({ def }) => q === "" || matches(def, q));
    if (rows.length === 0) return null;
    shown += rows.length;
    const changed = group.params.filter((p) =>
      ajustes.pending.includes(p.name),
    ).length;
    const n = group.params.length;
    return (
      <section
        key={group.title}
        className="pn-grupo"
        aria-labelledby={`pn-grupo-${position}`}
        data-ocid={`ajustes.group.item.${position}`}
      >
        <header className="pn-grupo-topo">
          <span className="pn-grupo-num">
            {String(position).padStart(2, "0")}
          </span>
          <h2 id={`pn-grupo-${position}`}>{group.title}</h2>
          <span
            className="pn-grupo-conta"
            title={n === 1 ? "1 parâmetro" : `${n} parâmetros`}
          >
            {n}
          </span>
          <span className="flex-1" />
          {changed > 0 && (
            <span className="pn-grupo-mudou">
              {changed === 1 ? "1 não gravada" : `${changed} não gravadas`}
            </span>
          )}
        </header>
        <ul className="pn-painel aj-params">
          {rows.map(({ def, index }) => (
            <ParamRow key={def.name} def={def} index={index} ajustes={ajustes} />
          ))}
        </ul>
      </section>
    );
  });

  return (
    <div className="pn-pilha">
      <div className="aj-busca">
        <input
          type="search"
          placeholder="Buscar parâmetro (kp, vel, freio…)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Buscar parâmetro"
          data-ocid="ajustes.search_input"
        />
        <span className="aj-busca-conta">
          {q === "" ? `${total} parâmetros` : `${shown} de ${total}`}
        </span>
      </div>
      {sections}
      {q !== "" && shown === 0 && (
        <p className="pn-vazio">Nenhum parâmetro com “{query.trim()}”.</p>
      )}
    </div>
  );
}
