const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = (k) => k * k * (3 - 2 * k);
const TAU = Math.PI * 2;

function rng(s) {
  let v = s % 2147483647 || 1;
  return () => (v = (v * 16807) % 2147483647) / 2147483647;
}

const cores = new Map();
function cor(hex) {
  let v = cores.get(hex);
  if (v === undefined) {
    const n = parseInt(hex.slice(1), 16);
    v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    cores.set(hex, v);
  }
  return v;
}

const DIA = {
  ceu: ["#58a6db", "#7abbe5", "#9fd0ed", "#c2e1f0", "#dcebec", "#f4e9d3", "#ffd9a3"],
  astro: "#fff6d6", halo: ["#ffe9b0", "#ffe0a6", "#f9e2bd"],
  nuvem: { luz: "#ffffff", corpo: "#eef4f5", sombra: "#c9dde9", base: "#b9d2e2" },
  serra: ["#a8cbd9", "#8fbac9"],
  predio: [["#b4cdd8", "#9dbcca", "#8db0c0"], ["#dfe6e6", "#bfced4", "#93b1bf"]],
  janela: null,
  ponte: { topo: "#fbf8ef", corpo: "#d3d8d7", sombra: "#9aa9b0", pilar: "#dcdfdc", pilarSombra: "#93a3ab", poste: "#8b9ca5" },
  morro: { luz: "#7fb163", corpo: "#4f8a52", sombra: "#336a4b", fundo: "#27543f" },
  pedra: { luz: "#cdbba0", corpo: "#a59480", sombra: "#7b7067" },
  convento: { parede: "#fffaf0", sombra: "#d8d1c1", telha: "#cb6242", telhaSombra: "#9d4630", janela: "#5d6d77", muro: "#ebe4d4", muroSombra: "#c4bba9" },
  moreno: { luz: "#93bda1", corpo: "#74a493", sombra: "#5a8d80" },
  farol: ["#fffaf0", "#cfd3cf", "#c25a3c"],
  agua: ["#f2dcb6", "#bcd9da", "#86bfce", "#57a2b9", "#3a88a4", "#2a7390"],
  risco: ["#6db0c4", "#2f7c99"], brilho: ["#ffffff", "#d6eef1"], rastro: ["#fff3cf", "#ffe2a4"],
  pagina: "#f6f7f9",
};

const NOITE = {
  ceu: ["#05080f", "#080d1a", "#0b1527", "#102039", "#172f4b", "#27405a", "#54586b"],
  astro: "#f7efd6", halo: ["#1b3350", "#142842", "#0f2036"],
  nuvem: { luz: "#1c3048", corpo: "#13233a", sombra: "#0e1b30", base: "#0c182a" },
  serra: ["#14273c", "#0e1c2e"],
  predio: [["#101f33", "#0d1a2c", "#0d1a2c"], ["#0b1526", "#091120", "#091120"]],
  janela: ["#ffd27d", "#ffb45e", "#9ad4ff", "#ffe7b0"],
  ponte: { topo: "#4a5c74", corpo: "#22314a", sombra: "#141f33", pilar: "#26364f", pilarSombra: "#131d30", poste: "#33445c" },
  morro: { luz: "#1d3326", corpo: "#11211f", sombra: "#0b1718", fundo: "#081113" },
  pedra: { luz: "#a87f4e", corpo: "#5c4a38", sombra: "#1d2422" },
  convento: { parede: "#ffe9b4", sombra: "#e0aa61", telha: "#a4583a", telhaSombra: "#6d3a2a", janela: "#6b431f", muro: "#f0c27a", muroSombra: "#a8733e" },
  moreno: { luz: "#13253a", corpo: "#0d1b2c", sombra: "#0a1523" },
  farol: ["#8f9bab", "#5a6779", "#6d3a2a"],
  agua: ["#2a435c", "#182f49", "#102139", "#0b182b", "#08111f", "#060c17"],
  risco: ["#1c3551", "#0a1526"], brilho: ["#6f8fb0", "#3a5877"], rastro: ["#f1e6c6", "#9fa9ad"],
  pagina: "#0b0e15",
};

export const PALETAS = { dia: DIA, noite: NOITE };

class Tela {
  constructor(w, h, px) {
    this.w = w;
    this.h = h;
    this.px = px || new Uint32Array(w * h);
  }
  ponto(x, y, c) {
    x |= 0;
    y |= 0;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c;
  }
  bloco(x, y, l, a, c) {
    x = Math.round(x);
    y = Math.round(y);
    const x0 = Math.max(0, x), x1 = Math.min(this.w, x + Math.round(l)), y1 = Math.min(this.h, y + Math.round(a));
    for (let yy = Math.max(0, y); yy < y1; yy++) this.px.fill(c, yy * this.w + x0, yy * this.w + Math.max(x0, x1));
  }
  faixas(lista, y0, y1, miolo = 0.14) {
    const n = lista.length - 1;
    for (let y = y0; y < y1; y++) {
      const u = Math.pow((y - y0) / (y1 - y0), 0.86) * n, i = Math.min(n - 1, Math.floor(u));
      const k = clamp((u - i - miolo) / (1 - 2 * miolo));
      const a = cor(lista[i]), b = cor(lista[i + 1]);
      for (let x = 0; x < this.w; x++) this.px[y * this.w + x] = k > bay(x, y) ? b : a;
    }
  }
  disco(cx, cy, r, c, forca = 1) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y) / (r + 0.35);
      if (d <= 1 && (forca >= 1 || (1.04 - d) * forca * 1.5 > bay(cx + x, cy + y))) this.ponto(cx + x, cy + y, c);
    }
  }
}

// Onde o texto passa por cima, nuvem, estrela e avião somem em pontilhado.
function mascara(w, h, zonas) {
  const M = new Float32Array(w * h).fill(1), borda = 9;
  for (const [x0, y0, x1, y1] of zonas) {
    for (let y = Math.max(0, Math.floor(y0 - borda)); y < Math.min(h, y1 + borda); y++) for (let x = Math.max(0, Math.floor(x0 - borda)); x < Math.min(w, x1 + borda); x++) {
      const d = Math.max(x0 - x, x - x1, y0 - y, y - y1, 0) / borda, i = y * w + x;
      if (d < M[i]) M[i] = d;
    }
  }
  return M;
}

function geometria(w, h) {
  const estreito = w < 260;
  const agua = clamp(Math.round(h * (estreito ? 0.17 : 0.25)), 34, 64);
  const hz = h - agua;
  const k = estreito ? 0.86 : clamp(w / 480, 0.9, 1.25);
  const morro = Math.round(w * (estreito ? 0.74 : 0.795));
  return {
    w, h, hz, k, estreito, morro,
    alto: Math.round(62 * k),
    ponteA: Math.round(estreito ? -30 : w * 0.17),
    ponteM: Math.round(estreito ? w * 0.2 : w * 0.53),
    ponteB: Math.round(morro - 20 * k),
    vao: Math.round(34 * k),
    sol: [Math.round(estreito ? w * 0.42 : w * 0.6), hz - Math.round(52 * k)],
    lua: [Math.round(estreito ? w * 0.2 : w * 0.64), estreito ? hz - Math.round(104 * k) : Math.round(h * 0.42)],
  };
}

function perfil(pontos, k) {
  return (dx) => {
    const x = dx / k;
    if (x <= pontos[0][0] || x >= pontos.at(-1)[0]) return 0;
    for (let i = 1; i < pontos.length; i++) {
      const [bx, by] = pontos[i], [ax, ay] = pontos[i - 1];
      if (x <= bx) return lerp(ay, by, (x - ax) / (bx - ax)) * k;
    }
    return 0;
  };
}

const PENHA = perfil([[-66, 0], [-58, 5], [-51, 9], [-45, 20], [-39, 27], [-34, 39], [-28, 45], [-21, 55], [-15, 60], [17, 60], [23, 54], [30, 49], [37, 38], [46, 31], [54, 19], [64, 12], [76, 4], [84, 0]], 1);
const MORENO = perfil([[-92, 0], [-76, 7], [-62, 12], [-48, 25], [-36, 33], [-22, 43], [-10, 47], [4, 46], [18, 40], [34, 36], [52, 22], [70, 10], [90, 0]], 1);

function tabuleiro(G) {
  const alto = Math.round(40 * G.k), ya = G.hz - Math.round(7 * G.k), ym = G.hz - alto, yb = G.hz - Math.round(17 * G.k);
  return (x) => {
    if (x <= G.ponteM) return Math.round(lerp(ya, ym, suave(clamp((x - G.ponteA) / (G.ponteM - G.ponteA)))));
    return Math.round(lerp(ym, yb, suave(clamp((x - G.ponteM) / (G.ponteB - G.ponteM)))));
  };
}

function predios(T, G, P, lista, x0, x1, hMin, hMax, semente, chance, luzes) {
  const R = rng(semente), [a, b, c] = lista.map(cor);
  for (let x = Math.round(x0); x < x1;) {
    const l = 5 + ((R() * 7) | 0), alt = Math.round((hMin + R() * (hMax - hMin)) * G.k), y = G.hz - alt;
    T.bloco(x, y, l, alt, a);
    T.bloco(x + l - 2, y, 2, alt, b);
    if (R() < 0.35) T.bloco(x + 1, y - 2, 2, 2, b);
    for (let yy = y + 2; yy < G.hz - 2; yy += 3) for (let xx = x + 1; xx < x + l - 2; xx += 2) {
      if (P.janela) {
        if (R() < chance) {
          const tom = cor(P.janela[(R() * P.janela.length) | 0]);
          T.ponto(xx, yy, tom);
          luzes.push([xx, yy, tom, a, R() * TAU, R()]);
        }
      } else if (R() < 0.62) T.ponto(xx, yy, c);
    }
    x += l + (R() < 0.3 ? 2 + ((R() * 5) | 0) : 0);
  }
}

function mata(T, G, cx, forma, tons, semente, n, escala = 1) {
  const R = rng(semente), [luz, corpo, sombra, fundo] = tons.map(cor), k = G.k * escala;
  const alt = (dx) => forma(dx / k) * k;
  const de = Math.floor(-95 * k), ate = Math.ceil(95 * k);
  for (let dx = de; dx <= ate; dx++) {
    const a = alt(dx);
    if (a <= 0) continue;
    const ruga = ((Math.sin(dx * 0.9) + Math.sin(dx * 0.37 + 1.3)) * 0.8) | 0, topo = Math.round(G.hz - a + ruga);
    const inclina = alt(dx + 3) - alt(dx - 3);
    for (let y = topo; y < G.hz; y++) {
      const fundura = (y - topo) / Math.max(8, a);
      const crista = suave(clamp((dx / k + 13 + 5 * Math.sin(y * 0.21) + 3 * Math.sin(y * 0.53 + 1)) / 30));
      const s = 0.08 + 0.36 * crista + fundura * 0.5 - inclina * 0.03;
      T.ponto(cx + dx, y, s > 0.62 + (bay(cx + dx, y) - 0.5) * 0.24 ? (fundura + 0.09 * Math.sin(dx * 0.31) + 0.07 * Math.sin(dx * 0.83 + 2) > 0.8 ? fundo : sombra) : corpo);
    }
  }
  for (let i = 0; i < n; i++) {
    const dx = Math.round(lerp(de, ate, R())), a = alt(dx);
    if (a < 7) continue;
    const y = Math.round(G.hz - a + 3 + Math.pow(R(), 1.3) * (a - 6)), esq = dx < 6 * k;
    const c = esq ? (R() < 0.66 ? luz : corpo) : (R() < 0.35 ? corpo : fundo);
    const l = 3 + ((R() * 2) | 0);
    T.bloco(cx + dx, y, l, 1, c);
    T.bloco(cx + dx + 1, y - 1, l - 2, 1, c);
    if (R() < 0.5) T.bloco(cx + dx + 1, y + 1, l - 1, 1, esq ? sombra : fundo);
  }
  return alt;
}

function rocha(T, G, P, alt) {
  const [luz, corpo, sombra] = [P.pedra.luz, P.pedra.corpo, P.pedra.sombra].map(cor), k = G.k, R = rng(41);
  for (const [a, b, desce, fundo] of [[-35, -17, 2, 23], [-27, -10, 7, 30], [-47, -37, 3, 11]]) {
    for (let dx = Math.round(a * k); dx < b * k; dx++) {
      const m = (dx / k - a) / (b - a), topo = Math.round(G.hz - alt(dx) + desce * k + Math.sin(dx * 0.7) * 1.4);
      const compr = Math.round(fundo * k * Math.sin(Math.PI * clamp(m * 0.86 + 0.1)) * (0.72 + 0.28 * Math.sin(dx * 1.7)));
      for (let y = 0; y < compr; y++) {
        const v = y / Math.max(1, compr);
        T.ponto(G.morro + dx, topo + y, v < 0.22 ? luz : v + m * 0.35 > 0.82 ? sombra : corpo);
      }
    }
  }
  for (let i = 0; i < 9; i++) {
    const dx = Math.round(lerp(-32, -14, R()) * k), y = Math.round(G.hz - alt(dx) + (8 + R() * 14) * k);
    T.bloco(G.morro + dx, y, 2 + R() * 3, 1, sombra);
  }
}

function convento(T, G, P) {
  const c = Object.fromEntries(Object.entries(P.convento).map(([n, v]) => [n, cor(v)]));
  const x = G.morro, y = G.hz - Math.round(60 * G.k) + 1;
  T.bloco(x - 15, y - 3, 32, 5, c.muro);
  T.bloco(x + 9, y - 3, 8, 5, c.muroSombra);
  T.bloco(x - 15, y - 4, 32, 1, c.parede);
  for (let i = 0; i < 6; i++) T.bloco(x - 13 + i * 5, y - 1, 2, 3, c.muroSombra);
  T.bloco(x - 9, y - 13, 15, 9, c.parede);
  T.bloco(x + 6, y - 11, 9, 7, c.sombra);
  T.bloco(x + 6, y - 13, 10, 2, c.telhaSombra);
  T.bloco(x + 6, y - 14, 8, 1, c.telha);
  for (let i = 0; i < 6; i++) T.bloco(x - 10 + i, y - 14 - i, 17 - i * 2, 1, i < 5 ? c.telha : c.telhaSombra);
  T.bloco(x + 2, y - 17, 3, 3, c.telhaSombra);
  T.bloco(x - 14, y - 19, 5, 15, c.parede);
  T.bloco(x - 10, y - 19, 1, 15, c.sombra);
  T.bloco(x - 14, y - 20, 5, 1, c.telha);
  T.bloco(x - 13, y - 22, 3, 2, c.telha);
  T.bloco(x - 12, y - 25, 1, 3, c.muroSombra);
  T.bloco(x - 13, y - 17, 2, 3, c.janela);
  for (const [a, b] of [[-6, -10], [-2, -10], [2, -10], [8, -9], [12, -9]]) T.bloco(x + a, y + b, 1, 2, c.janela);
  T.bloco(x - 3, y - 7, 3, 3, c.janela);
}

function palmeira(T, x, y, alt, tronco, folha, balanco = 0) {
  for (let i = 0; i < alt; i++) T.ponto(x + (i > alt * 0.6 ? balanco : 0), y - i, tronco);
  const cx = x + balanco, cy = y - alt;
  for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [-2, 1], [2, 1], [-3, 2], [3, 2], [-1, -1], [1, -1], [-2, -1], [2, -1], [0, -1], [-3, 0], [3, 0]]) T.ponto(cx + a, cy + b, folha);
}

function ponte(T, G, P, yDe) {
  const c = Object.fromEntries(Object.entries(P.ponte).map(([n, v]) => [n, cor(v)]));
  const pes = [G.ponteM - Math.round(G.vao * 1.5), G.ponteM - Math.round(G.vao / 2), G.ponteM + Math.round(G.vao / 2), G.ponteM + Math.round(G.vao * 1.5)];
  const reflexo = [];
  const passo = Math.round(13 * G.k);
  for (let x = pes[0] - passo; x > G.ponteA; x -= passo) reflexo.push([x, 2]);
  for (let x = pes[3] + passo; x < G.ponteB; x += passo) reflexo.push([x, 2]);
  for (const [x] of reflexo) {
    T.bloco(x, yDe(x) + 2, 1, G.hz - yDe(x) - 1, c.pilar);
    T.bloco(x + 1, yDe(x) + 2, 1, G.hz - yDe(x) - 1, c.pilarSombra);
  }
  for (const x of pes) {
    for (const d of [-3, 2]) {
      T.bloco(x + d, yDe(x) + 3, 1, G.hz - yDe(x) - 1, c.pilar);
      T.bloco(x + d + 1, yDe(x) + 3, 1, G.hz - yDe(x) - 1, c.pilarSombra);
    }
    T.bloco(x - 5, G.hz - 1, 11, 3, c.corpo);
    T.bloco(x - 5, G.hz + 1, 11, 1, c.sombra);
    reflexo.push([x - 3, 3], [x + 2, 3]);
  }
  for (let x = Math.max(0, G.ponteA); x < G.ponteB; x++) {
    const y = yDe(x);
    let grossura = 2;
    for (const p of pes) {
      const d = Math.abs(x - p) / (G.vao * 0.5);
      if (d < 1) grossura = Math.max(grossura, 2 + Math.round(5 * G.k * (1 - d) * (1 - d)));
    }
    T.ponto(x, y, c.topo);
    T.bloco(x, y + 1, 1, grossura, c.corpo);
    T.ponto(x, y + 1 + grossura, c.sombra);
  }
  const postes = [];
  for (let x = Math.max(4, G.ponteA + 6); x < G.ponteB - 4; x += Math.round(11 * G.k)) {
    T.bloco(x, yDe(x) - 3, 1, 3, c.poste);
    postes.push([x, yDe(x) - 4]);
  }
  return { reflexo, postes };
}

function nuvens(G, semente, noite) {
  const R = rng(semente), lista = [];
  const n = G.estreito ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const longe = i % 3 === 2, l = Math.round((longe ? 16 : 26) + R() * 20), bolhas = [];
    const m = longe ? 4 : 5 + ((R() * 3) | 0);
    for (let b = 0; b < m; b++) {
      const u = (b + 0.5) / m, r = Math.round((longe ? 2.5 : 4) + Math.sin(u * Math.PI) * (longe ? 3 : 5.5) * (0.7 + R() * 0.5));
      bolhas.push([Math.round((u - 0.5) * l), r]);
    }
    const meia = (l >> 1) + 10, perfil = new Uint8Array(meia * 2 + 1);
    for (const [bx, r] of bolhas) for (let q = -r; q <= r; q++) {
      const i = meia + bx + q, a = Math.round(Math.sqrt(r * r - q * q) * 1.05);
      if (i >= 0 && i < perfil.length && a > perfil[i]) perfil[i] = a;
    }
    lista.push({ x: ((i + 0.2 + R() * 0.6) / n) * (G.w + 90), y: Math.round(G.hz * (G.estreito ? 0.6 + (((i * 3) % n) / n) * 0.16 : noite ? 0.46 + R() * 0.24 : longe ? 0.55 + R() * 0.16 : 0.13 + (((i * 5) % n) / n) * 0.36)), perfil, meia, v: longe ? 0.35 : 0.7 + R() * 0.5, longe });
  }
  return lista;
}

function pintaNuvem(T, n, x, P, M) {
  const luz = cor(P.nuvem.luz), corpo = cor(P.nuvem.corpo), sombra = cor(P.nuvem.sombra), base = cor(P.nuvem.base);
  const { perfil: pf, meia } = n;
  const coluna = (xx, y, a, c) => {
    if (xx < 0 || xx >= T.w) return;
    for (let yy = Math.max(0, y); yy < Math.min(T.h, y + a); yy++) if (M[yy * T.w + xx] > bay(xx, yy)) T.px[yy * T.w + xx] = c;
  };
  for (let i = 0; i < pf.length; i++) {
    const a = pf[i];
    if (!a) continue;
    const xx = x - meia + i;
    if (n.longe) {
      coluna(xx, n.y - a, a, sombra);
      continue;
    }
    const sobe = a - (pf[i - 1] || 0), desce = a - (pf[i + 1] || 0), aba = Math.min(a, Math.max(1, Math.round(a * 0.3)));
    coluna(xx, n.y - a, a, corpo);
    coluna(xx, n.y - a, sobe >= 0 ? aba + Math.max(0, sobe) : Math.max(1, aba - 2), luz);
    if (desce > 1) coluna(xx, n.y - a + 1, desce, corpo);
    const barriga = Math.max(1, Math.round(a * 0.24));
    coluna(xx, n.y - barriga, barriga, sombra);
    if (bay(xx, n.y - barriga - 1) < 0.5 && a > 4) coluna(xx, n.y - barriga - 1, 1, sombra);
    if (a > 3 && bay(xx, n.y) < 0.45) coluna(xx, n.y, 1, base);
  }
}

export function criarCena(w, h, tema, zonas = []) {
  const P = PALETAS[tema], G = geometria(w, h), noite = tema === "noite", fundo = new Tela(w, h), frente = new Tela(w, h), luzes = [];
  const [lx, ly] = G.lua, lr = Math.round(10 * G.k);
  const M = mascara(w, h, noite ? [...zonas, [lx - lr, ly - lr, lx + lr, ly + lr]] : zonas), livre = (x, y) => M[(y | 0) * w + (x | 0)] >= 1;
  const yDe = tabuleiro(G);
  fundo.faixas(P.ceu, 0, G.hz + 1);
  const [ax, ay] = noite ? G.lua : G.sol, raio = Math.round((noite ? 7 : 11) * Math.min(1.1, G.k));
  if (noite) {
    fundo.disco(ax, ay, raio * 3, cor(P.halo[0]), 0.5);
    for (let y = -raio; y <= raio; y++) for (let x = -raio; x <= raio; x++) if (Math.hypot(x, y) <= raio + 0.3 && Math.hypot(x + raio * 0.52, y + raio * 0.3) > raio * 0.94) fundo.ponto(ax + x, ay + y, cor(P.astro));
  } else {
    fundo.disco(ax, ay, raio * 5, cor(P.halo[2]), 0.5);
    fundo.disco(ax, ay, Math.round(raio * 2.4), cor(P.halo[0]), 0.8);
    fundo.disco(ax, ay, raio, cor(P.astro));
  }
  const transp = 0;
  const serra = (base, amp, c, f, s) => {
    const R = rng(s), fa = R() * 9;
    for (let x = 0; x < w; x++) {
      const alt = amp * G.k * (0.55 + 0.3 * Math.sin(x * f + fa) + 0.2 * Math.sin(x * f * 2.7 + fa * 2) + 0.07 * Math.sin(x * f * 7.1));
      if (alt > 0) frente.bloco(x, Math.round(base - alt), 1, Math.ceil(alt) + 1, cor(c));
    }
  };
  frente.px.fill(transp);
  serra(G.hz, 17, P.serra[0], 0.021, 7);
  serra(G.hz, 10, P.serra[1], 0.034, 19);
  if (!G.estreito) predios(frente, G, P, P.predio[0], w * 0.6, w, 10, 25, 77, 0.46, luzes);
  else predios(frente, G, P, P.predio[0], 0, w, 7, 19, 77, 0.4, luzes);
  if (!G.estreito) predios(frente, G, P, P.predio[1], 0, w * 0.15, 6, 17, 23, 0.5, luzes);
  mata(frente, G, Math.round(w * (G.estreito ? 1.06 : 0.985)), MORENO, [P.moreno.luz, P.moreno.corpo, P.moreno.sombra, P.moreno.sombra], 5, 90, 0.98);
  const { reflexo, postes } = ponte(frente, G, P, yDe);
  const alt = mata(frente, G, G.morro, PENHA, [P.morro.luz, P.morro.corpo, P.morro.sombra, P.morro.fundo], 12, 230);
  rocha(frente, G, P, alt);
  const tronco = cor(noite ? P.pedra.corpo : "#8a7357"), folha = cor(noite ? P.morro.luz : P.morro.sombra);
  palmeira(frente, G.morro + 21, G.hz - Math.round(alt(21)) + 1, 8, tronco, folha, 1);
  palmeira(frente, G.morro + 26, G.hz - Math.round(alt(26)) + 1, 6, tronco, folha);
  palmeira(frente, G.morro - 19, G.hz - Math.round(alt(-19)) + 1, 6, tronco, folha, -1);
  convento(frente, G, P);
  const fx = Math.round(w * 0.915), farol = P.farol.map(cor);
  if (!G.estreito) {
    frente.bloco(fx - 5, G.hz - 3, 13, 3, cor(P.pedra.sombra));
    frente.bloco(fx, G.hz - 13, 3, 10, farol[0]);
    frente.bloco(fx + 2, G.hz - 13, 1, 10, farol[1]);
    frente.bloco(fx - 1, G.hz - 14, 5, 1, farol[1]);
    frente.bloco(fx, G.hz - 16, 3, 2, noite ? cor("#ffe7b0") : farol[1]);
    frente.bloco(fx, G.hz - 17, 3, 1, farol[2]);
  }
  if (noite) for (let y = -26; y <= 14; y++) for (let x = -34; x <= 34; x++) {
    const d = Math.hypot(x / 34, y / 24), i = (G.hz - Math.round(60 * G.k) + y) * w + G.morro + x;
    if (d < 1 && frente.px[i] !== transp && y > 1 && (1 - d) * 0.8 > bay(G.morro + x, y & 3)) frente.px[i] = cor(P.pedra.corpo);
  }

  const mar = new Tela(w, h);
  mar.faixas(P.agua, G.hz, h, 0.3);
  const R = rng(77);
  for (let i = 0; i < w * 0.55; i++) {
    const y = G.hz + 3 + Math.pow(R(), 0.8) * (h - G.hz - 4), k = (y - G.hz) / (h - G.hz);
    mar.bloco(R() * w, y, 3 + R() * (5 + 14 * k), 1, cor(P.risco[R() < 0.5 ? 0 : 1]));
  }

  const NUV = nuvens(G, noite ? 31 : 14, noite);
  const estrelas = Array.from({ length: Math.round(w * 0.3) }, () => [R() * w, Math.pow(R(), 1.25) * (G.hz - 46), R() * TAU, 2 + R() * 5, ["#ffffff", "#bcd7ff", "#ffe9c4"][(R() * 3) | 0], R()]).filter(([x, y]) => livre(x, y));
  const brilhos = Array.from({ length: Math.round(w * 0.22) }, () => [R() * w, G.hz + 4 + R() * (h - G.hz - 10), 1 + ((R() * 4) | 0), R() * TAU, 0.6 + R() * 1.4]);
  const carros = Array.from({ length: G.estreito ? 5 : 11 }, (_, i) => ({ f: R(), v: 0.012 + R() * 0.01, volta: i % 2 === 0 }));
  const bando = Array.from({ length: 6 }, (_, i) => [i * 7 + R() * 4, Math.abs(i - 2) * 3 + R() * 2, R() * TAU]);
  const tela = new Tela(w, h);

  return (t) => {
    const T = tela, px = T.px;
    px.set(fundo.px);
    if (noite) for (const [x, y, f, n, c, b] of estrelas) {
      const v = Math.sin(t * n * 0.4 + f);
      if (v > -0.7) T.ponto(x, y, cor(c));
      if (b > 0.93 && v > 0.45) for (const [a, d] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) T.ponto(x + a, y + d, cor("#7f9cc4"));
    }
    for (const n of NUV) {
      const L = w + 90, x = Math.round(((n.x + t * n.v) % L) - 45);
      pintaNuvem(T, n, x, P, M);
    }
    if (!noite) {
      // o bando sai de trás do morro, cruza a frente do sol e desce até sumir atrás dos prédios
      const bx = G.morro - (((t - 9) * 12 + G.morro * 0.24) % (G.morro * 1.9 + 60));
      const by = G.hz * ((G.estreito ? 0.66 : 0.69) + (G.estreito ? 0.2 : 0.3) * Math.pow(clamp(1 - bx / G.morro), 1.6));
      if (bx > -60) for (const [dx, dy, f] of bando) {
        const x = bx + dx, y = by + dy + Math.sin(t * 0.8 + f) * 2, a = Math.sin(t * 9 + f) > 0 ? -1 : 0;
        T.ponto(x, y, cor("#3f6b84"));
        T.ponto(x - 1, y + a, cor("#3f6b84"));
        T.ponto(x + 1, y + a, cor("#3f6b84"));
      }
    }
    const f = frente.px;
    for (let i = 0, fim = (G.hz + 3) * w; i < fim; i++) if (f[i] !== transp) px[i] = f[i];
    for (let y = G.hz; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (y < G.hz + 3 && f[i] !== transp) continue;
      px[i] = mar.px[i];
      const d = y - G.hz, topo = G.hz - Math.round(d * 1.34), dx = ((d >> 1) & 1) ^ (Math.floor(t * 2.4 + d * 0.5) & 1) ? 1 : 0;
      if (d > 1 && topo > 0 && d < G.alto * 0.62) {
        const o = f[topo * w + clamp(x + dx, 0, w - 1)];
        if (o !== transp && d < 30 * G.k && (1 - d / (30 * G.k)) * 0.92 > bay((x + ((d * 7) % 11)) >> 2, y + ((x >> 4) & 1))) px[i] = misturaReflexo(o, noite);
      }
    }
    for (const [x, y0] of reflexo) for (let d = 2; d < y0 * 6 * G.k; d++) if ((d + Math.floor(t * 2)) % 3) T.ponto(x + (((d >> 1) + Math.floor(t * 2)) & 1), G.hz + 1 + d, cor(noite ? P.ponte.corpo : P.ponte.sombra));

    const [rx] = noite ? G.lua : G.sol;
    for (let y = G.hz + 2; y < h; y += 2) {
      const k = (y - G.hz) / (h - G.hz), l = (noite ? 3 : 6) + k * (noite ? 12 : 26) * (0.6 + 0.4 * Math.sin(t * 1.3 + y * 1.1));
      const desvio = Math.sin(t * 0.9 + y * 0.8) * (1 + k * 3);
      if (Math.sin(y * 2.1 + t * 1.7) > -0.35 + k * 0.5) T.bloco(rx - l / 2 + desvio, y, l * (1 - k * 0.45), 1, cor(P.rastro[k < 0.4 ? 0 : 1]));
    }
    for (const [x, y, l, fa, v] of brilhos) {
      const s = Math.sin(t * v + fa);
      if (s > 0.35) T.bloco(x + s * 2, y, s > 0.75 ? l + 1 : l, 1, cor(P.brilho[s > 0.75 ? 0 : 1]));
    }

    for (const c of carros) {
      const u = (c.f + t * c.v * 0.55) % 1, x = Math.round(lerp(Math.max(0, G.ponteA), G.ponteB, c.volta ? 1 - u : u)), y = yDe(x) - 1;
      if (y < 1 || f[y * w + x] !== transp) continue;
      if (noite) {
        T.bloco(x, y, 2, 1, cor(c.volta ? "#fff6d8" : "#ff5a48"));
      } else T.bloco(x, y, 2, 1, cor(c.volta ? "#c25a3c" : "#51646f"));
    }
    if (noite) {
      for (const [x, y] of postes) {
        if (f[y * w + x] !== transp) continue;
        T.ponto(x, y, cor("#ffe0a0"));
        for (const [a, b] of [[-1, 0], [1, 0], [0, -1]]) T.ponto(x + a, y + b, cor("#8a6a42"));
        for (let d = 3; d < 17 * G.k; d += 2) if (Math.sin(d * 1.9 + t * 2.6 + x) > -0.1) T.ponto(x + (Math.sin(d + t * 1.8 + x) > 0.4 ? 1 : 0), G.hz + d, cor(d < 8 * G.k ? "#d9a964" : "#6f5638"));
      }
      for (const [x, y, c, a, fa, r] of luzes) if (r < 0.12 && Math.sin(t * 0.35 + fa) > 0.4) T.ponto(x, y, a);
      const pulso = t % 6;
      if (!G.estreito && pulso < 0.5) {
        for (let r = 0; r < 5; r++) for (const [a, b] of [[r, 0], [-r, 0], [0, r > 2 ? 0 : r], [0, r > 2 ? 0 : -r]]) T.ponto(fx + 1 + a, G.hz - 15 + b, cor("#fff6d8"));
        for (let x = 6; x < 46; x++) for (let s = -1; s <= 1; s++) if (0.42 - x * 0.007 > bay(x, s + 1)) T.ponto(fx + 1 - x, G.hz - 15 + s * (x >> 4), cor("#d9c48e"));
      }
      const av = (t * 3.1) % (w * 2.2);
      if (av < w) {
        const x = w - av, y = G.hz * 0.3 + av * 0.05;
        if (livre(x, y)) {
          T.ponto(x, y, cor("#cfd8e6"));
          if (Math.floor(t * 1.6) % 2) T.ponto(x + 1, y, cor("#ff5a48"));
        }
      }
    }

    const nx = G.estreito ? w * 0.12 : w * 0.3, ny = G.hz + 1, casco = cor(noite ? "#0a1220" : "#6d4a45"), casa = cor(noite ? "#1b2a40" : "#efe9dc");
    T.bloco(nx, ny - 3, 26, 3, casco);
    T.bloco(nx + 1, ny, 24, 1, casco);
    T.bloco(nx + 20, ny - 8, 4, 5, casa);
    T.bloco(nx + 21, ny - 10, 2, 2, cor(noite ? "#33445c" : "#c25a3c"));
    if (noite) {
      T.ponto(nx + 1, ny - 4, cor("#ffd27d"));
      T.ponto(nx + 21, ny - 6, cor("#ffe7b0"));
      T.ponto(nx + 23, ny - 6, cor("#ffe7b0"));
    } else for (let i = 0; i < 4; i++) T.bloco(nx + 3 + i * 4, ny - 4, 2, 1, cor("#8d6660"));

    const vx = Math.round((w * 0.2 + t * 0.9) % (w + 30)) - 15, vy = G.hz + Math.round((h - G.hz) * 0.42) + (Math.sin(t * 1.4) > 0 ? 0 : 1);
    const vela = cor(noite ? "#5b6d86" : "#fffaf0"), velaS = cor(noite ? "#3d4e66" : "#d8e2e4");
    for (let i = 0; i < 9; i++) {
      T.bloco(vx + 1, vy - 11 + i, Math.max(1, Math.round(i * 0.62)), 1, vela);
      if (i > 2) T.bloco(vx - Math.round((i - 2) * 0.55), vy - 11 + i, Math.max(1, Math.round((i - 2) * 0.55)), 1, velaS);
    }
    T.bloco(vx - 4, vy - 1, 11, 2, cor(noite ? "#0a1220" : "#a5493a"));
    T.bloco(vx - 3, vy + 1, 9, 1, cor(noite ? "#0a1220" : "#7d3a33"));
    if (noite) T.ponto(vx, vy - 12, cor("#ffd27d"));

    const some = Math.round(clamp((h - G.hz) * 0.2, 7, 13)), pagina = cor(P.pagina);
    for (let y = h - some; y < h; y++) for (let x = 0; x < w; x++) if ((y - (h - some) + 1) / some > bay(x, y)) px[y * w + x] = pagina;
    return px;
  };
}

const memoReflexo = new Map();
function misturaReflexo(c, noite) {
  const chave = noite ? c + 1 : -c;
  let v = memoReflexo.get(chave);
  if (v === undefined) {
    const alvo = noite ? [8, 17, 31] : [58, 128, 152], k = noite ? 0.42 : 0.46;
    const r = Math.round(lerp(c & 255, alvo[0], k)), g = Math.round(lerp((c >> 8) & 255, alvo[1], k)), b = Math.round(lerp((c >> 16) & 255, alvo[2], k));
    v = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
    memoReflexo.set(chave, v);
  }
  return v;
}

function zonasDeTexto(textos, area, s) {
  const zonas = [];
  for (const el of textos) {
    const barra = el.closest("header"), topo = barra ? barra.getBoundingClientRect().top : area.top, faixa = document.createRange();
    faixa.selectNodeContents(el);
    const b = (el.matches("a, button") ? el : faixa).getBoundingClientRect();
    if (b.width) zonas.push([(b.left - area.left) / s - 2, (b.top - topo) / s - 1, (b.right - area.left) / s + 2, (b.bottom - topo) / s + 1]);
  }
  return zonas;
}

export function ligarCena(canvas, { tema, textos = [] }) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const parado = matchMedia("(prefers-reduced-motion: reduce)");
  const QUADRO = 1000 / 12;
  let cena, img, w = 0, h = 0, zonas = [], atual = tema, ultimo = -1e9, antes = null, passo = 0, visivel = true, pedido = 0;
  let inicio = performance.now() - 9000, paradaEm = 0;

  function medir() {
    const r = canvas.parentElement.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const s = r.width < 700 ? 2 : r.width < 1500 ? 3 : r.width < 2200 ? 4 : 5;
    const nw = Math.ceil(r.width / s), nh = Math.ceil(r.height / s);
    if (nw === w && nh === h) return false;
    w = nw;
    h = nh;
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${w * s}px`;
    canvas.style.height = `${h * s}px`;
    img = ctx.createImageData(w, h);
    zonas = zonasDeTexto(textos, r, s);
    cena = criarCena(w, h, atual, zonas);
    antes = null;
    canvas.dataset.escala = String(s * dpr);
    return true;
  }

  function pintar(agora) {
    const px = cena(parado.matches ? 9 : ((paradaEm || agora) - inicio) / 1000), destino = new Uint32Array(img.data.buffer);
    destino.set(px);
    if (antes) {
      passo += 1;
      const k = passo / 9;
      if (k >= 1) antes = null;
      else for (let i = 0; i < destino.length; i++) if (bay(i % w, (i / w) | 0) > k) destino[i] = antes[i];
    }
    ctx.putImageData(img, 0, 0);
  }

  function rodar(agora) {
    pedido = 0;
    if (!visivel || document.hidden) return;
    if (agora - ultimo >= QUADRO - 4) {
      ultimo = agora;
      pintar(agora);
    }
    if ((!parado.matches && !paradaEm) || antes) pedido = requestAnimationFrame(rodar);
  }
  const acordar = () => { if (!pedido) pedido = requestAnimationFrame(rodar); };

  medir();
  pintar(performance.now());
  canvas.dataset.pronta = "1";
  new ResizeObserver(() => { if (medir()) pintar(performance.now()); }).observe(canvas.parentElement);
  document.fonts?.ready.then(() => { w = 0; medir(); pintar(performance.now()); });
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) acordar(); }).observe(canvas);
  document.addEventListener("visibilitychange", acordar);
  parado.addEventListener("change", acordar);
  acordar();

  return {
    pausar(sim) {
      if (sim === !!paradaEm) return;
      if (sim) paradaEm = performance.now();
      else {
        inicio += performance.now() - paradaEm;
        paradaEm = 0;
        acordar();
      }
    },
    trocar(novo) {
      if (novo === atual) return;
      antes = new Uint32Array(img.data.buffer).slice();
      passo = 0;
      atual = novo;
      cena = criarCena(w, h, atual, zonas);
      acordar();
    },
  };
}
