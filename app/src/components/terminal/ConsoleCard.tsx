import { useToast } from "@/components/shared/Toast";
import { Card, CardTitle } from "@/components/shared/primitives";
import { useConexao } from "@/hooks/useConexao";
import { cn } from "@/lib/utils";
import { type FormEvent, type KeyboardEvent, useRef, useState } from "react";

const ATALHOS = [
  { cmd: "?", rotulo: "Enviar ?: ajuda", ocid: "terminal.ajuda_button" },
  {
    cmd: "p",
    rotulo: "Enviar p: listar parâmetros",
    ocid: "terminal.listar_button",
  },
  {
    cmd: "res",
    rotulo: "Enviar res: resumo da partida",
    ocid: "terminal.resumo_button",
  },
  {
    cmd: "salvar",
    rotulo: "Enviar salvar: salvar no robô",
    ocid: "terminal.salvar_button",
  },
] as const;

/** Linhas mostradas (o resto continua na sessão). */
const MOSTRAR = 300;

/** Cartão "Terminal": tudo o que vai e vem do robô, e uma linha de comando. */
export function ConsoleCard({ desktop }: { desktop: boolean }) {
  const { sessao, retrato } = useConexao();
  const avisar = useToast();
  const [texto, setTexto] = useState("");
  const [enviados, setEnviados] = useState<string[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const linhas = retrato.terminal.slice(-MOSTRAR);

  function mandar(bruto: string) {
    const cmd = bruto.trim();
    if (!cmd) return;
    if (!sessao || !sessao.transporte) {
      avisar("Conecte ao robô primeiro.");
      return;
    }
    sessao.enviarLinha(cmd).catch((e: Error) => avisar(e.message));
    setEnviados((e) => [...e, cmd].slice(-50));
    setCursor(null);
    setTexto("");
    // coluna invertida: 0 é o fim, onde fica a linha mais nova
    requestAnimationFrame(() => caixa.current?.scrollTo({ top: 0 }));
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (texto.trim() === "" && sessao?.transporte) {
      // Enter vazio: a "qualquer tecla" que para s, r e ir digitados aqui
      void sessao.enviarLinha("");
      return;
    }
    mandar(texto);
  }

  function setas(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    if (enviados.length === 0) return;
    e.preventDefault();
    const atual = cursor ?? enviados.length;
    const novo =
      e.key === "ArrowUp"
        ? Math.max(0, atual - 1)
        : Math.min(enviados.length, atual + 1);
    setCursor(novo === enviados.length ? null : novo);
    setTexto(enviados[novo] ?? "");
  }

  return (
    <Card data-ocid="terminal.card">
      <div className="flex items-center justify-between gap-2.5">
        <CardTitle>Terminal</CardTitle>
        <span className="font-mono text-[11px] text-fraco">
          {desktop ? "115200" : "até 27 caracteres"}
        </span>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {ATALHOS.map((a) => (
          <button
            key={a.cmd}
            type="button"
            className="chip"
            aria-label={a.rotulo}
            data-ocid={a.ocid}
            onClick={() => mandar(a.cmd)}
          >
            {a.cmd}
          </button>
        ))}
      </div>
      <div
        ref={caixa}
        role="log"
        aria-label="Saída do terminal"
        className="saida-console mt-2.5 flex h-[390px] flex-col-reverse [scrollbar-width:none] [tab-size:4] md:h-[470px]"
        data-ocid="terminal.console.panel"
      >
        <div>
          {linhas.length === 0 && (
            <div className="text-fraco">
              O que o robô escrever aparece aqui.
            </div>
          )}
          {linhas.map((l) =>
            l.tipo === "eu" ? (
              <div key={l.id} className="eu mt-2.5 first:mt-0">
                › {l.texto}
              </div>
            ) : (
              <div
                key={l.id}
                className={cn(l.tipo === "info" && "text-fraco italic")}
              >
                {l.tipo === "info" ? `— ${l.texto}` : l.texto || " "}
              </div>
            ),
          )}
        </div>
      </div>
      <form className="mt-2.5 flex gap-2" onSubmit={enviar}>
        <label className="prompt">
          <span aria-hidden="true">›</span>
          <input
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setCursor(null);
            }}
            onKeyDown={setas}
            maxLength={27}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Comando"
            aria-label="Comando"
            data-ocid="terminal.input"
          />
        </label>
        <button
          type="submit"
          className="btn btn-primario px-4"
          data-ocid="terminal.submit_button"
        >
          Enviar
        </button>
      </form>
      <details className="dica mt-2 mb-0 text-[12.5px]">
        <summary>Ajuda do terminal</summary>
        As setas trazem os comandos anteriores. <code>s</code>, <code>r</code> e{" "}
        <code>ir</code> ficam em Sensores e Testes; digitados aqui, param com
        Enter vazio. A leitura ao vivo das abas não aparece aqui.
      </details>
    </Card>
  );
}
