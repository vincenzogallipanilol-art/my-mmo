// ─────────────────────────────────────────────────────────────
// CITTADINI — la gente senza missioni che riempie villaggi e città: guardie alle porte,
// mercanti ai banchi e abitanti per strada, del popolo e con i vestiti della regione
// ─────────────────────────────────────────────────────────────

import { regioneAlPunto } from "../data/alyseum";
import { SPECIE } from "../data/aspetto";
import { GENTI, type Gente } from "../data/gentiCitta";
import { VIANDANTE, registraNpc, type Abitante } from "./abitanti";
import { citta } from "./citta";
import { TILE_SIZE, casella } from "./mondo";
import { caso } from "./natura";
import { INSEDIAMENTI, UNITA, acquaDi, nelSentiero, nellaPiazza, type Insediamento } from "./rilievo";

const QUANTI = [3, 6, 10];       // abitanti per strada: villaggio, città, capitale
const RAGGI = [9, 14, 20];       // caselle dal centro in cui passeggiano
const RAGGIO = 26;               // caselle attorno all'eroe in cui sono in gioco
const DISTANZA = 2.4;            // caselle tra una persona e l'altra
const PIAZZA_LIBERA = 5.4;       // caselle dal centro delle capitali lasciate a chi dà le missioni
const FORESTIERI = 0.12;         // quanti abitanti vengono da un altro popolo
const SOLO_LORO = "Loc_0001";    // il popolo che non accoglie nessun altro: a Iron-Bastion vivono solo Orchi
const RAZZE = Object.keys(SPECIE);

const pronti = new Map<Insediamento, Abitante[]>();

// Dice se in un punto si può stare in piedi senza chiudere il passaggio
function libero(x: number, y: number, messi: Abitante[]): boolean {
  const c = Math.floor(x), r = Math.floor(y);
  // Attorno va bene anche l'acqua bassa: sulle passerelle dei Batraci c'è ovunque
  return casella(c, r) === 0 && [[1, 0], [-1, 0], [0, 1]].every(([i, j]) => casella(c + i, r + j) % 2 === 0 && casella(c + i, r + j) < 3) && messi.every((m) => Math.hypot(m.x / TILE_SIZE - x, m.y / TILE_SIZE - y) >= DISTANZA);
}

// Popola un insediamento: le stesse persone, sempre negli stessi posti
function popola(e: Insediamento, g: Gente): Abitante[] {
  const a = caso(e.x * 13 + e.y * 7 + 5), messi: Abitante[] = [], usati = new Set<string>(), { porte, banchi } = citta(e);
  const pesca = <T,>(v: T[]): T => v[Math.floor(a() * v.length)];
  // Crea una persona in un punto; "nome" resta vuoto per chi si presenta con il proprio
  const metti = (x: number, y: number, ruolo: string, dialogo: string, guardia: boolean) => {
    const femmina = a() < 0.5, elenco = g.nomi[femmina ? 1 : 0].split(","), nome = elenco.find((n) => !usati.has(n) && a() < 0.5) ?? pesca(elenco);
    usati.add(nome);
    const id_razza = g.razza && (guardia || g.luogo === SOLO_LORO || a() > FORESTIERI) ? g.razza : pesca(RAZZE);
    const scheda = registraNpc({ id: `${VIANDANTE}${e.x},${e.y}:${messi.length}`, nome, ruolo, tipo: "Dialogo", orario: "", emoji: guardia ? "🛡️" : "🧑", luogo_id: g.luogo, dialogo, id_razza, sesso: femmina ? "femmina" : "maschio" });
    messi.push({ x: x * TILE_SIZE, y: y * TILE_SIZE, height: 24, type: "npc:" + scheda.id, strada: 0, sinistra: x > e.x, tana: { x: x * TILE_SIZE, y: y * TILE_SIZE }, scheda });
  };
  for (const p of porte) if (libero(p.x, p.y, messi)) metti(p.x, p.y, g.corpo, pesca(g.guardie), true);
  banchi.forEach((p, i) => { if (libero(p.x, p.y, messi)) metti(p.x, p.y, g.merci[i % g.merci.length], g.banchi[i % g.banchi.length], false); });
  // Chi abita qui sta per strada o davanti alle case, mai dove si affolla la piazza della capitale
  for (let prova = 0, fatti = 0; prova < 400 && fatti < QUANTI[e.grandezza]; prova++) {
    const g0 = a() * Math.PI * 2, d = 2 + Math.sqrt(a()) * RAGGI[e.grandezza], x = Math.floor(e.x + Math.cos(g0) * d) + 0.5, y = Math.floor(e.y + Math.sin(g0) * d) + 0.5;
    if ((e.grandezza === 2 && d < PIAZZA_LIBERA + 4) || (nelSentiero(e, x, y) > 0.5 && nellaPiazza(e, x, y) < 0 && acquaDi(e) !== 1) || !libero(x, y, messi)) continue;
    metti(x, y, `Abitante di ${e.nome}`, g.voci[fatti % g.voci.length], false);
    fatti++;
  }
  return messi;
}

// Restituisce la gente dei centri abitati attorno a un punto, in caselle
export function cittadiniVicino(x: number, y: number): Abitante[] {
  return INSEDIAMENTI.filter((e) => Math.abs(e.x - x) < RAGGIO + 26 && Math.abs(e.y - y) < RAGGIO + 26).flatMap((e) => {
    let q = pronti.get(e);
    if (!q) { const g = GENTI[regioneAlPunto(e.x / UNITA, e.y / UNITA)?.nome ?? ""]; pronti.set(e, (q = g ? popola(e, g) : [])); }
    return q.filter((p) => Math.hypot(p.x / TILE_SIZE - x, p.y / TILE_SIZE - y) < RAGGIO);
  });
}
