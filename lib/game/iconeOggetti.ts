// ─────────────────────────────────────────────────────────────
// ICONE DEGLI OGGETTI — disegni in pixel art di materiali, armi, armature, gioielli e banchi della fucina
// ─────────────────────────────────────────────────────────────

import { RARITA_COLOR, type Item } from "@/lib/data/items";
import { tipoArma, type TipoArma } from "@/lib/data/tipiArma";
import { arto, ciocca, contorno, ellisse, inPng, nuovaTela, pixel, poligono, rampa, type Punto, type Tela } from "./pixel";

const LATO = 28; // pixel per lato di un'icona
const FERRO = "#B8C2CC", LEGNO = "#7A4E2C", CUOIO = "#8A5A34", ORO = "#C9A84C";
type Disegno = (t: Tela) => void;

// ── Materiali ─────────────────────────────────────────────────

// Lingotto visto di tre quarti, del metallo richiesto
function lingotto(metallo: string): Disegno {
  return (t) => {
    const c = rampa(t, metallo, "lingotto");
    poligono(t, [[8, 9], [22, 9], [25, 14], [4, 14]], c + 1, { piatto: true });
    poligono(t, [[8, 9], [22, 9], [24, 13], [5, 13]], c + 4, { piatto: true });
    poligono(t, [[4, 14], [25, 14], [23, 21], [6, 21]], c);
    for (let x = 10; x < 19; x++) pixel(t, x, 11, c + 5);
  };
}

// Pietra tagliata a facce, con il lato chiaro e quello scuro
function gemma(tinta: string): Disegno {
  return (t) => {
    const c = rampa(t, tinta, "gemma");
    poligono(t, [[9, 6], [19, 6], [25, 12], [14, 24], [3, 12]], c + 2, { piatto: true });
    poligono(t, [[9, 6], [14, 6], [10, 12], [3, 12]], c + 5, { piatto: true });
    poligono(t, [[14, 6], [19, 6], [18, 12], [10, 12]], c + 4, { piatto: true });
    poligono(t, [[3, 12], [10, 12], [14, 24]], c + 3, { piatto: true });
    poligono(t, [[18, 12], [25, 12], [14, 24]], c + 1, { piatto: true });
  };
}

// Gruppo di tre punte di cristallo
function cristalli(tinta: string): Disegno {
  return (t) => {
    const c = rampa(t, tinta, "cristallo");
    for (const [x, y, w, h] of [[4, 13, 7, 11], [17, 10, 7, 14], [9, 3, 9, 21]]) {
      poligono(t, [[x, y + 4], [x + w / 2, y], [x + w, y + 4], [x + w, y + h], [x, y + h]], c);
      poligono(t, [[x + 1, y + 4], [x + w / 2, y + 1], [x + w / 2, y + h - 1], [x + 1, y + h - 1]], c + 4, { piatto: true });
    }
  };
}

// Pelle stesa, con le quattro zampe
function pelle(tinta: string): Disegno {
  return (t) => {
    const c = rampa(t, tinta, "pelle");
    for (const [x, y] of [[4, 6], [24, 6], [4, 23], [24, 23]] as Punto[]) arto(t, [14, y < 14 ? 10 : 18], 4, [x, y], 2, c, { trama: 0.3 });
    ellisse(t, 14, 14, 8, 9.5, c, { trama: 0.4 });
    arto(t, [14, 7], 1, [14, 21], 1, c + 1, { piatto: true });
  };
}

// Pezzo di roccia, con eventuali macchie di un altro colore
function roccia(tinta: string, macchie?: string): Disegno {
  return (t) => {
    poligono(t, [[5, 14], [10, 6], [19, 5], [25, 13], [23, 22], [8, 23]], rampa(t, tinta, "roccia"), { trama: 0.45 });
    if (!macchie) return;
    const m = rampa(t, macchie, "macchie");
    for (const [x, y, r] of [[11, 12, 2.2], [18, 10, 1.8], [19, 17, 2.4], [12, 18, 1.6]]) ellisse(t, x, y, r, r, m, { bordo: false });
  };
}

// Rametto di foglie, con fiori se hanno un colore
function erba(tinta: string, fiori?: string): Disegno {
  return (t) => {
    const c = rampa(t, tinta, "foglie");
    ciocca(t, [14, 25], [13, 15], [15, 4], 1.6, c);
    for (const [y, v] of [[20, -1], [18, 1], [14, -1], [12, 1], [8, -1]]) ciocca(t, [14, y], [14 + v * 5, y - 5], [14 + v * 10, y - 3], 3, c);
    if (fiori) for (const [x, y] of [[15, 5], [5, 11], [23, 9]]) ellisse(t, x, y, 2.2, 2.2, rampa(t, fiori, "fiori"));
  };
}

// Due ceppi con gli anelli del tronco in vista
function ceppi(t: Tela) {
  const c = rampa(t, LEGNO, "corteccia"), a = rampa(t, "#D9B07A", "taglio");
  for (const [x, y] of [[9, 10], [7, 19]]) {
    arto(t, [x, y], 4.5, [x + 13, y - 2], 4.5, c, { trama: 0.3 });
    ellisse(t, x, y, 4.4, 4.4, a);
    ellisse(t, x, y, 1.6, 1.6, a + 1, { piatto: true });
  }
}

// Osso con i capi tondi, del colore richiesto
function osso(tinta: string): Disegno {
  return (t) => {
    const c = rampa(t, tinta, "osso");
    for (const [x, y] of [[6, 18], [10, 22], [18, 6], [22, 10]]) ellisse(t, x, y, 3.4, 3.4, c);
    arto(t, [8, 20], 2.4, [20, 8], 2.4, c, { bordo: false });
  };
}

// Fiamma con il cuore chiaro
function fiamma(t: Tela) {
  const f = rampa(t, "#E0602A", "fuoco"), g = rampa(t, "#F6D04A", "cuore");
  ciocca(t, [13, 22], [4, 13], [14, 2], 7, f); ciocca(t, [16, 22], [25, 16], [20, 7], 5, f);
  ellisse(t, 14, 19, 8, 6.5, f); ellisse(t, 14, 20, 4.4, 4.4, g, { bordo: false });
}

// Scaglia di drago a punta, con le nervature
function scaglia(t: Tela) {
  const c = rampa(t, "#B0382E", "scaglia");
  poligono(t, [[5, 5], [14, 3], [23, 5], [22, 15], [14, 26], [6, 15]], c);
  for (const x of [-5, 0, 5]) arto(t, [14 + x, 6], 0.7, [14 + x * 0.4, 20], 0.7, c + 1, { piatto: true });
}

// Manciata di stelle
function stelle(t: Tela) {
  const c = rampa(t, "#F0DC8A", "stelle");
  for (const [x, y, r] of [[11, 16, 8], [21, 8, 5], [22, 21, 4]]) for (let i = 0; i < 4; i++) {
    const g = (i * Math.PI) / 2;
    ciocca(t, [x, y], [x + Math.cos(g) * r * 0.4, y + Math.sin(g) * r * 0.4], [x + Math.cos(g) * r, y + Math.sin(g) * r], r * 0.34, c);
  }
}

// Ruota dentata di bronzo
function ingranaggio(t: Tela) {
  const c = rampa(t, "#B07A3A", "bronzo");
  for (let i = 0; i < 8; i++) { const g = (i * Math.PI) / 4; arto(t, [14, 14], 2.2, [14 + Math.cos(g) * 10, 14 + Math.sin(g) * 10], 2, c); }
  ellisse(t, 14, 14, 8, 8, c); ellisse(t, 14, 14, 3, 3, rampa(t, "#1A1420", "buco"), { piatto: true });
}

// Sfera di vuoto con un anello di luce
function vuoto(t: Tela) {
  ellisse(t, 14, 14, 10.5, 10.5, rampa(t, "#7A4FD0", "anello"));
  ellisse(t, 14, 14, 7, 7, rampa(t, "#1C1230", "vuoto"));
  for (const [x, y] of [[11, 11], [17, 13], [13, 17]]) pixel(t, x, y, rampa(t, "#D8C4FF", "luci") + 5);
}

// ── Equipaggiamento: "o" è il colore delle finiture, preso dalla rarità ─────

// Elmo con visiera e cresta
function elmo(t: Tela, o: string) {
  const c = rampa(t, FERRO, "elmo");
  ellisse(t, 14, 13, 9.5, 9.5, c); poligono(t, [[5, 13], [23, 13], [22, 23], [6, 23]], c);
  poligono(t, [[8, 13], [20, 13], [20, 16], [15, 16], [15, 23], [13, 23], [13, 16], [8, 16]], rampa(t, "#1A1420", "visiera"), { piatto: true });
  arto(t, [14, 3], 1.6, [14, 11], 1.4, rampa(t, o, "cresta"));
}

// Busto di corazza con spallacci
function corazza(t: Tela, o: string) {
  const c = rampa(t, FERRO, "busto"), r = rampa(t, o, "finiture");
  poligono(t, [[7, 6], [11, 4], [14, 7], [17, 4], [21, 6], [20, 24], [8, 24]], c);
  ellisse(t, 5.5, 8.5, 3.6, 3.6, r); ellisse(t, 22.5, 8.5, 3.6, 3.6, r);
  arto(t, [14, 8], 0.8, [14, 19], 0.8, c + 1, { piatto: true }); arto(t, [8, 21], 1.3, [20, 21], 1.3, r);
}

// Guanto con le dita distese
function guanto(t: Tela, o: string) {
  const c = rampa(t, CUOIO, "guanto");
  for (const [x, y] of [[9, 5], [13, 3], [17, 4], [21, 7]]) arto(t, [x < 13 ? 11 : x - 1, 15], 2, [x, y], 1.8, c);
  arto(t, [10, 17], 2.2, [4, 12], 1.9, c); ellisse(t, 15, 16, 6.5, 5.5, c);
  poligono(t, [[9, 20], [21, 20], [22, 26], [8, 26]], rampa(t, o, "polso"));
}

// Gambali con cintura e ginocchiere
function gambali(t: Tela, o: string) {
  const c = rampa(t, CUOIO, "gambali"), r = rampa(t, o, "finiture");
  poligono(t, [[7, 4], [21, 4], [23, 25], [16, 25], [14, 12], [12, 25], [5, 25]], c);
  arto(t, [8, 5], 1.6, [20, 5], 1.6, r); ellisse(t, 9, 16, 2.4, 2.4, r); ellisse(t, 19, 16, 2.4, 2.4, r);
}

// Stivale alto con il risvolto
function stivale(t: Tela, o: string) {
  poligono(t, [[8, 5], [17, 5], [17, 16], [24, 19], [25, 24], [8, 24]], rampa(t, CUOIO, "stivale"));
  arto(t, [8, 6], 1.9, [17, 6], 1.9, rampa(t, o, "risvolto")); arto(t, [9, 24], 1, [24, 24], 1, rampa(t, "#3A2618", "suola"));
}

// Scudo con bordo e croce
function scudo(t: Tela, o: string) {
  const r = rampa(t, o, "bordo");
  poligono(t, [[4, 4], [24, 4], [24, 14], [14, 25], [4, 14]], r);
  poligono(t, [[7, 7], [21, 7], [21, 13], [14, 21], [7, 13]], rampa(t, "#3F6EA8", "campo"));
  arto(t, [14, 8], 1.1, [14, 19], 1.1, r, { bordo: false }); arto(t, [9, 12], 1.1, [19, 12], 1.1, r, { bordo: false });
}

// Anello con la pietra
function anello(t: Tela, o: string) {
  ellisse(t, 14, 17, 8.5, 8.5, rampa(t, ORO, "anello"), {}, (x, y) => Math.hypot(x - 14, y - 17) > 5);
  poligono(t, [[10, 4], [18, 4], [20, 7], [14, 12], [8, 7]], rampa(t, o, "pietra"));
}

// Collana con il ciondolo
function collana(t: Tela, o: string) {
  ellisse(t, 14, 10, 10, 10, rampa(t, ORO, "catena"), {}, (x, y) => Math.hypot((x - 14) / 7.6, (y - 9) / 8) > 1);
  ellisse(t, 14, 21, 4.6, 5, rampa(t, o, "ciondolo"));
}

// Impugnatura di legno in diagonale, comune a martelli, asce e lance
function manico(t: Tela, da: Punto, a: Punto) { arto(t, da, 1.5, a, 1.5, rampa(t, LEGNO, "manico")); }

const ARMI: Record<TipoArma, (t: Tela, o: string) => void> = {
  // Lama lunga in diagonale
  spada: (t, o) => { arto(t, [9, 19], 2.6, [23, 5], 1.4, rampa(t, FERRO, "lama")); arto(t, [6, 15], 1.6, [13, 22], 1.6, rampa(t, o, "guardia")); arto(t, [8, 20], 1.7, [4, 24], 1.9, rampa(t, LEGNO, "elsa")); },
  // Lama corta e larga
  daga: (t, o) => { ciocca(t, [11, 17], [16, 12], [22, 6], 3.6, rampa(t, FERRO, "lama")); arto(t, [8, 15], 1.5, [13, 20], 1.5, rampa(t, o, "guardia")); arto(t, [9, 19], 1.8, [5, 23], 2, rampa(t, LEGNO, "elsa")); },
  // Lama ricurva in cima al manico
  ascia: (t, o) => { manico(t, [6, 25], [18, 6]); poligono(t, [[14, 4], [22, 2], [26, 9], [24, 17], [17, 12]], rampa(t, FERRO, "lama")); arto(t, [15, 7], 1.5, [19, 10], 1.5, rampa(t, o, "anello")); },
  // Testa pesante in cima al manico
  mazza: (t, o) => { manico(t, [5, 25], [17, 11]); poligono(t, [[11, 7], [17, 2], [26, 12], [20, 17]], rampa(t, FERRO, "testa")); arto(t, [13, 9], 1.2, [19, 15], 1.2, rampa(t, o, "fascia")); },
  // Asta lunga con la punta
  lancia: (t, o) => { manico(t, [3, 25], [18, 10]); poligono(t, [[26, 2], [23, 12], [16, 5]], rampa(t, FERRO, "punta")); arto(t, [15, 9], 1.3, [19, 13], 1.3, rampa(t, o, "nodo")); },
  // Arco teso con la freccia
  arco: (t, o) => { const l = rampa(t, LEGNO, "arco"); arto(t, [7, 4], 0.7, [7, 24], 0.7, rampa(t, "#EDE8DC", "corda"), { bordo: false }); ciocca(t, [17, 14], [17, 7], [7, 3], 2.6, l); ciocca(t, [17, 14], [17, 21], [7, 25], 2.6, l); arto(t, [6, 14], 0.9, [22, 14], 0.9, rampa(t, o, "freccia")); poligono(t, [[21, 10], [27, 14], [21, 18]], rampa(t, FERRO, "punta")); },
  // Grande lama curva
  falce: (t, o) => { manico(t, [7, 26], [17, 4]); ciocca(t, [17, 5], [2, 1], [2, 16], 3.6, rampa(t, FERRO, "lama")); arto(t, [15, 4], 1.4, [19, 6], 1.4, rampa(t, o, "anello")); },
  // Bastone con la sfera
  magia: (t, o) => { manico(t, [5, 25], [16, 12]); ellisse(t, 19, 9, 6.5, 6.5, rampa(t, o, "sfera")); ellisse(t, 17, 7, 1.6, 1.6, rampa(t, "#FFFFFF", "luce"), { bordo: false }); },
};
const VESTITI: Record<string, (t: Tela, o: string) => void> = {
  ELMO: elmo, CORAZZA: corazza, GUANTI: guanto, GAMBALI: gambali, STIVALI: stivale, SCUDO: scudo, ANELLO: anello, COLLANA: collana,
};

// ── Materiali per id, gli stessi di Items ─────────────────────
const MATERIALI: Record<string, Disegno> = {
  erba_medicinale: erba("#6FA84A"), legno: ceppi, minerale_grezzo: roccia("#7C7480", "#C98A5A"), pelle_animale: pelle("#A8744A"),
  cristallo_viola: cristalli("#A05AE0"), osso_antico: osso("#A89878"), gemma_oscura: gemma("#4A3A66"),
  Itm_0125: roccia("#5E5A60", "#F0A040"), Itm_0126: erba("#4E9A5E", "#E86A8A"), Itm_0127: roccia("#A8B0B8"), Itm_0132: lingotto(FERRO),
  Itm_0133: pelle("#7E8088"), Itm_0135: gemma("#4FB08A"), Itm_0137: fiamma, Itm_0139: osso("#E6DCC4"), Itm_0143: scaglia,
  Itm_0148: cristalli("#5AB4E8"), Itm_0150: stelle, Itm_0153: ingranaggio, Itm_0158: lingotto("#8FD8E0"), Itm_0160: gemma("#D8E0F4"),
  Itm_0175: vuoto, Itm_0180: lingotto("#7AA0F0"),
};

// ── Banchi della fucina ───────────────────────────────────────
const BANCHI = {
  // Incudine con il martello sopra
  fucina: (t: Tela) => { const c = rampa(t, "#8A929C", "incudine"); poligono(t, [[2, 12], [25, 12], [25, 16], [18, 18], [18, 21], [22, 25], [8, 25], [11, 21], [11, 18]], c); arto(t, [9, 9], 1.2, [20, 4], 1.2, rampa(t, LEGNO, "manico")); poligono(t, [[5, 5], [10, 3], [13, 10], [8, 11]], rampa(t, FERRO, "testa")); },
  // Alambicco sul fuoco
  alchimia: (t: Tela) => { const v = rampa(t, "#C8D4D8", "vetro"); arto(t, [14, 4], 2.4, [14, 12], 2.6, v); ellisse(t, 14, 17, 8, 7, v); ellisse(t, 14, 18.5, 6.2, 4.8, rampa(t, "#5FC083", "liquido")); arto(t, [12, 3], 1.4, [16, 3], 1.4, rampa(t, CUOIO, "tappo")); },
  raffinazione: lingotto("#E8A03A"),
  // Freccia verso l'alto con la scia
  potenzia: (t: Tela) => { poligono(t, [[14, 2], [25, 14], [18, 14], [18, 25], [10, 25], [10, 14], [3, 14]], rampa(t, "#B48CF0", "freccia")); },
};
export type IconaBanco = keyof typeof BANCHI;

const pronte = new Map<string, string>();

// Disegna un'icona una volta sola e la restituisce come immagine
function immagine(chiave: string, disegna: Disegno): string {
  let png = pronte.get(chiave);
  if (!png) { const t = nuovaTela(LATO, LATO); disegna(t); contorno(t); png = inPng(t); pronte.set(chiave, png); }
  return png;
}

// Restituisce il disegno di un oggetto; null se per quell'oggetto non ce n'è ancora uno
export function oggettoPng(item: Pick<Item, "id" | "nome" | "categoria" | "rarita">): string | null {
  const materiale = MATERIALI[item.id];
  if (materiale) return immagine(item.id, materiale);
  const tipo = item.categoria === "ARMA" ? tipoArma(item.nome) : null, disegna = tipo ? ARMI[tipo] : VESTITI[item.categoria];
  const finitura = RARITA_COLOR[item.rarita] ?? ORO;
  return disegna ? immagine(`${tipo ?? item.categoria}:${finitura}`, (t) => disegna(t, finitura)) : null;
}

// Restituisce l'icona di un banco della fucina
export function bancoPng(nome: IconaBanco): string {
  return immagine("banco:" + nome, BANCHI[nome]);
}
