/**
 * Robô falso para os testes: troca o navigator.serial e o navigator.bluetooth
 * da página por versões que falam com o mesmo simulador do modo "Simulado"
 * (src/robo/simulador.ts). Assim o caminho todo do app é exercitado:
 * TransporteSerial / TransporteBle → Sessao → telas.
 *
 * O Bluetooth falso imita o canal.cpp do Perseguidor-qx: antes da senha só
 * aceita "senha=...", responde de 20 em 20 bytes e só repassa o console
 * depois de liberado.
 */
import type { Page } from "@playwright/test";

export interface OpcoesRobo {
  robo: "qx" | "dreamcast" | "saturn";
  /** VID da porta USB: 0x303a (ESP32-C3) ou 0x1a86 (CH340). */
  vid?: number;
  /** Senha do BLE (BLE_SENHA). */
  senha?: string;
}

export const VID_ESP = 0x303a;
export const VID_CH340 = 0x1a86;

function instalar({ robo, vid, senha }: OpcoesRobo) {
  type Sim = {
    ligar(saida: (t: string) => void): void;
    receber(t: string): void;
    desligar(): void;
  };
  const w = window as unknown as {
    __robo: { escritas: string[]; sim: Sim | null; ble: boolean };
  };
  w.__robo = { escritas: [], sim: null, ble: false };

  const criar = async (): Promise<Sim> => {
    const caminhoSim = "/src/robo/simulador.ts";
    const caminhoRobos = "/src/lib/robots.ts";
    const [{ Simulador }, { ROBOTS }] = await Promise.all([
      import(/* @vite-ignore */ caminhoSim),
      import(/* @vite-ignore */ caminhoRobos),
    ]);
    let dados: unknown = null;
    const sim: Sim = new Simulador(ROBOTS[robo], {
      ler: () => dados,
      gravar: (d: unknown) => {
        dados = d;
      },
    });
    w.__robo.sim = sim;
    return sim;
  };

  // ---------------------------------------------------------- Web Serial
  class Porta extends EventTarget {
    readable: ReadableStream<Uint8Array> | null = null;
    writable: WritableStream<Uint8Array> | null = null;
    getInfo() {
      return { usbVendorId: vid, usbProductId: 1 };
    }
    async open() {
      const sim = await criar();
      const enc = new TextEncoder();
      const dec = new TextDecoder();
      let ctl: ReadableStreamDefaultController<Uint8Array> | null = null;
      this.readable = new ReadableStream({
        start(c) {
          ctl = c;
        },
      });
      this.writable = new WritableStream({
        write(pedaco) {
          const t = dec.decode(pedaco);
          w.__robo.escritas.push(t);
          setTimeout(() => sim.receber(t), 2);
        },
      });
      sim.ligar((t) => {
        try {
          ctl?.enqueue(enc.encode(t));
        } catch {
          // porta fechada
        }
      });
    }
    async close() {
      w.__robo.sim?.desligar();
      this.readable = null;
      this.writable = null;
    }
  }
  const porta = new Porta();
  Object.defineProperty(navigator, "serial", {
    configurable: true,
    value: Object.assign(new EventTarget(), {
      requestPort: async () => porta,
      getPorts: async () => [porta],
    }),
  });

  // ------------------------------------------------------ Web Bluetooth
  class Carac extends EventTarget {
    value: DataView | null = null;
    aoEscrever: ((b: Uint8Array) => void) | null = null;
    async startNotifications() {
      return this;
    }
    async writeValueWithResponse(b: BufferSource) {
      const bytes =
        b instanceof Uint8Array ? b : new Uint8Array(b instanceof ArrayBuffer ? b : b.buffer);
      if (bytes.length > 20) throw new Error("escrita maior que 20 bytes");
      this.aoEscrever?.(bytes);
    }
  }
  const tx = new Carac();
  const rx = new Carac();
  const disp = new EventTarget() as EventTarget & {
    name: string;
    gatt: { connected: boolean; connect(): Promise<unknown>; disconnect(): void };
  };
  disp.name = "Perseguidor-qx";
  const servico = {
    getCharacteristic: async (uuid: string) => (uuid.startsWith("6e400002") ? rx : tx),
  };
  disp.gatt = {
    connected: false,
    async connect() {
      const sim = await criar();
      const enc = new TextEncoder();
      const dec = new TextDecoder();
      let liberado = false;
      let linha = "";
      // notificações de 20 em 20 bytes, uma por vez (como o NimBLE)
      let fila = new Uint8Array(0);
      let andando = false;
      const notificar = (texto: string) => {
        const b = enc.encode(texto);
        const nova = new Uint8Array(fila.length + b.length);
        nova.set(fila);
        nova.set(b, fila.length);
        fila = nova;
        if (andando) return;
        andando = true;
        const passo = () => {
          if (fila.length === 0 || !disp.gatt.connected) {
            andando = false;
            return;
          }
          const p = fila.slice(0, 20);
          fila = fila.slice(20);
          tx.value = new DataView(p.buffer);
          tx.dispatchEvent(new Event("characteristicvaluechanged"));
          setTimeout(passo, 1);
        };
        setTimeout(passo, 1);
      };
      rx.aoEscrever = (bytes) => {
        const t = dec.decode(bytes, { stream: true });
        w.__robo.escritas.push(t);
        if (liberado) {
          setTimeout(() => sim.receber(t), 2);
          return;
        }
        for (const ch of t) {
          if (ch === "\n" || ch === "\r") {
            if (!linha) continue;
            if (linha === `senha=${senha ?? "1234"}`) {
              liberado = true;
              w.__robo.ble = true;
              notificar("Perseguidor-qx: console liberado (? para ajuda)\n");
            } else {
              notificar("mande senha=... antes dos comandos\n");
            }
            linha = "";
          } else if (ch !== " ") {
            linha += ch;
          }
        }
      };
      // o console só vai para o BLE depois da senha
      sim.ligar((t) => {
        if (liberado) notificar(t);
      });
      disp.gatt.connected = true;
      return { getPrimaryService: async () => servico };
    },
    disconnect() {
      disp.gatt.connected = false;
      w.__robo.sim?.desligar();
      disp.dispatchEvent(new Event("gattserverdisconnected"));
    },
  };
  Object.defineProperty(navigator, "bluetooth", {
    configurable: true,
    value: Object.assign(new EventTarget(), {
      requestDevice: async () => disp,
      getAvailability: async () => true,
    }),
  });
}

export async function roboFalso(page: Page, opcoes: OpcoesRobo) {
  await page.addInitScript(instalar, opcoes);
}

/** Tudo o que o app escreveu para o robô, junto. */
export function escritas(page: Page): Promise<string> {
  return page.evaluate(() =>
    (window as unknown as { __robo: { escritas: string[] } }).__robo.escritas.join(""),
  );
}
