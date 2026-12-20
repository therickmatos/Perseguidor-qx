import { useToast } from "@/components/shared/Toast";
import { useConexao } from "@/hooks/useConexao";
import { clampParam, diffParams, stepParam } from "@/lib/robots";
import { valorParaEnviar } from "@/robo/protocolo";
import type { ParamMap, RobotProfile } from "@/types";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/** Ponto ao lado do nome: âmbar enviando, verde confirmado, vermelho recusado. */
export type ParamMark = "mudou" | "ok" | "falhou";

const DEBOUNCE_MS = 400;
const MARK_MS = 1500;

/**
 * Parâmetros de UM robô conectado. A tela mostra o valor na hora; depois de
 * 400 ms sem mexer, cada valor mudado vai ao robô como nome=valor e só vale
 * quando o robô devolve o eco (o eco atualiza a sessão). "Salvar no robô"
 * manda salvar; "Ler do robô" manda p.
 * Use dentro de um componente com key = id do robô.
 */
export function useAjustes(robot: RobotProfile) {
  const { sessao, retrato, local } = useConexao();
  const avisar = useToast();
  const base = retrato.params ?? {};
  const saved = retrato.gravados ?? base;

  // Valores mexidos na tela que o robô ainda não confirmou.
  const [draft, setDraft] = useState<ParamMap>({});
  const [marks, setMarks] = useState<Record<string, ParamMark>>({});
  const [saving, setSaving] = useState(false);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const sendTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const markTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const envio = useRef<Promise<void>>(Promise.resolve());

  const working = useMemo(() => ({ ...base, ...draft }), [base, draft]);
  const latest = useRef(working);
  latest.current = working;

  const mark = useCallback((name: string, m: ParamMark | null) => {
    clearTimeout(markTimers.current[name]);
    setMarks((x) => {
      const y = { ...x };
      if (m) y[name] = m;
      else delete y[name];
      return y;
    });
    if (m === "ok") {
      markTimers.current[name] = setTimeout(() => mark(name, null), MARK_MS);
    }
  }, []);

  /** Manda ao robô, um por um, tudo o que está no rascunho. */
  const flush = useCallback((): Promise<void> => {
    clearTimeout(sendTimer.current);
    sendTimer.current = undefined;
    const run = async () => {
      const pendentes = { ...draftRef.current };
      for (const [name, value] of Object.entries(pendentes)) {
        const def = robot.defs[name];
        if (!def || !sessao) continue;
        try {
          await sessao.definir(name, valorParaEnviar(value, def.decimals));
          mark(name, "ok");
        } catch (e) {
          mark(name, "falhou");
          avisar((e as Error).message);
        } finally {
          // sai do rascunho se ninguém mexeu de novo enquanto ia
          setDraft((d) => {
            if (d[name] !== value) return d;
            const { [name]: _, ...resto } = d;
            return resto;
          });
        }
      }
    };
    envio.current = envio.current.then(run, run);
    return envio.current;
  }, [robot, sessao, mark, avisar]);

  /** Aplica valores na tela e agenda o envio. */
  const apply = useCallback(
    (partial: ParamMap) => {
      setDraft((d) => {
        const n = { ...d, ...partial };
        draftRef.current = n;
        return n;
      });
      for (const name of Object.keys(partial)) mark(name, "mudou");
      clearTimeout(sendTimer.current);
      sendTimer.current = setTimeout(() => void flush(), DEBOUNCE_MS);
    },
    [flush, mark],
  );

  const setParam = useCallback(
    (name: string, value: number) => {
      const def = robot.defs[name];
      if (!def) return;
      apply({ [name]: clampParam(def, value) });
    },
    [robot, apply],
  );

  const step = useCallback(
    (name: string, dir: 1 | -1) => {
      const def = robot.defs[name];
      if (!def) return;
      setParam(name, stepParam(def, latest.current[name] ?? def.min, dir));
    },
    [robot, setParam],
  );

  /** "Salvar no robô": manda o que falta e grava (salvar). */
  const save = useCallback(async () => {
    if (!sessao) return avisar("Conecte ao robô primeiro.");
    setSaving(true);
    try {
      await flush();
      await sessao.salvar();
      avisar("Gravado no robô.");
    } catch (e) {
      avisar((e as Error).message);
    } finally {
      setSaving(false);
    }
  }, [sessao, flush, avisar]);

  /** "Ler do robô": descarta o rascunho e lê de novo (p). */
  const revert = useCallback(async () => {
    if (!sessao) return avisar("Conecte ao robô primeiro.");
    clearTimeout(sendTimer.current);
    setDraft({});
    setMarks({});
    try {
      await sessao.lerParametros();
      avisar("Lido do robô.");
    } catch (e) {
      avisar((e as Error).message);
    }
  }, [sessao, avisar]);

  /** "Valores de fábrica": manda padrao (não grava). */
  const factory = useCallback(async () => {
    if (!sessao) return avisar("Conecte ao robô primeiro.");
    clearTimeout(sendTimer.current);
    setDraft({});
    setMarks({});
    try {
      await sessao.padrao();
      avisar("Valores de fábrica no robô. Salvar grava.");
    } catch (e) {
      avisar((e as Error).message);
    }
  }, [sessao, avisar]);

  // Ao sair da tela, manda o que ainda estava esperando.
  useEffect(() => {
    const timers = markTimers;
    return () => {
      for (const t of Object.values(timers.current)) clearTimeout(t);
      if (sendTimer.current !== undefined) void flush();
    };
  }, [flush]);

  const pending = useMemo(() => diffParams(robot, working, saved), [robot, working, saved]);

  return {
    robo: retrato.robo,
    local,
    sessao,
    working,
    saved,
    pending,
    marks,
    saving,
    apply,
    setParam,
    step,
    save,
    revert,
    factory,
  };
}

export type Ajustes = ReturnType<typeof useAjustes>;
