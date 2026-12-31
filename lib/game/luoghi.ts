// ─────────────────────────────────────────────────────────────
// LUOGHI — dove si trova l'eroe: regione, abitato e porta davanti a cui è fermo.
// Serve allo stendardo con il nome e al teletrasporto, permesso solo verso i luoghi già visitati
// ─────────────────────────────────────────────────────────────

import { ATTIVITA } from "../data/attivita";
import { ALYSEUM, luoghiVisibili, regioneAlPunto } from "../data/alyseum";
import { citta, nellAbitato } from "./citta";
import { METRI } from "./altezze";
import { passoQui, type Passo } from "./passi";
import { INSEDIAMENTI, UNITA, insediamentoVicino, nellaPiazza, type Insediamento } from "./rilievo";

// Un luogo raggiungibile: la chiave è la sua posizione, così resta valida anche se il nome cambia
export type Meta = { chiave: string; nome: string; tipo: string; regione: string; x: number; y: number }; // x e y in unità della mappa
// Quello che lo stendardo deve scrivere; "piccolo" per case, templi, castelli e mercati
export type Insegna = { nome: string; sotto: string; regione: string; piccolo?: boolean };

const USCITA = -5;       // caselle oltre le ultime case prima di considerare lasciato un abitato: evita i rimbalzi sul bordo
const SOGLIA = 1.4;      // caselle davanti a una porta in cui si è sull'uscio
const RIPETI = 60000;    // millisecondi prima di rivedere lo stendardo della stessa porta
const TIPI = ["Villaggio", "Città", "Capitale"];
const SPECIALI = new Set(ALYSEUM.luoghi.map((l) => l.nome));

// Descrive un insediamento come luogo da raggiungere
function metaDi(e: Insediamento): Meta {
  const x = e.x / UNITA, y = e.y / UNITA;
  return { chiave: `${e.x},${e.y}`, nome: e.nome, tipo: SPECIALI.has(e.nome) ? "Luogo speciale" : TIPI[e.grandezza], regione: regioneAlPunto(x, y)?.nome ?? "Terre Selvagge", x, y };
}

// Dice se un luogo esiste adesso: Labirinthia c'è solo in certi giorni
export function esiste(nome: string): boolean {
  return !SPECIALI.has(nome) || luoghiVisibili().some((l) => l.nome === nome);
}

const PER_CHIAVE = new Map(INSEDIAMENTI.map((e) => [`${e.x},${e.y}`, e]));

// Trasforma le chiavi salvate nel personaggio in luoghi, in ordine alfabetico; salta quelli che oggi non ci sono
export function luoghiVisitati(chiavi: string[] | undefined): Meta[] {
  return (chiavi ?? []).map((k) => PER_CHIAVE.get(k)).filter((e): e is Insediamento => !!e && esiste(e.nome)).map(metaDi).sort((a, b) => a.nome.localeCompare(b.nome));
}

// Trova la porta davanti a cui si è, o il mercato in cui si è entrati
function porta(e: Insediamento, x: number, y: number): { chiave: string; nome: string } | null {
  const { edifici, sedi } = citta(e);
  const sede = sedi.find((q) => q.attivita !== "bacheca" && Math.abs(x - q.porta.x) <= 1.6 && y >= q.r + 1 && y <= q.r + 1 + SOGLIA);
  if (sede) return { chiave: `${sede.c},${sede.r}`, nome: ATTIVITA[sede.attivita].nome };
  for (const q of edifici) {
    if (q.tipo !== "casa" && q.tipo !== "castello" && q.tipo !== "tempio") continue;
    const largo = q.tipo === "casa" ? 0.9 : 1.6;
    if (Math.abs(x - q.c - q.largo / 2) > largo || y < q.r + 1 || y > q.r + 1 + SOGLIA) continue;
    return { chiave: `${q.c},${q.r}`, nome: q.tipo === "casa" ? q.nome || "Casa" : q.tipo === "castello" ? "Castello" : "Tempio" };
  }
  if (nellaPiazza(e, x, y) > 0 && edifici.some((q) => q.tipo === "bancarella")) return { chiave: `mercato ${e.x},${e.y}`, nome: "Mercato" };
  return null;
}

// Segue l'eroe e avvisa quando entra in una regione, in un abitato o arriva davanti a una porta
export function creaEsploratore(entrato: (insegna: Insegna, meta?: Meta) => void) {
  let regione: string | null = null, candidata: string | null = null, abitato: Insediamento | null = null, uscio: string | null = null, valico: Passo | null = null;
  const viste = new Map<string, number>();

  return {
    // Dimentica dov'era l'eroe: dopo un teletrasporto lo stendardo compare di nuovo
    azzera() { regione = candidata = abitato = uscio = valico = null; viste.clear(); },

    // Controlla un punto del mondo, in caselle
    controlla(x: number, y: number, adesso = Date.now()) {
      const qui = regioneAlPunto(x / UNITA, y / UNITA)?.nome ?? null;
      // Un territorio nuovo vale solo se confermato due volte; sul mare si resta in quello di prima
      if (qui && qui !== regione && (regione === null || candidata === qui)) {
        if (regione !== null) entrato({ nome: qui, sotto: "Regione", regione: qui });
        regione = qui;
      }
      candidata = qui;

      // Entrando in un passo di montagna compaiono nome e altitudine
      const passo = passoQui(x, y);
      if (passo && passo !== valico) entrato({ nome: passo.nome, sotto: `Passo di montagna, ${Math.round(passo.alto * METRI).toLocaleString("it-IT")} m`, regione: passo.regione });
      if (passo) valico = passo;

      const vicino = insediamentoVicino(x, y);
      if (abitato && nellAbitato(abitato, x, y) < USCITA) { abitato = null; uscio = null; }
      if (vicino && vicino !== abitato && nellAbitato(vicino, x, y) > 0 && esiste(vicino.nome)) {
        abitato = vicino; uscio = null;
        const meta = metaDi(vicino);
        entrato({ nome: meta.nome, sotto: `${meta.tipo}, regione ${meta.regione}`, regione: meta.regione }, meta);
      }
      if (!abitato) return;
      const p = porta(abitato, x, y);
      if (p && p.chiave !== uscio && adesso - (viste.get(p.chiave) ?? -RIPETI) >= RIPETI) {
        viste.set(p.chiave, adesso);
        entrato({ nome: p.nome, sotto: abitato.nome, regione: metaDi(abitato).regione, piccolo: true });
      }
      uscio = p?.chiave ?? null;
    },
  };
}

// ── Richiesta di teletrasporto: la mappa la lascia qui, il mondo la esegue appena torna a schermo ──
let richiesta: { meta: Meta; costo: number } | null = null;

// Chiede di spostare l'eroe in un luogo, pagando il viaggio in oro
export function chiediTeletrasporto(meta: Meta, costo: number = 0) { richiesta = { meta, costo }; }

// Ritira la richiesta in attesa, se c'è
export function prendiTeletrasporto(): { meta: Meta; costo: number } | null {
  const r = richiesta;
  richiesta = null;
  return r;
}
