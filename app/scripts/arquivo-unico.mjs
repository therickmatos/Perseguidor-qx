// Depois do "vite build --mode arquivo": põe o ícone dentro do HTML (data:)
// e renomeia para robos-de-linha.html, para ser um arquivo só.
import { readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";

const pasta = "dist-arquivo";
let html = readFileSync(`${pasta}/index.html`, "utf8");
for (const nome of readdirSync(pasta)) {
  if (!nome.endsWith(".svg")) continue;
  const svg = readFileSync(`${pasta}/${nome}`);
  html = html.replaceAll(`./${nome}`, `data:image/svg+xml;base64,${svg.toString("base64")}`);
  rmSync(`${pasta}/${nome}`);
}
writeFileSync(`${pasta}/index.html`, html);
renameSync(`${pasta}/index.html`, `${pasta}/robos-de-linha.html`);
console.log(`${pasta}/robos-de-linha.html`);
