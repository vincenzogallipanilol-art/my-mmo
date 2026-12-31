// ─────────────────────────────────────────────────────────────
// ABITANTI — gli NPC che si incontrano nel mondo: dove stanno, che aspetto hanno e come si disegnano
// Ognuno ha sempre lo stesso aspetto e lo stesso posto in piazza, ricavati dal suo id; chi ha una routine da lì si muove
// ─────────────────────────────────────────────────────────────

import { ALYSEUM, luoghiVisibili } from "../data/alyseum";
import { SPECIE, aspettoCompleto, aspettoIniziale, opzioniAspetto, type Aspetto, type Specie } from "../data/aspetto";
import { GENTI, type Gente } from "../data/gentiCitta";
import { CASE } from "../data/Case";
import { NPCS, type NpcRecord } from "../data/Npc";
import { GIA_PRESENTI, SOLO_QUEST } from "../data/personaggiQuest";
import type { Enemy } from "./enemy";
import { casella, piazzaDelLuogo, TILE_SIZE } from "./mondo";
import { caso } from "./natura";
import { UNITA } from "./rilievo";
import { ritrattoPng } from "./ritratto";
import { dimora, haRoutine, nuovoVivo, riprendi, type Vivo } from "./routine";

export const VIANDANTE = "viandante:"; // inizio dell'id di chi si incontra per strada: non dà missioni e non viene ricordato
export const NPC = "npc:";        // inizio del tipo di figura di un NPC, per distinguerlo dai nemici
const VICINO_AL_LUOGO = 56;       // caselle entro cui gli NPC di un luogo sono in gioco
const PRIMO_GIRO = 3.2;           // caselle tra il centro della piazza e gli NPC più interni
const DISTANZA = 2.6;             // caselle tra un NPC e l'altro
const GIRI_MASSIMI = 900;         // tentativi per trovare una casella libera

// Ciò che serve per disegnare qualcuno in piedi nel mondo
export type Figura = Pick<Enemy, "x" | "y" | "height" | "type" | "strada" | "sinistra" | "tana"> & { vivo?: Vivo }; // vivo: solo per chi ha una routine
export type Abitante = Figura & { scheda: NpcRecord; turno?: number }; // turno: 0 per il primo che lavora in un posto, poi i suoi aiutanti

// Razze senza un disegno proprio: usano quello della più simile
const SIMILI: Record<string, Specie> = { Razza_06: "elfo", Razza_10: "yuanti" };

// Vestiti tipici dei mestieri: modello del busto, colore e copricapo
const MESTIERI: { [parola: string]: Aspetto } = {
  fabbro: { busto: "gilet", busto_colore: "cuoio", mani: "mezzi_guanti", muscoli: 75 }, armaiolo: { busto: "gilet", busto_colore: "carbone", mani: "mezzi_guanti", muscoli: 70 },
  guardia: { busto: "farsetto", busto_colore: "notte", busto_dettagli: "fumo", muscoli: 65 }, legione: { busto: "farsetto", busto_colore: "carbone", busto_dettagli: "senape", muscoli: 85 },
  oste: { busto: "camicia", busto_colore: "lino", grasso: 45 }, cuoco: { busto: "camicia", busto_colore: "lino", testa: "bandana", testa_colore: "lino", grasso: 45 },
  mercante: { busto: "tunica", busto_colore: "porpora", busto_dettagli: "senape", grasso: 35 }, consorzio: { busto: "farsetto", busto_colore: "petrolio", busto_dettagli: "senape" }, gioielliere: { busto: "farsetto", busto_colore: "vinaccia", busto_dettagli: "senape" },
  guaritore: { busto: "veste_lunga", busto_colore: "lino", busto_dettagli: "senape" }, maga: { busto: "veste_lunga", busto_colore: "notte" }, bibliotecario: { busto: "veste_lunga", busto_colore: "bosco", rughe: 60 }, saggio: { busto: "veste_lunga", busto_colore: "notte", busto_dettagli: "senape", rughe: 80, grigio: 90, barba: "piena", barba_lunghezza: 70 },
  alchimista: { busto: "veste_lunga", busto_colore: "salvia", busto_dettagli: "cuoio" }, contrabbandiere: { busto: "casacca", busto_colore: "carbone", testa: "cappuccio", testa_colore: "carbone" }, ricettatore: { busto: "casacca", busto_colore: "bruno", testa: "cappuccio", testa_colore: "bruno" },
  assassino: { busto: "casacca", busto_colore: "carbone", testa: "cappuccio", testa_colore: "vinaccia", mani: "fasce" }, infiltrato: { busto: "veste_lunga", busto_colore: "carbone", testa: "cappuccio", testa_colore: "carbone" }, mercenario: { busto: "gilet", busto_colore: "ruggine", mani: "fasce", muscoli: 80, cicatrice_viso: "guancia_destra" },
  minatore: { busto: "gilet", busto_colore: "terra", testa: "bandana", testa_colore: "senape", muscoli: 65 }, cacciatore: { busto: "casacca", busto_colore: "bosco", mani: "polsini" }, falegname: { busto: "gilet", busto_colore: "muschio", testa: "cappello_di_paglia", testa_colore: "canapa" },
  re: { busto: "veste_lunga", busto_colore: "porpora", busto_dettagli: "senape", rughe: 35 }, prigioniera: { busto: "tunica", busto_colore: "canapa", busto_dettagli: "bruno", mani: "fasce", piedi: "nessuno" },
  sarto: { busto: "farsetto", busto_colore: "lavanda", busto_dettagli: "lino" }, fioraia: { busto: "tunica", busto_colore: "salvia", testa: "cappello_di_paglia", testa_colore: "lino" }, pittrice: { busto: "camicia", busto_colore: "cremisi", busto_dettagli: "senape" },
};
const COLORI_LIBERI = ["pelle", "tinta", "occhi", "gambe_colore"];   // cambiano da persona a persona
const FORME_LIBERE = ["variante", "occhi_forma", "naso", "labbra", "sopracciglia", "motivo", "busto_dettagli", "piedi_colore"];
const MISURE_LIBERE = ["altezza", "muscoli", "grasso", "naso_dim", "lentiggini", "rughe"]; // si spostano un po' dal valore della razza
const SCARTO = 20;                // quanto possono spostarsi al massimo
const GUARDIE = /guardia|guardiano|sentinella|custode|vegliante|legionario|legione|lancia del|arciere|occhio del|vedetta/; // chi porta la divisa della città
const STESSO_COLORE = 0.6;        // probabilità che il vestito abbia il colore tipico del mestiere
const FEMMINILI = /^(sorella|lady|sarta|cuoca|maestra|stregona|alta|guaritrice|cacciatrice|ricercatrice|capitano mara|naga|hilda|brena|marisol|nyx|nisha|lyra)\b/;
const MASCHILI = /^(guardia|spia|birra|perla|archivista|erborista|alchimista|taglialegna)\b/;

// Ciò che serve sapere di qualcuno per dargli un aspetto
export type DaDisegnare = Pick<NpcRecord, "id" | "nome" | "ruolo" | "id_razza" | "sesso">;

// Dice il sesso con cui disegnare un NPC, dal titolo o dal nome
export function sessoDi(n: DaDisegnare): string {
  if (n.sesso) return n.sesso;
  const nome = n.nome.toLowerCase(), primo = nome.split(" ")[0];
  return FEMMINILI.test(nome) || n.id === "NPC_044" || (primo.endsWith("a") && !MASCHILI.test(nome)) ? "femmina" : "maschio";
}

// Ricava dall'id un numero sempre uguale, da cui nascono aspetto e posizione
export function semeDi(id: string): number {
  return [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
}

const aspetti = new Map<string, { specie: Specie; aspetto: Aspetto }>();

// Dice quale disegno usare per una razza
export function specieDi(id_razza?: string): Specie {
  return SPECIE[id_razza ?? ""] ?? SIMILI[id_razza ?? ""] ?? "umano";
}

const GENTE_DI = new Map(Object.values(GENTI).map((g) => [g.luogo, g]));

// Inventa un aspetto da razza, mestiere e nome; lo stesso seme dà sempre lo stesso aspetto. "gente" veste chi vive in una regione con i suoi colori
export function aspettoGenerico(n: DaDisegnare, seme: number, gente?: Gente): Aspetto {
  const specie = specieDi(n.id_razza), a = caso(seme);
  const aspetto = aspettoIniziale(specie, sessoDi(n)), voci = opzioniAspetto(specie, aspetto);
  // Sceglie una voce tra quelle permesse alla specie
  const pesca = (chiave: string) => { const v = voci.find((o) => o.chiave === chiave)?.voci; if (v) aspetto[chiave] = v[Math.floor(a() * v.length)].id; };
  COLORI_LIBERI.forEach(pesca);
  if (aspetto.stile !== "calvo") pesca("stile");
  if (aspetto.stile === "cresta" && specie !== "goblin") aspetto.stile = "corti";
  if (aspetto.sesso !== "femmina") pesca("barba");
  else if (["calvo", "rasati"].includes(String(aspetto.stile))) aspetto.stile = "lunghi";
  FORME_LIBERE.forEach(pesca);
  for (const chiave of MISURE_LIBERE) {
    const v = aspetto[chiave];
    if (typeof v === "number") aspetto[chiave] = Math.max(0, Math.min(100, Math.round(v + (a() * 2 - 1) * SCARTO)));
  }
  const ruolo = n.ruolo.toLowerCase(), parole = ruolo.split(/[^a-zà-ÿ]+/);
  // "re" vale solo come parola intera, perché si trova anche dentro "guaritore"
  const mestiere = Object.entries(MESTIERI).find(([parola]) => (parola === "re" ? parole.includes(parola) : ruolo.includes(parola)))?.[1] ?? {};
  for (const [chiave, valore] of Object.entries(mestiere)) {
    const o = voci.find((q) => q.chiave === chiave);
    // I colori dei copricapi compaiono tra le opzioni solo dopo aver scelto il copricapo
    if (chiave === "testa_colore" || (o && (!o.voci || o.voci.some((v) => v.id === valore)))) aspetto[chiave] = valore;
  }
  if (gente) {
    // Colori della regione; le guardie portano tutte la stessa divisa
    if (!("busto_colore" in mestiere) || a() > STESSO_COLORE) Object.assign(aspetto, { busto_colore: gente.colori[Math.floor(a() * gente.colori.length)], busto_dettagli: gente.dettagli[Math.floor(a() * gente.dettagli.length)] });
    if (GUARDIE.test(ruolo)) Object.assign(aspetto, gente.divisa);
  } else if (a() > STESSO_COLORE) pesca("busto_colore");
  if (n.nome.toLowerCase().includes("vecchio")) Object.assign(aspetto, { rughe: 90, grigio: 95 });
  aspetto.accessorio = "nessuno";
  return aspetto;
}

// Dà specie e aspetto di un NPC: quello generico, con sopra le scelte fatte nel pannello admin
export function aspettoNpc(n: NpcRecord): { specie: Specie; aspetto: Aspetto } {
  const pronto = aspetti.get(n.id);
  if (pronto) return pronto;
  const specie = specieDi(n.id_razza), generico = aspettoGenerico(n, semeDi(n.id), GENTE_DI.get(n.luogo_id));
  const fatto = { specie, aspetto: n.aspetto ? aspettoCompleto(specie, { ...generico, ...n.aspetto }) : generico };
  aspetti.set(n.id, fatto);
  return fatto;
}

let elenco: NpcRecord[] = [], elencoDi: NpcRecord[] | null = null, caseDi = CASE;

// Unisce gli NPC del database ai personaggi delle missioni
function tutti(): NpcRecord[] {
  if (elencoDi === NPCS && caseDi === CASE) return elenco;
  elencoDi = NPCS; caseDi = CASE;
  elenco = NPCS.map((n) => ({ ...n, ...(GIA_PRESENTI.find((g) => g.id === n.id) ?? {}) })).concat(SOLO_QUEST);
  gruppi.clear();
  return elenco;
}

const diPassaggio = new Map<string, NpcRecord>();

// Fa conoscere al disegno un NPC che non sta nel database
export function registraNpc(n: NpcRecord): NpcRecord {
  diPassaggio.set(n.id, n);
  return n;
}

// Dà specie e aspetto di un NPC dal suo tipo di figura; null se non esiste
export function aspettoDelTipo(tipo: string): { specie: Specie; aspetto: Aspetto } | null {
  const n = diPassaggio.get(tipo.slice(NPC.length)) ?? tutti().find((q) => NPC + q.id === tipo);
  return n ? aspettoNpc(n) : null;
}

// Restituisce l'immagine di un NPC dal suo tipo di figura
export function npcPng(tipo: string): string {
  const q = aspettoDelTipo(tipo);
  return q ? ritrattoPng(q.specie, q.aspetto) : "";
}

const gruppi = new Map<string, Abitante[]>();

// Dà il centro di un luogo in caselle: il punto esatto per dungeon, monti e foreste, la piazza per le città
export function centroDi(id: string): { x: number; y: number } {
  const speciale = ALYSEUM.luoghi.find((l) => l.id === id);
  return speciale ? { x: speciale.x * UNITA, y: speciale.y * UNITA } : piazzaDelLuogo(id);
}

const BORGO = "@"; // inizio del gruppo di chi ha casa o lavoro in un certo abitato

// Dice con chi sta un NPC: gli abitanti del suo luogo o, se ha casa o lavoro, quelli dell'abitato in cui si trovano
export function gruppoDi(n: NpcRecord): string {
  const e = dimora(n);
  return e ? `${BORGO}${e.x},${e.y}` : n.luogo_id;
}

// Dà il centro di un gruppo, in caselle
function centroGruppo(id: string): { x: number; y: number } {
  if (!id.startsWith(BORGO)) return centroDi(id);
  const [x, y] = id.slice(BORGO.length).split(",").map(Number);
  return { x, y };
}

// Mette gli NPC di un gruppo attorno al centro, su caselle libere e distanti tra loro
function sistema(id: string, centro: { x: number; y: number }): Abitante[] {
  const messi: Abitante[] = [], turni = new Map<string, number>();
  // Una casella va bene se è libera, insieme a quelle accanto, e lontana dagli altri
  const adatta = (c: number, r: number) => {
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (casella(c + i, r + j) !== 0) return false;
    return messi.every((m) => Math.hypot(m.x / TILE_SIZE - c - 0.5, m.y / TILE_SIZE - r - 0.5) >= DISTANZA);
  };
  let giro = 0;
  // Chi dà le missioni sta più vicino al centro
  for (const scheda of tutti().filter((n) => gruppoDi(n) === id).sort((p, q) => Number(!!q.id_quest || q.tipo === "Quest") - Number(!!p.id_quest || p.tipo === "Quest"))) {
    for (; giro < GIRI_MASSIMI; giro++) {
      const angolo = giro * 2.399963, raggio = PRIMO_GIRO + Math.sqrt(giro) * 0.62;
      const c = Math.floor(centro.x + Math.cos(angolo) * raggio), r = Math.floor(centro.y + Math.sin(angolo) * raggio);
      if (!adatta(c, r)) continue;
      const x = (c + 0.5) * TILE_SIZE, y = (r + 0.5) * TILE_SIZE;
      messi.push({ x, y, height: 24, type: NPC + scheda.id, strada: 0, sinistra: false, tana: { x, y }, scheda, ...(haRoutine(scheda) ? { vivo: nuovoVivo() } : {}) });
      if (scheda.lavoro) { const n = turni.get(scheda.lavoro) ?? 0; messi[messi.length - 1].turno = n; turni.set(scheda.lavoro, n + 1); }
      break;
    }
  }
  return messi;
}

// Restituisce gli NPC di un gruppo, già al loro posto
export function abitantiDi(id: string): Abitante[] {
  tutti();
  let gruppo = gruppi.get(id);
  if (!gruppo) gruppi.set(id, (gruppo = sistema(id, centroGruppo(id))));
  for (const a of gruppo) riprendi(a);
  return gruppo;
}

// Trova un NPC dal nome con cui lo chiamano le missioni
export function trovaNpc(idQuest: string): NpcRecord | undefined {
  return tutti().find((n) => (n.id_quest ?? n.id) === idQuest);
}

// Restituisce gli NPC dei luoghi vicini a un punto, in caselle
export function abitantiVicino(x: number, y: number): Abitante[] {
  const schede = tutti(), aperti = new Set(luoghiVisibili().map((l) => l.id)), vicini: Abitante[] = [];
  for (const id of new Set(schede.map(gruppoDi))) {
    if (ALYSEUM.luoghi.some((l) => l.id === id) && !aperti.has(id)) continue;
    const centro = centroGruppo(id);
    if (Math.hypot(centro.x - x, centro.y - y) > VICINO_AL_LUOGO) continue;
    vicini.push(...abitantiDi(id));
  }
  return vicini;
}
