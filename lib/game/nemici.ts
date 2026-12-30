// ─────────────────────────────────────────────────────────────
// NEMICI — disegna in pixel art i nemici del mondo, con lo stesso motore dei personaggi
// ─────────────────────────────────────────────────────────────

import type { Aspetto } from "../data/aspetto";
import { creaturaTela } from "./creature";
import { CREATURA } from "./enemy";
import { disegnaRitratto } from "./ritratto";
import { LARGHEZZA, arto, ciocca, contorno, inPng, pixel, rampa, type Tela } from "./pixel";

const BANDITO: Aspetto = {
  sesso: "maschio", pelle: "olivastra", muscoli: 55, occhi: "ambra", sopracciglia: "arrabbiate", stile: "corti", tinta: "corvino", barba: "nessuna",
  testa: "cappuccio", testa_colore: "carbone", busto: "casacca", busto_colore: "carbone", busto_dettagli: "cuoio", mani: "mezzi_guanti", mani_colore: "cuoio",
  gambe: "pantaloni", gambe_colore: "bruno", piedi: "stivali", piedi_colore: "carbone", accessorio: "nessuno",
};
const DRAUGR: Aspetto = {
  sesso: "maschio", pelle: "cenere", muscoli: 25, grasso: 0, occhi: "ghiaccio", sopracciglia: "arrabbiate", stile: "spettinati", tinta: "argento",
  barba: "piena", barba_lunghezza: 70, barba_colore: "argento", cicatrice_viso: "graffi", rughe: 100, testa: "nessuno", busto: "gilet", busto_colore: "petrolio", busto_dettagli: "cenere",
  mani: "fasce", mani_colore: "canapa", gambe: "gonnellino", gambe_colore: "cenere", piedi: "fasce", piedi_colore: "canapa", accessorio: "nessuno",
};

// Trova la prima riga disegnata, cioè la cima della testa: da lì si misurano maschera ed elmo
function cimaFigura(t: Tela): number {
  for (let i = 0; i < t.px.length; i++) if (t.px[i]) return Math.floor(i / LARGHEZZA);
  return 0;
}

// Toglie il contorno della figura di partenza, così dopo le aggiunte se ne disegna uno solo
function senzaContorno(t: Tela): Tela {
  for (let i = 0; i < t.px.length; i++) if (t.px[i] === 1) t.px[i] = 0;
  return t;
}

// Disegna una spada con impugnatura, guardia e lama rivolta verso la punta indicata
function spada(t: Tela, x: number, y: number, punta: [number, number], lama: string) {
  const f = rampa(t, lama, "lama"), l = rampa(t, "#6E4526", "elsa"), o = rampa(t, "#A8803A", "guardia");
  const dx = punta[0] - x, dy = punta[1] - y, n = Math.hypot(dx, dy);
  arto(t, [x, y], 2.6, punta, 1.1, f);
  arto(t, [x - (dy / n) * 5, y + (dx / n) * 5], 1.5, [x + (dy / n) * 5, y - (dx / n) * 5], 1.5, o);
  arto(t, [x, y], 1.6, [x - (dx / n) * 7, y - (dy / n) * 7], 1.6, l);
}

// Bandito: incappucciato, volto coperto da un fazzoletto rosso e lama corta
function bandito(): Tela {
  const t = senzaContorno(disegnaRitratto("umano", BANDITO)), cima = cimaFigura(t), r = rampa(t, "#8E2B2F", "maschera"), cx = LARGHEZZA / 2;
  for (let y = 0; y < 11; y++) for (let x = -11; x <= 11; x++) {
    const largo = y < 6 ? 11 : 11 - (y - 5) * 1.9;
    if (Math.abs(x) > largo) continue;
    pixel(t, cx + x, cima + 27 + y, r + (y === 0 ? 5 : Math.abs(x) > largo - 1 || y === 10 ? 1 : x < -3 && y < 5 ? 4 : (x + y * 2) % 7 === 0 ? 2 : 3));
  }
  spada(t, cx + 20, 76, [cx + 31, 50], "#9AA3AD");
  contorno(t);
  return t;
}

// Draugr: guerriero non morto con elmo cornuto, occhi di ghiaccio e spada arrugginita
function draugr(): Tela {
  const t = senzaContorno(disegnaRitratto("umano", DRAUGR)), cima = cimaFigura(t), f = rampa(t, "#59616B", "elmo"), o = rampa(t, "#CDBE98", "corna"), b = rampa(t, "#8A6A3A", "fascia"), cx = LARGHEZZA / 2;
  for (const l of [-1, 1]) ciocca(t, [cx + l * 13, cima + 11], [cx + l * 25, cima + 10], [cx + l * 23, cima - 7], 4, o);
  for (let y = -2; y < 15; y++) for (let x = -17; x <= 17; x++) {
    const nx = x / 17, ny = (y - 15) / 17;
    if (nx * nx + ny * ny > 1) continue;
    const l = -nx * 0.5 - ny * 0.6;
    pixel(t, cx + x, cima + y, y > 11 ? b + (y === 14 ? 1 : x % 6 === 0 ? 5 : 3) : f + (Math.abs(x) < 2 ? 5 : l < 0 ? 1 : l < 0.32 ? 2 : l < 0.62 ? 3 : 4));
  }
  for (let y = 15; y < 23; y++) for (let x = -1; x <= 1; x++) pixel(t, cx + x, cima + y, f + (x < 0 ? 4 : x > 0 ? 2 : 3));
  // Occhi accesi
  const g = rampa(t, "#6FE3F5", "occhi");
  for (const l of [-1, 1]) for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) pixel(t, cx + l * 7 + x - 2, cima + 23 + y, g + (y === 0 || x === 0 || x === 4 ? 3 : 5));
  spada(t, cx - 20, 76, [cx - 30, 44], "#8A6350");
  contorno(t);
  return t;
}

const pronti = new Map<string, string>();

// Disegna un nemico del tipo indicato
export function nemicoTela(tipo: string): Tela {
  if (tipo.startsWith(CREATURA)) return creaturaTela(tipo.slice(CREATURA.length));
  return tipo === "draugr" ? draugr() : bandito();
}

// Restituisce l'immagine di un nemico; ognuna viene disegnata una volta sola
export function nemicoPng(tipo: string): string {
  let png = pronti.get(tipo);
  if (!png) { png = inPng(nemicoTela(tipo)); pronti.set(tipo, png); }
  return png;
}

