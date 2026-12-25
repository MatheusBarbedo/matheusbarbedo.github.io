const raiz = document.documentElement;
const $ = (s, onde = document) => onde.querySelector(s);
const $$ = (s, onde = document) => [...onde.querySelectorAll(s)];
const pouco = matchMedia("(prefers-reduced-motion: reduce)");
const guarda = {
  ler: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  por: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};

const menu = $("#menu");
menu?.addEventListener("click", (e) => {
  if (e.target.closest("a") && menu.matches(":popover-open")) menu.hidePopover();
});

let cena = null;
const cor = $('meta[name="theme-color"]');
function vestir(tema) {
  raiz.dataset.tema = tema;
  cor?.setAttribute("content", tema === "noite" ? "#0b0e15" : "#f6f7f9");
  cena?.trocar(tema);
}
vestir(raiz.dataset.tema || "dia");

$("#tema")?.addEventListener("click", () => {
  const novo = raiz.dataset.tema === "noite" ? "dia" : "noite";
  guarda.por("tema", novo);
  vestir(novo);
});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  if (!guarda.ler("tema")) vestir(e.matches ? "noite" : "dia");
});

const pausa = $("#pausa");
function pausarCena(sim) {
  cena.pausar(sim);
  pausa.toggleAttribute("data-parada", sim);
  pausa.setAttribute("aria-label", sim ? pausa.dataset.tocar : pausa.dataset.pausar);
}
pausa?.addEventListener("click", () => {
  const sim = !pausa.hasAttribute("data-parada");
  guarda.por("cena", sim ? "parada" : "viva");
  pausarCena(sim);
});

const tela = $("#cena");
if (tela) import(tela.dataset.cena).then((m) => { cena = m.ligarCena(tela, { tema: raiz.dataset.tema, textos: $$(".topo a, .topo button, .heroi-texto > :not(.acoes), .acoes a") });
  pausa.hidden = pouco.matches;
  if (guarda.ler("cena") === "parada") pausarCena(true);
}).catch(() => {});

const sugestao = $("#sugestao");
if (sugestao && !guarda.ler("idioma") && !navigator.language.toLowerCase().startsWith("pt")) {
  sugestao.hidden = false;
  $("button", sugestao).addEventListener("click", () => {
    guarda.por("idioma", "pt");
    sugestao.hidden = true;
  });
}

const aparece = new IntersectionObserver((itens) => {
  for (const i of itens) if (i.isIntersecting) {
    i.target.classList.add("visto");
    aparece.unobserve(i.target);
  }
}, { rootMargin: "0px 0px -8% 0px" });
$$(".revela").forEach((el) => aparece.observe(el));

const economia = navigator.connection?.saveData;
const parados = new WeakSet();
const videos = new IntersectionObserver((itens) => {
  for (const { target: v, isIntersecting } of itens) {
    if (!isIntersecting) v.pause();
    else if (!pouco.matches && !economia && !parados.has(v)) tocar(v);
  }
}, { threshold: 0.25 });
function tocar(v) {
  if (!v.src) v.src = `${v.dataset.video}-${v.clientWidth > 760 ? 1280 : 960}.mp4`;
  v.play().catch(() => {});
}
$$("video[data-video]").forEach((v) => {
  videos.observe(v);
  const b = v.closest(".video").querySelector(".video-botao");
  if (!b) return;
  const rotulo = () => { b.textContent = v.paused ? b.dataset.tocar : b.dataset.pausar; };
  v.addEventListener("play", rotulo);
  v.addEventListener("pause", rotulo);
  rotulo();
  b.addEventListener("click", () => {
    if (v.paused) { parados.delete(v); tocar(v); } else { parados.add(v); v.pause(); }
  });
});

const copiar = $("#copiar");
copiar?.addEventListener("click", async () => {
  const antes = copiar.textContent;
  try {
    await navigator.clipboard.writeText(copiar.dataset.email);
    copiar.textContent = $("#copiado").textContent = copiar.dataset.feito;
    setTimeout(() => { copiar.textContent = antes; $("#copiado").textContent = ""; }, 1800);
  } catch { location.href = `mailto:${copiar.dataset.email}`; }
});

const filtros = $$("[data-filtro]");
function filtrar(id) {
  for (const b of filtros) b.setAttribute("aria-pressed", String(b.dataset.filtro === id));
  for (const a of $$("[data-cat]")) a.hidden = id !== "todos" && a.dataset.cat !== id;
  const visiveis = (onde) => $$(`${onde} [data-cat]`).filter((a) => !a.hidden);
  for (const onde of [".mais", ".linhas"]) $(onde).hidden = !visiveis(onde).length;
  $("#mais").hidden = !visiveis(".mais").length && !visiveis(".linhas").length;
  const cartoes = visiveis(".grade-projetos");
  for (const c of $$(".grade-projetos .cartao")) {
    const grande = c === cartoes[0] && cartoes.length % 2 === 1;
    c.classList.toggle("grande", grande);
    $("img", c).sizes = grande ? "(min-width: 1280px) 1200px, 94vw" : "(min-width: 960px) 580px, 94vw";
  }
}
filtros.forEach((b) => b.addEventListener("click", () => {
  filtrar(b.dataset.filtro);
  history.replaceState(null, "", b.dataset.filtro === "todos" ? location.pathname : `#${b.dataset.filtro}`);
}));
if (filtros.length && filtros.some((b) => b.dataset.filtro === location.hash.slice(1))) filtrar(location.hash.slice(1));

let dialogo = $("#ampliada");
function ampliar(link) {
  if (!dialogo?.showModal) return false;
  const img = $("img", dialogo), foto = $("img", link);
  img.src = link.href;
  img.alt = foto.alt;
  $("p", dialogo).textContent = link.closest("figure")?.querySelector("figcaption")?.textContent || foto.alt;
  dialogo.showModal();
  return true;
}
$$(".zoom").forEach((a) => a.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  if (ampliar(a)) e.preventDefault();
}));
dialogo?.addEventListener("click", (e) => { if (e.target.tagName !== "IMG") dialogo.close(); });
