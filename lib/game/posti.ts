// ─────────────────────────────────────────────────────────────
// POSTI — dove sono, in caselle, le persone e i luoghi citati dalle missioni,
// e quale strada seguire per arrivarci girando attorno a muri, case e acqua
// ─────────────────────────────────────────────────────────────

import { NPC, abitantiDi, centroDi, trovaNpc } from "./abitanti";
import { casella, TILE_SIZE } from "./mondo";
import { INSEDIAMENTI, insediamentoVicino } from "./rilievo";

export type Punto = { x: number; y: number };

const LATI: Punto[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const CASELLE_FUORI = 60000;  // caselle esplorate al massimo per uscire da un abitato
const CASELLE_STRADA = 250000; // caselle esplorate al massimo per trovare la strada
const PEZZO = 40;             // caselle esplorate tra una pausa e l'altra
const TEMPO_GUIDA = 2;        // millisecondi per fotogramma dedicati alla ricerca
const DAVANTI = 8;            // quante caselle più avanti punta la freccia
const SPOSTATA = 4;           // caselle di cui può muoversi la meta prima di ricominciare la ricerca
const PERSA = 10;             // caselle di distanza dalla strada oltre cui se ne cerca un'altra
const RAGGIO_META = 160;      // caselle attorno a un punto toccato in cui si cerca dove poggiare i piedi
const LARGO = 100000;         // moltiplicatore per scrivere una casella in un solo numero

// Dice se una casella si attraversa senza urtare nulla
function libera(c: number, r: number): boolean {
  const q = casella(c, r);
  return q === 0 || q === 2;
}

// Trova dove sta un NPC, dal nome con cui lo chiamano le missioni
export function postoNpc(idQuest: string): (Punto & { nome: string; luogo: string }) | null {
  const n = trovaNpc(idQuest);
  const a = n && abitantiDi(n.luogo_id).find((q) => q.type === NPC + n.id);
  return a ? { x: a.x / TILE_SIZE, y: a.y / TILE_SIZE, nome: n.nome, luogo: n.luogo_id } : null;
}

// Trova un luogo della raccolta "Mappa" dal suo id
export function postoLuogo(id: string): Punto {
  return centroDi(id);
}

// Trova l'insediamento con quel nome più vicino a un punto
export function postoBorgo(nome: string, da: Punto): Punto | null {
  const [e] = INSEDIAMENTI.filter((q) => q.nome === nome).sort((a, b) => Math.hypot(a.x - da.x, a.y - da.y) - Math.hypot(b.x - da.x, b.y - da.y));
  return e ? { x: e.x, y: e.y } : null;
}

// Trova il punto calpestabile più vicino a uno toccato sulla mappa, allargandosi ad anello; se non c'è lascia il punto com'è
export function puntoCalpestabile(p: Punto): Punto {
  const c = Math.floor(p.x), r = Math.floor(p.y);
  for (let raggio = 0; raggio <= RAGGIO_META; raggio++) {
    let migliore: Punto | null = null, minima = Infinity;
    for (let i = -raggio; i <= raggio; i++) for (const [dc, dr] of [[i, -raggio], [i, raggio], [-raggio, i], [raggio, i]]) {
      const d = Math.hypot(dc, dr);
      if (d < minima && libera(c + dc, r + dr)) { minima = d; migliore = { x: c + dc + 0.5, y: r + dr + 0.5 }; }
    }
    if (migliore) return migliore;
  }
  return p;
}

const fuori = new Map<string, Punto>();

// Trova il primo spiazzo fuori dall'abitato raggiungibile a piedi da un punto: lì compaiono le creature delle missioni
export function fuoriPorta(da: Punto): Punto {
  const chiave = `${Math.floor(da.x)},${Math.floor(da.y)}`, pronto = fuori.get(chiave);
  if (pronto) return pronto;
  const coda: [number, number][] = [[Math.floor(da.x), Math.floor(da.y)]], viste = new Set([coda[0][1] * LARGO + coda[0][0]]);
  let trovato = da;
  for (let i = 0; i < coda.length && i < CASELLE_FUORI; i++) {
    const [c, r] = coda[i];
    // Serve spazio anche attorno, così la creatura non resta incastrata
    if (!insediamentoVicino(c, r) && [-1, 0, 1].every((j) => [-1, 0, 1].every((k) => casella(c + k, r + j) === 0))) { trovato = { x: c + 0.5, y: r + 0.5 }; break; }
    for (const l of LATI) {
      const nc = c + l.x, nr = r + l.y, k = nr * LARGO + nc;
      if (viste.has(k) || !libera(nc, nr)) continue;
      viste.add(k);
      coda.push([nc, nr]);
    }
  }
  fuori.set(chiave, trovato);
  return trovato;
}

// Cerca la strada tra due punti un pezzo alla volta: si ferma ogni tanto, così il gioco non rallenta.
// Alla fine dà le caselle da percorrere; se la meta è irraggiungibile arriva dove riesce ad avvicinarsi di più
function* cercaStrada(da: Punto, meta: Punto): Generator<void, Punto[]> {
  const mc = Math.floor(meta.x), mr = Math.floor(meta.y), inizio = Math.floor(da.y) * LARGO + Math.floor(da.x);
  const stima = (c: number, r: number) => Math.hypot(c - mc, r - mr);
  const prima = new Map<number, number>(), costo = new Map<number, number>([[inizio, 0]]);
  // Mucchio ordinato: davanti sta sempre la casella più promettente
  const mucchio: [number, number][] = [];
  const metti = (v: number, k: number) => {
    let i = mucchio.push([v, k]) - 1;
    while (i > 0) { const su = (i - 1) >> 1; if (mucchio[su][0] <= mucchio[i][0]) break; [mucchio[su], mucchio[i]] = [mucchio[i], mucchio[su]]; i = su; }
  };
  const togli = (): number => {
    const k = mucchio[0][1], ultimo = mucchio.pop()!;
    if (mucchio.length) {
      mucchio[0] = ultimo;
      for (let i = 0; ;) {
        let m = i;
        for (const f of [2 * i + 1, 2 * i + 2]) if (f < mucchio.length && mucchio[f][0] < mucchio[m][0]) m = f;
        if (m === i) break;
        [mucchio[m], mucchio[i]] = [mucchio[i], mucchio[m]]; i = m;
      }
    }
    return k;
  };
  let arrivo = inizio, minima = stima(inizio % LARGO, Math.floor(inizio / LARGO));
  metti(minima, inizio);
  for (let giri = 1; mucchio.length && giri < CASELLE_STRADA; giri++) {
    if (giri % PEZZO === 0) yield;
    const k = togli(), c = k % LARGO, r = Math.floor(k / LARGO), h = stima(c, r);
    if (h < minima) { minima = h; arrivo = k; }
    if (h < 1.5) break;
    for (const l of LATI) {
      const nc = c + l.x, nr = r + l.y, n = nr * LARGO + nc, g = costo.get(k)! + 1;
      if (nc < 0 || nr < 0 || !libera(nc, nr) || g >= (costo.get(n) ?? Infinity)) continue;
      costo.set(n, g); prima.set(n, k);
      metti(g + stima(nc, nr) * 1.4, n);
    }
  }
  const strada: Punto[] = [];
  for (let k: number | undefined = arrivo; k !== undefined; k = prima.get(k)) strada.push({ x: (k % LARGO) + 0.5, y: Math.floor(k / LARGO) + 0.5 });
  return strada.reverse();
}

// Dice se tra due punti si passa in linea retta
function inVista(a: Punto, b: Punto): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 3);
  for (let i = 1; i <= n; i++) if (!libera(Math.floor(a.x + ((b.x - a.x) * i) / n), Math.floor(a.y + ((b.y - a.y) * i) / n))) return false;
  return true;
}

// Crea la guida che accompagna l'eroe: va chiamata a ogni fotogramma e dice verso quale punto puntare la freccia
export function creaGuida() {
  let meta: Punto | null = null, strada: Punto[] = [], qui = 0, ricerca: Generator<void, Punto[]> | null = null;
  return (da: Punto, nuova: Punto, tempo: number = TEMPO_GUIDA): Punto => {
    // Ricomincia se la meta è cambiata o se ci si è allontanati dalla strada trovata
    if (!meta || Math.hypot(nuova.x - meta.x, nuova.y - meta.y) > SPOSTATA) { meta = nuova; strada = []; ricerca = cercaStrada(da, nuova); }
    if (ricerca) {
      const fine = performance.now() + tempo;
      do {
        const passo = ricerca.next();
        if (passo.done) { strada = passo.value; ricerca = null; qui = 0; }
      } while (ricerca && performance.now() < fine);
    }
    if (strada.length < 2) return nuova;
    // Trova a che punto della strada si è, guardando solo lì attorno
    let distanza = Infinity, vicino = qui;
    for (let i = Math.max(0, qui - 40); i < Math.min(strada.length, qui + 60); i++) {
      const d = Math.hypot(strada[i].x - da.x, strada[i].y - da.y);
      if (d <= distanza) { distanza = d; vicino = i; }
    }
    qui = vicino;
    if (distanza > PERSA && !ricerca) ricerca = cercaStrada(da, nuova);
    // Punta più avanti che può senza tagliare gli angoli
    for (let i = Math.min(strada.length - 1, qui + DAVANTI); i > qui; i--) if (inVista(da, strada[i])) return strada[i];
    return strada[Math.min(strada.length - 1, qui + 1)];
  };
}
