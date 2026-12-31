// ─────────────────────────────────────────────────────────────
// GROTTE — disegna in pixel art l'interno delle gallerie: pavimento illuminato dalle torce,
// pareti di roccia, di miniera o di cripta, varchi verso la luce e arredi
// ─────────────────────────────────────────────────────────────

import { campo, lim, pietre } from "./edifici";
import { CASELLA_PX } from "./mondo";
import { TAVOLOZZA, caso, colore, contorna, grana, macchie, masso, ombra, punto, ramo, toni, vuota, type Figura, type Rampa } from "./natura";
import { pavimento, type Sotterraneo, type Tema } from "./sotterraneo";

const LATO = CASELLA_PX * 5;               // come un riquadro di terreno
const ALTA = 126;                          // altezza di una parete, in pixel disegnati
const { legno } = TAVOLOZZA;
const FUOCO = toni("6a1c14 a83418 e06820 f49a30 fcd060 fff4b8"), OSSO = toni("3a322c 6a5e50 98897a c0b29a dcd2b8 f2ecd8"), FERRO = toni("14141c 2a2c36 444854 646a76 8c929c bcc2c8"), ORO = toni("4a2a1a 80502a b8842f dcae48 f0d070 fff0b0");
const VIOLA = toni("2a1650 4c2890 7a48d0 a878f0 d0b0ff f4e8ff"), AZZURRO = toni("12344e 1c5a7a 2c8cac 58bcd0 9ce4e8 e8ffff");
// Pietra delle pareti e del pavimento per ogni tema: grotta, miniera, cripta
const MURI: Rampa[] = [toni("16161f 262a35 3a414c 525a62 727a7c 9a9f98"), toni("1c1418 33262a 4e3c38 6b5548 8a705a b0967a"), toni("14161f 252a38 3a4252 545e6e 76808c a0a8ac")];
const SUOLI: Rampa[] = [toni("1a1a22 2a2d36 3d424a 51575a 686d6a 85877e"), toni("20171a 382a28 523f36 6b5545 846c56 a08a6e"), toni("181a24 292e3a 3c4450 525b66 6a737a 8a9290")];
const VUOTO: Rampa = toni("07070c 0c0c13 14141d 20212c 30323e 454854");
const RAGGIO_LUCE = 230;                   // pixel illuminati attorno a una torcia
const GRADI = 9;                           // livelli di luce: pochi, per restare nello stile a pixel

// ── Pavimento ─────────────────────────────────────────────────

// Tono di un punto del pavimento, da 0 a 5
function tonoSuolo(tema: Tema, X: number, Y: number): number {
  const m = macchie(X, Y, 26, 501) * 0.6 + macchie(X, Y, 7, 502) * 0.4;
  if (tema === 2) {
    // Lastre a file sfalsate, alcune scheggiate
    const r = Math.floor(Y / 28), u = X + (r % 2) * 22, c = Math.floor(u / 44), dx = u - c * 44, dy = Y - r * 28, id = grana(c, r, 503);
    if (dx < 2 || dy < 2) return 0;
    if (id > 0.86 && macchie(X, Y, 9, 504) > 0.56) return 1;
    return 2.1 + id * 0.9 + (dx < 4 || dy < 4 ? 0.9 : dx > 41 || dy > 25 ? -0.8 : 0) + (m - 0.5) * 1.4;
  }
  const crepa = Math.abs(macchie(X, Y, 34, 505) - 0.5) < 0.012 ? -1.4 : 0, sasso = grana(X >> 2, Y >> 2, 506) > 0.975 ? 1.3 : 0;
  return 2.3 + (m - 0.5) * 4 + crepa + sasso;
}

// Disegna un riquadro del sotterraneo poche righe alla volta, come il terreno di superficie
export function* disegnaGrotta(s: Sotterraneo, colonna: number, riga: number): Generator<void, Uint32Array> {
  const X0 = colonna * LATO, Y0 = riga * LATO, px = new Uint32Array(LATO * LATO), suolo = SUOLI[s.tema], C = CASELLA_PX, morbido = s.tema === 2 ? 0 : 9;
  const luci = s.luci.filter((q) => q.x > X0 - RAGGIO_LUCE && q.x < X0 + LATO + RAGGIO_LUCE && q.y > Y0 - RAGGIO_LUCE && q.y < Y0 + LATO + RAGGIO_LUCE);
  // Dice se in un punto, in pixel, si cammina
  const piano = (x: number, y: number) => pavimento(s, Math.floor(x / C), Math.floor(y / C));
  for (let y = 0; y < LATO; y++) {
    if (y % 24 === 23) yield;
    for (let x = 0; x < LATO; x++) {
      const X = X0 + x, Y = Y0 + y, w = morbido * macchie(X, Y, 13, 507), dentro = piano(X, Y) || (w > 1 && (piano(X - w, Y) || piano(X + w, Y) || piano(X, Y - w)));
      let c: number;
      if (!dentro) {
        // Cima della roccia: quasi nera, con un bordo appena visibile verso il pavimento
        const o = w + 7, bordo = piano(X - o, Y) || piano(X + o, Y) || piano(X, Y - o), bordo2 = piano(X - o - 7, Y) || piano(X + o + 7, Y) || piano(X, Y - o - 7);
        c = VUOTO[lim((bordo ? 4 : bordo2 ? 2.4 : 0.6) + (macchie(X, Y, 8, 508) - 0.5) * 1.6)];
        px[y * LATO + x] = c;
        continue;
      }
      // Il pavimento è più scuro ai piedi delle pareti
      const piede = !piano(X, Y - 12) ? -1.3 : !piano(X, Y - 24) || !piano(X - 7, Y) || !piano(X + 7, Y) ? -0.6 : 0;
      c = suolo[lim(tonoSuolo(s.tema, X, Y) + piede)];
      let luce = 0;
      for (const q of luci) luce = Math.max(luce, 1 - Math.hypot(X - q.x, (Y - q.y) * 1.15) / RAGGIO_LUCE);
      const l = Math.floor((luce * 0.9 + (grana(X >> 1, Y >> 1, 509) - 0.5) * 0.09) * GRADI) / GRADI, k = 0.74 + Math.max(0, l) * 0.62;
      const r = Math.min(255, (c & 255) * (k + Math.max(0, l) * 0.22)), g = Math.min(255, ((c >> 8) & 255) * k), b = Math.min(255, ((c >> 16) & 255) * (k - Math.max(0, l) * 0.1));
      px[y * LATO + x] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
    }
  }
  return px;
}

// ── Pareti ────────────────────────────────────────────────────

// Un pezzo di parete largo una casella; i disegni continuano da un pezzo all'altro
function parete(tema: Tema, n: number): Figura {
  const f = vuota(CASELLA_PX + 2, ALTA + 2, ALTA), m = MURI[tema];
  campo(f, 0, 0, CASELLA_PX + 2, ALTA, (x, y) => {
    const luce = (y / ALTA) * 0.9 - 0.7, cima = y < 5 ? 1.7 : y < 8 ? -1 : 0, piede = y > ALTA - 7 ? -1.3 : 0;
    if (tema === 2) {
      // Blocchi squadrati con una fascia scolpita
      if (y > 26 && y < 40) { const u = (x + 28) % 28; return m[lim((Math.abs(u - 14) + Math.abs(y - 33) < 6 ? 4.6 : y < 28 || y > 37 ? 1 : 2.6) + luce)]; }
      const r = Math.floor(y / 21), u = (x + (r % 2) * 14) % 28, v = y % 21;
      return m[lim((u < 2 || v < 2 ? 0.8 : u < 4 || v < 4 ? 4 : 2.7 + grana(Math.floor((x + (r % 2) * 14) / 28), r + n * 9, 511) * 1.1) + luce + cima + piede + (macchie(x, y + n * 40, 6, 512) - 0.5) * 1.3)];
    }
    // Roccia a scaglie verticali; ai bordi del pezzo le scaglie si somigliano, così le giunte non si vedono
    const k = Math.sin((x / CASELLA_PX) * Math.PI), rilievo = macchie(x * 1.5 + n * 97, y * 0.55, 15, 513) * k + macchie(400, y * 0.55, 15, 513) * (1 - k), fine = macchie(x + n * 71, y, 6, 514) - 0.5;
    const strato = Math.abs(((y + rilievo * 26) % 31) - 15) < 1.6 ? -1.3 : 0;
    return m[lim(2.6 + (rilievo - 0.5) * 4.2 * (0.4 + k * 0.6) + fine * 1.7 + strato + luce + cima + piede)];
  });
  // In miniera qualche trave regge la volta; nelle grotte brilla un filone
  if (tema === 1 && n < 2) {
    campo(f, 22, 6, 13, ALTA - 6, (x, y) => legno[lim(3.8 - x / 4 + (macchie(x, y, 6, 515) - 0.5) * 2 + (y % 40 < 2 ? -1.5 : 0))]);
    campo(f, 0, 2, CASELLA_PX + 2, 13, (x, y) => legno[lim(4.2 - y / 4 + (macchie(x, y, 7, 516) - 0.5) * 1.6)]);
  }
  if (tema === 0 && n === 3) for (let i = 0; i < 5; i++) masso(f, 14 + i * 7, 58 + Math.sin(i * 2) * 9, 3.4, 4.6, i % 2 ? AZZURRO : VIOLA, caso(i + 5));
  return f;
}

// Torcia appesa alla parete, con il suo alone
function torcia(tema: Tema): Figura {
  const f = vuota(74, 118, 116), cx = f.ax, y0 = 46, fuoco = tema === 2 ? toni("123a3a 1c6a60 2ca888 5cdcb0 a8f8d8 f0fff8") : FUOCO, alone = tema === 2 ? "#50e8b8" : "#ffb050";
  for (let y = -34; y <= 34; y++) for (let x = -34; x <= 34; x++) { const d = Math.hypot(x, y) / 34; if (d < 1) punto(f, cx + x, y0 - 6 + y, colore(alone, Math.round((1 - Math.floor(d * 5) / 5) * 62))); }
  ramo(f, cx, y0 + 26, 2, cx, y0 + 4, 3, legno, 4);
  campo(f, cx - 5, y0 + 1, 11, 5, (x, y) => FERRO[lim(4 - y - x / 6)]);
  for (let y = 0; y < 20; y++) { const m = 6.4 * Math.sin(((y + 4) / 25) * Math.PI) ** 0.8; for (let x = -Math.round(m); x <= m; x++) punto(f, cx + x + Math.sin(y * 0.4) * 1.2, y0 - y, fuoco[lim(5.4 - (Math.abs(x) / (m + 0.6)) * 2.6 - y / 9)]); }
  return f;
}

// Varco verso l'esterno: un arco di pietra da cui entra la luce del giorno
function varco(): Figura {
  const f = vuota(136, 140, 136), cx = f.ax, base = f.ay;
  campo(f, cx - 58, base - 132, 116, 132, (x, y) => {
    const u = Math.abs(x - 58), arco = (r: number, cima: number) => (y < cima ? -1 : y < cima + r ? Math.sqrt(1 - ((cima + r - y) / r) ** 2) * r : r);
    if (u > arco(58, 0)) return 0;
    if (u > arco(42, 20)) return pietre(x, y, MURI[2], 521, x < 58 ? 0.8 : -0.2);
    // Cielo in alto, prato in basso, tutto abbagliato
    const luce = 5.4 - Math.hypot(u, (y - 82) * 0.7) / 19;
    return y > 104 ? toni("5a7a48 7c9c58 a0bc6c c4d88c e4eeb4 fbfde0")[lim(luce)] : toni("7898b0 98b8c8 b8d4d8 d8e8e0 f0f4e4 ffffff")[lim(luce)];
  });
  contorna(f);
  return f;
}

// ── Arredi ────────────────────────────────────────────────────

// Stalagmiti a gruppi
function stalagmite(n: number): Figura {
  const f = vuota(70, 86, 74), a = caso(530 + n), cx = f.ax, base = f.ay;
  for (const [x, alta, r] of n ? [[-14, 40, 9], [10, 58, 12], [22, 24, 7]] : [[0, 64, 13], [-18, 28, 8], [17, 34, 9]]) for (let y = 0; y < alta; y++) {
    const m = r * (1 - (y / alta) ** 1.3) + 1 + (macchie(x, y, 5, 531) - 0.5) * 2;
    for (let i = -Math.round(m); i <= m; i++) punto(f, cx + x + i, base - y, MURI[0][lim(3.8 - (i / m) * 1.7 - (y % 9 < 2 ? 0.8 : 0) + a() * 0.4 + y / alta)]);
  }
  contorna(f);
  ombra(f, 28, 8, 3);
  return f;
}

// Cristalli luminosi che escono dalla roccia
function cristallo(col: Rampa, tinta: string): Figura {
  const f = vuota(100, 100, 82), cx = f.ax, base = f.ay;
  for (let y = -40; y <= 40; y++) for (let x = -44; x <= 44; x++) { const d = Math.hypot(x / 44, y / 40); if (d < 1) punto(f, cx + x, base - 28 + y, colore(tinta, Math.round((1 - Math.floor(d * 5) / 5) * 70))); }
  for (const [x, alta, r, storta] of [[-15, 30, 6, -9], [14, 38, 7, 9], [0, 56, 9, 1], [-5, 22, 5, -14], [8, 20, 5, 13]]) for (let y = 0; y < alta; y++) {
    const m = y > alta - r * 1.5 ? ((alta - y) / 1.5) : r;
    for (let i = -Math.round(m); i <= m; i++) punto(f, cx + x + i + (storta * y) / alta, base - y, col[lim((i < -m * 0.25 ? 4.7 : i < m * 0.35 ? 3.4 : 1.8) + (y / alta) * 0.7)]);
  }
  for (const x of [-20, -6, 9, 21]) masso(f, cx + x, base - 2, 8, 6, MURI[0], caso(x + 540));
  contorna(f);
  return f;
}

// Carrello da miniera pieno di minerale
function carrello(): Figura {
  const f = vuota(96, 84, 72), cx = f.ax, base = f.ay, a = caso(551);
  for (let i = 0; i < 9; i++) masso(f, cx - 24 + i * 6, base - 44 - (i % 3) * 4, 8, 7, i % 3 ? MURI[1] : ORO, a);
  campo(f, cx - 34, base - 44, 68, 32, (x, y) => { const l = y * 0.24; if (x < l || x > 67 - l) return 0; return y < 4 || y > 27 || x < l + 4 || x > 63 - l ? FERRO[lim(y < 2 ? 5 : 3.4)] : legno[lim((y % 9 < 1 ? 1 : 3.6) - x / 40 + (macchie(x, y, 6, 552) - 0.5) * 1.4)]; });
  for (const d of [-19, 19]) for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const r = Math.hypot(x, y); if (r < 9.4) punto(f, cx + d + x, base - 8 + y, FERRO[lim(r > 7 ? 4 - (x + y) / 9 : r < 3 ? 4 : 1.4)]); }
  contorna(f);
  ombra(f, 36, 9, 4);
  return f;
}

// Puntello di legno con casse di attrezzi ai piedi
function puntello(): Figura {
  const f = vuota(84, 118, 106), cx = f.ax, base = f.ay;
  ramo(f, cx - 8, base, 6, cx - 8, base - 92, 5, legno, 1);
  ramo(f, cx - 32, base - 90, 5, cx + 18, base - 94, 5, legno, 2);
  ramo(f, cx - 8, base - 62, 3, cx + 12, base - 88, 3, legno, 3);
  campo(f, cx + 2, base - 22, 28, 24, (x, y) => (x < 2 || x > 25 || y < 2 || y > 21 ? legno[1] : legno[lim((y % 8 < 1 ? 1.4 : 3.8) - x / 20)]));
  ramo(f, cx + 10, base - 22, 1.6, cx + 24, base - 46, 1.6, legno, 4);
  ramo(f, cx + 14, base - 48, 2, cx + 33, base - 41, 1, FERRO, 5);
  contorna(f);
  ombra(f, 30, 8, 3);
  return f;
}

// Sarcofago di pietra con il coperchio spostato
function sarcofago(): Figura {
  const f = vuota(72, 80, 68), cx = f.ax, base = f.ay, m = MURI[2];
  campo(f, cx - 24, base - 34, 48, 36, (x, y) => (y < 3 || x < 3 ? m[4] : x > 44 || y > 32 ? m[1] : Math.abs(x - 24) < 2 && y > 8 && y < 28 || Math.abs(y - 14) < 2 && Math.abs(x - 24) < 8 ? m[1] : m[lim(3 + (macchie(x, y, 6, 561) - 0.5) * 2)]));
  campo(f, cx - 28, base - 56, 54, 24, (x, y) => { const s = Math.floor(y / 6); return x < s || x > 50 + s - 4 ? 0 : m[lim(y < 3 ? 5 : y > 20 ? 1 : 3.8 + (macchie(x, y, 8, 562) - 0.5) * 1.8)]; });
  contorna(f);
  ombra(f, 28, 8, 4);
  return f;
}

// Pilastro di una cripta, intero o spezzato
function pilastro(intero: boolean): Figura {
  const f = vuota(60, 134, 122), cx = f.ax, base = f.ay, m = MURI[2], h = intero ? 108 : 42;
  campo(f, cx - 14, base - h, 28, h, (x, y) => (!intero && y < macchie(x, 2, 5, 571) * 16 ? 0 : m[lim(4.1 - (x / 28) * 2.6 - (y % 27 < 2 ? 1.6 : 0) + (macchie(x, y, 6, 572) - 0.5) * 1.4)]));
  campo(f, cx - 19, base - 11, 38, 13, (x, y) => m[lim(y < 3 ? 5 : 3 - x / 24)]);
  if (intero) campo(f, cx - 19, base - h - 10, 38, 12, (x, y) => m[lim(y < 3 ? 5 : 3.4 - x / 20)]);
  contorna(f);
  ombra(f, 24, 8, 4);
  return f;
}

// Ossa sparse a terra
function ossa(n: number): Figura {
  const f = vuota(66, 44, 32), cx = f.ax, base = f.ay;
  for (const [x, y, u, v] of n ? [[-22, 2, -4, -8], [2, 5, 20, -4], [-8, -6, 12, -12]] : [[-18, 3, 4, 6], [4, -6, 22, 1]]) { ramo(f, cx + x, base + y, 2, cx + u, base + v, 2, OSSO, 1); for (const [a, b] of [[x, y], [u, v]]) masso(f, cx + a, base + b, 3.4, 2.8, OSSO, caso(3)); }
  masso(f, cx - 2, base - 8, 9, 8, OSSO, caso(581 + n));
  for (const d of [-5, 2]) campo(f, cx + d - 1, base - 9, 4, 4, () => VUOTO[0]);
  campo(f, cx - 3, base - 3, 5, 2, () => VUOTO[1]);
  contorna(f);
  return f;
}

// Figure dei sotterranei per tipo: quattro pareti per ogni tema
export const GROTTE = {
  parete: Array.from({ length: 12 }, (_, i) => () => parete(Math.floor(i / 4) as Tema, i % 4)),
  torcia: [() => torcia(0), () => torcia(1), () => torcia(2)],
  varco: [varco],
  stalagmite: [() => stalagmite(0), () => stalagmite(1)],
  cristallo: [() => cristallo(VIOLA, "#a878f0"), () => cristallo(AZZURRO, "#58bcd0"), () => cristallo(ORO, "#f0c050")],
  carrello: [carrello], puntello: [puntello], sarcofago: [sarcofago],
  pilastro: [() => pilastro(true), () => pilastro(false)],
  ossa: [() => ossa(0), () => ossa(1)],
};

// Colori del pavimento di un tema, per lo sfondo delle battaglie
export function coloriGrotta(tema: Tema): [Rampa, Rampa] {
  return [SUOLI[tema], MURI[tema]];
}
