// ─────────────────────────────────────────────────────────────
// FIGURANTI — gli NPC con una routine visti da vicino: camminano, martellano, segano, spazzano, bevono.
// Si prepara al massimo un disegno per fotogramma e in memoria restano solo gli ultimi, così il telefono non rallenta
// ─────────────────────────────────────────────────────────────

import type { Specie } from "../data/aspetto";
import { aspettoDelTipo, type Figura } from "./abitanti";
import { SCALA, TELA_H, TELA_W, TERRA, creaModello, disegnaCorpo, type Braccio, type Modello, type Posa } from "./corpo";
import { posaFermo, posaPasso } from "./eroe";
import { GRANA } from "./mondo";
import { colore } from "./natura";
import type { Posto, creaPittore } from "./pittore";

const TAU = Math.PI * 2;
const DIREZIONI = 16, FASI = 8, PEZZI = 12; // orientamenti, disegni di una falcata e di un gesto
const PASSO = 0.65;              // ampiezza del passo di chi cammina senza fretta
const MEMORIA = 220, MODELLI = 24; // disegni e personaggi tenuti pronti
const COLPO = 7;                 // disegno in cui il martello tocca l'incudine
const OMBRA = colore("#0d0f1c", 96);
// Millisecondi di ogni disegno di un gesto; quelli tranquilli vanno più piano
const TEMPI: Record<string, number> = { martella: 90, sega: 80, rimesta: 130, serve: 130, spazza: 120, legge: 420, beve: 260, parla: 190, guardia: 420, riposa: 250 };
const FERMO = 400;

type Pronto = { dove: Posto; ax: number; ay: number; colpo: number | null }; // colpo: secondi dall'ultima martellata

// Passa da un valore a un altro
const tra = (a: number, b: number, k: number) => a + (b - a) * k;

// Descrive la posa di un gesto: k va da 0 a 1 lungo il gesto, l dice quale braccio è più vicino a chi guarda (0 sinistro, 1 destro)
function posaGesto(specie: Specie, nome: string, k: number, l: 0 | 1): Posa {
  const base = posaFermo(specie, Math.floor(k * 48)), o = Math.sin(k * TAU), c = Math.cos(k * TAU);
  // Mette il braccio che lavora e quello che accompagna al loro posto
  const con = (mio: Braccio, altro: Braccio | null, chino: number, sguardo = 0): Posa => ({ ...base, chino, sguardo, gesti: l ? [altro, mio] : [mio, altro] });
  switch (nome) {
    case "martella": {
      // Sale piano, resta un attimo in alto e cala di colpo
      const s = k < 0.4 ? Math.sin((k / 0.4) * (Math.PI / 2)) : k < 0.5 ? 1 : k < COLPO / PEZZI ? 1 - ((k - 0.5) / (COLPO / PEZZI - 0.5)) ** 2 : 0;
      return con({ su: tra(0.75, 2.15, s), piega: tra(0.55, 0.35, s), strumento: "martello", verso: tra(1.45, 2.75, s) }, { su: 0.5, piega: 0.8 }, tra(0.9, 0.15, s));
    }
    case "sega": return con({ su: 0.75 + o * 0.35, piega: 0.6 - o * 0.25, strumento: "sega", verso: 1.4 }, { su: 0.6, piega: 0.7 }, 0.8);
    case "rimesta": return con({ su: 0.95 + o * 0.16, piega: 0.65 + c * 0.16, strumento: "mestolo", verso: 0.55 + o * 0.22 }, null, 0.45);
    case "serve": return con({ su: 0.7 + o * 0.2, piega: 0.75 + c * 0.1, strumento: "panno" }, { su: 0.4, piega: 0.9 }, 0.4);
    case "spazza": return con({ su: 0.45 + o * 0.22, piega: 0.75, stretto: 0.4, strumento: "scopa", verso: 0.3 + o * 0.4 }, { su: 0.35 + o * 0.2, piega: 1, stretto: 0.5 }, 0.3);
    case "legge": return con({ su: 0.45, piega: 1.35, stretto: 0.2, strumento: "libro" }, { su: 0.45, piega: 1.35, stretto: 0.2 }, 0.1);
    case "beve": { const s = Math.max(0, Math.min(1, Math.sin(k * Math.PI) * 1.7 - 0.5)); return con({ su: tra(0.3, 0.95, s), piega: tra(1.25, 1.7, s), stretto: tra(0, 0.4, s), strumento: "boccale" }, null, 0); }
    case "guardia": return con({ su: 0.4, piega: 1.1, strumento: "lancia" }, null, 0, o * 0.4);
    case "riposa": return con({ su: 1.25 + o * 0.06, piega: 1.8, stretto: 0.6, strumento: "panno" }, null, 0);
    default: return con({ su: 0.35 + o * 0.25, piega: 1.15 + c * 0.35 }, Math.sin(k * TAU * 2) > 0 ? { su: 0.2, piega: 0.9 + o * 0.3 } : null, 0, o * 0.12);
  }
}

// Trasforma un disegno del corpo in pixel per il foglio, con l'ombra ai piedi
function inPixel(m: Modello, ang: number, posa: Posa): Uint32Array {
  const t = disegnaCorpo(m, ang, posa), px = new Uint32Array(TELA_W * TELA_H), colori = t.colori.map(([r, g, b], i) => (i ? ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0 : 0));
  for (let i = 0; i < px.length; i++) px[i] = colori[t.px[i]];
  for (let y = -9; y <= 9; y++) for (let x = -26; x <= 26; x++) { const i = (TERRA - 3 + y) * TELA_W + TELA_W / 2 + x; if ((x / 26) ** 2 + (y / 9) ** 2 < 1 && !px[i]) px[i] = OMBRA; }
  return px;
}

// Prepara i posti sul foglio per gli NPC animati; "riparti" va chiamata a ogni fotogramma, "prendi" per ognuno di loro
export function creaFiguranti(p: Pick<NonNullable<ReturnType<typeof creaPittore>>, "spazio" | "copia">, quanti: number) {
  const posti = Array.from({ length: quanti }, () => ({ dove: p.spazio(TELA_W, TELA_H), tipo: "", chiave: "", usato: 0 }));
  const modelli = new Map<string, { m: Modello; specie: Specie; falcata: number }>(), disegni = new Map<string, Uint32Array>();
  let giro = 0, libero = true;

  // Dà il modello di un personaggio, preparandolo la prima volta
  const modelloDi = (tipo: string) => {
    let q = modelli.get(tipo);
    if (q) return q;
    const chi = aspettoDelTipo(tipo);
    if (!chi) return null;
    const m = creaModello(chi.specie, chi.aspetto);
    q = { m, specie: chi.specie, falcata: 48 + (m.s.z.piedi - m.s.z.anca) * SCALA * 2 };
    if (modelli.size >= MODELLI) modelli.delete(modelli.keys().next().value!);
    modelli.set(tipo, q);
    return q;
  };

  // Comincia un fotogramma: si può preparare un solo disegno nuovo
  const riparti = () => { giro++; libero = true; };

  // Dà il posto sul foglio con il disegno di adesso; null se non è ancora pronto o se sono in troppi
  const prendi = (e: Figura, ora: number): Pronto | null => {
    const v = e.vivo!;
    let posto = posti.find((q) => q.tipo === e.type);
    if (!posto) {
      posto = posti.reduce((a, b) => (b.usato < a.usato ? b : a));
      if (posto.usato >= giro - 1 && posto.tipo) return null;
      Object.assign(posto, { tipo: e.type, chiave: "" });
    }
    posto.usato = giro;
    const pronto = modelli.get(e.type);
    if (!pronto && !libero) return posto.chiave ? { dove: posto.dove, ax: TELA_W / 2, ay: TERRA, colpo: null } : null;
    if (!pronto) libero = false;
    const q = pronto ?? modelloDi(e.type);
    if (!q) return null;

    const dir = (((Math.round((v.ang / TAU) * (v.cammina ? DIREZIONI / 2 : DIREZIONI)) * (v.cammina ? 2 : 1)) % DIREZIONI) + DIREZIONI) % DIREZIONI, da = Math.max(0, ora - v.daQuando), tempo = v.gesto ? TEMPI[v.gesto] ?? 200 : FERMO;
    const k = v.cammina ? Math.floor(((v.percorsa * GRANA) / q.falcata) * FASI) % FASI : Math.floor(da / tempo) % PEZZI, cosa = v.cammina ? "passo" : v.gesto ?? "fermo", chiave = `${e.type}/${cosa}/${dir}/${k}`;
    if (posto.chiave !== chiave) {
      let px = disegni.get(chiave);
      if (px) { disegni.delete(chiave); disegni.set(chiave, px); }
      else if (libero || !posto.chiave) {
        libero = false;
        const ang = (dir / DIREZIONI) * TAU;
        px = inPixel(q.m, ang, v.cammina ? posaPasso(k / FASI, PASSO) : v.gesto ? posaGesto(q.specie, v.gesto, k / PEZZI, Math.sin(ang) > 0.05 ? 0 : 1) : posaFermo(q.specie, k * 4));
        if (disegni.size >= MEMORIA) disegni.delete(disegni.keys().next().value!);
        disegni.set(chiave, px);
      }
      if (px) { p.copia(posto.dove, px); posto.chiave = chiave; }
    }
    const colpo = v.gesto === "martella" && !v.cammina ? ((da / tempo - COLPO + PEZZI) % PEZZI) * tempo / 1000 : 1;
    return { dove: posto.dove, ax: TELA_W / 2, ay: TERRA, colpo: colpo < 0.4 && da > tempo * COLPO ? colpo : null };
  };

  return { riparti, prendi };
}
