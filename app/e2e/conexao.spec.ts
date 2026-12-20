import { expect, test } from "@playwright/test";
import { VID_CH340, VID_ESP, escritas, roboFalso } from "./robo-falso";

const status = '[data-ocid="shell.status"]';

test("USB do Perseguidor-qx: conecta, muda o kp e grava", async ({ page }) => {
  await roboFalso(page, { robo: "qx", vid: VID_ESP });
  await page.goto("./");
  await page.click('[data-ocid="escolha.qx.usb_button"]');

  await expect(page.locator(status)).toContainText("conectado · USB");
  await expect(page.locator('[data-ocid="ajustes.page"]')).toBeVisible();
  // o 1º parâmetro é o kp (0,073)
  await expect(page.locator('[data-ocid="ajustes.param.value.1"]')).toContainText("0,073");
  // ESP32-C3: limpa a linha antes de perguntar
  expect((await escritas(page)).startsWith("\n?\np\n")).toBe(true);

  await page.click('[data-ocid="ajustes.param.inc_button.1"]');
  await expect(page.locator('[data-ocid="ajustes.pending.panel"]')).toContainText(
    "1 mudança não gravada",
  );
  await expect.poll(() => escritas(page)).toMatch(/kp=0\.07\d\n/);

  await page.click('[data-ocid="ajustes.save_button"]');
  await expect(page.locator('[data-ocid="ajustes.pending.success_state"]')).toBeVisible();
  expect(await escritas(page)).toContain("salvar\n");
});

test("USB do Dreamcast (CH340): espera o robô reiniciar e lê a bateria", async ({ page }) => {
  await roboFalso(page, { robo: "dreamcast", vid: VID_CH340 });
  await page.goto("./");
  await page.click('[data-ocid="escolha.dreamcast.usb_button"]');

  await expect(page.locator(status)).toContainText("conectado · USB");
  await expect(page.locator('[data-ocid="ajustes.bateria.card"]')).toContainText(/\d{4} mV/);
  // só pergunta depois do texto do boot
  expect((await escritas(page)).startsWith("?\n")).toBe(true);
});

test("Bluetooth LE do qx: manda a senha antes dos comandos", async ({ page }) => {
  await roboFalso(page, { robo: "qx", senha: "1234" });
  await page.goto("./");
  await page.click('[data-ocid="escolha.qx.ble_button"]');

  await expect(page.locator(status)).toContainText("conectado · Bluetooth LE");
  await expect(page.locator('[data-ocid="ajustes.page"]')).toBeVisible();
  const e = await escritas(page);
  expect(e.startsWith("senha=1234\n?\n")).toBe(true);
  // o terminal não mostra a senha
  await expect(page.locator('[data-ocid="terminal.console.panel"]')).toContainText("senha=••••");
  await expect(page.locator('[data-ocid="terminal.console.panel"]')).not.toContainText(
    "senha=1234",
  );
});

test("Bluetooth LE do qx: senha errada vira aviso", async ({ page }) => {
  await roboFalso(page, { robo: "qx", senha: "9999" });
  await page.goto("./");
  await page.click('[data-ocid="escolha.qx.ble_button"]');

  await expect(page.locator(status)).toContainText("não conectou");
  await expect(page.getByRole("alert")).toContainText("O robô recusou a senha");
});

test("Testes: PARAR desliga a EDF", async ({ page }) => {
  await roboFalso(page, { robo: "qx", vid: VID_ESP });
  await page.goto("./");
  await page.click('[data-ocid="escolha.qx.usb_button"]');
  await expect(page.locator(status)).toContainText("conectado");
  await page.click('[data-ocid="lateral.testes.link"]');

  const edf = page.locator('[data-ocid="testes.list"]').getByRole("button", { name: /EDF/ });
  await expect(edf).toHaveAttribute("aria-disabled", "true");

  await page.click('[data-ocid="testes.trava.switch"]');
  await edf.click();
  const saida = page.locator('[data-ocid="testes.saida.panel"]');
  await expect(saida).toContainText("EDF");
  await page.click('[data-ocid="testes.stop_button"]');
  await expect(saida).toContainText("EDF desligada");
  await expect(page.locator('[data-ocid="testes.stop_button"]')).toBeHidden();
});

test("Simulado do Saturn: calibra, corre e guarda a tentativa", async ({ page }) => {
  await page.goto("./#/robo/saturn/partida?via=sim");
  await expect(page.locator(status)).toContainText("simulado");

  await page.click('[data-ocid="simulado.botao1_button"]'); // calibra
  await page.waitForTimeout(400);
  await page.click('[data-ocid="simulado.botao1_button"]'); // termina a calibração
  await expect(page.locator('[data-ocid="terminal.console.panel"]')).toContainText(
    "calibracao aceita",
  );
  await page.click('[data-ocid="simulado.botao1_button"]'); // larga
  await expect(page.locator('[data-ocid="partida.history.count"]')).toContainText("1", {
    timeout: 15_000,
  });
  await expect(page.locator('[data-ocid="partida.last.end_reason"]')).toBeVisible();
});
