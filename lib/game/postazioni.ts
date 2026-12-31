// ─────────────────────────────────────────────────────────────
// POSTAZIONI — gli attrezzi davanti alle botteghe, dove si vede lavorare la gente:
// 0 incudine, 1 calderone, 2 banco di vendita, 3 cavalletto da falegname, 4 tavolo della taverna
// ─────────────────────────────────────────────────────────────

import { campo, lim } from "./edifici";
import { TAVOLOZZA, contorna, ombra, punto, toni, vuota, type Figura } from "./natura";
import { FERRO, ORO } from "./stili";

const { legno, roccia } = TAVOLOZZA;
const BRACE = toni("6a1c14 a83418 e06820 f49a30 fcd060 fff4b8"), POZIONE = toni("0c2a1e 14503a 1f8a5c 48c880 94f0b0 e4ffe8"), PANNO = toni("4a1418 7a2020 a83028 cc4c38 e47858 f8b090");

// Incudine su un ceppo, con un pezzo di ferro rovente sopra
function incudine(): Figura {
  const f = vuota(64, 62, 54), cx = f.ax, base = f.ay;
  campo(f, cx - 13, base - 17, 26, 18, (x, y) => (y < 3 ? legno[5] : legno[lim(3.6 - x / 9 - (x % 6 < 1 ? 1 : 0))]));
  campo(f, cx - 9, base - 24, 18, 8, (x, y) => FERRO[lim(3.4 - x / 8 + (y > 5 ? 1 : 0))]);
  campo(f, cx - 7, base - 30, 14, 7, (x) => FERRO[lim(3 - x / 7)]);
  // Piano largo con il corno a sinistra
  for (let y = 0; y < 10; y++) for (let x = -25; x <= 17; x++) if (x > -14 || y < 6 - (-14 - x) * 0.4) punto(f, cx + x, base - 40 + y, FERRO[y < 2 ? 5 : lim(3.8 - y / 4 - (x > 11 ? 1 : 0))]);
  campo(f, cx - 6, base - 43, 17, 4, (x, y) => BRACE[lim(5 - Math.abs(x - 8) / 4 - (y > 2 ? 1 : 0))]);
  contorna(f);
  ombra(f, 20, 6, 4);
  return f;
}

// Calderone sul fuoco con la pozione che ribolle
function calderone(): Figura {
  const f = vuota(64, 66, 56), cx = f.ax, base = f.ay;
  for (const [x, a] of [[-14, 8], [-6, 12], [3, 10], [11, 13]]) for (let y = 0; y < a; y++) for (let u = -3; u <= 3; u++) if (Math.abs(u) < 3.6 * (y / a) + 0.6) punto(f, cx + x + u, base - a + y, BRACE[lim(5 - Math.abs(u) - (1 - y / a) * 2)]);
  campo(f, cx - 20, base - 4, 40, 5, (x, y) => legno[lim(3 - y + (x % 9 < 2 ? 1 : 0))]);
  for (let y = 0; y < 32; y++) { const m = 21 * Math.sqrt(1 - ((y - 13) / 22) ** 2); for (let x = -Math.round(m); x <= m; x++) punto(f, cx + x, base - 42 + y, FERRO[lim(2.6 - (x / m) * 1.5 - y / 16)]); }
  for (let y = -5; y <= 5; y++) for (let x = -21; x <= 21; x++) { const d = (x / 21) ** 2 + (y / 5) ** 2; if (d <= 1) punto(f, cx + x, base - 41 + y, d > 0.72 ? FERRO[y < 0 ? 3 : 5] : POZIONE[lim(3 + ((x * 7 + y * 13) % 11 === 0 ? 2 : 0) - y / 5)]); }
  contorna(f);
  ombra(f, 23, 7, 4);
  return f;
}

// Banco di legno con stoffa e merce in mostra
function banco(): Figura {
  const f = vuota(70, 58, 50), cx = f.ax, base = f.ay;
  campo(f, cx - 27, base - 28, 54, 28, (x, y) => legno[lim(x % 11 < 1 ? 1 : 3 - y / 18 - (x > 44 ? 1 : 0))]);
  campo(f, cx - 29, base - 34, 58, 13, (x, y) => (y > 8 && (x + 2) % 10 < 4 ? 0 : PANNO[lim(4 - y / 5 + (x % 10 < 2 ? 1 : 0))]));
  campo(f, cx - 21, base - 43, 12, 10, (x, y) => legno[lim(x < 2 || y < 2 ? 5 : 3 - (x > 9 ? 1 : 0))]);
  for (const [x, col] of [[-1, ORO], [7, POZIONE], [16, BRACE]] as const) for (let y = 0; y < 11; y++) for (let u = -3; u <= 3; u++) if (y < 4 ? Math.abs(u) < 2 : Math.hypot(u, y - 7) < 4.2) punto(f, cx + x + u, base - 44 + y, col[lim(4 - u / 2 - (y < 2 ? 2 : 0))]);
  contorna(f);
  ombra(f, 28, 6, 3);
  return f;
}

// Cavalletto con un'asse da segare e la segatura a terra
function cavalletto(): Figura {
  const f = vuota(74, 54, 44), cx = f.ax, base = f.ay;
  for (const l of [-17, 17]) for (const v of [-1, 1]) for (let y = 0; y < 27; y++) campo(f, cx + l + v * (1 + y * 0.32) - 2, base - 27 + y, 4, 1, (x) => legno[lim((v < 0 ? 4 : 2) - x / 3)]);
  campo(f, cx - 32, base - 34, 64, 8, (x, y) => legno[lim(y < 2 ? 5 : y > 6 ? 2 : 4 - (x > 54 ? 1 : 0) - ((x * 3 + y * 7) % 17 === 0 ? 1 : 0))]);
  for (let i = 0; i < 26; i++) punto(f, cx - 14 + (i * 17) % 30, base - 1 + (i * 5) % 6, legno[4 + (i % 2)]);
  contorna(f);
  ombra(f, 27, 6, 3);
  return f;
}

// Tavolo con boccali e un piatto
function tavolo(): Figura {
  const f = vuota(66, 58, 50), cx = f.ax, base = f.ay;
  campo(f, cx - 4, base - 22, 8, 21, (x) => legno[lim(4 - x / 2.5)]);
  campo(f, cx - 12, base - 4, 24, 5, (_x, y) => legno[y < 2 ? 4 : 2]);
  for (let y = -8; y <= 12; y++) for (let x = -26; x <= 26; x++) { const su = (x / 26) ** 2 + (y / 8) ** 2 <= 1, sotto = (x / 26) ** 2 + ((y - 4) / 8) ** 2 <= 1; if (su || sotto) punto(f, cx + x, base - 29 + y, legno[su ? lim(4 + (y % 5 === 0 ? -1 : 0) - x / 40) : 1]); }
  for (const x of [-13, 12]) { campo(f, cx + x - 4, base - 41, 9, 11, (u, y) => (y < 3 ? ORO[5] : y === 4 || y === 9 ? FERRO[4] : legno[lim(4 - u / 3)])); campo(f, cx + x + 5, base - 38, 3, 6, (u, y) => (u === 2 || y === 0 || y === 5 ? FERRO[4] : 0)); }
  for (let y = -3; y <= 3; y++) for (let x = -7; x <= 7; x++) if ((x / 7) ** 2 + (y / 3) ** 2 <= 1) punto(f, cx + x, base - 27 + y, roccia[Math.abs(x) < 4 && Math.abs(y) < 2 ? 3 : 5]);
  contorna(f);
  ombra(f, 25, 7, 3);
  return f;
}

export const POSTAZIONI = { postazione: [incudine, calderone, banco, cavalletto, tavolo] };
