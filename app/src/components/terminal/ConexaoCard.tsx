import { useToast } from "@/components/shared/Toast";
import { Card, CardTitle, Pill } from "@/components/shared/primitives";
import { useConexao } from "@/hooks/useConexao";
import { linkText } from "@/lib/robots";
import { guardarSenha } from "@/robo/armazem";
import type { Fase } from "@/robo/sessao";
import { useState } from "react";

/** Linha "senha" do Bluetooth LE (só o Perseguidor-qx). */
function SenhaRow() {
  const { robot, local } = useConexao();
  const avisar = useToast();
  const fabrica = robot.ble?.defaultPassword ?? "1234";
  const guardada = local.password ?? fabrica;
  const [senha, setSenha] = useState(guardada);

  function guardar() {
    const nova = senha.trim();
    if (nova === guardada) return;
    if (nova === "") {
      // vazia volta para a senha de fábrica
      guardarSenha(robot.id, null);
      setSenha(fabrica);
    } else {
      guardarSenha(robot.id, nova);
      setSenha(nova);
    }
    avisar("Senha guardada. Vale na próxima conexão.");
  }

  return (
    <div className="mt-3 flex items-center gap-3 border-t border-linha pt-3">
      <label htmlFor={`senha-${robot.id}`} className="min-w-0 flex-1">
        <span className="block font-mono text-sm font-semibold">senha</span>
        <span className="dica mt-[3px] block text-[12.5px]">
          A do <code>BLE_SENHA</code> no config.h. Fica guardada neste aparelho.
        </span>
      </label>
      <input
        id={`senha-${robot.id}`}
        type="password"
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
        onBlur={guardar}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        autoComplete="off"
        aria-label="senha"
        className="campo-input w-[104px] flex-none px-1 text-center text-base tracking-[0.25em] text-texto-2"
        data-ocid="conexao.senha.input"
      />
    </div>
  );
}

const PILULA: Partial<Record<Fase, string>> = {
  pronto: "console liberado",
  mudo: "sem resposta",
  erro: "não conectou",
  caiu: "desconectado",
};

/** Cartão "Conexão": ligação, aparelho, firmware e a senha do qx. */
export function ConexaoCard() {
  const { robot, via, simulated, sessao, retrato } = useConexao();
  const fase = sessao ? retrato.fase : null;
  const firmware = retrato.robo.firmware;
  const confere = firmware === robot.firmware;

  return (
    <Card data-ocid="conexao.card">
      <div className="flex items-center justify-between gap-2.5">
        <CardTitle>Conexão</CardTitle>
        <Pill
          variant={fase === "pronto" ? "ok" : "normal"}
          className="h-6 px-[9px] text-xs"
          data-ocid="conexao.estado"
        >
          {fase === "pronto" && simulated
            ? "simulado"
            : fase
              ? (PILULA[fase] ?? "conectando…")
              : "desconectado"}
        </Pill>
      </div>
      <dl className="mt-3 mb-0 grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-2 border-t border-linha pt-3 text-[13px]">
        <dt className="text-fraco">Ligação</dt>
        <dd className="m-0 font-semibold">{linkText(robot, via)}</dd>
        {retrato.aparelho && !simulated && (
          <>
            <dt className="text-fraco">{via === "ble" ? "Rádio" : "Porta"}</dt>
            <dd className="m-0 font-mono text-[12.5px]">{retrato.aparelho}</dd>
          </>
        )}
        <dt className="text-fraco">Firmware</dt>
        <dd className="m-0 font-mono text-[12.5px]">
          {firmware ? (
            <>
              {firmware} {retrato.robo.versao}{" "}
              {confere ? (
                <span className="text-ok-txt">✓ confere</span>
              ) : (
                <span className="text-perigo-txt">✗ não é o {robot.firmware}</span>
              )}
            </>
          ) : (
            <span className="text-fraco">ainda não respondeu</span>
          )}
        </dd>
      </dl>
      {retrato.mensagem && fase !== "pronto" && (
        <p className="dica mt-2.5 mb-0 text-[12.5px]">{retrato.mensagem}</p>
      )}
      {robot.features.blePassword && via === "ble" ? (
        <SenhaRow key={robot.id} />
      ) : (
        robot.restartsOnUsb &&
        via === "usb" && (
          <p className="dica mt-2.5 mb-0 text-[12.5px]">
            Pela USB (CH340), abrir a porta reinicia o {robot.shortName}; o app espera o texto do
            boot. Pelo HC-05 não reinicia.
          </p>
        )
      )}
    </Card>
  );
}
