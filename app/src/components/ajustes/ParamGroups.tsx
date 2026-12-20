import { IconChevron } from "@/components/shared/Icons";
import { Card } from "@/components/shared/primitives";
import { formatParam } from "@/lib/robots";
import { cn } from "@/lib/utils";
import type { ParamDef, ParamGroup, RobotProfile } from "@/types";
import { useState } from "react";
import type { Ajustes } from "./useAjustes";

const OPEN_BY_DEFAULT = ["Controle (PD)", "Velocidade"];

const STEPPER_MARK = {
  mudou: "passo-mudou",
  ok: "passo-ok",
  falhou: "passo-falhou",
} as const;
const DOT_MARK = { mudou: "bg-alerta", ok: "bg-ok", falhou: "bg-perigo" } as const;

function ParamRow({
  def,
  index,
  ajustes,
}: { def: ParamDef; index: number; ajustes: Ajustes }) {
  const value = ajustes.working[def.name];
  const saved = ajustes.saved[def.name];
  const mark = ajustes.marks[def.name];
  return (
    <div className="param" data-ocid={`ajustes.param.item.${index}`}>
      <div className="min-w-0 flex-1">
        <div className="param-nome">
          <span>{def.name}</span>
          {mark && (
            <span
              className={cn("h-1.5 w-1.5 rounded-full", DOT_MARK[mark])}
              aria-hidden="true"
            />
          )}
          {saved !== undefined && value !== saved && (
            <span className="font-mono text-[11px] font-normal text-alerta-txt">
              gravado {formatParam(def, saved)}
            </span>
          )}
        </div>
        <div className="param-desc">{def.description}</div>
      </div>
      <div className={cn("passo", mark && STEPPER_MARK[mark])}>
        <button
          type="button"
          aria-label={`diminuir ${def.name}`}
          onClick={() => ajustes.step(def.name, -1)}
          data-ocid={`ajustes.param.dec_button.${index}`}
        >
          −
        </button>
        <span aria-live="polite" data-ocid={`ajustes.param.value.${index}`}>
          {formatParam(def, value)}
        </span>
        <button
          type="button"
          aria-label={`aumentar ${def.name}`}
          onClick={() => ajustes.step(def.name, 1)}
          data-ocid={`ajustes.param.inc_button.${index}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

interface ParamGroupsProps {
  robot: RobotProfile;
  ajustes: Ajustes;
  desktop: boolean;
}

interface Entry {
  group: ParamGroup;
  /** Posição (a partir de 1) do grupo e do primeiro parâmetro dele. */
  position: number;
  firstParam: number;
}

/** Um cartão sanfona por grupo, na ordem do robô. */
export function ParamGroups({ robot, ajustes, desktop }: ParamGroupsProps) {
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(OPEN_BY_DEFAULT.map((t) => [t, true])),
  );
  const toggle = (title: string) =>
    setOpen((o) => ({ ...o, [title]: !o[title] }));

  const changedText = (group: ParamGroup) => {
    const n = group.params.filter((p) =>
      ajustes.pending.includes(p.name),
    ).length;
    if (n === 0) return null;
    return n === 1 ? "1 não gravada" : `${n} não gravadas`;
  };

  let paramCount = 0;
  const entries: Entry[] = robot.groups.map((group, i) => {
    const entry = { group, position: i + 1, firstParam: paramCount + 1 };
    paramCount += group.params.length;
    return entry;
  });

  const card = ({ group, position, firstParam }: Entry) => {
    const isOpen = !!open[group.title];
    const changed = changedText(group);
    const n = group.params.length;
    return (
      <Card
        flush
        key={group.title}
        data-ocid={`ajustes.group.item.${position}`}
      >
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => toggle(group.title)}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-[18px] border-0 bg-transparent px-4 py-[15px] text-left text-texto"
          data-ocid={`ajustes.group.toggle.${position}`}
        >
          <span className="tit-secao flex-1">{group.title}</span>
          {changed && (
            <span className="text-xs font-semibold text-alerta-txt">
              {changed}
            </span>
          )}
          {!isOpen && (
            <span className="font-mono text-[11.5px] text-fraco">
              {n === 1 ? "1 parâmetro" : `${n} parâmetros`}
            </span>
          )}
          <IconChevron
            className={cn(
              "flex-none text-fraco transition-transform duration-200",
              isOpen && "rotate-180",
            )}
          />
        </button>
        {isOpen && (
          <div className="px-4 pb-1">
            {group.params.map((def, i) => (
              <ParamRow
                key={def.name}
                def={def}
                index={firstParam + i}
                ajustes={ajustes}
              />
            ))}
          </div>
        )}
      </Card>
    );
  };

  if (!desktop) return <>{entries.map(card)}</>;

  // No computador, grupos fechados vizinhos viram uma grade de botões.
  const blocks: ({ open: Entry } | { closed: Entry[] })[] = [];
  for (const entry of entries) {
    const last = blocks[blocks.length - 1];
    if (open[entry.group.title]) blocks.push({ open: entry });
    else if (last && "closed" in last) last.closed.push(entry);
    else blocks.push({ closed: [entry] });
  }

  return (
    <>
      {blocks.map((block) =>
        "open" in block ? (
          card(block.open)
        ) : (
          <div
            key={block.closed[0].group.title}
            className="grid gap-2"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            }}
          >
            {block.closed.map(({ group, position }) => {
              const changed = changedText(group);
              return (
                <button
                  key={group.title}
                  type="button"
                  aria-expanded={false}
                  onClick={() => toggle(group.title)}
                  className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-linha bg-cartao px-4 py-3.5 text-left text-texto transition-colors duration-150 hover:bg-campo"
                  data-ocid={`ajustes.group.toggle.${position}`}
                >
                  <span className="stretch-112 flex-1 text-[14.5px] font-[650]">
                    {group.title}
                  </span>
                  {changed && (
                    <span className="text-xs font-semibold text-alerta-txt">
                      {changed}
                    </span>
                  )}
                  <span className="font-mono text-[11.5px] text-fraco">
                    {group.params.length}
                  </span>
                  <IconChevron className="flex-none text-fraco" />
                </button>
              );
            })}
          </div>
        ),
      )}
    </>
  );
}
