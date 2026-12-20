/**
 * Uma conexão com um robô: fila de comandos, leitura das respostas e o
 * estado que o app conhece do robô (parâmetros, nível, calibração...).
 *
 * Regras do console (iguais nos três firmwares):
 *  - um comando por linha, até 27 caracteres, terminado em \n;
 *  - só atende com o robô parado (durante a partida não lê nem escreve);
 *  - s, r, ir (e edf no qx) ficam escrevendo até chegar qualquer tecla;
 *  - nenhuma resposta tem marca de fim: cada comando sabe qual é a última
 *    linha dele, e o resto termina por silêncio.
 */

import type { ParamMap, RobotProfile, Via } from "@/types";
import {
  ESTADO_VAZIO,
  type EstadoRobo,
  type LinhaCalibracao,
  RE_CABECALHO_CALIBRACAO,
  RE_FORA_DA_FAIXA,
  RE_INICIO_RESUMO,
  type ResumoLido,
  fimDoResumo,
  interpretarLinha,
  lerLinhaCalibracao,
  lerPares,
  lerResumo,
} from "./protocolo";
import { ErroDeConexao, type Transporte, TransporteSerial } from "./transporte";

export type Fase =
  /** Esperando a pessoa escolher a porta ou o robô na janela do navegador. */
  | "escolhendo"
  | "conectando"
  | "senha"
  /** ATmega reiniciando por ter aberto a USB. */
  | "reiniciando"
  | "lendo"
  | "pronto"
  /** Conectado, mas o robô não respondeu ao "?". */
  | "mudo"
  | "caiu"
  | "erro";

export interface LinhaTerminal {
  id: number;
  tipo: "eu" | "robo" | "info";
  texto: string;
}

export interface Retrato {
  fase: Fase;
  /** Explicação da fase (erro, queda, robô mudo). */
  mensagem: string | null;
  transporte: string | null;
  aparelho: string | null;
  robo: EstadoRobo;
  /** Valores de trabalho como o robô respondeu (null antes do primeiro p). */
  params: ParamMap | null;
  /** Valores tidos como gravados: os do primeiro p e os do último salvar. */
  gravados: ParamMap | null;
  /** Última tabela de calibração que o robô escreveu. */
  calibracao: { linhas: LinhaCalibracao[]; quando: number; aceita: boolean | null } | null;
  terminal: LinhaTerminal[];
  /** Comando em andamento (para a tela mostrar). */
  ocupado: string | null;
}

export interface OpcoesComando {
  /** Última linha da resposta. */
  fim?: (linha: string, todas: string[]) => boolean;
  /** ms sem chegar nada, depois da primeira linha, para dar a resposta por terminada. */
  silencio?: number;
  /** ms no máximo. */
  max?: number;
  aoLinha?: (linha: string) => void;
  /** Não repete as linhas no Terminal (leitura ao vivo). */
  calado?: boolean;
  /** Texto que o Terminal mostra no lugar do comando (senha). */
  mostrar?: string;
}

export interface Fluxo {
  parar: () => void;
  /** Termina quando o robô volta ao console. */
  fim: Promise<string[]>;
}

const MAX_TERMINAL = 500;

/** O robô some: depois disso a fila não espera mais por ele. */
class Caiu extends Error {}

export class Sessao {
  readonly robot: RobotProfile;
  readonly via: Via;
  private t: Transporte | null = null;
  private resto = "";
  private ouvintes = new Set<(l: string | null) => void>();
  private vez: Promise<unknown> = Promise.resolve();
  private fechada = false;
  private proximoId = 1;
  private assinantes = new Set<() => void>();
  private retrato: Retrato;
  private capturaCal: LinhaCalibracao[] | null = null;
  private capturaResumo: string[] | null = null;
  private caladoAtivo = 0;
  /** Chamado com cada resumo de partida que o robô escreve. */
  aoResumo: ((r: ResumoLido) => void) | null = null;

  constructor(robot: RobotProfile, via: Via) {
    this.robot = robot;
    this.via = via;
    this.retrato = {
      fase: "escolhendo",
      mensagem: null,
      transporte: null,
      aparelho: null,
      robo: ESTADO_VAZIO,
      params: null,
      gravados: null,
      calibracao: null,
      terminal: [],
      ocupado: null,
    };
  }

  // ------------------------------------------------------------ React

  assinar = (f: () => void) => {
    this.assinantes.add(f);
    return () => this.assinantes.delete(f);
  };

  ler = () => this.retrato;

  private mudar(parcial: Partial<Retrato>) {
    this.retrato = { ...this.retrato, ...parcial };
    for (const f of this.assinantes) f();
  }

  /** O transporte aberto (o simulado expõe os botões do robô). */
  get transporte(): Transporte | null {
    return this.t;
  }

  get conectado() {
    const f = this.retrato.fase;
    return f === "pronto" || f === "mudo" || f === "lendo";
  }

  // ------------------------------------------------------------ conexão

  /**
   * Conecta. `escolha` é a promessa do transporte, criada no clique da
   * pessoa (TransporteSerial.escolher, TransporteBle.escolher...).
   */
  async conectar(escolha: Promise<Transporte>, senha?: string): Promise<void> {
    this.mudar({ fase: "escolhendo", mensagem: null });
    let t: Transporte;
    try {
      t = await escolha;
    } catch (e) {
      this.falhar(e);
      return;
    }
    if (this.fechada) {
      void t.fechar();
      return;
    }
    this.t = t;
    this.mudar({ fase: "conectando", transporte: t.tipo });
    try {
      await t.abrir(
        (texto) => this.chegou(texto),
        (motivo) => this.caiu(motivo),
      );
    } catch (e) {
      this.falhar(e);
      return;
    }
    this.mudar({ aparelho: t.nome });
    this.info(`conectado: ${t.tipo}${t.nome ? ` (${t.nome})` : ""}`);

    try {
      if (this.via === "ble" && this.robot.ble) {
        this.mudar({ fase: "senha" });
        const r = await this.comandoLivre(`senha=${senha ?? this.robot.ble.defaultPassword}`, {
          fim: (l) => /console liberado|mande senha/.test(l),
          max: 4000,
          mostrar: "senha=••••",
        });
        if (!r.some((l) => /console liberado/.test(l))) {
          await this.fecharTransporte();
          this.mudar({
            fase: "erro",
            mensagem: r.length
              ? "O robô recusou a senha. Confira a senha no cartão Conexão (é a BLE_SENHA do config.h)."
              : "O robô não respondeu à senha.",
          });
          return;
        }
      }
      if (t instanceof TransporteSerial && !t.reiniciaAoAbrir) {
        // ESP32-C3: a porta não reinicia o robô e pode chegar saída antiga
        // (buffer de 4 KB). Um \n limpa a linha (e para um s/r esquecido);
        // depois espera 300 ms sem chegar nada.
        await this.escrever("\n");
        await this.aguardarSilencio(300, 1500);
      }
      if (t instanceof TransporteSerial && t.reiniciaAoAbrir) {
        this.mudar({ fase: "reiniciando" });
        // abrir a USB do CH340 reinicia o ATmega: espera o texto do boot
        await this.comandoLivre(null, {
          fim: (l) => /^botao 1 = calibrar|^pronto:|^MODO TESTE/.test(l),
          silencio: 800,
          max: 5000,
        });
      }
      await this.lerTudo();
    } catch (e) {
      if (!(e instanceof Caiu)) this.falhar(e);
    }
  }

  /** "?" e "p": estado e parâmetros. */
  async lerTudo() {
    this.mudar({ fase: "lendo", mensagem: null });
    const estado = await this.comando("?", { fim: (l) => /^comandos:/.test(l), max: 4000 });
    if (estado.length === 0) {
      this.mudar({
        fase: "mudo",
        mensagem:
          "O robô não respondeu. O console só atende com o robô parado (não durante a partida). Confira também se a porta é a do robô.",
      });
      return;
    }
    await this.lerParametros();
    this.mudar({ fase: "pronto" });
  }

  /** Só o "?" (nível, calibração, arena, bateria). */
  async lerEstado() {
    await this.comando("?", { fim: (l) => /^comandos:/.test(l), max: 4000 });
  }

  async fechar() {
    this.fechada = true;
    await this.fecharTransporte();
    this.mudar({ fase: "caiu", mensagem: "Desconectado." });
  }

  private async fecharTransporte() {
    const t = this.t;
    this.t = null;
    for (const f of [...this.ouvintes]) f(null);
    if (t) await t.fechar();
  }

  private caiu(motivo: string) {
    if (this.fechada) return;
    this.t = null;
    for (const f of [...this.ouvintes]) f(null);
    this.info(`desconectado: ${motivo}`);
    this.mudar({ fase: "caiu", mensagem: motivo, ocupado: null });
  }

  private falhar(e: unknown) {
    const cancelado = e instanceof ErroDeConexao && e.cancelado;
    const msg = e instanceof Error ? e.message : String(e);
    if (!cancelado) this.info(`erro: ${msg}`);
    void this.fecharTransporte();
    this.mudar({ fase: "erro", mensagem: msg });
  }

  // ------------------------------------------------------------ chegada

  private chegou(texto: string) {
    this.resto += texto;
    let i = this.resto.indexOf("\n");
    if (i < 0) return;
    const novas: LinhaTerminal[] = [];
    while (i >= 0) {
      const linha = this.resto.slice(0, i).replace(/\r$/, "");
      this.resto = this.resto.slice(i + 1);
      this.interpretar(linha);
      if (!this.caladoAtivo) novas.push({ id: this.proximoId++, tipo: "robo", texto: linha });
      for (const f of [...this.ouvintes]) f(linha);
      i = this.resto.indexOf("\n");
    }
    if (novas.length) this.acrescentar(novas);
  }

  /** Tudo o que o robô escreve passa aqui, pedido ou não. */
  private interpretar(linha: string) {
    const parcial: Partial<Retrato> = {};
    const robo = interpretarLinha(this.retrato.robo, linha);
    if (robo) parcial.robo = robo;

    // parâmetros: "p", "padrao" e o eco de nome=valor
    const pares = lerPares(linha);
    const nomes = Object.keys(pares).filter((n) => this.robot.table.includes(n));
    if (nomes.length > 0) {
      const params = { ...(this.retrato.params ?? {}) };
      for (const n of nomes) params[n] = pares[n];
      parcial.params = params;
    }
    if (/^parametros gravados/.test(linha) && this.retrato.params) {
      parcial.gravados = { ...this.retrato.params };
    }

    // tabela da calibração (botão 1 do robô)
    if (RE_CABECALHO_CALIBRACAO.test(linha)) {
      this.capturaCal = [];
    } else if (this.capturaCal) {
      const c = lerLinhaCalibracao(linha);
      if (c) this.capturaCal.push(c);
      else {
        if (this.capturaCal.length) {
          parcial.calibracao = { linhas: this.capturaCal, quando: Date.now(), aceita: null };
        }
        this.capturaCal = null;
      }
    }

    const cal = parcial.calibracao ?? this.retrato.calibracao;
    if (cal && /^calibracao aceita/.test(linha)) parcial.calibracao = { ...cal, aceita: true };
    if (cal && /^REJEITADA/.test(linha)) parcial.calibracao = { ...cal, aceita: false };

    // resumo de partida ("res" ou o robô ao terminar)
    if (RE_INICIO_RESUMO.test(linha)) this.capturaResumo = [];
    if (this.capturaResumo) {
      this.capturaResumo.push(linha);
      if (fimDoResumo(this.robot.features.battery)(linha) || this.capturaResumo.length > 8) {
        const r = lerResumo(this.capturaResumo);
        this.capturaResumo = null;
        if (r) this.aoResumo?.(r);
      }
    }

    if (Object.keys(parcial).length) this.mudar(parcial);
  }

  private acrescentar(linhas: LinhaTerminal[]) {
    const t = [...this.retrato.terminal, ...linhas];
    this.mudar({ terminal: t.length > MAX_TERMINAL ? t.slice(-MAX_TERMINAL) : t });
  }

  private info(texto: string) {
    this.acrescentar([{ id: this.proximoId++, tipo: "info", texto }]);
  }

  // ------------------------------------------------------------ envio

  private async escrever(texto: string) {
    if (!this.t) throw new Caiu("desconectado");
    await this.t.escrever(texto);
  }

  /**
   * Manda uma linha (ou nada, com cmd null) e junta a resposta até `fim`,
   * até `silencio` ms sem chegar nada (depois da primeira linha), até `max`
   * ou até encerrar(). Fora da fila: use comando() ou fluxo().
   */
  private escutar(cmd: string | null, op: OpcoesComando = {}) {
    const { fim = null, silencio = 450, max = 6000, aoLinha = null, calado = false, mostrar } = op;
    let encerrar: () => void = () => {};
    const linhas = new Promise<string[]>((resolve, reject) => {
      const lidas: string[] = [];
      let tSil: ReturnType<typeof setTimeout> | undefined;
      const tMax = setTimeout(() => acabar(), max);
      if (calado) this.caladoAtivo++;
      const acabar = (erro?: Error) => {
        clearTimeout(tSil);
        clearTimeout(tMax);
        if (!this.ouvintes.delete(ouvir)) return;
        if (calado) this.caladoAtivo--;
        if (erro) reject(erro);
        else resolve(lidas);
      };
      const ouvir = (l: string | null) => {
        if (l === null) return acabar(new Caiu("desconectado"));
        lidas.push(l);
        aoLinha?.(l);
        if (fim?.(l, lidas)) return acabar();
        clearTimeout(tSil);
        if (silencio) tSil = setTimeout(() => acabar(), silencio);
      };
      encerrar = () => acabar();
      this.ouvintes.add(ouvir);
      if (cmd !== null) {
        this.acrescentar([{ id: this.proximoId++, tipo: "eu", texto: mostrar ?? cmd }]);
        this.escrever(`${cmd}\n`).catch((e) => acabar(e));
      }
    });
    return { linhas, encerrar };
  }

  /** Espera `ms` sem chegar linha nenhuma (no máximo `max`). */
  private aguardarSilencio(ms: number, max: number) {
    return new Promise<void>((resolve) => {
      let tSil = setTimeout(acabar, ms);
      const tMax = setTimeout(acabar, max);
      const ouvir = () => {
        clearTimeout(tSil);
        tSil = setTimeout(acabar, ms);
      };
      function acabar() {
        clearTimeout(tSil);
        clearTimeout(tMax);
        ouvintes.delete(ouvir);
        resolve();
      }
      const ouvintes = this.ouvintes;
      ouvintes.add(ouvir);
    });
  }

  private comandoLivre(cmd: string | null, op: OpcoesComando = {}) {
    return this.escutar(cmd, op).linhas;
  }

  /** Na fila: um comando só começa quando o anterior terminou. */
  comando(cmd: string, op?: OpcoesComando): Promise<string[]> {
    if (!this.t) return Promise.reject(new Error("Conecte ao robô primeiro."));
    const p = this.vez.then(async () => {
      this.mudar({ ocupado: cmd });
      try {
        return await this.comandoLivre(cmd, op);
      } finally {
        this.mudar({ ocupado: null });
      }
    });
    this.vez = p.catch(() => {});
    return p;
  }

  /**
   * Comandos que só param com uma tecla (s, r, ir, edf). parar() manda \n;
   * com `insistir`, repete até `fim` (a EDF descarta a entrada no 1º segundo).
   */
  fluxo(
    cmd: string,
    aoLinha: (l: string) => void,
    op: OpcoesComando & { insistir?: boolean } = {},
  ): Fluxo {
    if (!this.t) {
      return { parar: () => {}, fim: Promise.reject(new Error("Conecte ao robô primeiro.")) };
    }
    let pedirParada: () => void = () => {};
    const parada = new Promise<void>((r) => {
      pedirParada = r;
    });
    const p = this.vez.then(async () => {
      this.mudar({ ocupado: cmd });
      const e = this.escutar(cmd, {
        fim: op.fim,
        silencio: 0,
        max: op.max ?? 10 * 60_000,
        aoLinha,
        calado: op.calado,
      });
      let terminou = false;
      const fimDoRobo = e.linhas.then(
        () => {
          terminou = true;
        },
        () => {
          terminou = true;
        },
      );
      try {
        await Promise.race([fimDoRobo, parada]);
        if (!terminou && this.t) {
          if (op.insistir) {
            for (let k = 0; k < 12 && !terminou && this.t; k++) {
              await this.escrever("\n");
              await Promise.race([fimDoRobo, esperar(300)]);
            }
          } else {
            await this.escrever("\n");
            // o robô espera ~50 ms, descarta a entrada e volta ao console
            await esperar(250);
          }
        }
        e.encerrar();
        return await e.linhas;
      } finally {
        e.encerrar();
        this.mudar({ ocupado: null });
      }
    });
    this.vez = p.catch(() => {});
    return { parar: pedirParada, fim: p };
  }

  /** Linha digitada no Terminal: vai direto, fora da fila. */
  async enviarLinha(texto: string) {
    this.acrescentar([{ id: this.proximoId++, tipo: "eu", texto }]);
    await this.escrever(`${texto}\n`);
  }

  // ------------------------------------------------------------ atalhos

  async lerParametros(): Promise<ParamMap> {
    const ultimo = this.robot.table[this.robot.table.length - 1];
    await this.comando("p", { fim: (l) => l.includes(`${ultimo}=`), max: 4000 });
    const params = this.retrato.params;
    if (!params || !(ultimo in params)) {
      throw new Error("O robô não mandou a lista de parâmetros inteira.");
    }
    if (!this.retrato.gravados) this.mudar({ gravados: { ...params } });
    return params;
  }

  /** nome=valor: devolve o valor que o robô confirmou. */
  async definir(nome: string, texto: string): Promise<number> {
    const r = await this.comando(`${nome}=${texto}`, {
      fim: (l) => l.startsWith(`${nome}=`) || RE_FORA_DA_FAIXA.test(l),
      max: 3000,
    });
    const eco = r.find((l) => l.startsWith(`${nome}=`));
    if (!eco) {
      throw new Error(
        r.some((l) => RE_FORA_DA_FAIXA.test(l))
          ? `O robô recusou ${nome}=${texto} (fora da faixa).`
          : `O robô não confirmou ${nome}.`,
      );
    }
    return lerPares(eco)[nome];
  }

  async salvar() {
    const r = await this.comando("salvar", {
      fim: (l) => /^parametros gravados|^ERRO ao gravar/.test(l),
      max: 4000,
    });
    if (!r.some((l) => /^parametros gravados/.test(l))) {
      throw new Error(r.find((l) => /^ERRO/.test(l)) ?? "O robô não confirmou a gravação.");
    }
  }

  async padrao() {
    const ultimo = this.robot.table[this.robot.table.length - 1];
    await this.comando("padrao", { fim: (l) => l.includes(`${ultimo}=`), max: 4000 });
  }

  async gravarArena(n: number) {
    const r = await this.comando(`arena=${n}`, {
      fim: (l) => /^arena: numero par/.test(l),
      silencio: 400,
      max: 3000,
    });
    if (!r.some((l) => /^modulo de inicio: arena/.test(l))) {
      throw new Error(r[0] ?? "O robô não confirmou a arena.");
    }
  }

  /** "res": devolve o resumo, ou null se o robô ainda não correu. */
  async lerResumo(): Promise<ResumoLido | null> {
    const r = await this.comando("res", { fim: fimDoResumo(this.robot.features.battery), max: 4000 });
    if (r.length === 0) throw new Error("O robô não respondeu ao res.");
    return lerResumo(r);
  }

  async lerRegistro(): Promise<string[]> {
    return this.comando("log", { fim: (l) => /^0,/.test(l), silencio: 800, max: 15000, calado: true });
  }
}

export function esperar(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
