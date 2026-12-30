// ─────────────────────────────────────────────────────────────
// RITRATTO — disegna in pixel art il personaggio a partire dalle scelte del menu
// Ogni parte (gambe, busto, testa, capelli, accessorio) è uno strato separato
// ─────────────────────────────────────────────────────────────

import {
  Tela, Punto, nuovaTela, rampa, pixel, ellisse, arto, poligono, ciocca, timbro, contorno, inPng, rumore, LARGHEZZA, ALTEZZA,
} from "./pixel";
import { Aspetto, Specie, coloreDi } from "../data/aspetto";

type Lato = -1 | 1;
type Scena = {
  t: Tela; s: Specie; a: Aspetto; donna: boolean;
  cx: number; piedi: number; anca: number; spalla: number; ty: number; // altezze di piedi, anche, spalle e centro testa
  ls: number; la: number; rx: number; ry: number; gr: number;          // larghezze di spalle, anche, testa e arti
  pelle: number; pelle2: number; chioma: number; abito: number; abito2: number; oro: number; ferro: number; cuoio: number; bianco: number;
};

const LATI: Lato[] = [-1, 1];

// Proporzioni di ogni specie: gambe, busto, spalle, anche, raggi della testa, spessore arti
const MISURE: Record<Specie, number[]> = {
  umano: [25, 23, 11, 8, 14, 13, 4.2], orco: [23, 26, 15, 11, 13.5, 13, 5.8], elfo: [29, 24, 10, 7.5, 13, 13, 3.8],
  nano: [14, 22, 14, 11, 15, 13.5, 5.2], aarakocra: [24, 22, 11, 8, 13.5, 13, 4], simsui: [23, 21, 10, 7.5, 14.5, 12.5, 4],
  batrace: [21, 20, 11, 9, 16, 12, 4.2], yuanti: [26, 24, 10.5, 7.5, 13, 13, 3.9], goblin: [14, 17, 9, 7, 15, 12.5, 3.7],
  fennir: [22, 21, 10, 7.5, 14, 12, 3.8], egitauro: [25, 23, 13, 9.5, 13.5, 13, 5], ipopul: [26, 23, 11, 8, 13.5, 13, 4.2],
};

// Prepara misure e colori della figura
function preparaScena(s: Specie, a: Aspetto): Scena {
  const t = nuovaTela();
  const [gamba, busto, ls, la, rx, ry, gr] = MISURE[s];
  const donna = a.sesso === "femmina";
  const c = a.corporatura === "robusta" ? 1.5 : a.corporatura === "esile" ? -0.7 : 0;
  const piedi = 102, anca = piedi - gamba, spalla = anca - busto + 4;
  const abito = coloreDi(s, a, "abito");
  return {
    t, s, a, donna, cx: 40, piedi, anca, spalla, ty: spalla - ry + 3,
    ls: ls + c - (donna ? 1.5 : 0), la: la + c * 0.7 + (donna ? 0.4 : 0), rx, ry, gr: gr + c * 0.35 - (donna ? 0.4 : 0),
    pelle: rampa(t, coloreDi(s, a, "pelle")), pelle2: rampa(t, coloreDi(s, a, "pelle2")), chioma: rampa(t, coloreDi(s, a, "tinta")),
    abito: rampa(t, abito), abito2: rampa(t, { "#7A4E2C": "#54603A", "#2F4468": "#8D8F9C", "#8C2B30": "#4A3A3C", "#46582F": "#7A5A38", "#573766": "#3A3550", "#55525C": "#6E3A34" }[abito] ?? "#4A3A3C"),
    oro: rampa(t, coloreDi(s, a, "metallo") === "#888888" ? "#D9A835" : coloreDi(s, a, "metallo")),
    ferro: rampa(t, "#7E8794"), cuoio: rampa(t, "#6E4526"), bianco: rampa(t, "#E9E2D2"),
  };
}

// ── Strati dietro il corpo ────────────────────────────────────

// Disegna coda, arco, faretra e mantello: tutto ciò che sta dietro la figura
function disegnaDietro(z: Scena) {
  const { t, cx, anca, spalla, piedi } = z;
  if (z.s === "simsui") {
    const doppia = z.a.tratto === "doppia", raccolta = z.a.tratto === "raccolta";
    for (const l of doppia ? LATI : ([1] as Lato[])) {
      const alto = raccolta ? anca - 2 : spalla + 2;
      arto(t, [cx + l * 6, anca + 2], 4, [cx + l * 18, anca + 6], 7, z.pelle, { trama: 0.3 });
      arto(t, [cx + l * 18, anca + 5], 7.5, [cx + l * (raccolta ? 22 : 25), alto + 6], 6.5, z.pelle, { trama: 0.3 });
      ciocca(t, [cx + l * (raccolta ? 22 : 25), alto + 9], [cx + l * 31, alto], [cx + l * 25, alto - 10], 7, z.pelle2, { trama: 0.3 });
    }
  }
  if (z.s === "fennir") {
    arto(t, [cx + 6, anca + 2], 3, [cx + 18, anca + 8], 5.5, z.pelle, { trama: 0.3 });
    ciocca(t, [cx + 17, anca + 8], [cx + 30, anca + 5], [cx + 26, anca - 13], 6, z.pelle, { trama: 0.3 });
    ciocca(t, [cx + 26, anca - 3], [cx + 28, anca - 8], [cx + 25, anca - 14], 4.5, z.pelle2, { trama: 0.3 });
  }
  if (z.s === "ipopul") {
    const legno = rampa(t, coloreDi(z.s, z.a, "tratto"));
    // Arco lungo a tracolla
    for (let y = 14; y <= 98; y++) {
      const k = (y - 56) / 42, x = cx + 28 - 11 * k * k;
      for (let d = 0; d < 3; d++) pixel(t, x + d, y, legno + (d === 0 ? 4 : d === 1 ? 3 : 1));
      if (Math.abs(y - 56) < 4) for (let d = -1; d < 4; d++) pixel(t, x + d, y, z.cuoio + (d < 1 ? 3 : 2));
      pixel(t, cx + 17, y, z.bianco + 3);
    }
    // Faretra con le frecce
    for (const [i, x] of [-19, -16, -13].entries()) {
      arto(t, [cx + x, spalla - 11 - i], 0.6, [cx + x + 5, spalla + 4], 0.6, z.cuoio, { bordo: false });
      ellisse(t, cx + x, spalla - 11 - i, 1.6, 3, i === 1 ? z.oro : z.bianco, {});
    }
    arto(t, [cx - 14, spalla - 1], 4.5, [cx - 5, spalla + 18], 3.5, z.cuoio);
  }
  if (z.s === "nano") {
    // Incudine a terra
    poligono(t, [[8, piedi - 4], [20, piedi - 4], [22, piedi + 1], [6, piedi + 1]], z.ferro);
    poligono(t, [[11, piedi - 9], [17, piedi - 9], [17, piedi - 3], [11, piedi - 3]], z.ferro);
    poligono(t, [[2, piedi - 15], [22, piedi - 15], [22, piedi - 10], [18, piedi - 8], [10, piedi - 8], [6, piedi - 11]], z.ferro);
  }
  if (z.s === "elfo" || z.s === "yuanti") {
    poligono(t, [[cx - z.ls + 1, spalla + 1], [cx + z.ls - 1, spalla + 1], [cx + z.ls + 5, piedi - 6], [cx, piedi - 3], [cx - z.ls - 5, piedi - 6]], z.abito, { scuro: 0.28 });
  }
}

// ── Gambe e piedi ─────────────────────────────────────────────

// Disegna le gambe con i piedi adatti alla specie
function disegnaGambe(z: Scena) {
  const { t, cx, anca, piedi, gr } = z;
  for (const l of LATI) {
    const x = cx + l * (z.la * 0.52), xp = cx + l * (z.la * 0.62 + 0.8), gin = (anca + piedi) / 2;
    if (z.s === "egitauro") {
      arto(t, [x, anca + 1], gr + 1.8, [xp + l * 2, gin], gr + 0.4, z.pelle2, { trama: 0.4 });
      arto(t, [xp + l * 2, gin], gr, [xp + l * 0.5, piedi - 5], gr - 1.4, z.pelle2, { trama: 0.4 });
      poligono(t, [[xp - 4.2, piedi - 5], [xp + 4.2, piedi - 5], [xp + 5.4, piedi], [xp - 5.4, piedi]], rampa(t, "#3B3036"));
      for (let y = piedi - 4; y < piedi; y++) pixel(t, xp, y, 1);
      continue;
    }
    if (z.s === "aarakocra") {
      const zampa = rampa(t, "#D09A3C");
      arto(t, [xp, gin + 2], 2.3, [xp, piedi - 2], 2, zampa);
      for (const d of [-5, 0, 5]) ciocca(t, [xp, piedi - 3], [xp + d * 0.7, piedi - 3], [xp + d, piedi], 2.2, zampa);
      arto(t, [x, anca + 1], gr + 2, [xp, gin + 1], gr - 0.2, z.pelle, { trama: 0.4 });
      continue;
    }
    if (z.s === "batrace") {
      arto(t, [x, anca + 1], gr + 1, [xp + l * 4, gin], gr + 0.4, z.pelle);
      arto(t, [xp + l * 4, gin], gr - 0.4, [xp + l, piedi - 3], gr - 1.4, z.pelle);
      poligono(t, [[xp + l, piedi - 5], [xp + l * 9, piedi - 1], [xp + l * 9, piedi], [xp - l * 4, piedi], [xp - l * 4, piedi - 2]], z.pelle);
      for (const d of [0, 4]) pixel(t, xp + l * d, piedi - 1, z.pelle);
      arto(t, [x, anca], gr + 1.6, [xp + l * 2.5, gin - 2], gr + 1.4, z.abito2);
      continue;
    }
    const volpe = z.s === "simsui" || z.s === "fennir";
    const stoffa = volpe ? z.abito2 : z.s === "orco" ? rampa(t, "#4B4038") : z.abito2;
    arto(t, [x, anca + 1], gr + 0.6, [xp, piedi - 6], gr - 0.3, stoffa);
    if (volpe) {
      arto(t, [xp, gin + 4], gr - 0.6, [xp, piedi - 4], gr - 1, z.pelle, { trama: 0.2 });
      ellisse(t, xp + l, piedi - 2.5, 5.4, 3.4, z.pelle2);
      for (const d of [-2, 1]) pixel(t, xp + l + d, piedi - 1, z.pelle2);
    } else {
      const stivale = z.s === "orco" || z.s === "nano" ? z.ferro : z.cuoio;
      const alto = z.s === "goblin" || z.s === "nano" ? 6 : 10;
      arto(t, [xp, piedi - alto], gr + 0.5, [xp, piedi - 4], gr, stivale);
      ellisse(t, xp + l * 1.2, piedi - 2.6, gr + 1.8, 3.6, stivale);
      poligono(t, [[xp - gr - 1.4, piedi - alto - 2], [xp + gr + 1.4, piedi - alto - 2], [xp + gr + 1.4, piedi - alto + 1], [xp - gr - 1.4, piedi - alto + 1]], z.s === "umano" || z.s === "elfo" ? z.oro : z.cuoio);
    }
  }
}

// ── Busto e vestiti ───────────────────────────────────────────

// Restituisce il contorno del busto, stretto in vita
function sagomaBusto(z: Scena, extra = 0, fondo = 3): Punto[] {
  const { cx, spalla, anca, ls, la } = z, vita = la - (z.donna ? 1.2 : 0.2) + extra, yv = (spalla + anca * 2) / 3;
  return [[cx - ls + 3 - extra, spalla - 1], [cx + ls - 3 + extra, spalla - 1], [cx + ls + extra, spalla + 4], [cx + vita, yv], [cx + la + 1 + extra, anca + fondo], [cx - la - 1 - extra, anca + fondo], [cx - vita, yv], [cx - ls - extra, spalla + 4]];
}

// Disegna una cintura con la sua fibbia
function cintura(z: Scena, y: number, colore: number, fibbia = z.oro) {
  const { t, cx, la } = z;
  poligono(t, [[cx - la - 1.6, y - 2], [cx + la + 1.6, y - 2], [cx + la + 1.6, y + 2], [cx - la - 1.6, y + 2]], colore);
  poligono(t, [[cx - 3, y - 2.6], [cx + 3, y - 2.6], [cx + 3, y + 2.6], [cx - 3, y + 2.6]], fibbia);
}

// Disegna una linea di pixel con un colore preciso
function linea(z: Scena, a: Punto, b: Punto, colore: number, spesso = 1) {
  const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])));
  for (let i = 0; i <= n; i++) for (let d = 0; d < spesso; d++) pixel(z.t, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n + d, colore);
}

// Disegna busto e vestito tipico della specie
function disegnaBusto(z: Scena) {
  const { t, cx, spalla, anca, ls, la, piedi } = z;
  const vita = anca - 1;
  switch (z.s) {
    case "umano": {
      poligono(t, sagomaBusto(z, 0, 6), z.abito);
      poligono(t, [[cx - ls + 2, spalla], [cx + ls - 2, spalla], [cx + ls - 2, spalla + 8], [cx + 4, spalla + 14], [cx - 4, spalla + 14], [cx - ls + 2, spalla + 8]], z.ferro);
      linea(z, [cx - ls + 3, spalla + 8], [cx - 3, spalla + 13], z.oro + 4); linea(z, [cx + ls - 4, spalla + 8], [cx + 3, spalla + 13], z.oro + 3);
      linea(z, [cx, spalla + 2], [cx, spalla + 12], z.ferro + 1);
      cintura(z, vita, z.cuoio);
      break;
    }
    case "orco": {
      poligono(t, sagomaBusto(z, 0, 3), z.pelle);
      poligono(t, [[cx - ls + 2, spalla], [cx + ls - 2, spalla], [cx + ls - 1, spalla + 10], [cx + la - 1, spalla + 16], [cx - la + 1, spalla + 16], [cx - ls + 1, spalla + 10]], z.ferro, { scuro: 0.12 });
      linea(z, [cx - ls + 3, spalla + 10], [cx + ls - 4, spalla + 10], z.ferro + 1);
      for (const x of [-9, -4, 3, 8]) pixel(t, cx + x, spalla + 13, z.ferro + 5);
      cintura(z, vita, z.cuoio, z.ferro);
      poligono(t, [[cx - 6, vita + 3], [cx + 6, vita + 3], [cx + 5, vita + 13], [cx, vita + 16], [cx - 5, vita + 13]], z.abito, { trama: 0.35 });
      break;
    }
    case "elfo": case "yuanti": {
      poligono(t, sagomaBusto(z), z.abito);
      poligono(t, [[cx - la - 1, vita], [cx + la + 1, vita], [cx + la + 4, piedi - 9], [cx + 2, piedi - 7], [cx, vita + 6], [cx - 2, piedi - 7], [cx - la - 4, piedi - 9]], z.abito);
      for (const l of LATI) {
        linea(z, [cx + l, vita + 5], [cx + l * 3, piedi - 9], z.oro + (l < 0 ? 4 : 3));
        linea(z, [cx + l * 3, piedi - 9], [cx + l * (la + 3), piedi - 11], z.oro + 3);
        if (z.s === "elfo") linea(z, [cx + l * (ls - 4), spalla], [cx + l, spalla + 14], z.oro + (l < 0 ? 4 : 3));
      }
      if (z.s === "yuanti") {
        poligono(t, [[cx - 5, spalla - 1], [cx + 5, spalla - 1], [cx, spalla + 10]], z.pelle);
        scaglie(z, cx - 4, spalla, cx + 4, spalla + 8, 0.45);
        for (const l of LATI) linea(z, [cx + l * 5, spalla - 1], [cx, spalla + 10], z.oro + 3);
      }
      cintura(z, vita, z.s === "elfo" ? z.bianco : z.pelle2);
      break;
    }
    case "nano": {
      poligono(t, sagomaBusto(z, 0, 4), z.ferro);
      for (let y = spalla + 1; y < anca; y += 2) for (let x = cx - ls + 2 + (y % 4 ? 1 : 0); x < cx + ls - 1; x += 2) pixel(t, x, y, z.ferro + 1);
      poligono(t, [[cx - 7, spalla + 2], [cx + 7, spalla + 2], [cx + 9, vita + 11], [cx - 9, vita + 11]], z.abito);
      for (const l of LATI) linea(z, [cx + l * 7, spalla + 2], [cx + l * 9, spalla - 2], z.cuoio + 3, 2);
      cintura(z, vita, z.cuoio);
      break;
    }
    case "aarakocra": {
      poligono(t, sagomaBusto(z, 0, 3), z.pelle, { trama: 0.4 });
      poligono(t, [[cx - 6, spalla], [cx + 6, spalla], [cx + 5, vita], [cx - 5, vita]], z.pelle2, { trama: 0.35 });
      for (const l of LATI) poligono(t, [[cx + l * (ls - 1), spalla], [cx + l * 5, spalla], [cx + l * 4, vita], [cx + l * (la + 1), vita]], z.abito);
      for (const l of LATI) linea(z, [cx + l * 5, spalla], [cx + l * 4, vita], z.oro + 3);
      cintura(z, vita, z.cuoio);
      poligono(t, [[cx - 5, vita + 3], [cx + 5, vita + 3], [cx + 6, vita + 13], [cx - 6, vita + 13]], z.abito);
      linea(z, [cx - 4, vita + 11], [cx + 4, vita + 11], z.oro + 3);
      break;
    }
    case "simsui": case "fennir": {
      poligono(t, sagomaBusto(z, 0.6, 9), z.abito);
      const bordo = z.s === "simsui" ? z.bianco : z.oro;
      linea(z, [cx - 5, spalla], [cx + 4, vita - 2], bordo + 3, 2); linea(z, [cx + 5, spalla], [cx, spalla + 8], bordo + 4, 2);
      linea(z, [cx - la - 0.5, anca + 7], [cx + la + 0.5, anca + 7], bordo + 3);
      poligono(t, [[cx - la - 1.4, vita - 4], [cx + la + 1.4, vita - 4], [cx + la + 1.4, vita + 2], [cx - la - 1.4, vita + 2]], z.abito2);
      if (z.s === "simsui") for (const l of LATI) ciocca(t, [cx + l * 4, vita], [cx + l * 6, vita + 5], [cx + l * 5, vita + 11], 2.4, z.abito2);
      else poligono(t, [[cx + 2, vita + 1], [cx + 7, vita + 1], [cx + 8, vita + 12], [cx + 4, vita + 11]], z.abito2);
      break;
    }
    case "batrace": {
      poligono(t, sagomaBusto(z, 0.5, 3), z.pelle);
      ellisse(t, cx, spalla + 9, la - 0.5, 10, z.pelle2);
      for (const l of LATI) poligono(t, [[cx + l * (ls - 1), spalla], [cx + l * 6, spalla - 1], [cx + l * 7, vita - 1], [cx + l * (la + 1.6), vita]], z.abito);
      cintura(z, vita, z.cuoio);
      break;
    }
    case "goblin": {
      poligono(t, sagomaBusto(z, 0, 4), z.bianco, { scuro: 0.1 });
      poligono(t, [[cx - la + 0.5, spalla + 5], [cx + la - 0.5, spalla + 5], [cx + la + 1.4, anca + 5], [cx - la - 1.4, anca + 5]], z.abito);
      for (const l of LATI) { linea(z, [cx + l * 5, spalla - 1], [cx + l * 5, spalla + 6], z.abito + 2, 1); linea(z, [cx + l * 6, spalla - 1], [cx + l * 6, spalla + 6], z.abito + 3, 1); pixel(t, cx + l * 5, spalla + 7, z.oro + 5); }
      cintura(z, vita, z.cuoio);
      ingranaggio(z, cx - la - 1, vita + 3, 3.4);
      break;
    }
    case "egitauro": {
      poligono(t, sagomaBusto(z, 0, 3), z.donna ? z.abito : z.pelle);
      if (!z.donna) { linea(z, [cx - 6, spalla + 7], [cx - 1, spalla + 8], z.pelle + 2); linea(z, [cx + 1, spalla + 8], [cx + 6, spalla + 7], z.pelle + 2); linea(z, [cx, spalla + 9], [cx, vita - 3], z.pelle + 2); }
      for (let i = 0; i < 9; i++) ciocca(t, [cx - ls + 1 + i * ((ls * 2 - 2) / 8), spalla - 2], [cx - ls + i * (ls / 4), spalla + 2], [cx - ls + i * (ls / 4), spalla + 6 + (i % 2) * 2], 3, z.pelle2, { trama: 0.2 });
      cintura(z, vita, z.cuoio);
      poligono(t, [[cx - la - 1, vita + 2], [cx + la + 1, vita + 2], [cx + la, vita + 10], [cx + 3, vita + 13], [cx - 3, vita + 13], [cx - la, vita + 10]], z.abito);
      break;
    }
    case "ipopul": {
      poligono(t, sagomaBusto(z, 0, 8), z.abito);
      poligono(t, [[cx - 4, spalla - 1], [cx + 4, spalla - 1], [cx, spalla + 7]], z.pelle);
      linea(z, [cx - ls + 4, spalla], [cx + la - 1, vita - 3], z.cuoio + 4); linea(z, [cx - ls + 3, spalla + 1], [cx + la - 1, vita - 2], z.cuoio + 3); linea(z, [cx - ls + 3, spalla + 2], [cx + la - 1, vita - 1], z.cuoio + 1);
      cintura(z, vita, z.cuoio);
      break;
    }
  }
}

// Disegna un piccolo ingranaggio
function ingranaggio(z: Scena, x: number, y: number, r: number) {
  for (let i = 0; i < 8; i++) { const g = (i * Math.PI) / 4; pixel(z.t, x + Math.cos(g) * (r + 0.6), y + Math.sin(g) * (r + 0.6), z.oro + 2); }
  ellisse(z.t, x, y, r, r, z.oro);
  pixel(z.t, x, y, 1);
}

// Sparge piccole scaglie sopra una zona già disegnata con la pelle
function scaglie(z: Scena, x0: number, y0: number, x1: number, y1: number, quante: number) {
  for (let y = Math.round(y0); y <= y1; y++) for (let x = Math.round(x0); x <= x1; x++) {
    const p = z.t.px[y * LARGHEZZA + x] - z.pelle;
    if (p < 1 || p > 5 || rumore(x >> 1, y >> 1) > quante) continue;
    pixel(z.t, x, y, z.pelle2 + Math.max(1, p - ((x + y) % 2)));
  }
}

// ── Braccia e mani ────────────────────────────────────────────

// Disegna braccia, mani e l'attrezzo tipico della specie
function disegnaBraccia(z: Scena) {
  const { t, cx, spalla, anca, ls, gr } = z;
  for (const l of LATI) {
    const a: Punto = [cx + l * (ls - 0.5), spalla + 3.5], g: Punto = [cx + l * (ls + 3), (spalla + anca) / 2 + 2], m: Punto = [cx + l * (ls + 2.2), anca + 3];
    if (z.s === "aarakocra") {
      // Braccia da uccello: penne lunghe lungo l'avambraccio
      for (let i = 4; i >= 0; i--) {
        const k = i / 4, x = a[0] + (m[0] - a[0]) * k + l * 2, y = a[1] + (m[1] - a[1]) * k;
        ciocca(t, [x, y], [x + l * 5, y + 8], [x + l * (3 + i * 0.4), y + 17 - i], 3.2, i % 2 ? z.pelle : z.chioma, { scuro: 0.1 });
      }
      arto(t, a, gr + 1.2, g, gr + 0.4, z.pelle, { trama: 0.4 });
      arto(t, g, gr, m, gr - 1, z.pelle, { trama: 0.4 });
      for (const d of [-2, 0, 2]) ciocca(t, m, [m[0] + d, m[1] + 3], [m[0] + d * 1.4, m[1] + 6], 1.7, rampa(t, "#D09A3C"));
      continue;
    }
    const nudo = z.s === "orco" || z.s === "egitauro" || z.s === "batrace";
    const ampia = z.s === "elfo" || z.s === "simsui";
    const manica = z.s === "nano" ? z.ferro : z.s === "goblin" ? z.bianco : z.s === "umano" || z.s === "ipopul" ? z.bianco : z.abito;
    const peloso = z.s === "simsui" || z.s === "fennir" ? 0.25 : 0;
    arto(t, g, gr - 0.2, m, gr - 0.7, z.pelle, { trama: peloso });
    if (z.s === "yuanti") scaglie(z, Math.min(g[0], m[0]) - 6, g[1] - 4, Math.max(g[0], m[0]) + 6, m[1] - 2, 0.9);
    arto(t, a, gr + 0.7, g, gr, nudo ? z.pelle : manica);
    if (ampia) poligono(t, [[g[0] - 4, g[1] - 3], [g[0] + 4, g[1] - 3], [g[0] + 5 + l, m[1] - 3], [g[0] - 5 + l, m[1] - 3]], z.abito);
    else if (z.s !== "batrace" && z.s !== "fennir" && z.s !== "yuanti") arto(t, [g[0], g[1] + 3], gr + 0.3, [m[0], m[1] - 4], gr, z.s === "orco" || z.s === "nano" ? z.ferro : z.cuoio);
    ellisse(t, m[0], m[1] + 1, gr - 0.1, gr + 0.2, z.pelle);
    if (z.s === "batrace") for (const d of [-3, 0, 3]) { arto(t, [m[0], m[1] + 2], 1.2, [m[0] + d, m[1] + 7], 1.4, z.pelle); }
    // Spallacci
    if (z.s === "umano") { ellisse(t, a[0] + l, a[1] - 1, gr + 1.8, gr + 0.8, z.ferro); linea(z, [a[0] - 4, a[1] + 2], [a[0] + 4, a[1] + 2], z.oro + 4); }
    if (z.s === "orco") {
      ellisse(t, a[0] + l, a[1] - 1, gr + 2.4, gr + 0.8, z.ferro);
      for (const d of [-2, 3]) ciocca(t, [a[0] + l * d, a[1] - 5], [a[0] + l * (d + 1), a[1] - 8], [a[0] + l * (d + 3), a[1] - 11], 2, z.bianco);
    }
    if (z.s === "nano") ellisse(t, a[0] + l, a[1] - 1, gr + 1.6, gr + 0.2, z.ferro);
    // Attrezzi in mano
    if (z.s === "nano" && l === 1) {
      arto(t, [m[0] + 5, m[1] - 24], 1.7, [m[0] + 1, m[1] + 7], 1.7, z.cuoio);
      poligono(t, [[m[0] - 3, m[1] - 33], [m[0] + 14, m[1] - 33], [m[0] + 14, m[1] - 23], [m[0] - 3, m[1] - 23]], z.ferro);
      linea(z, [m[0] - 1, m[1] - 32], [m[0] - 1, m[1] - 24], z.oro + 4, 1); linea(z, [m[0] + 12, m[1] - 32], [m[0] + 12, m[1] - 24], z.oro + 3, 1);
      ellisse(t, m[0], m[1] + 1, gr, gr, z.pelle);
    }
    if (z.s === "goblin" && l === 1) {
      arto(t, [m[0] + 1, m[1] - 8], 1.6, [m[0] + 1, m[1] + 5], 1.6, z.ferro);
      ellisse(t, m[0] + 1, m[1] - 11, 4, 4, z.ferro, {}, (x, y) => !(Math.abs(x - m[0] - 1) < 1.5 && y < m[1] - 10));
      ellisse(t, m[0], m[1] + 1, gr, gr, z.pelle);
    }
    if (z.s === "simsui" && l === -1) {
      arto(t, [m[0] - 1, m[1] - 9], 0.8, [m[0], m[1] + 6], 0.8, z.cuoio);
      ciocca(t, [m[0] - 1, m[1] - 8], [m[0] - 3, m[1] - 12], [m[0] - 1, m[1] - 16], 2, z.oro);
      ellisse(t, m[0], m[1] + 1, gr, gr, z.pelle);
    }
  }
}

// ── Testa ─────────────────────────────────────────────────────

// Disegna un orecchio secondo la specie
function disegnaOrecchio(z: Scena, l: Lato) {
  const { t, cx, ty, rx, ry } = z, x = cx + l * (rx - 1);
  const rosa = rampa(t, "#C98A86");
  if (z.s === "elfo") {
    const dy = z.a.tratto === "alte" ? -13 : z.a.tratto === "basse" ? 1 : -7;
    ciocca(t, [x, ty + 4], [x + l * 6, ty + 3 + dy * 0.3], [x + l * 13, ty + 2 + dy], 3.6, z.pelle);
  } else if (z.s === "goblin") {
    ciocca(t, [x, ty + 2], [x + l * 8, ty + 1], [x + l * 17, ty - 5], 5.5, z.pelle);
    ciocca(t, [x + l * 2, ty + 2], [x + l * 8, ty + 1], [x + l * 13, ty - 2], 2.4, rosa, { bordo: false });
  } else if (z.s === "simsui" || z.s === "fennir") {
    const g = z.s === "fennir" ? 1.45 : 1, bx = cx + l * (rx * 0.6);
    ciocca(t, [bx, ty - ry * 0.45], [bx + l * 2 * g, ty - ry - 5 * g], [bx + l * 5 * g, ty - ry - 9 * g], 6.2 * (0.7 + g * 0.3), z.pelle, { punta: 1.5, trama: 0.2 });
    ciocca(t, [bx + l, ty - ry * 0.5], [bx + l * 2 * g, ty - ry - 3 * g], [bx + l * 4.4 * g, ty - ry - 6.5 * g], 3.3 * (0.7 + g * 0.3), z.s === "fennir" ? rosa : z.pelle2, { punta: 1.5, bordo: false });
  } else if (z.s === "egitauro") {
    ciocca(t, [x, ty + 2], [x + l * 5, ty + 2], [x + l * 9, ty + 6], 3.4, z.pelle);
  } else if (z.s === "orco") {
    ciocca(t, [x, ty + 3], [x + l * 4, ty + 1], [x + l * 8, ty - 3], 3.4, z.pelle);
  } else if (z.s !== "batrace" && z.s !== "aarakocra") {
    ellisse(t, x + l * 0.5, ty + 3, 3, 4, z.pelle);
  }
}

const OCCHIO = [".KKKK", "KKLII", ".WLID", ".WIDD", ".WIID", "..BB."];
const OCCHIO_SERPE = [".KKKK", "KKLKI", ".IIKI", ".IIKI", ".DIKD", "..BB."];
const OCCHIO_DONNA = ["KKKKK", "KKLII", "KWLID", ".WIDD", ".WIID", "..BB."];

// Disegna occhi, sopracciglia, naso e bocca
function disegnaViso(z: Scena) {
  const { t, cx, ty } = z, iride = rampa(t, coloreDi(z.s, z.a, "occhi"));
  const col = { K: 1, W: z.bianco + 4, L: z.bianco + 5, I: iride + 4, D: iride + 1, B: z.pelle + 2 };
  const muso = z.s === "simsui" || z.s === "fennir", becco = z.s === "aarakocra" && z.a.variante !== "volto_umano";
  if (z.s === "batrace") {
    for (const l of LATI) {
      const x = cx + l * 9, y = ty - 9;
      ellisse(t, x, y, 7, 6.6, z.pelle);
      ellisse(t, x, y + 0.5, 4.6, 4.4, iride);
      for (let i = -2; i <= 2; i++) { pixel(t, x + i, y + 1, 1); pixel(t, x + i, y, Math.abs(i) < 2 ? 1 : iride + 3); }
      pixel(t, x - 2, y - 2, z.bianco + 5); pixel(t, x - 1, y - 2, z.bianco + 5);
    }
    ellisse(t, cx, ty + 9, 12, 5, z.pelle2, { bordo: false }, (_, y) => y > ty + 4);
    for (let x = -12; x <= 12; x++) pixel(t, cx + x, ty + 4 - Math.round((x * x) / 60), z.pelle);
    for (const l of LATI) pixel(t, cx + l * 2, ty - 2, z.pelle);
    return;
  }
  const dx = z.s === "orco" ? 6 : 6, y = ty + 1;
  const disegno = z.s === "yuanti" ? OCCHIO_SERPE : z.donna ? OCCHIO_DONNA : OCCHIO;
  if (muso) {
    // Maschera chiara e muso da volpe
    for (const l of LATI) ellisse(t, cx + l * 8, ty + 9, 5, 3.4, z.pelle2, { bordo: false });
  }
  if (becco) for (const l of LATI) ellisse(t, cx + l * 6, ty + 3, 5, 5, z.pelle2, { bordo: false });
  for (const l of LATI) timbro(t, disegno, l < 0 ? cx - dx - 3 : cx + dx - 2, y, col, l > 0);
  const ciglia = z.s === "aarakocra" ? z.pelle : z.s === "goblin" || z.s === "orco" ? z.pelle : z.chioma;
  if (!muso && !becco) for (const l of LATI) for (let i = 0; i < 5; i++) pixel(t, cx + l * (4 + i), y - 2 - (z.s === "orco" ? Math.round(i / 2) - 1 : i === 0 || i === 4 ? 0 : 1), ciglia + 1);
  if (muso) {
    const lungo = z.s === "fennir" ? 1 : 0;
    ellisse(t, cx, ty + 8.5, 4.6 + lungo * 0.4, 3.8 + lungo * 0.6, lungo ? z.pelle2 : z.pelle);
    for (const [i, j] of [[-1, 0], [0, 0], [1, 0], [0, 1]]) pixel(t, cx + i, ty + 6 + j, 1);
    pixel(t, cx, ty + 8, z.pelle2 + 1);
    for (const [i, j] of [[-2, 9], [-1, 10], [0, 9], [1, 10], [2, 9]]) pixel(t, cx + i, ty + j, z.pelle2);
  } else if (becco) {
    const b = rampa(t, z.a.variante === "colibri" ? "#4A4048" : "#E0A63A");
    if (z.a.variante === "colibri") ciocca(t, [cx, ty + 6], [cx - 3, ty + 11], [cx - 9, ty + 16], 2.6, b);
    else { ciocca(t, [cx, ty + 5], [cx, ty + 9], [cx, ty + 14], 4.6, b); pixel(t, cx - 1, ty + 6, 1); pixel(t, cx + 2, ty + 6, 1); }
  } else if (z.s === "goblin") {
    ciocca(t, [cx, ty + 4], [cx, ty + 8], [cx - 2, ty + 14], 3, z.pelle);
    for (let i = -4; i <= 5; i++) if (Math.abs(i) > 2) pixel(t, cx + i, ty + 10, z.pelle);
  } else {
    pixel(t, cx, ty + 6, z.pelle + 2); pixel(t, cx + 1, ty + 6, z.pelle + 1);
    if (z.s === "orco") { for (let i = -2; i <= 2; i++) pixel(t, cx + i, ty + 6, z.pelle + 1); }
    const labbra = z.donna ? rampa(t, "#A8443F") + 3 : z.pelle + 1;
    for (let i = -2; i <= 2; i++) pixel(t, cx + i, ty + 9, Math.abs(i) === 2 && z.donna ? z.pelle + 2 : labbra);
    if (z.s === "orco") {
      for (let i = -5; i <= 5; i++) pixel(t, cx + i, ty + 9, z.pelle);
      const h = { lunghe: 6, corte: 2, medie: 4, spezzata: 4 }[z.a.tratto ?? "medie"] ?? 4;
      for (const l of LATI) ciocca(t, [cx + l * 4, ty + 10], [cx + l * 5, ty + 8], [cx + l * 5, ty + 9 - (z.a.tratto === "spezzata" && l === 1 ? 1 : h)], 1.8, z.bianco);
    }
    if (z.s === "yuanti") {
      scaglie(z, cx - 14, ty - 8, cx - 8, ty + 11, 0.6); scaglie(z, cx + 8, ty - 8, cx + 14, ty + 11, 0.6);
      if (z.a.tratto !== "nascosta") { const r = rampa(t, "#B02A3A"); timbro(t, ["R", "R", "R"], cx, ty + 10, { R: r + 3 }); pixel(t, cx - 1, ty + 13, r + 3); pixel(t, cx + 1, ty + 13, r + 3); }
    }
  }
}

// Disegna cicatrici, pitture e altri segni sul volto
function disegnaSegni(z: Scena) {
  const { t, cx, ty } = z, segno = z.a.segni;
  if (segno === "cicatrice" || segno === "cicatrici_di_guerra") {
    const c = rampa(t, "#C4776A");
    linea(z, [cx + 8, ty - 3], [cx + 6, ty], c + 4); linea(z, [cx + 6, ty + 7], [cx + 5, ty + 10], c + 4); pixel(t, cx + 7, ty - 1, c + 1); pixel(t, cx + 7, ty + 8, c + 1);
    if (segno === "cicatrici_di_guerra") { linea(z, [cx - 10, ty + 7], [cx - 5, ty + 9], c + 4); linea(z, [cx - 9, ty + 9], [cx - 6, ty + 10], c + 1); linea(z, [cx - 3, ty - 4], [cx + 1, ty - 6], c + 4); }
  } else if (segno === "pittura") {
    const c = z.abito + 4;
    for (const l of LATI) { linea(z, [cx + l * 11, ty + 7], [cx + l * 6, ty + 8], c); linea(z, [cx + l * 10, ty + 9], [cx + l * 6, ty + 10], c); }
    linea(z, [cx, ty - 4], [cx, ty + 1], c);
  } else if (segno === "lentiggini" || segno === "fuliggine") {
    const c = segno === "fuliggine" ? 1 : z.pelle + 2;
    for (const [i, j] of [[-9, 7], [-7, 8], [-5, 7], [5, 7], [7, 8], [9, 7], [-8, 9], [8, 9]]) pixel(t, cx + i, ty + j, c);
    if (segno === "fuliggine") for (const [i, j] of [[-8, 7], [-7, 7], [-8, 8], [-9, 8]]) pixel(t, cx + i, ty + j, z.pelle + 1);
  }
}

// Disegna la barba scelta
function disegnaBarba(z: Scena) {
  const { t, cx, ty, rx, ry } = z, b = z.a.barba;
  if (z.donna || !b || b === "nessuna") return;
  const h = z.chioma, giu = ty + ry;
  if (b === "barbetta") { ciocca(t, [cx, giu - 3], [cx + 1, giu + 3], [cx, giu + 8], 3.2, h); return; }
  if (b !== "baffi") {
    const lunga = b === "lunga" ? 13 : 10;
    // Barba curata: corta, segue la mascella e lascia libere le guance
    if (b === "curata") ellisse(t, cx, ty - 0.5, rx + 0.4, ry + 2, h, {}, (x, y) => y > ty + 10 - Math.max(0, Math.abs(x - cx) - 6) * 1.5 && y > ty + 1);
    else for (const l of LATI) for (let i = 4; i >= 0; i--) {
      const x = cx + l * (i * (rx - 2) / 4);
      ciocca(t, [x, ty + 9 - i * 1.1 + (i < 2 ? 3 : 0)], [x + l * 0.5, giu], [cx + l * i * 1.6, giu + lunga - i * 2], 3.3, h);
    }
    if (b === "intrecciata" || b === "doppia_treccia") for (const d of b === "intrecciata" ? [0] : [-5, 5]) {
      for (let i = 0; i < 4; i++) ellisse(t, cx + d, giu + 7 + i * 4, 3.4 - i * 0.35, 2.9, h);
      poligono(t, [[cx + d - 3, giu + 20], [cx + d + 3, giu + 20], [cx + d + 3, giu + 23], [cx + d - 3, giu + 23]], z.oro);
      ciocca(t, [cx + d, giu + 23], [cx + d, giu + 25], [cx + d, giu + 28], 2.4, h);
    }
    for (let i = -2; i <= 2; i++) pixel(t, cx + i, ty + 10, h);
  }
  for (const l of LATI) ciocca(t, [cx + l * 0.5, ty + 8], [cx + l * 4, ty + 7], [cx + l * (b === "baffi" ? 9 : 7), ty + 11], 1.9, h);
}

// ── Capelli, creste e copricapi ───────────────────────────────

// Disegna la parte di capelli che sta dietro testa e spalle
function disegnaChiomaDietro(z: Scena) {
  const { t, cx, ty, rx, ry, spalla } = z, h = z.chioma, st = z.a.stile;
  if (st === "lunghi") for (const l of LATI) {
    for (let i = 0; i < 4; i++) ciocca(t, [cx + l * (4 + i * 3), ty - 6], [cx + l * (rx + 3 + i * 0.6), ty + 8], [cx + l * (6 + i * 3.4), spalla + (z.donna ? 15 : 8) - i * 1.5], 5, h, { scuro: 0.12 });
  }
  if (st === "raccolti") { ellisse(t, cx, ty - ry - 4, 5.5, 5, h); ciocca(t, [cx + 1, ty - ry - 5], [cx + 11, ty - ry - 9], [cx + 14, ty - ry + 3], 3.4, h); }
  if (st === "cappuccio_cobra") {
    // Collo largo del cobra, con l'interno più chiaro e le costole
    poligono(t, [[cx - 9, ty - 13], [cx + 9, ty - 13], [cx + 21, ty - 3], [cx + 23, ty + 5], [cx + 17, ty + 14], [cx + 8, spalla + 6], [cx - 8, spalla + 6], [cx - 17, ty + 14], [cx - 23, ty + 5], [cx - 21, ty - 3]], z.pelle2);
    const dentro = rampa(t, "#D8C27A");
    for (const l of LATI) poligono(t, [[cx + l * 11, ty - 6], [cx + l * 18, ty - 1], [cx + l * 19.5, ty + 5], [cx + l * 14, ty + 12], [cx + l * 8, ty + 14]], dentro, { bordo: false, scuro: 0.15 });
    for (const l of LATI) for (let i = 0; i < 4; i++) linea(z, [cx + l * 11, ty - 3 + i * 4], [cx + l * (17 + (i === 1 ? 2 : 0)), ty - 2 + i * 4], dentro + 1);
  }
}

// Disegna la chioma davanti: calotta, frangia e ciocche
function disegnaChioma(z: Scena) {
  const { t, cx, ty, rx, ry, spalla } = z, h = z.chioma, st = z.a.stile ?? "corti", volpe = z.s === "simsui" || z.s === "fennir";
  if (st === "nessuno" || st === "cappuccio_cobra") {
    if (st === "cappuccio_cobra") {
      // Calotta di scaglie con una punta che scende sulla fronte
      const testa = (x: number, y: number) => y < ty - 4 + Math.max(0, 4 - Math.abs(x - cx)) + Math.max(0, Math.abs(x - cx) - rx + 4) * 2;
      ellisse(t, cx, ty - 1.5, rx + 1.4, ry + 2, z.pelle2, {}, testa);
      for (let y = Math.round(ty - ry); y < ty + 2; y++) for (let x = cx - 13; x <= cx + 13; x++) {
        const p = t.px[y * LARGHEZZA + x] - z.pelle2;
        if (p > 1 && p < 6 && testa(x, y + 1) && (x + (y % 4 < 2 ? 0 : 2)) % 4 === 0 && y % 2 === 0) pixel(t, x, y, z.pelle2 + p - 1);
      }
    }
    return;
  }
  if (z.s === "aarakocra") {
    const n = st === "bassa" ? 5 : 7, alt = { alta: 15, ventaglio: 12, all_indietro: 10, bassa: 5 }[st] ?? 12;
    for (let i = 0; i < n; i++) {
      const k = (i / (n - 1)) * 2 - 1, ap = st === "ventaglio" ? 20 : st === "alta" ? 9 : 13, sp = st === "all_indietro" ? 11 : 0;
      ciocca(t, [cx + k * 7, ty - ry + 5 + Math.abs(k) * 3], [cx + k * ap * 0.7, ty - ry - alt * 0.5], [cx + k * ap + sp, ty - ry - alt * (1 - Math.abs(k) * 0.45) + 2], 3.6, i % 2 ? h : z.pelle, { punta: 2.6 });
    }
    for (let i = -2; i <= 2; i++) ciocca(t, [cx + i * 4, ty - ry + 1], [cx + i * 5, ty - ry + 4], [cx + i * 4.6, ty - 3 - Math.abs(i)], 3, z.pelle, { trama: 0.2 });
    for (const l of LATI) for (let i = 0; i < 3; i++) ciocca(t, [cx + l * (rx - 2), ty - 4 + i * 4], [cx + l * (rx + 2), ty + i * 4], [cx + l * (rx + 3 - i), ty + 5 + i * 5], 3, z.pelle, { trama: 0.2 });
    return;
  }
  if (z.s === "batrace") {
    const d = h;
    if (st === "macchie") for (const [x, y, r] of [[-3, -7, 2.4], [3, -4, 1.8], [-11, 0, 2.2], [11, -1, 2.4], [0, -10, 1.6]]) ellisse(t, cx + x, ty + y, r, r * 0.85, d, { bordo: false });
    if (st === "strisce") for (const x of [-4, 0, 4]) for (let y = -11; y < -2; y++) { pixel(t, cx + x, ty + y, d + 3); pixel(t, cx + x + 1, ty + y, d + 2); }
    if (st === "cresta") for (let i = -2; i <= 2; i++) ciocca(t, [cx + i * 2, ty - 10], [cx + i * 3, ty - 15], [cx + i * 4, ty - 21 + Math.abs(i) * 3], 2.6, d);
    return;
  }
  const rasati = st === "rasati", alto = volpe ? 2 : 0;
  if (st === "cresta") {
    for (let i = 4; i >= 0; i--) ciocca(t, [cx - 4 + i * 2, ty - ry + 5], [cx - 7 + i * 3, ty - ry - 5], [cx - 9 + i * 5, ty - ry - 10 + Math.abs(i - 1.5) * 2], 3.6, h);
    ciocca(t, [cx, ty - ry + 1], [cx - 3, ty - ry + 4], [cx - 4, ty - ry + 9], 3, h);
    return;
  }
  if (!volpe) ellisse(t, cx, ty - 1.5, rx + (rasati ? 0.3 : 1.8), ry + (rasati ? 0.6 : 2.2), h, { trama: rasati ? 0.2 : 0, scuro: rasati ? 0.1 : 0 }, (x, y) => y < ty - 5 + Math.abs(x - cx) * (Math.abs(x - cx) > rx - 3 ? 0.7 : 0.1));
  if (rasati) return;
  // Ciocche laterali
  if (!volpe) for (const l of LATI) {
    const lungo = st === "lunghi" ? spalla + 6 - ty : st === "treccia" ? 8 : st === "raccolti" ? 5 : 7;
    ciocca(t, [cx + l * (rx - 4), ty - 9], [cx + l * (rx + 4), ty - 1], [cx + l * (rx - 0.5), ty + lungo], st === "lunghi" ? 4 : 3.4, h);
  }
  // Punte in alto
  if (st === "spettinati") for (const [x, y, dx, dy] of [[-10, -5, -8, -3], [10, -5, 9, -3], [-8, -10, -8, -7], [8, -10, 9, -6], [-3, -12, -5, -8], [4, -12, 4, -8], [0, -12, 0, -6]]) {
    ciocca(t, [cx + x * 0.8, ty + y + alto], [cx + x + dx * 0.4, ty + y + dy + alto], [cx + x + dx, ty + y + dy * 0.8 + alto], volpe ? 3.4 : 4.6, h);
  }
  // Frangia
  if (st === "raccolti" || st === "treccia") {
    for (const l of LATI) for (let i = 2; i >= 0; i--) ciocca(t, [cx + l * 0.5, ty - ry + 0.5], [cx + l * (5 + i * 3), ty - ry + 1], [cx + l * (4 + i * 4), ty - 5 + i * 1.6], 3.4, h);
    if (st === "raccolti") poligono(t, [[cx - 3.5, ty - ry - 2], [cx + 3.5, ty - ry - 2], [cx + 3.5, ty - ry + 1], [cx - 3.5, ty - ry + 1]], z.oro);
  } else {
    const punte = st === "corti" ? [[-9, -4], [-5, -5], [0, -6], [5, -5], [9, -4]] : [[-11, 1], [-7, -2], [-2, -3], [3, -4], [8, -2], [11, 1]];
    for (const [i, [x, y]] of punte.entries()) ciocca(t, [cx + x * 0.45 + 1, ty - ry + 1], [cx + x * 1.05, ty - ry + 2], [cx + x - (i % 2), ty + y - (volpe ? 1 : 0)], 3.9, h);
  }
  if (st === "treccia") {
    const x = cx + rx - 1;
    for (let i = 0; i < 6; i++) ellisse(t, x - i * 0.5, ty + 9 + i * 4, 3.5 - i * 0.2, 2.9, h);
    poligono(t, [[x - 6, ty + 31], [x, ty + 31], [x, ty + 34], [x - 6, ty + 34]], z.oro);
    ciocca(t, [x - 3, ty + 34], [x - 3, ty + 36], [x - 4, ty + 39], 2.4, h);
  }
}

// Disegna corna, occhiali e altri elementi sopra i capelli
function disegnaSopraTesta(z: Scena) {
  const { t, cx, ty, rx, ry } = z, tr = z.a.tratto;
  if (z.s === "egitauro" || (z.s === "fennir" && tr !== "nessuna")) {
    const osso = rampa(t, z.s === "fennir" ? "#C9B183" : "#A8937A");
    for (const l of LATI) {
      if (tr === "dritte") { ciocca(t, [cx + l * 6, ty - ry + 2], [cx + l * 8, ty - ry - 7], [cx + l * 13, ty - ry - 14], 3.6, osso); continue; }
      const g = z.s === "fennir" ? (tr === "grandi" ? 1 : 0.7) : 1;
      if (tr === "curve") { ciocca(t, [cx + l * 6, ty - ry + 2], [cx + l * 14, ty - ry - 16], [cx + l * 23, ty - ry + 3], 4.2, osso); for (let i = 0; i < 4; i++) pixel(t, cx + l * (9 + i * 2.6), ty - ry - 4 - (i < 2 ? i : 2 - i), osso); continue; }
      // Corna a spirale, da ariete
      const ox = cx + l * (rx + 1), oy = ty - (z.s === "fennir" ? 1 : 4);
      for (let i = 0; i <= 15; i++) {
        const an = -2.2 + i * 0.36, r = (8.5 - i * 0.36) * g;
        const x = ox + l * Math.cos(an) * r, y = oy + Math.sin(an) * r;
        ellisse(t, x, y, (3.6 - i * 0.14) * g, (3.6 - i * 0.14) * g, osso, { bordo: i % 2 === 0 });
      }
    }
  }
  if (z.s === "goblin") {
    const y = tr === "sulla_fronte" ? ty - 7 : ty + 3, vetro = rampa(t, "#8FD0C8");
    linea(z, [cx - rx, y - 1], [cx + rx, y - 1], z.cuoio + 2, 2);
    for (const l of tr === "monocolo" ? ([1] as Lato[]) : LATI) {
      ellisse(t, cx + l * 6, y, 5.6, 5.2, z.oro);
      ellisse(t, cx + l * 6, y, 3.6, 3.3, vetro, { bordo: false });
      if (tr !== "sulla_fronte") { const i = rampa(t, coloreDi(z.s, z.a, "occhi")); for (const [a, b, c] of [[0, 0, 1], [0, 1, 1], [1, 0, i + 3], [1, 1, i + 3], [-1, 0, i + 3], [-1, 1, i + 3], [0, -1, i + 3], [0, 2, i + 3]]) pixel(t, cx + l * 6 + a, y + b, c); }
      pixel(t, cx + l * 6 - 2, y - 2, z.bianco + 5); pixel(t, cx + l * 6 - 1, y - 2, z.bianco + 5); pixel(t, cx + l * 6 - 2, y - 1, z.bianco + 5);
    }
  }
}

// ── Accessorio del segno zodiacale ────────────────────────────

const EMBLEMI: Record<Specie, string[]> = {
  umano: [".#.#.#.", "#######", "##.#.##", "#######", ".##.##.", ".#####.", "..###.."],        // Leone
  orco: ["#.....#", "#.....#", ".#####.", "..###..", ".#####.", ".#####.", "..###.."],         // Toro
  elfo: ["...#...", "#######", "#..#..#", "#..#..#", "##.#.##", "...#...", ".#####."],         // Bilancia
  nano: ["#.#.#..", "######.", "#.#.###", "#.#.#.#", "#.#.##.", "#.#.#..", "...##.#"],         // Vergine
  aarakocra: ["#######", ".#...#.", ".#...#.", ".#...#.", ".#...#.", ".#...#.", "#######"],    // Gemelli
  simsui: ["##...##", "#.#.#.#", ".#...#.", "..###..", "#######", ".#####.", "#.#.#.#"],       // Cancro
  batrace: ["#.....#", ".#...#.", "..#.#..", "#######", "..#.#..", ".#...#.", "#.....#"],      // Pesci
  yuanti: ["..###..", ".#...#.", ".....#.", "#.###.#", ".#####.", "#.###.#", ".#...#."],       // Scorpione
  goblin: [".......", ".#..#..", "#.##.##", ".......", ".#..#..", "#.##.##", "......."],       // Acquario
  fennir: [".##.##.", "#..#..#", "#..#..#", "...#...", "...#...", "...#...", "...#..."],       // Ariete
  egitauro: ["#..#...", "#.#.#..", ".#..#..", ".#..##.", ".#.#..#", "..##..#", "..#.##."],     // Capricorno
  ipopul: ["...####", ".....##", "....#.#", "#..#..#", ".##....", ".##....", "#..#..."],       // Sagittario
};

// Disegna l'accessorio con il simbolo del segno zodiacale della razza
function disegnaAccessorio(z: Scena) {
  const { t, cx, spalla, ty, ry, anca } = z, tipo = z.a.accessorio;
  if (tipo === "nessuno") return;
  if (tipo === "diadema") {
    const y = ty - 6;
    for (let x = -z.rx + 1; x <= z.rx - 1; x++) { const g = Math.round((x * x) / 70); pixel(t, cx + x, y - g, z.oro + 4); pixel(t, cx + x, y - g + 1, z.oro + 1); }
    targa(z, cx, y - 1); return;
  }
  const y = tipo === "fibbia" ? anca - 1 : spalla + 11;
  if (tipo === "medaglione") for (const l of LATI) linea(z, [cx + l * 8, spalla + 1], [cx + l * 4, y - 5], z.oro + (l < 0 ? 4 : 2));
  targa(z, cx, y);
}

// Disegna la targa rotonda con il simbolo inciso
function targa(z: Scena, x: number, y: number) {
  ellisse(z.t, x, y, 7.3, 7.3, z.oro);
  ellisse(z.t, x, y, 5.1, 5.1, rampa(z.t, "#241C28"), { bordo: false });
  timbro(z.t, EMBLEMI[z.s], x - 3, y - 3, { "#": z.oro + 4 });
}

// ── Composizione ──────────────────────────────────────────────

// Disegna tutti gli strati, dal fondo al primo piano
export function disegnaRitratto(specie: Specie, aspetto: Aspetto): Tela {
  const z = preparaScena(specie, aspetto), { t, cx, ty, rx, ry, spalla } = z;
  disegnaDietro(z);
  disegnaChiomaDietro(z);
  disegnaGambe(z);
  disegnaBusto(z);
  disegnaBraccia(z);
  arto(t, [cx, spalla - 5], 4, [cx, spalla], 4.6, z.pelle);
  for (const l of LATI) disegnaOrecchio(z, l);
  ellisse(t, cx, ty, rx, ry, z.pelle, { trama: specie === "simsui" || specie === "fennir" ? 0.15 : 0 });
  disegnaViso(z);
  disegnaSegni(z);
  if (aspetto.accessorio !== "medaglione") disegnaAccessorio(z);
  disegnaBarba(z);
  if (aspetto.accessorio === "medaglione") disegnaAccessorio(z);
  disegnaChioma(z);
  if (specie === "elfo") for (const l of LATI) disegnaOrecchio(z, l);
  disegnaSopraTesta(z);
  if (aspetto.accessorio === "diadema") disegnaAccessorio(z);
  contorno(t);
  return t;
}

const memoria = new Map<string, string>();

// Restituisce il ritratto come immagine PNG; quelli già disegnati restano in memoria
export function ritrattoPng(specie: Specie, aspetto: Aspetto, scala = 1): string {
  const chiave = specie + scala + JSON.stringify(aspetto);
  let png = memoria.get(chiave);
  if (!png) {
    png = inPng(disegnaRitratto(specie, aspetto), scala);
    if (memoria.size > 80) memoria.clear();
    memoria.set(chiave, png);
  }
  return png;
}

export const PROPORZIONE = LARGHEZZA / ALTEZZA;
