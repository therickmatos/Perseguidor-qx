import { Card, CardTitle, Hint } from "@/components/shared/primitives";
import { useConexao } from "@/hooks/useConexao";
import { conectar, escolherAparelho } from "@/robo/gerente";
import type { Fase } from "@/robo/sessao";
import { recursosDoNavegador } from "@/robo/transporte";

const ANDAMENTO: Partial<Record<Fase, string>> = {
  escolhendo: "Escolha o aparelho na janela do navegador…",
  conectando: "Conectando…",
  senha: "Conferindo a senha do Bluetooth…",
  reiniciando: "Abrir a USB reinicia o robô: esperando ele voltar…",
  lendo: "Lendo o estado e os parâmetros do robô…",
};

/** Texto curto da linha de estado do topo. */
export function textoDoEstado(fase: Fase | null, transporte: string | null): string {
  switch (fase) {
    case "pronto":
      return `conectado · ${transporte ?? ""}`;
    case "mudo":
      return "conectado · sem resposta";
    case "escolhendo":
    case "conectando":
    case "senha":
    case "reiniciando":
    case "lendo":
      return "conectando…";
    case "erro":
      return "não conectou";
    default:
      return "desconectado";
  }
}

/**
 * Cartão no alto do miolo enquanto o robô não está pronto: explica o que
 * está acontecendo e deixa conectar (o navegador só abre a janela de
 * escolha num clique).
 */
export function ConexaoAviso() {
  const { robot, via, sessao, retrato } = useConexao();
  const fase = sessao ? retrato.fase : null;
  if (fase === "pronto") return null;

  const recursos = recursosDoNavegador();
  const semSuporte =
    (via === "usb" && !recursos.serial) || (via === "ble" && !recursos.bluetooth);
  const andamento = fase ? ANDAMENTO[fase] : undefined;

  const ligar = () => {
    conectar(robot, via, escolherAparelho(robot, via));
  };

  if (andamento) {
    return (
      <Card aria-busy="true" data-ocid="conexao.andamento">
        <Hint className="flex items-center gap-2">
          <span className="ponto ponto-meio" />
          {andamento}
        </Hint>
      </Card>
    );
  }

  if (fase === "mudo") {
    return (
      <Card role="alert" data-ocid="conexao.mudo">
        <CardTitle>O robô não respondeu</CardTitle>
        <Hint className="mt-1.5">{retrato.mensagem}</Hint>
        <button
          type="button"
          className="btn btn-primario mt-3 px-4"
          onClick={() => void sessao?.lerTudo()}
          data-ocid="conexao.tentar_button"
        >
          Perguntar de novo
        </button>
      </Card>
    );
  }

  const ligacao =
    via === "ble" ? "pelo Bluetooth LE" : via === "usb" ? "pela USB" : "ao robô simulado";
  return (
    <Card role={fase === "erro" ? "alert" : undefined} data-ocid="conexao.desconectado">
      <CardTitle>
        {fase === "erro" ? "Não conectou" : fase === "caiu" ? "Desconectado" : "Sem conexão"}
      </CardTitle>
      <Hint className="mt-1.5">
        {semSuporte
          ? via === "usb"
            ? "Este navegador não tem Web Serial. No computador, use o Chrome ou o Edge."
            : "Este navegador não tem Web Bluetooth. Use o Chrome ou o Edge."
          : (retrato.mensagem ??
            `Conecte ${ligacao} para ler e mudar os parâmetros do ${robot.shortName}.`)}
      </Hint>
      {!semSuporte && (
        <button
          type="button"
          className="btn btn-primario mt-3 px-4"
          onClick={ligar}
          data-ocid="conexao.conectar_button"
        >
          {fase === "erro" || fase === "caiu" ? "Conectar de novo" : "Conectar"}
        </button>
      )}
    </Card>
  );
}
