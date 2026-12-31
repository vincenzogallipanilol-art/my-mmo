// ─────────────────────────────────────────────────────────────
// CREATURE — disegna in pixel art ogni avversario che si può affrontare in battaglia
// Poche forme di base (belva, alato, serpente, golem, spettro...) cambiano colori e dettagli per ogni creatura
// ─────────────────────────────────────────────────────────────

import { SPECIE, aspettoIniziale, type Aspetto, type Specie } from "../data/aspetto";
import { getRazzaByNome } from "../data/razze";
import { nemicoTela } from "./nemici";
import { arto, ciocca, contorno, ellisse, luceCurva, forma, nuovaTela, pixel, poligono, rampa, type Punto, type Tela } from "./pixel";
import { disegnaRitratto } from "./ritratto";

const W = 132, H = 120, CX = W / 2; // misure del foglio e suo centro
export const TERRA = 112;            // riga del foglio su cui poggiano i piedi
const LATI = [-1, 1];

// ── Pezzi comuni ──────────────────────────────────────────────

// Accende un occhio luminoso, con il centro più chiaro
function occhio(t: Tela, x: number, y: number, hex: string, r = 2) {
  const c = rampa(t, hex, "occhio");
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 0.5) pixel(t, x + i, y + j, c + (i * i + j * j <= 1 ? 5 : 3));
}

// Disegna un'ala: "membrana" la fa da pipistrello, altrimenti è di piume
function ala(t: Tela, x: number, y: number, lato: number, lunga: number, col: number, membrana: boolean) {
  const punta: Punto = [x + lato * lunga, y - lunga * 0.62];
  if (membrana) {
    const dita: Punto[] = [[x + lato * lunga * 1.08, y - lunga * 0.08], [x + lato * lunga * 0.8, y + lunga * 0.2], [x + lato * lunga * 0.42, y + lunga * 0.3]];
    poligono(t, [[x, y - 4], punta, dita[0], [x + lato * lunga * 0.86, y - 2], dita[1], [x + lato * lunga * 0.52, y + 3], dita[2], [x, y + 10]], col, { scuro: 0.18 });
    for (const d of dita) arto(t, punta, 1.6, d, 0.8, col);
    arto(t, [x, y], 3, punta, 1.8, col);
    return;
  }
  for (let i = 8; i >= 0; i--) {
    const k = i / 8, a: Punto = [x + lato * lunga * 0.75 * k, y - lunga * 0.5 * k];
    ciocca(t, a, [a[0] + lato * 8, a[1] + lunga * 0.2], [a[0] + lato * lunga * (0.12 + k * 0.32), a[1] + lunga * (0.62 - k * 0.42)], 6, col);
  }
  arto(t, [x, y], 5, punta, 2.5, col);
}

// Aggiunge lingue di fuoco lungo una linea
function fiamme(t: Tela, x0: number, x1: number, y: number, alte: number, hex = "#E8662A") {
  const f = rampa(t, hex, "fiamma"), g = rampa(t, "#FFC44A", "fiamma");
  for (let i = 0; i <= 6; i++) {
    const x = x0 + ((x1 - x0) * i) / 6, h = alte * (0.7 + ((i * 37) % 10) / 20);
    ciocca(t, [x, y + 3], [x + 4, y - h * 0.5], [x - 2 + (i % 3) * 2, y - h], 4.5, f);
    ciocca(t, [x, y + 3], [x + 2, y - h * 0.2], [x, y - h * 0.5], 2.4, g);
  }
}

// ── Forme di base ─────────────────────────────────────────────

type Belva = { col: string; chiaro?: string; r?: number; alta?: number; muso?: number; orecchie?: "punta" | "tonde" | "nessuna"; zanne?: number; criniera?: string; coda?: "folta" | "sottile" | "scorpione"; ali?: string; membrana?: boolean; strisce?: string; fuoco?: boolean; proboscide?: boolean; becco?: string; corna?: string; busto?: boolean; occhi?: string };

// Belva a quattro zampe rivolta verso il giocatore: lupi, orsi, cinghiali, felini, mammut, grifoni
function belva(o: Belva): Tela {
  const t = nuovaTela(W, H), c = rampa(t, o.col, "pelo"), k = rampa(t, o.chiaro ?? o.col, "chiaro"), scura = rampa(t, o.col, "lontano"), nero = rampa(t, "#1C1620", "unghie");
  const r = o.r ?? 15, alta = o.alta ?? 34, y = TERRA - alta - r * 0.35, xa = 50, xp = 96, trama = { trama: 0.22 };
  // Coda
  if (o.coda === "folta") ciocca(t, [xp + 8, y - 2], [xp + 26, y - 6], [xp + 26, y + 20], 7, c, trama);
  if (o.coda === "sottile") ciocca(t, [xp + 8, y], [xp + 30, y - 4], [xp + 22, y - 26], 3, c);
  if (o.coda === "scorpione") {
    const q: Punto[] = [[xp + 8, y - 2], [xp + 20, y - 12], [xp + 24, y - 28], [xp + 14, y - 42], [xp - 2, y - 46]];
    q.slice(1).forEach((p, i) => arto(t, q[i], 5 - i * 0.6, p, 4.4 - i * 0.6, rampa(t, "#6B2A22", "coda")));
    ciocca(t, q[4], [q[4][0] - 8, q[4][1]], [q[4][0] - 13, q[4][1] + 10], 4, nero);
  }
  if (o.ali) ala(t, 80, y - 8, 1, 40, rampa(t, o.ali, "ala"), !!o.membrana);
  // Zampe lontane, corpo, zampe vicine
  const zampa = (x: number, col: number, avanti: number) => {
    arto(t, [x, y + r * 0.3], r * 0.5, [x + 2 - avanti, y + r * 0.3 + alta * 0.45], r * 0.32, col, trama);
    arto(t, [x + 2 - avanti, y + r * 0.3 + alta * 0.45], r * 0.32, [x - avanti, TERRA - 3], r * 0.27, col, trama);
    ellisse(t, x - 2 - avanti, TERRA - 2, r * 0.42, 3.4, col);
    for (const d of [-3, 0]) pixel(t, x - 2 - avanti - r * 0.2 + d, TERRA - 1, nero + 1);
  };
  zampa(xa + 12, scura, -3); zampa(xp - 8, scura, -4);
  ellisse(t, xp - 4, y + 1, r * 0.98, r, c, trama);
  arto(t, [xp - 6, y], r * 0.92, [xa + 6, y], r, c, trama);
  ellisse(t, xa + 14, y + r * 0.55, 16, r * 0.45, k, { ...trama, bordo: false });
  if (o.strisce) for (let i = 0; i < 6; i++) ciocca(t, [xa + 12 + i * 8, y - r + 1], [xa + 15 + i * 8, y - r * 0.4], [xa + 11 + i * 8, y + r * 0.2], 1.8, rampa(t, o.strisce, "strisce"), { bordo: false });
  zampa(xa, c, 1); zampa(xp, c, 0);
  if (o.ali) ala(t, 66, y - 8, -1, 38, rampa(t, o.ali, "ala"), !!o.membrana);
  if (o.fuoco) fiamme(t, xa + 6, xp, y - r + 2, 16);
  const hx = xa - 14, hy = y - r * 0.75, hr = r * 0.82;
  if (o.busto) { // Centauro: al posto della testa c'è il torso di un guerriero
    const p = rampa(t, "#C08A62", "pelle"), l = rampa(t, "#6E4526", "legno");
    ciocca(t, [xa - 6, 14], [xa - 4, 26], [xa + 14, 44], 8, rampa(t, "#4A2E20", "chioma"));
    poligono(t, [[xa - 17, y - 34], [xa + 11, y - 34], [xa + 9, y - 2], [xa - 10, y - 2]], p);
    arto(t, [xa + 9, y - 30], 5, [xa + 4, y - 12], 4, p); arto(t, [xa - 15, y - 30], 5, [xa - 28, y - 18], 3.6, p);
    ellisse(t, xa - 5, y - 44, 9, 11, p);
    ciocca(t, [xa - 13, y - 50], [xa - 4, y - 62], [xa + 9, y - 42], 6, rampa(t, "#4A2E20", "chioma"));
    ciocca(t, [xa - 9, y - 37], [xa - 7, y - 32], [xa - 8, y - 26], 4, rampa(t, "#4A2E20", "chioma"));
    occhio(t, xa - 9, y - 45, "#F2E2B0", 1); occhio(t, xa - 2, y - 45, "#F2E2B0", 1);
    arto(t, [xa - 32, y - 56], 1.6, [xa - 26, y + 22], 1.6, l);
    ciocca(t, [xa - 32, y - 52], [xa - 36, y - 60], [xa - 33, y - 70], 4, rampa(t, "#9AA3AD", "lama"));
    contorno(t);
    return t;
  }
  // Collo e testa
  if (o.criniera) for (let i = 0; i < 11; i++) { const a = i * 0.57, m = rampa(t, o.criniera, "criniera"); ciocca(t, [hx + 6 + Math.cos(a) * 5, hy + 3 + Math.sin(a) * 5], [hx + 6 + Math.cos(a) * hr, hy + 3 + Math.sin(a) * hr], [hx + 7 + Math.cos(a + 0.2) * hr * 1.7, hy + 5 + Math.sin(a + 0.2) * hr * 1.6], 5.5, m); }
  arto(t, [xa + 2, y - 2], r * 0.8, [hx + 4, hy + 2], hr * 0.82, c, trama);
  const punta = o.orecchie ?? "punta";
  if (punta === "punta") for (const l of LATI) ciocca(t, [hx + l * hr * 0.5, hy - hr * 0.5], [hx + l * hr * 0.75, hy - hr], [hx + l * hr * 0.72, hy - hr * 1.65], 4.4, c, { punta: 1.2 });
  if (punta === "tonde") for (const l of LATI) { ellisse(t, hx + l * hr * 0.72, hy - hr * 0.72, hr * 0.34, hr * 0.34, c); }
  if (o.corna) for (const l of LATI) ciocca(t, [hx + l * hr * 0.6, hy - hr * 0.5], [hx + l * hr * 1.7, hy - hr * 0.6], [hx + l * hr * 1.4, hy - hr * 1.7], 4, rampa(t, o.corna, "corna"));
  ellisse(t, hx, hy, hr, hr * 0.94, c, trama);
  const muso = o.muso ?? 8;
  if (o.becco) {
    ciocca(t, [hx - 3, hy + 2], [hx - hr * 1.3, hy], [hx - hr * 1.1, hy + 12], 6, rampa(t, o.becco, "becco"));
  } else {
    arto(t, [hx - 2, hy + hr * 0.3], hr * 0.55, [hx - muso, hy + hr * 0.5], hr * 0.4, k, trama);
    ellisse(t, hx - muso - hr * 0.22, hy + hr * 0.34, 2.6, 2.1, nero);
    for (let i = 0; i < muso; i++) pixel(t, hx - muso - 1 + i, hy + hr * 0.78, nero + 1);
  }
  if (o.proboscide) {
    const q: Punto[] = [[hx - 6, hy + 4], [hx - 14, hy + 18], [hx - 13, hy + 34], [hx - 21, hy + 42]];
    q.slice(1).forEach((p, i) => arto(t, q[i], 6 - i * 1.2, p, 4.8 - i * 1.2, c, trama));
    ellisse(t, hx + hr * 0.8, hy + 4, 6, 10, scura, trama);
  }
  if (o.zanne) for (const l of LATI) ciocca(t, [hx - muso * 0.6 + l * 3, hy + hr * 0.65], [hx - muso - 2 + l * 4, hy + hr * 0.7 + o.zanne * (o.proboscide ? 1 : 0.4)], [hx - muso * (o.proboscide ? 2.4 : 0.8) + l * 4, hy + hr * 0.65 + o.zanne * (o.coda === "sottile" ? 1 : -0.6)], 2.4, rampa(t, "#EFE6CC", "zanne"));
  for (const l of LATI) { occhio(t, hx - 2 + l * hr * 0.42, hy - hr * 0.08, o.occhi ?? "#F0C040", 1); for (let i = -2; i <= 2; i++) pixel(t, hx - 2 + l * hr * 0.42 + i, hy - hr * 0.08 - 2 + (i * l > 0 ? -1 : 0), nero + 1); }
  if (o.fuoco) fiamme(t, hx - 6, hx + 10, hy - hr + 3, 10);
  contorno(t);
  return t;
}

// Creatura alata sospesa in aria, di fronte: aquile, pipistrelli, viverne e draghi
function alato(o: { col: string; ali: string; membrana?: boolean; becco?: string; corna?: string; collo?: number; coda?: boolean; ossa?: boolean; occhi?: string; apertura?: number }): Tela {
  const t = nuovaTela(W, H), c = rampa(t, o.col, "corpo"), a = rampa(t, o.ali, "ala"), y = 62, su = o.collo ?? 0, ap = o.apertura ?? 52;
  if (o.coda) { arto(t, [CX + 4, y + 16], 7, [CX + 20, y + 34], 4, c); ciocca(t, [CX + 20, y + 34], [CX + 40, y + 44], [CX + 34, y + 20], 4, c); }
  else for (const d of [-8, 0, 8]) ciocca(t, [CX + d * 0.4, y + 12], [CX + d * 0.8, y + 24], [CX + d, y + 34], 5, a);
  for (const l of LATI) ala(t, CX + l * 8, y - 6, l, ap, a, !!o.membrana);
  for (const l of LATI) { arto(t, [CX + l * 6, y + 14], 4.5, [CX + l * 9, y + 28], 2.6, c); for (const d of [-4, 0, 4]) ciocca(t, [CX + l * 9, y + 27], [CX + l * 9 + d, y + 30], [CX + l * 9 + d * 1.4, y + 36], 1.8, rampa(t, o.becco ?? "#2A2028", "artigli")); }
  ellisse(t, CX, y + 4, 13, 18, c, { trama: o.membrana ? 0 : 0.35 });
  if (o.ossa) for (let i = 0; i < 5; i++) arto(t, [CX - 9 + i * 0.6, y - 4 + i * 5], 1.2, [CX + 9 - i * 0.6, y - 4 + i * 5], 1.2, rampa(t, "#2A2430", "vuoto"), { bordo: false });
  const hx = CX - su * 0.35, hy = y - 20 - su;
  arto(t, [CX, y - 8], 8, [hx, hy], 7, c);
  if (o.corna) for (const l of LATI) ciocca(t, [hx + l * 5, hy - 6], [hx + l * 13, hy - 12], [hx + l * 11, hy - 22], 3.6, rampa(t, o.corna, "corna"));
  else if (!o.becco) for (const l of LATI) ciocca(t, [hx + l * 5, hy - 5], [hx + l * 9, hy - 12], [hx + l * 10, hy - 22], 5.5, c, { punta: 1.2 });
  ellisse(t, hx, hy, 10, 9.5, c);
  if (o.becco) ciocca(t, [hx, hy], [hx - 2, hy + 6], [hx - 1, hy + 14], 4.6, rampa(t, o.becco, "becco"));
  else { ellisse(t, hx - 1, hy + 6, 6.5, 5, c); for (const l of LATI) ciocca(t, [hx - 1 + l * 3, hy + 8], [hx - 1 + l * 3, hy + 11], [hx - 1 + l * 2.6, hy + 14], 1.4, rampa(t, "#EFE6CC", "zanne")); }
  for (const l of LATI) occhio(t, hx + l * 4.5, hy - 1, o.occhi ?? "#FFD24A", 1);
  contorno(t);
  return t;
}

// Serpente arrotolato con una o più teste; "busto" lo trasforma in naga o lamia
function serpente(o: { col: string; ventre: string; teste?: number; busto?: Specie; chioma?: string; cappuccio?: boolean }): Tela {
  const t = nuovaTela(W, H), c = rampa(t, o.col, "squame"), v = rampa(t, o.ventre, "ventre"), trama = { trama: 0.4 };
  ciocca(t, [CX + 30, TERRA - 8], [CX + 56, TERRA - 4], [CX + 54, TERRA - 30], 6, c, trama);
  ellisse(t, CX + 2, TERRA - 9, 38, 10, c, trama);
  ellisse(t, CX, TERRA - 21, 30, 9.5, c, trama);
  ellisse(t, CX - 2, TERRA - 32, 21, 8.5, c, trama);
  // Disegna un collo che sale e la sua testa
  const collo = (x: number, y: number) => {
    const a: Punto = [CX + (x - CX) * 0.2, TERRA - 34], m: Punto = [CX + (x - CX) * 0.9 + 8, (TERRA - 34 + y) / 2];
    arto(t, a, 9, m, 7.5, c, trama); arto(t, m, 7.5, [x, y], 6.5, c, trama);
    if (o.cappuccio) ellisse(t, x + 1, y + 6, 17, 15, c, trama);
    for (let i = 0; i < 6; i++) ellisse(t, x - 1 + (m[0] - x) * i / 7, y + 8 + i * 4.5, 4.4, 2.6, v, { bordo: false });
    ellisse(t, x, y, 11, 8.5, c, trama); ellisse(t, x - 3, y + 4, 9, 5, c);
    for (const l of LATI) { occhio(t, x - 2 + l * 5, y - 2, "#FFE04A", 1); ciocca(t, [x - 3 + l * 4, y + 6], [x - 3 + l * 4, y + 9], [x - 3 + l * 3.6, y + 13], 1.6, rampa(t, "#EFE6CC", "zanne")); }
    arto(t, [x - 3, y + 8], 0.8, [x - 5, y + 15], 0.8, rampa(t, "#C8324A", "lingua"));
  };
  if (o.busto) {
    // Il torso umano spunta dalle spire
    const r = disegnaRitratto(o.busto, { sesso: "femmina", stile: "lunghi", tinta: o.chioma ?? "corvino", busto: "gilet", busto_colore: "petrolio", busto_dettagli: "senape", sopracciglia: "arrabbiate", accessorio: "diadema" });
    const dx = Math.round(CX - r.w / 2), dy = TERRA - 111, base = t.colori.length;
    t.colori.push(...r.colori);
    for (let y = 0; y < 86; y++) for (let x = 0; x < r.w; x++) if (r.px[y * r.w + x]) pixel(t, x + dx, y + dy, base + r.px[y * r.w + x]);
    ellisse(t, CX, TERRA - 26, 20, 8.5, c, trama);
  } else if ((o.teste ?? 1) > 1) { collo(CX + 32, 46); collo(CX - 30, 48); collo(CX, 26); } else collo(CX - 6, 40);
  contorno(t);
  return t;
}

// Animale con molte zampe: ragno oppure centopiedi
function zampe(col: string, chiaro: string, lungo: boolean): Tela {
  const t = nuovaTela(W, H), c = rampa(t, col, "guscio"), k = rampa(t, chiaro, "chiaro"), z = rampa(t, col, "zampe");
  if (lungo) {
    const q: Punto[] = Array.from({ length: 13 }, (_, i) => [CX + Math.sin(i * 0.62) * 25 + 2, TERRA - 10 - i * 7]);
    q.forEach(([x, y]) => LATI.forEach((l) => ciocca(t, [x, y], [x + l * 17, y - 7], [x + l * 23, y + 8], 2.4, k)));
    q.forEach(([x, y], i) => ellisse(t, x, y, 10 - i * 0.1, 6.2, i % 2 ? c : z));
    const [x, y] = q[12];
    for (const l of LATI) { ciocca(t, [x + l * 5, y], [x + l * 14, y + 4], [x + l * 4, y + 13], 3, k); ciocca(t, [x + l * 4, y - 4], [x + l * 10, y - 12], [x + l * 20, y - 12], 1.6, k); occhio(t, x + l * 4, y - 1, "#FF5A3A", 1); }
  } else {
    for (const l of LATI) [[34, -24, 52, 0], [40, -14, 58, 8], [32, -4, 46, 14], [22, 2, 30, 17]].forEach(([gx, gy, px, py]) => {
      const y = 82; arto(t, [CX + l * 8, y], 3.4, [CX + l * gx, y + gy], 2.6, z); arto(t, [CX + l * gx, y + gy], 2.6, [CX + l * px, y + 14 + py], 1.2, z);
    });
    ellisse(t, CX + 4, 62, 27, 23, c, { trama: 0.3 });
    for (const [x, y, r] of [[-4, 50, 4], [10, 52, 4], [3, 62, 5], [-6, 70, 3], [12, 71, 3]]) ellisse(t, CX + x, y, r, r * 0.9, k, { bordo: false });
    ellisse(t, CX - 2, 86, 15, 12, c, { trama: 0.3 });
    for (const [x, y, r] of [[-7, 84, 2], [3, 84, 2], [-11, 80, 1], [7, 80, 1], [-4, 79, 1], [0, 79, 1]]) occhio(t, CX + x, y, "#FF4A3A", r);
    for (const l of LATI) ciocca(t, [CX - 2 + l * 4, 94], [CX - 2 + l * 7, 100], [CX - 2 + l * 2, 105], 2.6, rampa(t, "#EFE6CC", "zanne"));
  }
  contorno(t);
  return t;
}

// Massa gelatinosa con un nucleo e bolle
function slime(col: string): Tela {
  const t = nuovaTela(W, H), c = rampa(t, col, "gelatina"), n = rampa(t, "#1E3A2A", "nucleo");
  forma(t, (x, y) => {
    const ny = (y - (TERRA - 4)) / 52, w = 40 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(ny), 2.2))) + (y > TERRA - 12 ? 5 : 0), nx = (x - CX) / (w || 1);
    return ny > 0 || ny < -1 || Math.abs(nx) > 1 ? -1 : luceCurva(nx * 0.9, ny * 1.3 + 0.55);
  }, [CX - 46, TERRA - 56, CX + 46, TERRA - 4], c);
  for (const l of LATI) { ellisse(t, CX - 4 + l * 11, TERRA - 32, 5, 6.5, n); pixel(t, CX - 5 + l * 11, TERRA - 35, c + 5); pixel(t, CX - 6 + l * 11, TERRA - 35, c + 5); }
  for (let i = -9; i <= 9; i++) for (let j = 0; j < 2; j++) pixel(t, CX - 4 + i, TERRA - 18 + j - Math.round(Math.abs(i) / 3), n + 1);
  for (const [x, y, r] of [[24, 20, 3], [-26, 16, 2.5], [18, 40, 2], [-16, 46, 2]]) ellisse(t, CX + x, TERRA - y, r, r, c, { scuro: -0.3 });
  contorno(t);
  return t;
}

// Costrutto di blocchi: golem, troll di pietra, elementale della terra
function golem(col: string, luci: string, muschio = false): Tela {
  const t = nuovaTela(W, H), c = rampa(t, col, "pietra"), s = rampa(t, col, "lontano"), trama = { trama: 0.45 }, l1 = rampa(t, luci, "rune");
  // Disegna un blocco squadrato con gli angoli smussati
  const blocco = (x: number, y: number, w: number, h: number, q = c) => poligono(t, [[x - w + 3, y - h], [x + w - 4, y - h + 1], [x + w, y - h + 5], [x + w - 1, y + h - 3], [x + w - 5, y + h], [x - w + 2, y + h - 1], [x - w, y + h - 5], [x - w + 1, y - h + 4]], q, trama);
  for (const l of LATI) { blocco(CX + l * 15, 92, 10, 9, s); blocco(CX + l * 17, 105, 13, 7); }
  for (const l of LATI) blocco(CX + l * 39, 62, 9, 12, s);
  blocco(CX, 76, 19, 9, s); blocco(CX, 54, 31, 20);
  for (const l of LATI) { blocco(CX + l * 35, 42, 13, 11); blocco(CX + l * 43, 85, 13, 13); }
  blocco(CX - 2, 26, 13, 11);
  for (const l of LATI) occhio(t, CX - 2 + l * 6, 26, luci, 2);
  const runa: Punto[] = [[CX, 44], [CX + 8, 54], [CX, 64], [CX - 8, 54], [CX, 44]];
  runa.slice(1).forEach((p, i) => arto(t, runa[i], 1.3, p, 1.3, l1, { bordo: false }));
  if (muschio) for (const [x, y, r] of [[-35, 32, 10], [28, 33, 8], [4, 17, 7], [-20, 36, 7]]) ellisse(t, CX + x, y, r, 3.6, rampa(t, "#4F7A3A", "muschio"), { trama: 0.6 });
  contorno(t);
  return t;
}

// Spirito senza gambe, avvolto in un sudario: spettri, ombre, banshee
function spettro(col: string, occhi: string, o: { chioma?: string; corona?: boolean; bastone?: boolean } = {}): Tela {
  const t = nuovaTela(W, H), c = rampa(t, col, "sudario"), v = rampa(t, "#0E0A14", "vuoto"), m = rampa(t, "#C9C2B0", "mani");
  for (let i = -4; i <= 4; i++) ciocca(t, [CX + i * 6, 66], [CX + i * 7 + 5, 92], [CX + i * 5 + (i % 2 ? 8 : -3), 106 + (i % 2 ? 5 : 0)], 7, c);
  poligono(t, [[CX - 15, 32], [CX + 15, 32], [CX + 28, 76], [CX + 15, 84], [CX - 15, 84], [CX - 28, 76]], c);
  if (o.chioma) for (let i = -4; i <= 4; i++) ciocca(t, [CX + i * 3, 14], [CX + i * 9, 20], [CX + i * 8, 56 - Math.abs(i) * 3], 5, rampa(t, o.chioma, "chioma"));
  for (const l of LATI) {
    arto(t, [CX + l * 16, 40], 7, [CX + l * 34, 56], 8, c);
    for (const d of [-5, -1, 3, 7]) ciocca(t, [CX + l * 37, 58], [CX + l * 42, 58 + d], [CX + l * 45, 64 + d * 1.5], 1.8, m);
  }
  ellisse(t, CX, 25, 16, 18, c); ellisse(t, CX - 1, 28, 11, 13, o.chioma ? rampa(t, "#C8D8D4", "viso") : v);
  for (const l of LATI) occhio(t, CX - 1 + l * 5, 26, occhi, 2);
  if (o.chioma) ellisse(t, CX - 1, 36, 3, 4.5, v);
  if (o.corona) for (const d of [-10, -5, 0, 5, 10]) ciocca(t, [CX + d, 13], [CX + d, 8], [CX + d * 1.2, 1], 3, rampa(t, "#C9A84C", "corona"));
  if (o.bastone) { arto(t, [CX - 41, 28], 1.8, [CX - 37, TERRA - 4], 1.8, rampa(t, "#5A3E2A", "legno")); ellisse(t, CX - 41, 23, 6, 6, rampa(t, occhi, "gemma")); }
  contorno(t);
  return t;
}

// Elementale di fuoco, acqua o aria: un vortice con due occhi
function elementale(col: string, chiaro: string, occhi: string, fuoco = false): Tela {
  const t = nuovaTela(W, H), c = rampa(t, col, "vortice"), k = rampa(t, chiaro, "chiaro");
  for (let i = 0; i < 8; i++) { const y = TERRA - 6 - i * 9, w = 9 + i * 3.6 - (i > 5 ? (i - 5) * 5 : 0), x = CX + Math.sin(i * 1.1) * 5; ellisse(t, x, y, w, 8, i % 2 ? c : k, { trama: 0.25 }); }
  for (const l of LATI) { const q: Punto[] = [[CX + l * 20, 56], [CX + l * 38, 62], [CX + l * 44, 44]]; arto(t, q[0], 8, q[1], 7, c); arto(t, q[1], 7, q[2], 6, c); for (const d of [-7, 0, 7]) ciocca(t, q[2], [q[2][0] + d, 36], [q[2][0] + d * 1.4, 26], 4, k); }
  for (const d of [-14, -7, 0, 7, 14]) ciocca(t, [CX + d * 0.8, 40], [CX + d * 1.5, 24], [CX + d * 0.7, 6 + Math.abs(d) * 0.9], 7, fuoco ? k : c);
  ellisse(t, CX, 42, 17, 15, c);
  if (fuoco) fiamme(t, CX - 13, CX + 13, 32, 18, col);
  for (const l of LATI) occhio(t, CX + l * 7, 42, occhi, 3);
  contorno(t);
  return t;
}

// Scheletro armato di spada o di arco
function scheletro(arciere: boolean): Tela {
  const t = nuovaTela(W, H), b = rampa(t, "#D8CDB0", "ossa"), v = rampa(t, "#1A141E", "vuoto"), r = rampa(t, "#7A3A2A", "stracci"), f = rampa(t, "#8A7060", "ruggine");
  for (const l of LATI) { arto(t, [CX + l * 6, 72], 2.6, [CX + l * 9, 90], 2.2, b); arto(t, [CX + l * 9, 90], 2.2, [CX + l * 9, 107], 2, b); ellisse(t, CX + l * 10 - 1, 109, 5, 2.6, b); ellisse(t, CX + l * 9, 90, 3.2, 3.2, b); }
  arto(t, [CX, 38], 2.6, [CX, 70], 2.6, b); ellisse(t, CX, 71, 10, 5, b);
  poligono(t, [[CX - 11, 70], [CX + 11, 70], [CX + 9, 88], [CX + 3, 81], [CX - 2, 91], [CX - 9, 82]], r);
  for (let i = 0; i < 5; i++) for (const l of LATI) ciocca(t, [CX, 42 + i * 5], [CX + l * 17, 40 + i * 5], [CX + l * (11 - i), 49 + i * 5], 2.2, b, { punta: 5 });
  for (const l of LATI) { arto(t, [CX, 40], 2.4, [CX + l * 16, 42], 3, b); arto(t, [CX + l * 16, 42], 2.2, [CX + l * 23, 58], 2, b); arto(t, [CX + l * 23, 58], 2, [CX + l * (arciere ? 30 : 27), arciere ? 48 : 70], 2, b); }
  ellisse(t, CX - 1, 22, 12, 12.5, b); poligono(t, [[CX - 8, 30], [CX + 6, 30], [CX + 5, 38], [CX - 7, 38]], b);
  for (const l of LATI) { ellisse(t, CX - 1 + l * 5, 23, 3.6, 4, v); occhio(t, CX - 1 + l * 5, 23, "#6FE3F5", 1); }
  for (let i = -5; i <= 3; i += 2) for (let j = 0; j < 3; j++) pixel(t, CX + i, 33 + j, v + 1);
  if (arciere) { const l = rampa(t, "#6E4526", "legno"); ciocca(t, [CX - 32, 48], [CX - 42, 34], [CX - 30, 16], 2.6, l); ciocca(t, [CX - 32, 48], [CX - 42, 64], [CX - 30, 82], 2.6, l); arto(t, [CX - 30, 16], 0.6, [CX - 30, 82], 0.6, b); arto(t, [CX - 48, 48], 0.9, [CX + 28, 48], 0.9, b); }
  else { arto(t, [CX - 28, 70], 2.8, [CX - 40, 26], 1.2, f); arto(t, [CX - 34, 66], 1.6, [CX - 23, 70], 1.6, r); ellisse(t, CX + 30, 68, 13, 14, r); ellisse(t, CX + 30, 68, 4, 4, f); }
  contorno(t);
  return t;
}

// Occhio fluttuante circondato da peduncoli
function beholder(): Tela {
  const t = nuovaTela(W, H), c = rampa(t, "#8A4A6A", "pelle"), b = rampa(t, "#EADFD0", "bulbo"), v = rampa(t, "#1A0E16", "vuoto");
  for (let i = -3; i <= 3; i++) { const x = CX + i * 14, y = 14 + Math.abs(i) * 6; ciocca(t, [CX + i * 7, 40], [CX + i * 12 + 4, 26], [x, y], 4, c, { punta: 6 }); ellisse(t, x, y, 5, 5, b); occhio(t, x - 1, y, "#7A2A2A", 1); }
  ellisse(t, CX, 66, 34, 32, c, { trama: 0.3 }); ellisse(t, CX - 2, 58, 15, 14, b); ellisse(t, CX - 3, 59, 8, 9, rampa(t, "#D8A02A", "iride")); ellisse(t, CX - 3, 59, 2.4, 6.5, v);
  ellisse(t, CX - 2, 83, 20, 7, v);
  for (let i = -4; i <= 4; i++) ciocca(t, [CX - 2 + i * 4, 77 + Math.abs(i) * 0.6], [CX - 2 + i * 4, 81], [CX - 2 + i * 4, 86], 2, b);
  contorno(t);
  return t;
}

// Bestie del mare: lo squalo che salta dall'acqua e il kraken con i tentacoli
function marino(kraken: boolean): Tela {
  const t = nuovaTela(W, H), a = rampa(t, "#3A7290", "acqua"), s = rampa(t, "#BFE0E4", "schiuma");
  if (kraken) {
    const c = rampa(t, "#7A3448", "pelle"), k = rampa(t, "#D89A92", "ventose");
    for (const [x, px, py] of [[-20, -56, 26], [20, 56, 22], [-12, -40, 60], [12, 42, 58]]) { ciocca(t, [CX + x, 100], [CX + px * 1.1, 92], [CX + px, py], 8, c, { punta: 3 }); for (let i = 0; i < 4; i++) ellisse(t, CX + px * (0.72 + i * 0.07), 88 - i * (88 - py) / 5, 1.8, 1.8, k); }
    ellisse(t, CX, 52, 23, 32, c, { trama: 0.25 }); ellisse(t, CX, 80, 26, 17, c, { trama: 0.25 });
    for (const l of LATI) { occhio(t, CX + l * 12, 76, "#FFD24A", 4); for (let i = -3; i <= 3; i++) pixel(t, CX + l * 12, 76 + i, 1); }
  } else {
    const c = rampa(t, "#6A7C8C", "pelle"), b = rampa(t, "#E4E8E6", "ventre"), v = rampa(t, "#4A1420", "gola");
    ciocca(t, [CX + 22, 88], [CX + 48, 78], [CX + 50, 48], 9, c); ciocca(t, [CX + 6, 44], [CX + 22, 30], [CX + 32, 22], 11, c);
    arto(t, [CX + 22, 96], 20, [CX - 22, 46], 15, c); arto(t, [CX + 6, 96], 13, [CX - 27, 56], 9, b);
    ciocca(t, [CX - 2, 78], [CX - 24, 88], [CX - 36, 98], 8, c);
    ellisse(t, CX - 31, 58, 9, 12, v);
    for (let i = -3; i <= 3; i++) { ciocca(t, [CX - 32 + i * 2.6, 48 + Math.abs(i)], [CX - 32 + i * 2.6, 51], [CX - 32 + i * 2.6, 55], 1.8, b); ciocca(t, [CX - 31 + i * 2.4, 69 - Math.abs(i)], [CX - 31 + i * 2.4, 66], [CX - 31 + i * 2.4, 62], 1.8, b); }
    occhio(t, CX - 19, 42, "#101018", 2);
    for (const d of [0, 4, 8]) arto(t, [CX - 4 + d, 58 + d], 0.7, [CX - 9 + d, 68 + d], 0.7, 1, { bordo: false });
  }
  for (let i = -5; i <= 5; i++) ellisse(t, CX + i * 10, TERRA - 3 + (i % 2), 9, 6, a);
  for (let i = -5; i <= 5; i++) ellisse(t, CX + i * 10 + 3, TERRA - 8 + (i % 2) * 2, 4, 2, s, { bordo: false });
  contorno(t);
  return t;
}

// Copia una figura sul foglio grande delle creature, con i piedi a terra; restituisce la riga della cima
function copia(t: Tela, r: Tela): number {
  const base = t.colori.length, dx = CX - r.w / 2, dy = TERRA - 103;
  let cima = H;
  t.colori.push(...r.colori);
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (r.px[y * r.w + x]) { pixel(t, x + dx, y + dy, base + r.px[y * r.w + x]); cima = Math.min(cima, y + dy); }
  return cima;
}

// Mette sul foglio grande un nemico del mondo
function delMondo(tipo: string): Tela {
  const t = nuovaTela(W, H);
  copia(t, nemicoTela(tipo));
  return t;
}

// Disegna un personaggio con aggiunte alle spalle (ali) e davanti (armi, corna)
function umanoide(specie: Specie, scelte: Aspetto, o: { dietro?: (t: Tela) => void; davanti?: (t: Tela, cima: number) => void } = {}): Tela {
  const t = nuovaTela(W, H);
  o.dietro?.(t);
  if (o.dietro) contorno(t);
  const cima = copia(t, disegnaRitratto(specie, scelte));
  o.davanti?.(t, cima);
  contorno(t);
  return t;
}

// Testa di bestia sopra un corpo umano: minotauri, uomini mannari e uomini ratto
function mannaro(col: string, o: { corna?: string; zanne?: boolean; orecchie?: boolean; muscoli?: number; ratto?: boolean }): Tela {
  return umanoide("orco", { muscoli: o.muscoli ?? 90, busto: "nessuno", gambe: "gonnellino", gambe_colore: "bruno", piedi: "nessuno", stile: "calvo", barba: "nessuna", testa: "nessuno", accessorio: "nessuno" }, {
    davanti: (t, cima) => {
      const c = rampa(t, col, "pelo"), k = rampa(t, col, "muso"), y = cima + 17, trama = { trama: 0.3 };
      // Tinge di pelo la pelle scoperta, tenendo luci e ombre
      const pelle = new Map<number, number>();
      t.colori.forEach(([r, g, b], i) => { if (i > 1 && i < c && g > r * 0.98 && g >= b) pelle.set(i, (r + g + b) / 3); });
      const alto = Math.max(1, ...pelle.values());
      for (let i = 0; i < t.px.length; i++) { const l = pelle.get(t.px[i]); if (l !== undefined) t.px[i] = c + Math.min(5, Math.round((l / alto) * 5)); }
      for (let i = -3; i <= 3; i++) ciocca(t, [CX + i * 5, y + 10], [CX + i * 8, y + 18], [CX + i * 6, y + 28 - Math.abs(i) * 3], 6, c, trama);
      if (o.corna) for (const l of LATI) ciocca(t, [CX + l * 11, y - 8], [CX + l * 34, y - 6], [CX + l * 27, y - 26], 5.5, rampa(t, o.corna, "corna"));
      if (o.ratto) {
        // Orecchie grandi e rosa, muso a punta, baffi e due incisivi
        const rosa = rampa(t, "#C98A86", "rosa"), dente = rampa(t, "#EFE6CC", "zanne");
        for (const l of LATI) { ellisse(t, CX + l * 17, y - 13, 10, 11, c); ellisse(t, CX + l * 17, y - 12, 6.5, 7.5, rosa, { bordo: false }); }
        ellisse(t, CX, y, 15, 14, c, trama);
        ciocca(t, [CX - 1, y + 1], [CX - 1, y + 10], [CX - 1, y + 21], 9, k, { punta: 3 });
        for (const l of LATI) { arto(t, [CX - 1 + l * 2, y + 19], 1.4, [CX - 1 + l * 1.6, y + 25], 1, dente); for (const d of [-3, 0, 3]) arto(t, [CX - 1 + l * 5, y + 14 + d * 0.3], 0.5, [CX + l * 19, y + 13 + d * 1.6], 0.5, rampa(t, "#D8D4CC", "baffi"), { bordo: false }); }
        ellisse(t, CX - 1, y + 18, 3.6, 2.8, rosa);
        for (const l of LATI) occhio(t, CX - 1 + l * 7, y - 2, "#FF5A3A", 1);
        return;
      }
      for (const l of LATI) if (o.orecchie !== false) ciocca(t, [CX + l * 10, y - 8], [CX + l * 15, y - 16], [CX + l * (o.corna ? 24 : 15), y - (o.corna ? 4 : 27)], 5.5, c, { punta: 1.3 });
      else ellisse(t, CX + l * 13, y - 13, 6, 6, c);
      ellisse(t, CX, y, 18, 17, c, trama); ellisse(t, CX - 1, y + 10, 10.5, 9, k, trama); ellisse(t, CX - 1, y + 5, 4.5, 3, rampa(t, "#1C1620", "naso"));
      for (let i = -7; i <= 6; i++) pixel(t, CX - 1 + i, y + 14 - Math.round(Math.abs(i) / 4), 1);
      for (const l of LATI) { occhio(t, CX + l * 8, y - 3, "#FFB02A", 1); if (o.zanne) ciocca(t, [CX - 1 + l * 6, y + 14], [CX - 1 + l * 9, y + 11], [CX - 1 + l * 8, y + 3], 2.4, rampa(t, "#EFE6CC", "zanne")); }
      if (o.corna) { const q = rampa(t, "#C9A84C", "anello"); for (let i = 0; i < 8; i++) pixel(t, CX - 1 + Math.cos(i * 0.45) * 3, y + 9 + Math.sin(i * 0.45) * 3, q + 4); }
    },
  });
}

// ── Elenco ────────────────────────────────────────────────────

// Non morti e guerrieri: varianti di vestiti e colori sopra le figure dei personaggi
const MORTO: Aspetto = { pelle: "cenere", sopracciglia: "arrabbiate", stile: "spettinati", tinta: "corvino", barba: "nessuna", rughe: 90, busto: "casacca", busto_colore: "terra", gambe: "gonnellino", gambe_colore: "cenere", piedi: "nessuno", accessorio: "nessuno" };
const CORAZZA: Aspetto = { sesso: "maschio", muscoli: 85, busto: "farsetto", busto_colore: "carbone", busto_dettagli: "cenere", gambe: "pantaloni", gambe_colore: "carbone", piedi: "stivali", piedi_colore: "carbone", mani: "guanti", mani_colore: "carbone", testa: "cappuccio", testa_colore: "carbone", barba: "nessuna", accessorio: "nessuno" };
const ELEGANTE: Aspetto = { pelle: "porcellana", occhi: "rossi", stile: "lisci", tinta: "corvino", barba: "nessuna", busto: "farsetto", busto_colore: "vinaccia", busto_dettagli: "carbone", gambe: "pantaloni", gambe_colore: "carbone", piedi: "stivali", piedi_colore: "carbone", accessorio: "nessuno" };

// Mette un'arma in mano a un umanoide
function arma(lama: string, lunga = 34) {
  return (t: Tela) => {
    const f = rampa(t, lama, "lama"), l = rampa(t, "#6E4526", "elsa"), o = rampa(t, "#A8803A", "guardia");
    arto(t, [CX - 22, 82], 1.6, [CX - 23, 90], 1.6, l); arto(t, [CX - 27, 82], 1.5, [CX - 17, 82], 1.5, o); arto(t, [CX - 22, 80], 3, [CX - 28, 80 - lunga], 1.2, f);
  };
}

// Mette due ali dietro a un umanoide
function conAli(col: string, membrana: boolean, lunga = 46) {
  return (t: Tela) => LATI.forEach((l) => ala(t, CX + l * 6, 56, l, lunga, rampa(t, col, "ala"), membrana));
}

// Mette le corna a un umanoide
function conCorna(hex: string) {
  return (t: Tela, cima: number) => LATI.forEach((l) => ciocca(t, [CX + l * 9, cima + 6], [CX + l * 20, cima + 4], [CX + l * 16, cima - 12], 4, rampa(t, hex, "corna")));
}

// Ogni creatura del gioco con il suo disegno
const CREATURE: { [nome: string]: () => Tela } = {
  "Bandito": () => delMondo("bandit"),
  "Draugr Inquieto": () => delMondo("draugr"),
  "Lich": () => spettro("#3A2A4E", "#7CFF9A", { corona: true, bastone: true }),
  "Centauro": () => belva({ col: "#7A4E32", chiaro: "#9A6A48", coda: "folta", busto: true }),
  "Golem": () => golem("#7C7A78", "#6FE3F5"),
  "Golem di Ferro": () => golem("#5A6472", "#FF7A2A"),
  "Elementale Terra": () => golem("#7A5A42", "#FFC44A", true),
  "Troll di Pietra": () => golem("#5F6E5A", "#FFE04A", true),
  "Arpia": () => umanoide("aarakocra", { sesso: "femmina", busto: "nessuno", gambe: "nessuno", accessorio: "nessuno" }, { dietro: conAli("#7A5A4A", false) }),
  "Minotauro": () => mannaro("#6B4630", { corna: "#E2D6B4" }),
  "Minotauro Maggiore": () => mannaro("#4A2A2A", { corna: "#C9A84C", muscoli: 100 }),
  "Licantropo": () => mannaro("#5C5A60", {}),
  "Uomo Orso": () => mannaro("#5E3E28", { orecchie: false, muscoli: 100 }),
  "Uomo Cinghiale": () => mannaro("#6A5444", { zanne: true }),
  "Gnoll": () => mannaro("#9A7A4A", { muscoli: 55 }),
  "Wererat": () => mannaro("#77706A", { ratto: true, muscoli: 30 }),
  "Naga": () => serpente({ col: "#2F7A78", ventre: "#C8D8A0", busto: "elfo", chioma: "corvino" }),
  "Lamia": () => serpente({ col: "#8A6A2A", ventre: "#E2CB8C", busto: "umano", chioma: "rosso_fuoco" }),
  "Serpente Reale": () => serpente({ col: "#4A6A34", ventre: "#D8C880", cappuccio: true }),
  "Idra": () => serpente({ col: "#3A5A6A", ventre: "#A8B890", teste: 3 }),
  "Silvano": () => umanoide("elfo", { pelle: "olivastra", stile: "spettinati", tinta: "verde", busto: "tunica", busto_colore: "muschio", gambe: "pantaloni", gambe_colore: "terra", piedi: "nessuno", accessorio: "nessuno" }, { davanti: conCorna("#6E4526") }),
  "Coboldo": () => umanoide("yuanti", { altezza: 0, busto: "gilet", busto_colore: "ruggine", gambe: "gonnellino", gambe_colore: "bruno", stile: "calvo", accessorio: "nessuno" }, { davanti: arma("#9AA3AD", 20) }),
  "Efreet": () => elementale("#B8381E", "#F08A2A", "#FFF0A0", true),
  "Elementale Fuoco": () => elementale("#D8521E", "#FFB02A", "#FFFFFF", true),
  "Elementale Acqua": () => elementale("#2A6A9A", "#6AB4D0", "#E8FFFF"),
  "Elementale Aria": () => elementale("#8A9CB0", "#D0DCE6", "#4AD8FF"),
  "Lupo Grigio": () => belva({ col: "#75787E", chiaro: "#B4B4B0", muso: 11, coda: "folta" }),
  "Orso Bruno": () => belva({ col: "#6A4428", chiaro: "#9A7450", r: 20, alta: 30, orecchie: "tonde" }),
  "Cinghiale": () => belva({ col: "#5A4436", chiaro: "#7E6450", r: 17, alta: 25, muso: 13, zanne: 9, criniera: "#2E2420", coda: "folta" }),
  "Tigre Denti Sciabola": () => belva({ col: "#C08038", chiaro: "#E8D4A8", r: 16, orecchie: "tonde", zanne: 13, coda: "sottile", strisce: "#3A2418" }),
  "Mammut": () => belva({ col: "#6E4A36", chiaro: "#8E6A50", r: 24, alta: 32, muso: 6, orecchie: "nessuna", zanne: 14, proboscide: true, occhi: "#F2E2B0" }),
  "Hellhound": () => belva({ col: "#2E2026", chiaro: "#5A2A24", muso: 11, coda: "sottile", fuoco: true, occhi: "#FF5A1A" }),
  "Manticora": () => belva({ col: "#A8703A", chiaro: "#D0A870", r: 16, orecchie: "tonde", criniera: "#6A2A1E", coda: "scorpione", ali: "#5A2430", membrana: true }),
  "Grifone": () => belva({ col: "#A87C40", chiaro: "#D8BC88", r: 16, criniera: "#E4DCC8", ali: "#8A6238", becco: "#E0A030", coda: "sottile" }),
  "Aquila Gigante": () => alato({ col: "#5E4028", ali: "#7A5434", becco: "#E8B030" }),
  "Pipistrello Gigante": () => alato({ col: "#4A3440", ali: "#6A4450", membrana: true, occhi: "#FF4A3A" }),
  "Wyvern": () => alato({ col: "#4A6A4A", ali: "#7A5A3A", membrana: true, corna: "#D8CDB0", collo: 12, coda: true, apertura: 56 }),
  "Drago Non-Morto": () => alato({ col: "#BDB296", ali: "#4A3A4A", membrana: true, corna: "#8A7E66", collo: 14, coda: true, ossa: true, occhi: "#7CFF9A", apertura: 58 }),
  "Ragno Tessitore": () => zampe("#3A2E3A", "#A83A3A", false),
  "Centipede Gigante": () => zampe("#7A3424", "#D88A3A", true),
  "Squalo Bianco": () => marino(false),
  "Kraken Minore": () => marino(true),
  "Scheletro": () => scheletro(false),
  "Arciere Scheletro": () => scheletro(true),
  "Zombie": () => umanoide("umano", { ...MORTO, cicatrice_viso: "graffi" }),
  "Ghoul": () => umanoide("umano", { ...MORTO, pelle: "cenere", occhi: "rossi", stile: "calvo", muscoli: 10, busto: "nessuno", cicatrice_viso: "graffi" }, { davanti: (t) => { for (const l of LATI) for (const d of [-3, 0, 3]) ciocca(t, [CX + l * 20, 84], [CX + l * 21 + d, 89], [CX + l * 20 + d * 1.5, 95], 1.7, rampa(t, "#E2D6B4", "artigli")); } }),
  "Mummia": () => umanoide("umano", { ...MORTO, stile: "calvo", busto: "tunica", busto_colore: "canapa", busto_dettagli: "lino", testa: "bandana", testa_colore: "canapa", mani: "fasce", mani_colore: "canapa", piedi: "fasce", piedi_colore: "canapa", occhi: "ambra" }),
  "Spettro": () => spettro("#7A90A8", "#C8F4FF"),
  "Ombra": () => spettro("#241C30", "#C04AFF"),
  "Banshee": () => spettro("#6A9A94", "#E8FFFF", { chioma: "#DCE8E4" }),
  "Vampiro Minore": () => umanoide("umano", ELEGANTE, { dietro: conAli("#3A1420", true, 34) }),
  "Succube": () => umanoide("umano", { ...ELEGANTE, sesso: "femmina", stile: "lunghi", tinta: "rosso_fuoco" }, { dietro: conAli("#6A1E38", true), davanti: conCorna("#2A1A20") }),
  "Demone Maggiore": () => umanoide("orco", { muscoli: 100, busto: "nessuno", gambe: "gonnellino", gambe_colore: "carbone", piedi: "nessuno", stile: "calvo", barba: "nessuna", accessorio: "nessuno" }, { dietro: conAli("#7A1E1E", true, 54), davanti: (t, cima) => { conCorna("#1E161C")(t, cima); arma("#D8521E", 44)(t); } }),
  "Imp": () => umanoide("goblin", { busto: "nessuno", gambe: "gonnellino", gambe_colore: "cremisi", piedi: "nessuno", stile: "calvo", accessorio: "nessuno" }, { dietro: conAli("#8A2A2A", true, 32), davanti: conCorna("#2A1A20") }),
  "Gargoyle": () => umanoide("orco", { pelle: "cenere", busto: "nessuno", gambe: "gonnellino", gambe_colore: "cenere", piedi: "nessuno", stile: "calvo", barba: "nessuna", accessorio: "nessuno" }, { dietro: conAli("#6A6C74", true, 50), davanti: conCorna("#8A8C90") }),
  "Cavaliere della Morte": () => umanoide("umano", CORAZZA, { davanti: (t, cima) => { arma("#7C8894", 46)(t); for (const l of LATI) occhio(t, CX + l * 7, cima + 24, "#6FE3F5", 2); } }),
  "Orco Nero": () => umanoide("orco", { ...CORAZZA, testa: "nessuno", stile: "cresta" }, { davanti: arma("#6A7280", 44) }),
  "Goblin Sciamano": () => umanoide("goblin", { busto: "veste_lunga", busto_colore: "bosco", busto_dettagli: "senape", accessorio: "nessuno" }, { davanti: (t) => { arto(t, [CX - 26, 40], 1.6, [CX - 23, TERRA - 4], 1.6, rampa(t, "#6E4526", "legno")); ellisse(t, CX - 26, 35, 6, 6, rampa(t, "#7CFF9A", "gemma")); } }),
  "Doppelganger": () => spettro("#8E8494", "#FFFFFF"),
  "Beholder": beholder,
  "Slime": () => slime("#4FA84A"),
  "Recluta Corrotta": () => umanoide("umano", { ...CORAZZA, testa: "nessuno", muscoli: 55, pelle: "cenere", occhi: "rossi", stile: "corti", busto_colore: "vinaccia" }, { davanti: arma("#9AA3AD") }),
};

// Razze giocabili senza un disegno proprio: usano quello della più simile
const SIMILI: { [id: string]: Specie } = { Razza_06: "elfo", Razza_10: "yuanti" };

// Restituisce il disegno di un avversario; i boss usano quello della loro razza
export function creaturaTela(nome: string): Tela {
  const base = nome.replace(/ Boss Lv\.\d+$/, "").trim(), fatto = CREATURE[base];
  if (fatto) return fatto();
  const razza = getRazzaByNome(base)?.id ?? "", specie = SPECIE[razza] ?? SIMILI[razza];
  return specie ? umanoide(specie, aspettoIniziale(specie), { davanti: arma("#9AA3AD") }) : spettro("#3A2A4E", "#FF5A3A");
}

// Dice quali creature hanno un disegno proprio
export function creatureDisegnate(): string[] {
  return Object.keys(CREATURE);
}

// Creature disegnate di lato, con la testa a sinistra
const DI_LATO = new Set(["Lupo Grigio", "Orso Bruno", "Cinghiale", "Tigre Denti Sciabola", "Mammut", "Hellhound", "Manticora", "Grifone", "Centauro", "Squalo Bianco"]);

// Dice se una creatura è disegnata di lato: in primo piano si inquadra la testa e non il dorso
export function diLato(nome: string): boolean {
  return DI_LATO.has(nome);
}
