// Imagens de compartilhar (1200x630): node _fonte/og.mjs [slug ...]
// Usa o Playwright. Se ele não estiver instalado aqui, aponte PLAYWRIGHT para o package.json de onde ele está.
import fs from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { projetos } from "./projetos.mjs";
import { SITE, T } from "./textos.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)("playwright");
const TIPOS = { ".js": "text/javascript", ".woff2": "font/woff2", ".webp": "image/webp" };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

const ESTILO = `
@font-face { font-family: Archivo; src: url("/fontes/archivo.woff2") format("woff2"); font-weight: 400 750; font-stretch: 100% 125%; }
* { box-sizing: border-box; margin: 0; }
body { position: relative; width: 1200px; height: 630px; overflow: hidden; font-family: Archivo; color: #131722; background: #f6f7f9; -webkit-font-smoothing: antialiased; }
h1 { font-weight: 700; font-stretch: 116%; letter-spacing: -0.035em; line-height: 0.98; text-wrap: balance; }
.marca { font-size: 27px; font-weight: 680; font-stretch: 112%; letter-spacing: -0.02em; }
.marca i { font-style: normal; color: #ab420e; }`;

const inicial = (L) => `<!doctype html><meta charset="utf-8"><style>${ESTILO}
canvas { position: absolute; left: 0; top: 0; width: 1200px; height: 672px; image-rendering: pixelated; }
div { position: absolute; left: 64px; top: 58px; }
h1 { font-size: 96px; margin-top: 22px; }
p { font-size: 34px; font-weight: 580; margin-top: 22px; }</style>
<canvas width="400" height="224"></canvas>
<div><h1>Matheus<br>Barbedo</h1><p>${esc(T[L].home.cargo)}</p></div>
<script type="module">
import { criarCena } from "/js/cena.js";
await document.fonts.ready;
const c = document.querySelector("canvas"), x = c.getContext("2d"), img = x.createImageData(400, 224);
const b = document.querySelector("div").getBoundingClientRect();
new Uint32Array(img.data.buffer).set(criarCena(400, 224, "dia", [[b.left / 3, b.top / 3, b.right / 3, b.bottom / 3]])(13));
x.putImageData(img, 0, 0);
document.body.dataset.pronto = "1";
</script>`;

function pagina(p, L) {
  const arq = fs.readdirSync(path.join(RAIZ, "img", path.dirname(p.capa))).filter((f) => f.startsWith(`${path.basename(p.capa)}-`)).sort((a, b) => parseInt(b.match(/(\d+)\.webp$/)[1]) - parseInt(a.match(/(\d+)\.webp$/)[1]))[0];
  return `<!doctype html><meta charset="utf-8"><style>${ESTILO}
.texto { position: absolute; left: 64px; top: 58px; bottom: 58px; width: 500px; display: flex; flex-direction: column; }
h1 { font-size: ${p.nome.length > 14 ? 76 : 84}px; margin-top: auto; }
p { font-size: 28px; line-height: 1.32; margin-top: 24px; color: #495163; text-wrap: balance; }
.tec { font-size: 23px; margin: auto 0 0; color: #131722; font-weight: 560; }
img { position: absolute; left: 622px; top: 58px; height: 640px; min-width: 640px; border-radius: 20px; box-shadow: 0 2px 4px rgb(24 32 52 / 0.1), 0 40px 80px -30px rgb(24 32 52 / 0.6); ${p.cat === "jogos" ? "transform: translateX(-190px); clip-path: inset(0 0 0 190px round 20px);" : ""} }</style>
<img src="/img/${path.dirname(p.capa)}/${arq}" alt="">
<div class="texto"><span class="marca">matheus<i>.</i>barbedo</span><h1>${esc(p.nome)}</h1><p>${esc(p.og[L])}</p><p class="tec">${esc((L === "en" && p.stackEn) || p.stack)}</p></div>
<script type="module">await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); document.body.dataset.pronto = "1";</script>`;
}

const so = process.argv.slice(2);
const telas = [["home", inicial], ...projetos.map((p) => [p.slug, (L) => pagina(p, L)])].filter(([n]) => !so.length || so.includes(n));
const servidor = http.createServer((q, r) => {
  const url = new URL(q.url, SITE), og = /^\/og\/(.+)-(pt|en)$/.exec(url.pathname);
  if (og) {
    r.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return r.end(telas.find(([n]) => n === og[1])[1](og[2]));
  }
  const arq = path.join(RAIZ, decodeURIComponent(url.pathname));
  if (!fs.existsSync(arq)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TIPOS[path.extname(arq)] || "application/octet-stream" });
  r.end(fs.readFileSync(arq));
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const nav = await chromium.launch({ channel: process.env.CANAL || undefined });
try {
  fs.mkdirSync(path.join(RAIZ, "og"), { recursive: true });
  const p = await nav.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [nome] of telas) for (const L of ["pt", "en"]) {
    await p.goto(`http://127.0.0.1:${servidor.address().port}/og/${nome}-${L}`);
    await p.waitForSelector("body[data-pronto]");
    await p.screenshot({ path: path.join(RAIZ, "og", `${nome}-${L}.jpg`), type: "jpeg", quality: 86 });
  }
  console.log(`${telas.length * 2} imagens em og/`);
} finally {
  await nav.close();
  servidor.close();
}
