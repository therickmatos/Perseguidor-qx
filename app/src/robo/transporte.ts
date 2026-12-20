/**
 * Os três caminhos até o console do robô, com a mesma cara:
 *  - USB (ou HC-05 pareado no computador): Web Serial, 115200;
 *  - Bluetooth LE (só o Perseguidor-qx): Web Bluetooth, serviço UART da Nordic;
 *  - Simulado: o robô de simulador.ts, sem hardware.
 * Web Serial e Web Bluetooth existem no Chrome e no Edge (computador);
 * o Bluetooth LE também no Chrome do Android. Firefox e Safari não têm.
 */

import type { RobotProfile } from "@/types";
import { type MemoriaSimulada, Simulador } from "./simulador";

export interface Transporte {
  /** "USB", "Bluetooth LE" ou "Simulado", para a tela. */
  readonly tipo: string;
  /** Nome do aparelho, quando o navegador informa. */
  readonly nome: string | null;
  /** Conecta; chama aoReceber com cada pedaço de texto que chegar. */
  abrir(aoReceber: (texto: string) => void, aoCair: (motivo: string) => void): Promise<void>;
  escrever(texto: string): Promise<void>;
  fechar(): Promise<void>;
}

export class ErroDeConexao extends Error {
  /** true quando a pessoa fechou a janela de escolha do navegador. */
  readonly cancelado: boolean;
  constructor(mensagem: string, cancelado = false) {
    super(mensagem);
    this.cancelado = cancelado;
  }
}

/** O que este navegador tem (para a tela de escolha). */
export function recursosDoNavegador() {
  const nav = typeof navigator === "undefined" ? undefined : navigator;
  return {
    serial: !!nav && "serial" in nav,
    bluetooth: !!nav && "bluetooth" in nav,
  };
}

// ------------------------------------------------------------------ USB

/** CH340 (USB dos ATmega do Saturn e do Dreamcast). */
const VID_CH340 = 0x1a86;
/** Espressif (USB do ESP32-C3 do qx). */
const VID_ESPRESSIF = 0x303a;

export class TransporteSerial implements Transporte {
  readonly tipo = "USB";
  nome: string | null = null;
  private porta: SerialPort | null;
  private leitor: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private fechando = false;
  private aoDesligar = (e: Event) => {
    if ((e as Event & { target: unknown }).target === this.porta) {
      this.cair?.("O cabo foi desconectado.");
    }
  };
  private cair: ((motivo: string) => void) | null = null;

  private constructor(porta: SerialPort | null) {
    this.porta = porta;
  }

  /**
   * Pede a porta ao navegador. Tem de ser chamado direto no clique
   * (o navegador só abre a janela de escolha com um gesto da pessoa).
   */
  static escolher(): Promise<TransporteSerial> {
    if (!("serial" in navigator)) {
      return Promise.reject(
        new ErroDeConexao("Este navegador não tem Web Serial. Use o Chrome ou o Edge no computador."),
      );
    }
    return navigator.serial
      .requestPort()
      .then((p) => new TransporteSerial(p))
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "NotFoundError") {
          throw new ErroDeConexao("Nenhuma porta escolhida.", true);
        }
        throw e;
      });
  }

  /** Porta já liberada antes neste navegador (sem janela), se houver uma só. */
  static async lembrada(): Promise<TransporteSerial | null> {
    if (!("serial" in navigator)) return null;
    const portas = await navigator.serial.getPorts();
    return portas.length === 1 ? new TransporteSerial(portas[0]) : null;
  }

  /** true quando a porta é o conversor USB que reinicia o ATmega ao abrir. */
  get reiniciaAoAbrir(): boolean {
    return this.porta?.getInfo().usbVendorId === VID_CH340;
  }

  async abrir(aoReceber: (texto: string) => void, aoCair: (motivo: string) => void) {
    const porta = this.porta;
    if (!porta) throw new ErroDeConexao("Sem porta.");
    this.cair = aoCair;
    try {
      await porta.open({ baudRate: 115200, bufferSize: 8192 });
    } catch (e) {
      throw new ErroDeConexao(
        `Não deu para abrir a porta (${(e as Error).message}). Feche o Monitor Serial da IDE do Arduino ou outro programa que esteja usando a porta.`,
      );
    }
    const info = porta.getInfo();
    this.nome =
      info.usbVendorId === VID_CH340
        ? "CH340"
        : info.usbVendorId === VID_ESPRESSIF
          ? "ESP32-C3 (USB)"
          : info.usbVendorId === undefined
            ? "porta serial (Bluetooth?)"
            : `USB ${info.usbVendorId.toString(16)}:${(info.usbProductId ?? 0).toString(16)}`;
    navigator.serial.addEventListener("disconnect", this.aoDesligar);
    void this.lerSempre(aoReceber);
  }

  private async lerSempre(aoReceber: (texto: string) => void) {
    const dec = new TextDecoder();
    const porta = this.porta;
    while (porta?.readable && !this.fechando) {
      this.leitor = porta.readable.getReader();
      try {
        for (;;) {
          const { value, done } = await this.leitor.read();
          if (done) break;
          if (value) aoReceber(dec.decode(value, { stream: true }));
        }
      } catch {
        // erro de leitura (ruído, cabo saindo): tenta de novo se a porta ainda existe
      } finally {
        this.leitor.releaseLock();
        this.leitor = null;
      }
    }
    if (!this.fechando) this.cair?.("A porta fechou.");
  }

  async escrever(texto: string) {
    const w = this.porta?.writable?.getWriter();
    if (!w) throw new ErroDeConexao("A porta não está aberta.");
    try {
      await w.write(new TextEncoder().encode(texto));
    } finally {
      w.releaseLock();
    }
  }

  async fechar() {
    this.fechando = true;
    navigator.serial?.removeEventListener("disconnect", this.aoDesligar);
    try {
      await this.leitor?.cancel();
    } catch {
      // já fechada
    }
    try {
      await this.porta?.close();
    } catch {
      // já fechada
    }
  }
}

// ------------------------------------------------------------------ BLE

const NUS = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
const NUS_RX = "6e400002-b5a3-f393-e0a9-e50e24dcca9e"; // app -> robô
const NUS_TX = "6e400003-b5a3-f393-e0a9-e50e24dcca9e"; // robô -> app
/** Bytes por escrita: o MTU mínimo do BLE (o firmware também manda de 20 em 20). */
const PEDACO = 20;

export class TransporteBle implements Transporte {
  readonly tipo = "Bluetooth LE";
  private disp: BluetoothDevice;
  private rx: BluetoothRemoteGATTCharacteristic | null = null;
  private fechando = false;
  private escrita: Promise<void> = Promise.resolve();

  private constructor(disp: BluetoothDevice) {
    this.disp = disp;
  }

  get nome() {
    return this.disp.name ?? null;
  }

  /** Abre a janela de escolha do navegador. Chamar direto no clique. */
  static escolher(prefixo: string): Promise<TransporteBle> {
    if (!("bluetooth" in navigator)) {
      return Promise.reject(
        new ErroDeConexao(
          "Este navegador não tem Web Bluetooth. Use o Chrome ou o Edge (no computador ou no Android).",
        ),
      );
    }
    return navigator.bluetooth
      .requestDevice({
        // o nome cabe no anúncio; o UUID de 128 bits não cabe junto
        filters: [{ namePrefix: prefixo }, { services: [NUS] }],
        optionalServices: [NUS],
      })
      .then((d) => new TransporteBle(d))
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "NotFoundError") {
          throw new ErroDeConexao("Nenhum robô escolhido.", true);
        }
        throw e;
      });
  }

  async abrir(aoReceber: (texto: string) => void, aoCair: (motivo: string) => void) {
    const dec = new TextDecoder();
    this.disp.addEventListener("gattserverdisconnected", () => {
      this.rx = null;
      if (!this.fechando) aoCair("O Bluetooth desconectou.");
    });
    const gatt = this.disp.gatt;
    if (!gatt) throw new ErroDeConexao("Este aparelho não tem GATT.");
    try {
      const servidor = await gatt.connect();
      const servico = await servidor.getPrimaryService(NUS);
      this.rx = await servico.getCharacteristic(NUS_RX);
      const tx = await servico.getCharacteristic(NUS_TX);
      tx.addEventListener("characteristicvaluechanged", (ev) => {
        const v = (ev.target as BluetoothRemoteGATTCharacteristic).value;
        if (v) aoReceber(dec.decode(v, { stream: true }));
      });
      await tx.startNotifications();
    } catch (e) {
      throw new ErroDeConexao(
        `Não deu para conectar ao robô pelo Bluetooth (${(e as Error).message}). Confira se ele está ligado e perto.`,
      );
    }
  }

  escrever(texto: string) {
    const bytes = new TextEncoder().encode(texto);
    this.escrita = this.escrita.then(async () => {
      for (let i = 0; i < bytes.length; i += PEDACO) {
        if (!this.rx) throw new ErroDeConexao("O Bluetooth desconectou.");
        await this.rx.writeValueWithResponse(bytes.slice(i, i + PEDACO));
      }
    });
    const p = this.escrita;
    this.escrita = p.catch(() => {});
    return p;
  }

  async fechar() {
    this.fechando = true;
    if (this.disp.gatt?.connected) this.disp.gatt.disconnect();
  }
}

// ------------------------------------------------------------------ simulado

/** NVS do robô simulado: fica neste navegador. */
function memoriaLocal(robot: RobotProfile): MemoriaSimulada {
  const chave = `robos-de-linha:simulado:${robot.id}`;
  return {
    ler() {
      try {
        const s = localStorage.getItem(chave);
        return s ? JSON.parse(s) : null;
      } catch {
        return null;
      }
    },
    gravar(dados) {
      try {
        localStorage.setItem(chave, JSON.stringify(dados));
      } catch {
        // sem espaço ou modo privado: vale até fechar a aba
      }
    },
  };
}

export class TransporteSimulado implements Transporte {
  readonly tipo = "Simulado";
  readonly nome = "sem hardware";
  readonly sim: Simulador;

  constructor(robot: RobotProfile, memoria?: MemoriaSimulada) {
    this.sim = new Simulador(robot, memoria ?? memoriaLocal(robot));
  }

  async abrir(aoReceber: (texto: string) => void) {
    this.sim.ligar(aoReceber);
  }

  async escrever(texto: string) {
    // um pouco de atraso, como na serial
    setTimeout(() => this.sim.receber(texto), 5);
  }

  async fechar() {
    this.sim.desligar();
  }
}
