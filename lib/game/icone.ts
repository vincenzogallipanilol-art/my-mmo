// ─────────────────────────────────────────────────────────────
// ICONE — piccoli disegni in pixel art per i pulsanti e gli effetti della battaglia
// ─────────────────────────────────────────────────────────────

import { arto, ciocca, contorno, ellisse, inPng, nuovaTela, pixel, poligono, rampa, type Tela } from "./pixel";

const LATO = 28; // pixel per lato di un'icona

// Spada in diagonale
function spada(t: Tela) {
  arto(t, [9, 19], 2.6, [23, 5], 1.4, rampa(t, "#B8C2CC", "lama"));
  arto(t, [6, 15], 1.6, [13, 22], 1.6, rampa(t, "#C9A84C", "guardia"));
  arto(t, [8, 20], 1.7, [4, 24], 1.9, rampa(t, "#7A4E2C", "elsa"));
}

// Scudo con bordo dorato
function scudo(t: Tela) {
  poligono(t, [[4, 4], [24, 4], [24, 14], [14, 25], [4, 14]], rampa(t, "#C9A84C", "bordo"));
  poligono(t, [[7, 7], [21, 7], [21, 13], [14, 21], [7, 13]], rampa(t, "#3F6EA8", "campo"));
  arto(t, [14, 8], 1.2, [14, 19], 1.2, rampa(t, "#E8D48A", "croce"), { bordo: false });
  arto(t, [9, 12], 1.2, [19, 12], 1.2, rampa(t, "#E8D48A", "croce"), { bordo: false });
}

// Stivale con un'ala: la schivata
function stivale(t: Tela) {
  const c = rampa(t, "#8A5A34", "cuoio"), a = rampa(t, "#E6EEF0", "ala");
  poligono(t, [[11, 6], [19, 6], [19, 17], [25, 19], [26, 24], [11, 24]], c);
  arto(t, [11, 7], 1.6, [19, 7], 1.6, rampa(t, "#C9A84C", "risvolto"));
  for (let i = 0; i < 3; i++) ciocca(t, [13, 13 + i * 3], [6, 12 + i * 3], [2 + i, 6 + i * 5], 3, a);
}

// Stella magica: le abilità
function stella(t: Tela) {
  const c = rampa(t, "#9B6BE0", "stella"), k = rampa(t, "#F0E0FF", "cuore");
  for (let i = 0; i < 4; i++) { const g = (i * Math.PI) / 2; ciocca(t, [14, 14], [14 + Math.cos(g) * 5, 14 + Math.sin(g) * 5], [14 + Math.cos(g) * 12, 14 + Math.sin(g) * 12], 4, c); }
  for (let i = 0; i < 4; i++) { const g = Math.PI / 4 + (i * Math.PI) / 2; ciocca(t, [14, 14], [14 + Math.cos(g) * 3, 14 + Math.sin(g) * 3], [14 + Math.cos(g) * 8, 14 + Math.sin(g) * 8], 2.4, c); }
  ellisse(t, 14, 14, 3, 3, k, { bordo: false });
}

// Porta aperta con una freccia: la fuga
function porta(t: Tela) {
  const f = rampa(t, "#E8C97A", "freccia");
  poligono(t, [[3, 3], [15, 3], [15, 25], [3, 25]], rampa(t, "#6E4526", "legno"));
  poligono(t, [[5, 5], [13, 5], [13, 25], [5, 25]], rampa(t, "#1A1420", "buio"), { bordo: false });
  arto(t, [9, 15], 1.7, [20, 15], 1.7, f);
  poligono(t, [[18, 9], [26, 15], [18, 21]], f);
}

// Boccetta di pozione del colore richiesto
function pozione(liquido: string) {
  return (t: Tela) => {
    const v = rampa(t, "#C8D4D8", "vetro"), l = rampa(t, liquido, "liquido");
    arto(t, [14, 8], 2.6, [14, 13], 2.8, v);
    ellisse(t, 14, 18, 8, 7.5, v); ellisse(t, 14, 19, 6.4, 5.4, l);
    arto(t, [12, 5], 1.8, [16, 5], 1.8, rampa(t, "#8A5A34", "tappo"));
    for (const [x, y] of [[10, 16], [10, 17], [11, 15]]) pixel(t, x, y, v + 5);
  };
}

// Colpo di lama: tre fendenti in diagonale
function taglio(t: Tela) {
  const b = rampa(t, "#F4F0E0", "scia"), o = rampa(t, "#E8A03A", "scia");
  for (const d of [-13, 0, 13]) {
    const m = d ? 0.72 : 1, x = 28 + d * 0.8, y = 28 + d * 0.8, l = 25 * m;
    for (const [c, r] of [[o, 4.4 * m], [b, 2.8 * m]] as const) for (const v of [1, -1]) ciocca(t, [x + 5, y + 5], [x + 5 + v * l * 0.45, y + 5 - v * l * 0.45], [x + v * l, y - v * l], r, c, { bordo: false });
  }
}

// Esplosione magica: raggi e scintille
function lampo(colore: string) {
  return (t: Tela) => {
    const c = rampa(t, colore, "lampo"), b = rampa(t, "#FFFFFF", "cuore");
    for (let i = 0; i < 10; i++) { const g = (i / 10) * Math.PI * 2, l = i % 2 ? 18 : 27; ciocca(t, [28, 28], [28 + Math.cos(g + 0.2) * 12, 28 + Math.sin(g + 0.2) * 12], [28 + Math.cos(g) * l, 28 + Math.sin(g) * l], 6, c, { bordo: false }); }
    ellisse(t, 28, 28, 9, 9, c, { bordo: false }); ellisse(t, 28, 28, 5, 5, b, { bordo: false });
  };
}

const ICONE = {
  attacca: spada, para: scudo, schiva: stivale, abilita: stella, fuga: porta,
  hp: pozione("#C8323A"), vig: pozione("#E08A2A"), mana: pozione("#3A6EDC"),
};
const EFFETTI = { taglio, magia: lampo("#8A5AE8"), tris: lampo("#E8C84A") };
export type Icona = keyof typeof ICONE;
export type Effetto = keyof typeof EFFETTI;

const pronte = new Map<string, string>();

// Restituisce un'icona dei pulsanti come immagine; ognuna si disegna una volta sola
export function iconaPng(nome: Icona): string {
  let png = pronte.get(nome);
  if (!png) { const t = nuovaTela(LATO, LATO); ICONE[nome](t); contorno(t); png = inPng(t); pronte.set(nome, png); }
  return png;
}

// Restituisce il disegno di un colpo, da mostrare sopra chi lo riceve
export function effettoPng(nome: Effetto): string {
  const chiave = "effetto:" + nome;
  let png = pronte.get(chiave);
  if (!png) { const t = nuovaTela(56, 56); EFFETTI[nome](t); png = inPng(t); pronte.set(chiave, png); }
  return png;
}
