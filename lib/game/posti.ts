// ─────────────────────────────────────────────────────────────
// POSTI — dove sono, in caselle, le persone e i luoghi citati dalle missioni,
// e quale strada seguire per arrivarci girando attorno a muri, case e acqua
// ─────────────────────────────────────────────────────────────

import { NPC, abitantiDi, centroDi, gruppoDi, trovaNpc } from "./abitanti";
import { casella, TILE_SIZE } from "./mondo";
import { INSEDIAMENTI, insediamentoVicino } from "./rilievo";
import { LARGO, LATI, cercaStrada, inVista, libera, type Punto } from "./strade";

export { puntoCalpestabile, type Punto } from "./strade";

const CASELLE_FUORI = 60000;  // caselle esplorate al massimo per uscire da un abitato
const TEMPO_GUIDA = 2;        // millisecondi per fotogramma dedicati alla ricerca
const DAVANTI = 8;            // quante caselle più avanti punta la freccia
const SPOSTATA = 4;           // caselle di cui può muoversi la meta prima di ricominciare la ricerca
const PERSA = 10;             // caselle di distanza dalla strada oltre cui se ne cerca un'altra

// Trova dove sta adesso un NPC, dal nome con cui lo chiamano le missioni; "fisso" è il suo posto in piazza, che non cambia mai
export function postoNpc(idQuest: string): (Punto & { nome: string; luogo: string; fisso: Punto }) | null {
  const n = trovaNpc(idQuest);
  const a = n && abitantiDi(gruppoDi(n)).find((q) => q.type === NPC + n.id);
  return a ? { x: a.x / TILE_SIZE, y: a.y / TILE_SIZE, nome: n.nome, luogo: n.luogo_id, fisso: { x: a.tana.x / TILE_SIZE, y: a.tana.y / TILE_SIZE } } : null;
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
