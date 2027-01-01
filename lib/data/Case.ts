import { leggiRaccolta } from "../supabase";

// ─────────────────────────────────────────────────────────────
// CASE — gli edifici messi dal pannello admin (raccolta "Case"): dove stanno, a cosa servono e che aspetto hanno
// ─────────────────────────────────────────────────────────────

export type TipoCasa = "casa" | "fucina" | "taverna" | "bottega" | "laboratorio" | "falegnameria";

// c e r sono la casella in basso a sinistra dell'edificio; "stile" null segue quello della città
export type Casa = { id: string; nome: string; tipo: TipoCasa; c: number; r: number; grande: boolean; tinta: 0 | 1; stile: number | null };

// Ciò che cambia da un tipo all'altro: insegna (numero in edifici.ts), postazione davanti alla porta (numero in postazioni.ts),
// gesto di chi ci lavora e di chi viene in visita
export const TIPI_CASA: Record<TipoCasa, { nome: string; insegna: number | null; postazione: number | null; gesto: string; visita: string }> = {
  casa:         { nome: "Casa",                  insegna: null, postazione: null, gesto: "spazza",   visita: "parla" },
  fucina:       { nome: "Fucina",                insegna: 1,    postazione: 0,    gesto: "martella", visita: "parla" },
  taverna:      { nome: "Taverna",               insegna: 0,    postazione: 4,    gesto: "serve",    visita: "beve" },
  bottega:      { nome: "Bottega",               insegna: 2,    postazione: 2,    gesto: "serve",    visita: "parla" },
  laboratorio:  { nome: "Laboratorio di alchimia", insegna: 3,  postazione: 1,    gesto: "rimesta",  visita: "parla" },
  falegnameria: { nome: "Falegnameria",          insegna: null, postazione: 3,    gesto: "sega",     visita: "parla" },
};

export let CASE: Casa[] = [];
let caricate = false;

// Trasforma una riga del database in una casa; null se mancano i dati per metterla nel mondo
export function leggiCasa(id: string, d: Record<string, any>): Casa | null {
  const c = Number(d.c), r = Number(d.r);
  if (!Number.isInteger(c) || !Number.isInteger(r) || !(d.tipo in TIPI_CASA)) return null;
  return { id, nome: String(d.nome ?? ""), tipo: d.tipo, c, r, grande: d.grande === true, tinta: d.tinta === 1 ? 1 : 0, stile: Number.isInteger(d.stile) ? d.stile : null };
}

// Sostituisce l'elenco delle case: chi progetta le città se ne accorge e le rifà
export function impostaCase(elenco: Casa[]) {
  CASE = elenco;
}

// Carica le case da Supabase una sola volta; se non ci riesce il mondo resta com'è senza di loro
export async function fetchCaseFromSupabase(): Promise<Casa[]> {
  if (caricate) return CASE;
  try {
    impostaCase((await leggiRaccolta("Case")).flatMap((riga) => leggiCasa(riga.id, riga.dati) ?? []));
    caricate = true;
  } catch (e) {
    console.error("Errore fetch Case:", e);
  }
  return CASE;
}
