import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { outros, projetos } from "./projetos.mjs";
import { EMAIL, GITHUB, LINKEDIN, SITE, T, categorias } from "./textos.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const medidas = {};
for (const pasta of fs.readdirSync(path.join(RAIZ, "img"))) for (const arq of fs.readdirSync(path.join(RAIZ, "img", pasta))) {
  const m = /^(.+)-(\d+)\.webp$/.exec(arq);
  if (m) (medidas[`${pasta}/${m[1]}`] ??= { larguras: [] }).larguras.push(Number(m[2]));
}
for (const [chave, m] of Object.entries(medidas)) {
  m.larguras.sort((a, b) => a - b);
  const b = fs.readFileSync(path.join(RAIZ, "img", `${chave}-${m.larguras.at(-1)}.webp`));
  if (b.toString("latin1", 12, 16) !== "VP8 ") throw new Error(`webp com formato inesperado: ${chave}`);
  m.w = b.readUInt16LE(26) & 0x3fff;
  m.h = b.readUInt16LE(28) & 0x3fff;
}
const versao = (arq) => `${arq}?v=${createHash("sha1").update(fs.readFileSync(path.join(RAIZ, arq))).digest("hex").slice(0, 8)}`;
const CSS = versao("css/estilo.css"), JS = versao("js/site.js"), CENA = versao("js/cena.js");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const rotas = {
  home: { pt: "/", en: "/en/" },
  lista: { pt: "/projetos/", en: "/en/projects/" },
  projeto: (slug) => ({ pt: `/projetos/${slug}/`, en: `/en/projects/${slug}/` }),
};

const setas = {
  menu: '<svg viewBox="0 0 256 256" aria-hidden="true"><path d="M224 100H32a8 8 0 0 1 0-16h192a8 8 0 0 1 0 16Zm0 72H32a8 8 0 0 1 0-16h192a8 8 0 0 1 0 16Z"/></svg>',
  pausa: '<svg class="ico-pausa" viewBox="0 0 256 256" aria-hidden="true"><path d="M112 56v144a12 12 0 0 1-12 12H72a12 12 0 0 1-12-12V56a12 12 0 0 1 12-12h28a12 12 0 0 1 12 12Zm72-12h-28a12 12 0 0 0-12 12v144a12 12 0 0 0 12 12h28a12 12 0 0 0 12-12V56a12 12 0 0 0-12-12Z"/></svg><svg class="ico-toca" viewBox="0 0 256 256" aria-hidden="true"><path d="M224 128a12 12 0 0 1-5.7 10.2l-128 78A12 12 0 0 1 72 206V50a12 12 0 0 1 18.3-10.2l128 78A12 12 0 0 1 224 128Z"/></svg>',
  fechar: '<svg viewBox="0 0 256 256" aria-hidden="true"><path d="M205.7 194.3a8 8 0 0 1-11.4 11.4L128 139.3l-66.3 66.4a8 8 0 0 1-11.4-11.4l66.4-66.3-66.4-66.3a8 8 0 0 1 11.4-11.4l66.3 66.4 66.3-66.4a8 8 0 0 1 11.4 11.4L139.3 128Z"/></svg>',
  esquerda: '<svg viewBox="0 0 256 256" aria-hidden="true"><path d="M165.7 202.3a8 8 0 0 1-11.4 11.4l-80-80a8 8 0 0 1 0-11.4l80-80a8 8 0 0 1 11.4 11.4L91.3 128Z"/></svg>',
  sol: '<svg class="ico-sol" viewBox="0 0 256 256" aria-hidden="true"><path d="M120 40V16a8 8 0 0 1 16 0v24a8 8 0 0 1-16 0Zm72 88a64 64 0 1 1-64-64 64.1 64.1 0 0 1 64 64ZM58.3 69.7a8 8 0 0 0 11.4-11.4l-16-16a8 8 0 0 0-11.4 11.4Zm0 116.6-16 16a8 8 0 0 0 11.4 11.4l16-16a8 8 0 0 0-11.4-11.4ZM192 72a8 8 0 0 0 5.7-2.3l16-16a8 8 0 0 0-11.4-11.4l-16 16A8 8 0 0 0 192 72Zm5.7 114.3a8 8 0 0 0-11.4 11.4l16 16a8 8 0 0 0 11.4-11.4ZM48 128a8 8 0 0 0-8-8H16a8 8 0 0 0 0 16h24a8 8 0 0 0 8-8Zm80 80a8 8 0 0 0-8 8v24a8 8 0 0 0 16 0v-24a8 8 0 0 0-8-8Zm112-88h-24a8 8 0 0 0 0 16h24a8 8 0 0 0 0-16Z"/></svg>',
  lua: '<svg class="ico-lua" viewBox="0 0 256 256" aria-hidden="true"><path d="M235.5 143.9a8 8 0 0 0-8.1-2A104.1 104.1 0 0 1 98.1 28.6a8 8 0 0 0-10-10A104 104 0 1 0 237.5 152a8 8 0 0 0-2-8.1Z"/></svg>',
};

function imagem(chave, alt, { sizes = "(min-width: 1280px) 1200px, 94vw", cedo = false, classe = "" } = {}) {
  const m = medidas[chave];
  if (!m) throw new Error(`imagem sem medida: ${chave}`);
  const fonte = (w) => `/img/${chave}-${w}.webp`;
  return `<img${classe ? ` class="${classe}"` : ""} src="${fonte(m.larguras.at(-1))}" srcset="${m.larguras.map((w) => `${fonte(w)} ${w}w`).join(", ")}" sizes="${sizes}" width="${m.w}" height="${m.h}" alt="${esc(alt)}"${cedo ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
}

function ampliavel(chave, alt, L, opcoes) {
  const m = medidas[chave];
  return `<a class="zoom${m.h > m.w ? " em-pe" : ""}" href="/img/${chave}-${m.larguras.at(-1)}.webp" aria-label="${esc(`${T[L].projeto.ampliar}: ${alt}`)}">${imagem(chave, alt, opcoes)}</a>`;
}

const figura = (f, L, opcoes = {}) => `<figure class="${opcoes.classe || "fig"}">${ampliavel(f.img, f.alt[L], L, opcoes)}<figcaption>${esc(f.leg[L])}</figcaption></figure>`;
const janela = (L) => `<dialog id="ampliada" aria-label="${esc(T[L].projeto.ampliar)}"><button type="button" class="botao claro" data-fechar>${esc(T[L].projeto.fechar)}</button><div class="rolo"><img alt=""></div><p></p></dialog>`;
const paragrafos =(lista) => lista.map((p) => `<p>${esc(p)}</p>`).join("");
const externo = (rotulo, url) => `<a class="elo" href="${url}" target="_blank" rel="noopener">${esc(rotulo)}</a>`;

function pagina({ L, rota, titulo, descricao, corpo, classe = "", og = "home", ogAlt = "", cena = false, extra = "", semIndice = false }) {
  const t = T[L], outra = L === "pt" ? "en" : "pt", home = rotas.home[L];
  const img = `${SITE}/og/${og}-${L}.jpg`;
  return `<!doctype html>
<html lang="${t.idioma}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
${semIndice ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${rota[L]}">
<link rel="alternate" hreflang="pt-BR" href="${SITE}${rota.pt}">
<link rel="alternate" hreflang="en" href="${SITE}${rota.en}">
<link rel="alternate" hreflang="x-default" href="${SITE}${rota.pt}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Matheus Barbedo">
<meta property="og:locale" content="${L === "pt" ? "pt_BR" : "en_US"}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${SITE}${rota[L]}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogAlt || T[L].home.cena)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f6f7f9">
<link rel="icon" href="/icone.svg" type="image/svg+xml">
<link rel="preload" href="/fontes/archivo.woff2" as="font" type="font/woff2" crossorigin>
<script>(function(d){var t;try{t=localStorage.getItem("tema")}catch(e){}d.dataset.tema=t||(matchMedia("(prefers-color-scheme: dark)").matches?"noite":"dia");d.classList.add("js")})(document.documentElement)</script>
<link rel="stylesheet" href="/${CSS}">
${extra}</head>
<body${classe ? ` class="${classe}"` : ""}>
<a class="pular" href="#conteudo">${esc(t.pular)}</a>
<header class="topo">
  <div class="caixa topo-linha">
    <a class="marca" href="${home}">matheus<i>.</i>barbedo</a>
    <nav id="menu" popover aria-label="${esc(t.nav.secoes)}">
      <a href="${rotas.lista[L]}"${classe.includes("lista") ? ' aria-current="page"' : ""}>${esc(t.nav.projetos)}</a>
      <a href="${home}#experiencia">${esc(t.nav.experiencia)}</a>
      <a href="${home}#contato">${esc(t.nav.contato)}</a>
    </nav>
    <div class="topo-acoes">
      <a class="botao-topo" href="${rota[outra]}" hreflang="${T[outra].idioma}" lang="${T[outra].idioma}" aria-label="${esc(t.outroIdioma[1])}">${t.outroIdioma[0]}</a>
      <button class="botao-topo" id="tema" type="button" aria-label="${esc(t.tema)}" title="${esc(t.tema)}">${setas.sol}${setas.lua}</button>
      <button class="botao-topo abre-menu" type="button" popovertarget="menu" aria-label="Menu">${setas.menu}</button>
    </div>
  </div>
</header>
<main id="conteudo">
${corpo}
</main>
<footer class="caixa rodape">
  <nav class="elos" aria-label="${esc(t.nav.rodape)}"><a class="elo" href="${rotas.lista[L]}">${esc(t.nav.projetos)}</a><a class="elo" href="${home}#experiencia">${esc(t.nav.experiencia)}</a>${cena ? "" : `<a class="elo" href="mailto:${EMAIL}">${EMAIL}</a>${externo("LinkedIn", LINKEDIN)}${externo("GitHub", GITHUB)}`}</nav>
  <p>© ${new Date().getFullYear()} Matheus Eugênio Barbedo da Silva${cena ? `<br>${esc(t.rodape)}` : ""}</p>
</footer>${L === "pt" && !semIndice ? `
<aside class="sugestao" id="sugestao" lang="en" aria-label="Language" hidden><a href="${rota.en}">${t.sugestao}</a><button type="button" aria-label="Dismiss">${setas.fechar}</button></aside>` : ""}
<script type="module" src="/${JS}"></script>
</body>
</html>
`;
}

const botaoVideo = (L) => `<button type="button" class="video-botao" data-tocar="${esc(T[L].projeto.tocar)}" data-pausar="${esc(T[L].projeto.pausar)}">${esc(T[L].projeto.pausar)}</button>`;
const link = (p, L) => rotas.projeto(p.slug)[L];
const pega = (slug) => projetos.find((p) => p.slug === slug);

function destaqueJogo(p, L) {
  const v = p.blocos.find((b) => b.t === "video"), n = p.blocos.find((b) => b.t === "num");
  return `<article class="jogo revela">
  <div class="video jogo-midia"><a href="${link(p, L)}" tabindex="-1" aria-hidden="true"><video muted loop playsinline preload="none" poster="/img/${v.capa}" data-video="/img/${v.src}" width="960" height="540"></video></a>${botaoVideo(L)}</div>
  <div class="jogo-texto">
    <div>
      <h3><a href="${link(p, L)}">${esc(p.nome)}</a></h3>
      <p class="tec">${esc(p.stack)}</p>
    </div>
    <div>
      <p>${esc(p.chamada[L])}</p>
      ${numeros(n, L)}
      <p><a class="elo" href="${link(p, L)}" aria-label="${esc(`${T[L].home.ver}: ${p.nome}`)}">${esc(T[L].home.ver)}</a></p>
    </div>
  </div>
</article>`;
}

function destaqueSala(p, L) {
  return `<article class="sala revela">
  <div class="sala-texto">
    <h3><a href="${link(p, L)}">${esc(p.nome)}</a></h3>
    <p class="tec">${esc(p.stack)}</p>
    <p>${esc(p.chamada[L])}</p>
    <p><a class="elo" href="${link(p, L)}" aria-label="${esc(`${T[L].home.ver}: ${p.nome}`)}">${esc(T[L].home.ver)}</a></p>
  </div>
  <a class="sala-midia" href="${link(p, L)}" tabindex="-1" aria-hidden="true">${imagem("esconderijo/sala", "", { sizes: "(min-width: 960px) 640px, 94vw" })}${imagem("esconderijo/cartao", "", { sizes: "(min-width: 960px) 420px, 84vw", classe: "sala-frente" })}</a>
</article>`;
}

function destaqueFerramentas(L) {
  const c = pega("context-saver"), m = pega("memory-saver"), t = T[L].home;
  return `<section class="ferramentas revela" aria-labelledby="ferramentas">
  <h3 id="ferramentas">${esc(t.ferramentas)}</h3>
  <article>
    <h4><a href="${link(c, L)}">${esc(c.nome)}</a></h4>
    <p>${esc(c.chamada[L])}</p>
    <a class="terminal" href="${link(c, L)}" tabindex="-1" aria-hidden="true">${imagem("context-saver/capa", "", { sizes: "(min-width: 960px) 580px, 94vw" })}</a>
    <p class="tec">${esc(t.legContexto)}</p>
    <p class="elos"><a class="elo" href="${link(c, L)}" aria-label="${esc(`${t.ver}: ${c.nome}`)}">${esc(t.ver)}</a>${externo("GitHub", c.links[0][1])}</p>
  </article>
  <article>
    <h4><a href="${link(m, L)}">${esc(m.nome)}</a></h4>
    <p>${esc(m.chamada[L])}</p>
    <a class="terminal" href="${link(m, L)}" tabindex="-1" aria-hidden="true">${imagem("memory-saver/busca", "", { sizes: "(min-width: 960px) 580px, 94vw" })}</a>
    <p class="tec">${esc(t.legMemoria)}</p>
    <p class="elos"><a class="elo" href="${link(m, L)}" aria-label="${esc(`${t.ver}: ${m.nome}`)}">${esc(t.ver)}</a>${externo("GitHub", m.links[0][1])}</p>
  </article>
</section>`;
}

const LARGO = "(min-width: 1280px) 1200px, 94vw", MEIO = "(min-width: 960px) 580px, 94vw";

function cartao(p, L, { sizes = MEIO, classe = "", capa = p.capa, cedo = false } = {}) {
  const v = T[L].home.ver;
  return `<article class="cartao ${classe}" data-cat="${p.cat}">
  <a class="cartao-midia" href="${link(p, L)}" tabindex="-1" aria-hidden="true">${imagem(capa, "", { sizes, cedo })}</a>
  <div>
    <h3><a href="${link(p, L)}">${esc(p.nome)}</a></h3>
    <p class="tec">${esc((L === "en" && p.stackEn) || p.stack)}</p>
  </div>
  <div>
    <p>${esc(p.chamada[L])}</p>
    <p><a class="elo" href="${link(p, L)}" aria-label="${esc(`${v}: ${p.nome}`)}">${esc(v)}</a></p>
  </div>
</article>`;
}

function home(L) {
  const t = T[L], h = t.home;
  const corpo = `<section class="heroi">
  <div class="cena" role="img" aria-label="${esc(h.cena)}"><canvas id="cena" data-cena="/${CENA}"></canvas></div>
  <button class="pausa-cena" id="pausa" type="button" data-pausar="${esc(h.pausar)}" data-tocar="${esc(h.tocar)}" aria-label="${esc(h.pausar)}" hidden>${setas.pausa}</button>
  <div class="caixa heroi-texto">
    <p class="cargo">${esc(`${h.cargo}, ${h.casa}`)}</p>
    <h1>${esc(h.h1)}</h1>
    <p class="lead">${esc(h.lead)}</p>
    <p class="acoes"><a class="botao" href="#projetos">${esc(h.cta)}</a><a class="elo" href="#contato">${esc(h.cta2)}</a></p>
  </div>
</section>
<section class="caixa secao" id="projetos">
  <h2>${esc(h.projetos)}</h2>
  ${destaqueJogo(pega("anime-survivor"), L)}
  ${destaqueSala(pega("esconderijo"), L)}
  ${destaqueFerramentas(L)}
  <div class="mosaico revela">
    ${cartao(pega("copylandia"), L, { sizes: "(min-width: 960px) 680px, 94vw", classe: "m-largo" })}
    ${cartao(pega("nosso-dinheiro"), L, { sizes: "(min-width: 960px) 480px, 94vw", classe: "m-estreito", capa: "nosso-dinheiro/recorte" })}
    ${cartao(pega("boteco-do-baralho"), L, { sizes: LARGO, classe: "m-cheio" })}
  </div>
  <p class="todos"><a class="botao claro" href="${rotas.lista[L]}">${esc(h.todos)}</a></p>
</section>
<section class="faixa" id="experiencia">
  <div class="caixa exp">
    <div class="exp-lado">
      <h2>${esc(t.exp.h)}</h2>
      <p class="exp-empresa">${esc(t.exp.empresa)}</p>
      <p>${esc(t.exp.periodo)}. ${esc(t.exp.resumo)}</p>
      <ol>${t.exp.linha.map(([d, c]) => `<li><span>${d}</span> ${esc(c)}</li>`).join("")}</ol>
    </div>
    <div class="exp-casos">
      ${t.exp.casos.map((c) => `<article><h3>${esc(c.h)}</h3><p class="tec">${esc(c.s)}</p><p>${esc(c.p)}</p></article>`).join("\n      ")}
      <article><h3>${esc(t.exp.extrasH)}</h3><ul>${t.exp.extras.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></article>
    </div>
  </div>
</section>
<section class="caixa secao servicos">
  <h2>${esc(t.servicos.h)}</h2>
  <div>${t.servicos.itens.map(([a, b]) => `<article><h3>${esc(a)}</h3><p>${esc(b)}</p></article>`).join("")}</div>
</section>
<section class="caixa secao pilha">
  <h2>${esc(t.stack.h)}</h2>
  <dl>${t.stack.grupos.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>
</section>
<section class="caixa secao contato" id="contato">
  <h2>${esc(t.contato.h)}</h2>
  <p class="email"><a href="mailto:${EMAIL}">${EMAIL}</a> <button class="botao claro" type="button" id="copiar" data-email="${EMAIL}" data-feito="${esc(t.contato.copiado)}">${esc(t.contato.copiar)}</button><span class="so-leitor" id="copiado" role="status"></span></p>
  <p class="elos">${externo("LinkedIn", LINKEDIN)}${externo("GitHub", GITHUB)}</p>
</section>`;
  const pessoa = { "@context": "https://schema.org", "@type": "Person", name: "Matheus Barbedo", url: SITE, jobTitle: h.cargo, worksFor: { "@type": "Organization", name: "Autoglass" }, address: { "@type": "PostalAddress", addressLocality: "Vitória", addressRegion: "ES", addressCountry: "BR" }, sameAs: [GITHUB, LINKEDIN] };
  return pagina({ L, rota: rotas.home, titulo: h.titulo, descricao: h.descricao, corpo, classe: "home", cena: true, extra: `<link rel="modulepreload" href="/${CENA}">\n<script type="application/ld+json">${JSON.stringify(pessoa)}</script>\n` });
}

function lista(L) {
  const t = T[L].lista;
  const nome = (o) => esc((L === "en" && o.nomeEn) || o.nome);
  const onde = (o) => `<p class="elos">${o.links ? o.links.map(([r, u]) => externo(r, u)).join("") : `<span class="tec">${esc(t.privado)}</span>`}</p>`;
  const corpo = `<section class="caixa pagina-lista">
  <h1>${esc(t.h)}</h1>
  <div class="filtros" role="group" aria-label="${esc(t.filtro)}"><button type="button" aria-pressed="true" data-filtro="todos">${esc(t.todos)}</button>${Object.entries(categorias).map(([id, c]) => `<button type="button" aria-pressed="false" data-filtro="${id}">${esc(c[L])}</button>`).join("")}</div>
  <h2 class="so-leitor">${esc(t.destaques)}</h2>
  <div class="grade-projetos">
    ${projetos.map((p, i) => cartao(p, L, i ? {} : { sizes: LARGO, classe: "grande", cedo: true })).join("\n    ")}
  </div>
  <h2 id="mais">${esc(t.mais)}</h2>
  <div class="mais">
    ${outros.filter((o) => o.img).map((o) => `<article data-cat="${o.cat}">${ampliavel(o.img, o.alt[L], L, { sizes: MEIO })}<h3>${nome(o)}</h3><p class="tec">${esc(o.stack)}</p><p>${esc(o[L])}</p>${onde(o)}</article>`).join("\n    ")}
  </div>
  <div class="linhas">
    ${outros.filter((o) => !o.img).map((o) => `<article data-cat="${o.cat}"><div><h3>${nome(o)}</h3><p class="tec">${esc(o.stack)}</p></div><p>${esc(o[L])}</p>${onde(o)}</article>`).join("\n    ")}
  </div>
</section>
${janela(L)}`;
  return pagina({ L, rota: rotas.lista, titulo: t.titulo, descricao: t.descricao, corpo, classe: "lista" });
}

function numeros(b, L) {
  return `<dl class="numeros">${b.itens.map((i) => `<div><dt>${esc(i[L])}</dt><dd>${esc((L === "en" && i.nEn) || i.n)}</dd></div>`).join("")}</dl>`;
}

const blocos = {
  video: (b, L) => `<figure class="fig larga"><div class="video"><video muted loop playsinline preload="none" poster="/img/${b.capa}" data-video="/img/${b.src}" width="960" height="540" aria-label="${esc(b.alt[L])}"></video>${botaoVideo(L)}</div><figcaption>${esc(b.leg[L])}</figcaption></figure>`,
  fig: (b, L, i) => figura(b, L, { classe: "fig larga", cedo: i === 0 }),
  num: numeros,
  texto: (b, L) => `<section class="texto"><h2>${esc(b.h[L])}</h2><div>${paragrafos(b.p[L])}</div></section>`,
  lado: (b, L) => `<section class="lado"><div><h2>${esc(b.h[L])}</h2>${paragrafos(b.p[L])}</div>${ampliavel(b.img, b.alt[L], L, { sizes: "(min-width: 960px) 700px, 94vw" })}</section>`,
  par: (b, L, i) => `<div class="par">${b.figs.map((f) => figura(f, L, { sizes: MEIO, cedo: i === 0 })).join("")}</div>`,
  grade: (b, L) => `<section class="mapas"><h2>${esc(b.h[L])}</h2><div>${b.itens.map((i) => `<figure>${ampliavel(i.img, i[L], L, { sizes: "(min-width: 960px) 380px, 48vw" })}<figcaption>${esc(i[L])}</figcaption></figure>`).join("")}</div></section>`,
  passos: (b, L) => `<section class="passos"><h2>${esc(b.h[L])}</h2><ol>${b.itens.map((i) => `<li><h3>${esc(i[L][0])}</h3><p>${esc(i[L][1])}</p></li>`).join("")}</ol></section>`,
  medida: (b, L) => {
    const n = (v) => v.toLocaleString(L === "pt" ? "pt-BR" : "en-US"), maior = Math.max(...b.linhas.map((l) => l[1]));
    return `<section class="medida"><h2>${esc(b.h[L])}</h2><div><table><thead><tr>${b.cab[L].map((c, i) => `<th scope="col">${esc(c)}${i ? ` <small>(${esc(b.uni[L])})</small>` : ""}</th>`).join("")}</tr></thead><tbody>${b.linhas.map(([c, a, d]) => `<tr><th scope="row"><code>${esc(c)}</code></th><td style="--v:${(a / maior).toFixed(4)}">${n(a)}</td><td style="--v:${(d / maior).toFixed(4)}">${n(d)}</td></tr>`).join("")}</tbody></table><p class="tec">${esc(b.nota[L])}</p></div></section>`;
  },
};

function projeto(p, L) {
  const t = T[L].projeto, i = projetos.indexOf(p), prox = projetos[(i + 1) % projetos.length];
  const valor = (f) => f.links ? f.links.map(([r, u]) => externo(r, u)).join(" ") : esc(f[L][1]);
  const stack = (L === "en" && p.stackEn) || p.stack;
  const corpo = `<article class="caixa projeto">
  <header>
    <p class="voltar"><a href="${rotas.lista[L]}">${setas.esquerda}${esc(t.voltar)}</a></p>
    <h1>${esc(p.nome)}</h1>
    <p class="lead">${esc(p.resumo[L])}</p>
    <dl class="fatos">${p.fatos.map((f) => `<div><dt>${esc(f[L][0])}</dt><dd>${valor(f)}</dd></div>`).join("")}<div class="fatos-stack"><dt>${esc(t.stack)}</dt><dd>${esc(stack)}</dd></div></dl>
  </header>
  ${p.blocos.map((b, k) => blocos[b.t](b, L, k)).join("\n  ")}
  <nav class="proximo" aria-label="${esc(t.proximo)}"><a href="${link(prox, L)}"><span>${esc(t.proximo)}</span><strong>${esc(prox.nome)}</strong>${imagem(prox.capa, "", { sizes: "(min-width: 960px) 420px, 60vw" })}</a></nav>
</article>
${janela(L)}`;
  return pagina({ L, rota: rotas.projeto(p.slug), titulo: `${p.nome} | Matheus Barbedo`, descricao: p.resumo[L], corpo, classe: "pagina-projeto", og: p.slug, ogAlt: `${p.nome}: ${p.og[L]}` });
}

function erro() {
  const t = T.pt.erro, e = T.en.erro;
  const corpo = `<section class="caixa pagina-erro"><h1>${esc(t.h)}</h1><p class="lead">${esc(t.p)}</p><p><a class="botao" href="${rotas.lista.pt}">${esc(t.voltar)}</a></p><p lang="en">${esc(e.h)}. <a class="elo" href="${rotas.lista.en}">${esc(e.voltar)}</a></p></section>`;
  return pagina({ L: "pt", rota: rotas.home, titulo: t.titulo, descricao: t.p, corpo, semIndice: true });
}

function gravar(rota, html) {
  const arq = path.join(RAIZ, rota.endsWith("/") ? `${rota}index.html` : rota);
  fs.mkdirSync(path.dirname(arq), { recursive: true });
  fs.writeFileSync(arq, html);
}

for (const d of ["projetos", "en"]) fs.rmSync(path.join(RAIZ, d), { recursive: true, force: true });
const urls = [];
for (const L of ["pt", "en"]) {
  gravar(rotas.home[L], home(L));
  gravar(rotas.lista[L], lista(L));
  for (const p of projetos) gravar(rotas.projeto(p.slug)[L], projeto(p, L));
}
for (const r of [rotas.home, rotas.lista, ...projetos.map((p) => rotas.projeto(p.slug))]) for (const L of ["pt", "en"]) urls.push(`<url><loc>${SITE}${r[L]}</loc><xhtml:link rel="alternate" hreflang="pt-BR" href="${SITE}${r.pt}"/><xhtml:link rel="alternate" hreflang="en" href="${SITE}${r.en}"/></url>`);
gravar("404.html", erro());
gravar("projetos.html", `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Projetos | Matheus Barbedo</title><link rel="canonical" href="${SITE}/projetos/"><meta http-equiv="refresh" content="0; url=/projetos/"><p><a href="/projetos/">Projetos</a></p></html>\n`);
gravar("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`);
gravar("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`${urls.length} páginas, ${projetos.length} projetos com página e ${outros.length} na lista`);
