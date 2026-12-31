// ─────────────────────────────────────────────────────────────
// ARREDI — disegna in pixel art ciò che si scopre esplorando: rovine, casse, tesori, falò, carri,
// altari, cerchi di pietre, gallerie e ponti spezzati
// ─────────────────────────────────────────────────────────────

import { RARITA_COLOR } from "../data/items";
import { campo, lim, pietre } from "./edifici";
import { TAVOLOZZA, caso, colore, contorna, grana, macchie, masso, muschio, ombra, punto, ramo, toni, vuota, type Figura, type Rampa } from "./natura";

const { legno, roccia, rocciaBruna, rocciaRossa } = TAVOLOZZA;
const CHIARA = toni("5c6478 8a94a4 b4bcc4 d2d8d6 e8ebe2 fafaf2"), FERRO = toni("14141c 2a2c36 444854 646a76 8c929c bcc2c8"), ORO = toni("4a2a1a 80502a b8842f dcae48 f0d070 fff0b0");
const FUOCO = toni("6a1c14 a83418 e06820 f49a30 fcd060 fff4b8"), RUNA = toni("2a1650 4c2890 7a48d0 a878f0 d0b0ff f4e8ff"), BUIO = toni("08080e 0e0e18 161624 20202e 2c2c3a 3a3a48");
const TELA = [toni("4a1418 7a2020 a83028 cc4c38 e47858 f8b090"), toni("143a3c 1e5a5a 2c7c76 48a094 78c4b0 b4e8d4")], LINO = toni("5a4638 8a7258 b39c78 cdb98f e0d0a8 f0e6c8");

// Colonna di pietra alta h, intera o spezzata in cima
function colonna(f: Figura, cx: number, base: number, h: number, col: Rampa, seme: number, intera: boolean) {
  const r = 12;
  campo(f, cx - r, base - h, r * 2, h, (x, y) => {
    const taglio = intera ? 0 : macchie(x, 3, 5, seme) * 22;
    if (y < taglio) return 0;
    const n = (x + 0.5 - r) / r;
    return col[lim(3.6 - n * 1.9 - (x % 6 < 1 ? 1.2 : 0) + (macchie(x, y, 7, seme) - 0.5) * 1.6 + (!intera && y < taglio + 3 ? 1.5 : 0))];
  });
  campo(f, cx - r - 4, base - 9, r * 2 + 8, 11, (x, y) => col[lim(y < 3 ? 5 : 3 - (x > 22 ? 1 : 0) - (y > 8 ? 1 : 0))]);
  if (intera) campo(f, cx - r - 5, base - h - 9, r * 2 + 10, 11, (x, y) => col[lim(y < 3 ? 5 : 3.4 - (x > 24 ? 1.4 : 0) - (y > 8 ? 1.5 : 0))]);
}

// Rovina: colonne con un architrave spezzato, un arco o il moncone di una torre
function rovina(seme: number, forma: 0 | 1 | 2, col: Rampa): Figura {
  const a = caso(seme), f = vuota(214, 186, 168), cx = f.ax, base = f.ay;
  if (forma === 0) {
    colonna(f, cx - 62, base - 12, 104, col, seme, true);
    colonna(f, cx - 14, base - 14, 104, col, seme + 1, true);
    campo(f, cx - 80, base - 138, 92, 18, (x, y) => (x > 80 - macchie(1, y, 5, seme) * 14 ? 0 : col[lim(y < 4 ? 5 : y > 14 ? 1 : 3 + (macchie(x, y, 8, seme) - 0.5) * 2)]));
    colonna(f, cx + 38, base - 6, 58, col, seme + 2, false);
    colonna(f, cx + 76, base - 14, 30, col, seme + 3, false);
  } else if (forma === 1) {
    // Arco: due pilastri e una mezza volta interrotta
    campo(f, cx - 74, base - 150, 148, 150, (x, y) => {
      const u = x - 74, v = y - 74, d = Math.hypot(u, Math.min(0, v)), dentro = y > 74 ? Math.abs(u) < 40 : d < 42, fuori = y > 74 ? Math.abs(u) > 70 : d > 72;
      if (dentro || fuori || (u > 18 && y < 66 + macchie(x, y, 9, seme) * 34)) return 0;
      return pietre(x + 60, y, col, seme, u < 0 ? 0.6 : -0.6);
    });
    colonna(f, cx + 90, base + 2, 26, col, seme + 2, false);
  } else {
    campo(f, cx - 58, base - 132, 116, 132, (x, y) => {
      const n = (x - 58) / 58, alto = 26 + Math.abs(n + 0.25) * 64 + macchie(x, 9, 9, seme) * 26;
      if (y < alto || (Math.abs(x - 50) < 15 && y > 82 - (15 - Math.abs(x - 50)) * 0.6)) return y < alto ? 0 : BUIO[lim(1 + (132 - y) / 40)];
      return pietre(x + 90, y, col, seme, -n * 1.4);
    });
  }
  // Blocchi caduti ed erba che si riprende le pietre
  for (let i = 0; i < 6; i++) masso(f, cx + (a() - 0.5) * 170, base - 2 + a() * 8, 7 + a() * 9, 6 + a() * 6, col, a);
  muschio(f, 0.42, seme);
  contorna(f);
  ombra(f, 92, 12, 6);
  return f;
}

// Cassa di legno e ferro, chiusa o aperta e vuota
function cassa(aperta: boolean): Figura {
  const f = vuota(72, 74, 62), cx = f.ax, base = f.ay;
  campo(f, cx - 24, base - 24, 48, 24, (x, y) => (x % 20 < 4 ? FERRO[lim(y < 2 ? 5 : 3)] : legno[lim(y % 8 < 1 ? 1 : 3.6 - x / 30)]));
  if (aperta) {
    campo(f, cx - 24, base - 32, 48, 9, (x, y) => (x < 3 || x > 44 ? legno[2] : BUIO[lim(y / 3)]));
    campo(f, cx - 24, base - 50, 48, 18, (x, y) => (x % 20 < 4 ? FERRO[2] : legno[lim(y < 2 ? 4 : 1.6)]));
  } else {
    campo(f, cx - 26, base - 43, 52, 20, (x, y) => { const m = Math.sqrt(Math.max(0, 1 - ((20 - y) / 21) ** 2)) * 26 + 8; return Math.abs(x - 26) > m ? 0 : (x + 1) % 20 < 4 ? FERRO[lim(4 - y / 7)] : legno[lim(4.8 - y / 6 - x / 50)]; });
    campo(f, cx - 6, base - 28, 12, 12, (x, y) => (Math.abs(x - 6) < 2 && y > 4 ? BUIO[0] : ORO[lim(5 - y / 3)]));
  }
  contorna(f);
  ombra(f, 29, 8, 3);
  return f;
}

// Oggetto a terra: un involto che emana la luce della sua rarità
function tesoro(rarita: number): Figura {
  const f = vuota(66, 128, 116), cx = f.ax, base = f.ay, tinta = Object.values(RARITA_COLOR)[rarita], a = caso(900 + rarita), alta = 44 + rarita * 6;
  // Colonna di luce, più alta quanto più l'oggetto è raro
  for (let y = 0; y < alta; y++) { const m = 13 * (1 - (y / alta) ** 1.5) + 1; for (let x = -Math.round(m); x <= m; x++) if ((x + y) % 2 === 0 || y < alta * 0.3) punto(f, cx + x, base - 12 - y, colore(tinta, Math.round((1 - y / alta) * (Math.abs(x) < m * 0.45 ? 150 : 80)))); }
  for (let y = -9; y <= 9; y++) for (let x = -24; x <= 24; x++) if ((x * x) / 576 + (y * y) / 81 < 1 && (x + y) % 2) punto(f, cx + x, base - 3 + y, colore(tinta, 130));
  for (let y = 0; y < 20; y++) { const m = 13 * Math.sin(((y + 5) / 26) * Math.PI); for (let x = -Math.round(m); x <= m; x++) punto(f, cx + x, base - 19 + y, LINO[lim(3.8 - x / 6 - y / 11 + (macchie(x + 40, y, 4, 3) - 0.5) * 2)]); }
  campo(f, cx - 5, base - 25, 10, 7, (_x, y) => (y > 4 ? colore(tinta) : LINO[4]));
  for (let i = 0; i < 4 + rarita; i++) { const x = cx + (a() - 0.5) * 34, y = base - 26 - a() * alta * 0.8; for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) punto(f, x + u, y + v, u || v ? colore(tinta) : 0xffffffff); }
  return f;
}

// Falò con la pentola: acceso o spento
function falo(spento: boolean): Figura {
  const f = vuota(120, 100, 86), cx = f.ax, base = f.ay, a = caso(41);
  for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2; if (Math.sin(t) < 0.1) masso(f, cx + Math.cos(t) * 25, base - 12 + Math.sin(t) * 9, 6, 5, roccia, a); }
  ramo(f, cx - 20, base - 6, 4, cx + 14, base - 16, 3, legno, 1); ramo(f, cx + 20, base - 6, 4, cx - 13, base - 17, 3, legno, 2);
  if (!spento) for (let y = 0; y < 40; y++) { const m = 14 * (1 - y / 40) ** 0.7 * (0.8 + macchie(3, y, 6, 8) * 0.5), s = Math.sin(y * 0.3) * 3; for (let x = -Math.round(m); x <= m; x++) punto(f, cx + x + s, base - 12 - y, FUOCO[lim(5.4 - (Math.abs(x) / (m + 1)) * 3 - y / 14)]); }
  for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2; if (Math.sin(t) >= 0.1) masso(f, cx + Math.cos(t) * 25, base - 10 + Math.sin(t) * 9, 6, 5, roccia, a); }
  for (const d of [-32, 32]) ramo(f, cx + d, base - 6, 2.6, cx + d * 0.1, base - 72, 2, legno, 3);
  campo(f, cx - 1, base - 70, 2, 16, () => FERRO[2]);
  campo(f, cx - 13, base - 56, 26, 17, (x, y) => (Math.abs(x - 13) > 13 * Math.sqrt(1 - (y / 18) ** 3) ? 0 : FERRO[lim(y < 3 ? 4 : 2.6 - x / 13)]));
  contorna(f);
  ombra(f, 40, 11, 3);
  return f;
}

// Ruota di carro
function ruota(f: Figura, cx: number, cy: number, r: number) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x, y), t = Math.atan2(y, x);
    if (d > r) continue;
    if (d > r - 4 || d < 4) punto(f, cx + x, cy + y, d > r - 1.4 ? FERRO[2] : legno[lim(3.4 - (x + y) / r)]);
    else if (Math.abs(Math.sin(t * 4)) * d < 2.4) punto(f, cx + x, cy + y, legno[2]);
  }
}

// Carro coperto delle carovane; "rotto" è rovesciato e senza telo
function carro(tinta: number, rotto: boolean): Figura {
  const f = vuota(186, 142, 126), cx = f.ax, base = f.ay, T = TELA[tinta], giu = (x: number) => (rotto ? Math.round((x - 60) * 0.16) : 0);
  if (!rotto) campo(f, cx - 62, base - 112, 124, 74, (x, y) => {
    const m = Math.sqrt(Math.max(0, 1 - ((62 - y) / 64) ** 2 * (y < 62 ? 1 : 0))) * 54 + 8;
    if (Math.abs(x - 62) > m) return 0;
    if (x > 96 && y > 22 && Math.hypot(x - 108, (y - 52) * 0.6) < 15) return BUIO[2];
    return (Math.floor(x / 18) % 2 ? T : LINO)[lim(4.8 - y / 24 - (x % 18 < 2 ? 1 : 0) - x / 90 + (macchie(x, y, 8, 5) - 0.5))];
  });
  campo(f, cx - 64, base - 46 - (rotto ? 6 : 0), 128, 40, (x, y) => { const v = y - 10 - giu(x); return v < 0 || v > 20 ? 0 : legno[lim(v < 3 ? 5 : v % 7 < 1 ? 1 : x % 32 < 3 ? 2 : 3.4 - x / 90)]; });
  ruota(f, cx - 38, base - 16, 17);
  if (!rotto) { ruota(f, cx + 38, base - 16, 17); ramo(f, cx + 62, base - 22, 2.6, cx + 88, base - 6, 2, legno, 4); campo(f, cx - 70, base - 66, 9, 14, (x, y) => (y < 3 || x < 1 || x > 7 ? FERRO[2] : FUOCO[4])); }
  else { ruota(f, cx + 66, base - 4, 13); for (const [x, y] of [[-6, -44], [18, -40], [40, 0]]) campo(f, cx + x, base + y - 14, 18, 16, (u, v) => legno[lim(u < 2 || v < 2 ? 5 : u > 15 || v > 13 ? 1 : 3)]); }
  contorna(f);
  ombra(f, 74, 11, 5);
  return f;
}

// Altare con la ciotola: l'acqua brilla finché non viene usato
function altare(spento: boolean): Figura {
  const f = vuota(110, 104, 92), cx = f.ax, base = f.ay;
  campo(f, cx - 40, base - 10, 80, 12, (x, y) => CHIARA[lim(y < 3 ? 5 : 2.8 - x / 60)]);
  campo(f, cx - 26, base - 46, 52, 37, (x, y) => (Math.hypot(x - 26, y - 18) < 9 ? (spento ? CHIARA[1] : RUNA[lim(5 - Math.hypot(x - 26, y - 18) / 3)]) : pietre(x, y, CHIARA, 61, x > 38 ? -1 : 0)));
  campo(f, cx - 34, base - 58, 68, 14, (x, y) => (Math.abs(x - 34) > 34 - (y > 8 ? (y - 8) * 2 : 0) ? 0 : CHIARA[lim(y < 3 ? 5 : 3.4 - x / 50)]));
  for (let y = -6; y <= 6; y++) for (let x = -24; x <= 24; x++) if ((x * x) / 576 + (y * y) / 36 < 1) punto(f, cx + x, base - 57 + y, spento ? CHIARA[1] : toni("1e5a8a 3a86b8 66b4dc 98dcf0 c8f4fc ffffff")[lim(3 + (macchie(x + 30, y, 5, 2) - 0.5) * 4)]);
  if (!spento) for (let i = 0; i < 9; i++) punto(f, cx - 22 + grana(i, 1) * 44, base - 66 - grana(i, 2) * 22, RUNA[5]);
  muschio(f, 0.4, 62);
  contorna(f);
  ombra(f, 44, 10, 4);
  return f;
}

// Forziere stretto da catene, o spalancato
function forziere(aperto: boolean): Figura {
  const g = cassa(aperto), f = vuota(110, 96, 82), cx = f.ax, base = f.ay;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const c = g.px[y * g.w + x]; if (c >>> 24 === 255) punto(f, cx - g.ax + x, base - 10 - g.ay + y, c); }
  if (!aperto) for (const v of [-1, 1]) for (let i = 0; i < 40; i++) if (i % 5 < 3) for (let q = 0; q < 4; q++) punto(f, cx + v * (i * 1.1 - 22), base - 12 - i + q, FERRO[q < 1 ? 5 : 3]);
  for (const d of [-40, 40]) campo(f, cx + d - 5, base - 40, 10, 40, (x, y) => (y < 5 ? RUNA[aperto ? 1 : 4] : FERRO[lim(3.5 - x / 4)]));
  contorna(f);
  ombra(f, 46, 9, 3);
  return f;
}

// Cerchio di pietre con le rune accese: da qui si vede lontano
function cerchio(): Figura {
  const f = vuota(236, 176, 132), cx = f.ax, base = f.ay;
  for (let y = -34; y <= 34; y++) for (let x = -92; x <= 92; x++) { const d = Math.hypot(x / 92, y / 34); if ((d > 0.9 && d < 0.96) || (d > 0.5 && d < 0.55) || (d < 0.9 && Math.abs(Math.sin(Math.atan2(y * 2.7, x) * 3)) < 0.035)) punto(f, cx + x, base + y, colore("#a878f0", 190)); }
  // Dal fondo al primo piano, così le pietre davanti coprono quelle dietro
  const pietreInPiedi = Array.from({ length: 7 }, (_, i) => { const t = (i / 7) * Math.PI * 2 + 0.5; return { x: cx + Math.cos(t) * 88, y: base + Math.sin(t) * 31, i }; }).sort((p, q) => p.y - q.y);
  for (const { x, y, i } of pietreInPiedi) {
    const h = 62 + grana(i, 4) * 32, w = 13 + grana(i, 5) * 5;
    campo(f, Math.round(x - w), Math.round(y - h), Math.round(w * 2), Math.round(h), (u, v) => {
      const n = (u - w) / w, stringe = v < 12 ? 0.55 + v / 27 : 1;
      if (Math.abs(n) > stringe - (macchie(u, v, 6, i + 70) - 0.5) * 0.16) return 0;
      const segno = Math.abs(v - h * 0.42) < 13 && (Math.abs(n) < 0.12 || Math.abs(Math.abs(n) * 26 - Math.abs(v - h * 0.42)) < 1.8);
      return segno ? RUNA[lim(4.6 - Math.abs(v - h * 0.42) / 9)] : roccia[lim(3 - n * 1.6 + (macchie(u, v, 7, i + 71) - 0.5) * 2)];
    });
  }
  muschio(f, 0.3, 77);
  contorna(f);
  // Luce al centro
  for (let y = 0; y < 60; y++) for (let x = -7; x <= 7; x++) if ((x + y) % 2) punto(f, cx + x, base - y, colore("#d0b0ff", Math.round((1 - y / 60) * 130)));
  return f;
}

// Imbocco di una galleria nella roccia: crollato, o sgombro e illuminato
function galleria(aperta: boolean): Figura {
  const f = vuota(206, 172, 154), cx = f.ax, base = f.ay, a = caso(88);
  for (const [x, y, r, q] of [[-50, -52, 44, 48], [48, -50, 46, 46], [0, -84, 58, 50], [-72, -20, 26, 26], [74, -18, 24, 24]]) masso(f, cx + x, base + y, r, q, roccia, a);
  campo(f, cx - 42, base - 88, 84, 88, (x, y) => {
    const u = Math.abs(x - 42), arco = y < 40 ? Math.sqrt(Math.max(0, 1 - ((40 - y) / 41) ** 2)) * 42 : 42;
    if (u > arco) return 0;
    if (u > arco - 8 || (y < 8 && u < 40)) return legno[lim(3.6 - x / 40 + (macchie(x, y, 5, 4) - 0.5) * 2)];
    return BUIO[lim(3.5 - (88 - y) / 26)];
  });
  if (aperta) for (const d of [-34, 34]) { campo(f, cx + d - 2, base - 58, 5, 16, () => legno[2]); for (let y = 0; y < 15; y++) for (let x = -5; x <= 5; x++) if (Math.abs(x) < 6 * (1 - y / 15)) punto(f, cx + d + x, base - 58 - y, FUOCO[lim(5 - Math.abs(x) / 2 - y / 6)]); }
  else for (const [x, y, r] of [[-20, -12, 17], [14, -14, 19], [-2, -34, 17], [26, -34, 12], [-26, -38, 12], [2, -54, 11]]) masso(f, cx + x, base + y, r, r * 0.9, rocciaBruna, a);
  muschio(f, 0.4, 89);
  contorna(f);
  ombra(f, 88, 13, 6);
  return f;
}

// Imbocco di un ponte crollato: due pali, assi spezzate e una corda
function pontile(): Figura {
  const f = vuota(110, 102, 90), cx = f.ax, base = f.ay;
  for (const d of [-32, 32]) ramo(f, cx + d, base - 2, 5, cx + d * 1.06, base - 62, 4, legno, d);
  for (let i = 0; i < 4; i++) campo(f, cx - 34 + i * 5, base - 16 + i * 4 - 8, 62 - i * 13, 8, (x, y) => legno[lim(y < 2 ? 5 : y > 6 ? 0 : 3 + (macchie(x, i * 9, 6, 6) - 0.5) * 2)]);
  for (let x = -32; x <= 32; x++) punto(f, cx + x, base - 52 + (1 - (x / 32) ** 2) * 14, LINO[3]), punto(f, cx + x, base - 51 + (1 - (x / 32) ** 2) * 14, LINO[1]);
  campo(f, cx - 20, base - 84, 40, 22, (x, y) => (y < 2 || x < 2 ? legno[5] : x > 37 || y > 19 ? legno[1] : Math.abs(x - 20) < 2 && y > 4 && y < 13 || Math.abs(x - 20) < 2 && y > 14 && y < 18 ? toni("4a1418 7a2020 a83028 cc4c38 e47858 f8b090")[2] : legno[3]));
  campo(f, cx - 2, base - 62, 4, 10, () => legno[2]);
  contorna(f);
  ombra(f, 40, 8, 3);
  return f;
}

// Rifugio di montagna: casetta di tronchi su base di pietra, tetto ripido, finestra accesa e camino
function rifugio(neve: boolean): Figura {
  const f = vuota(270, 230, 212), cx = f.ax - 6, base = f.ay, tetto = neve ? TAVOLOZZA.neve : toni("2a1a1c 4a2a24 6c3e2c 8a5636 a87246 c89460");
  campo(f, cx + 44, base - 186, 26, 70, (x, y) => pietre(x, y, roccia, 71, 0));
  campo(f, cx - 88, base - 92, 176, 92, (x, y) => {
    if (y > 74) return pietre(x + 30, y, roccia, 72, (x - 88) / -88);
    const n = (y % 12) / 12, capo = x < 8 || x > 168;
    return legno[lim((capo ? 4 : 3.4) - Math.abs(n - 0.35) * 3.4 + (macchie(x * 0.4, y, 5, 73) - 0.5) * 1.6 - (x > 120 ? 0.6 : 0))];
  });
  // Porta e finestra illuminata
  campo(f, cx - 22, base - 62, 40, 62, (x, y) => (x < 4 || x > 35 || y < 4 ? legno[1] : legno[lim(2.2 + ((x % 9) < 1 ? -1.4 : 0) + (macchie(x, y, 6, 74) - 0.5))]));
  punto(f, cx + 10, base - 30, ORO[4]); punto(f, cx + 10, base - 29, ORO[3]);
  for (const d of [-64, 38]) campo(f, cx + d, base - 62, 32, 28, (x, y) => (x < 3 || x > 28 || y < 3 || y > 24 || Math.abs(x - 15.5) < 1.5 || Math.abs(y - 13.5) < 1.5 ? legno[1] : FUOCO[lim(4.6 - Math.hypot(x - 15, y - 16) / 11)]));
  // Tetto a due falde visto di fronte, più largo delle pareti
  campo(f, cx - 112, base - 168, 224, 92, (x, y) => {
    const u = Math.abs(x - 112), giu = 10 + (u / 112) * 70;
    if (y < giu || y > giu + 22 || u > 110) return u < 92 && y >= giu + 22 && y < 78 ? legno[lim(2.4 + ((x % 14) < 2 ? -1.4 : 0) + (macchie(x, y, 6, 75) - 0.5))] : 0;
    return tetto[lim((x < 112 ? 4 : 2.6) - (y - giu) / 9 + (macchie(x, y, 6, 76) - 0.5) * 2 + (neve ? 1 : 0))];
  });
  for (let i = 0; i < 5; i++) masso(f, cx - 96 + i * 5, base - 3, 7, 6, roccia, caso(80 + i));
  // Catasta di legna accanto alla porta
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) campo(f, cx + 60 + i * 11 + r * 5, base - 12 - r * 10, 11, 11, (x, y) => { const d = Math.hypot(x - 5, y - 5); return d > 5.4 ? 0 : legno[lim(d > 4 ? 1 : 4.6 - d * 0.5)]; });
  if (neve) muschio(f, 0.3, 77, f.h, TAVOLOZZA.neve);
  contorna(f);
  ombra(f, 108, 16, 8);
  return f;
}

// Ciò che resta di una valanga, di una frana o di un bivacco; "dopo" quando è già stato frugato
function frana(forma: 0 | 1 | 2, dopo: boolean): Figura {
  const a = caso(900 + forma), f = vuota(210, 130, 114), cx = f.ax, base = f.ay, col = forma === 0 ? TAVOLOZZA.neve : roccia;
  if (forma < 2) {
    for (const [x, y, r, q] of [[-52, -20, 38, 26], [48, -22, 40, 28], [-4, -38, 44, 36], [-78, -8, 18, 13], [80, -8, 18, 13], [18, -10, 28, 16]]) masso(f, cx + x, base + y, r, q, col, a);
    for (let i = 0; i < 8; i++) masso(f, cx + (a() - 0.5) * 180, base + a() * 8 - 2, 5 + a() * 6, 5 + a() * 4, i % 3 ? col : roccia, a);
    // Un ramo che spunta dalla neve, o la trave della miniera; dopo resta un varco buio
    ramo(f, cx - 34, base - 34, 4, cx - 58, base - 86, 2, legno, 3);
    ramo(f, cx - 48, base - 62, 2.4, cx - 34, base - 82, 1, legno, 4);
    if (dopo) campo(f, cx - 20, base - 34, 42, 34, (x, y) => (Math.hypot((x - 21) / 21, (y - 34) / 32) > 1 ? 0 : BUIO[lim(3 - (34 - y) / 14)]));
    else if (forma === 1) for (const [x, y] of [[4, -30], [22, -20], [-16, -16]]) masso(f, cx + x, base + y, 5, 4, ORO, a);
  } else {
    // Tenda bassa con corde e piccone
    campo(f, cx - 62, base - 74, 124, 74, (x, y) => { const u = Math.abs(x - 62), l = 8 + y * 0.74; return u > l ? 0 : u < l * 0.34 && y > 26 ? BUIO[lim(3 - y / 40)] : TELA[0][lim((x < 62 ? 4 : 2.4) + (macchie(x, y, 9, 5) - 0.5) * 1.6 - (u > l - 3 ? 1.4 : 0))]; });
    ramo(f, cx + 74, base, 2.4, cx + 60, base - 48, 2, legno, 5);
    ramo(f, cx + 42, base - 44, 1, cx + 80, base - 52, 2.4, FERRO, 6);
    if (!dopo) masso(f, cx - 78, base - 4, 13, 10, rocciaBruna, a);
  }
  contorna(f);
  ombra(f, 92, 12, 5);
  return f;
}

// Figure delle scoperte per tipo; l'ordine delle varianti è quello usato in mondo.ts
export const ARREDI = {
  rovina: [() => rovina(1001, 0, roccia), () => rovina(1002, 1, roccia), () => rovina(1003, 0, rocciaBruna), () => rovina(1004, 1, rocciaRossa), () => rovina(1005, 0, CHIARA), () => rovina(1006, 2, roccia)],
  cassa: [() => cassa(false), () => cassa(true)],
  tesoro: Object.keys(RARITA_COLOR).map((_, i) => () => tesoro(i)),
  // A coppie, prima e dopo: falò, carro, altare, forziere
  evento: [() => falo(false), () => falo(true), () => carro(0, true), () => carro(0, false), () => altare(false), () => altare(true), () => forziere(false), () => forziere(true)],
  cerchio: [cerchio],
  carro: [() => carro(0, false), () => carro(1, false)],
  galleria: [() => galleria(false), () => galleria(true)],
  pontile: [pontile],
  rifugio: [() => rifugio(false), () => rifugio(true)],
  // A coppie, prima e dopo: valanga, frana, bivacco
  frana: [() => frana(0, false), () => frana(0, true), () => frana(1, false), () => frana(1, true), () => frana(2, false), () => frana(2, true)],
};
