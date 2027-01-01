import type { EffettiAttivi } from "@/lib/logic/pozioni";
import { supabase } from "./supabase";
import { EquipSlots, ItemInventario, fetchItemsFromSupabase } from "./data/items";
import { fetchRazzeFromSupabase } from "./data/razze";
import { limitaVitali } from "@/components/Condivisi/Formulario";
import { equipIniziale } from "./data/vestitiIniziali";
import type { IdClasse } from "./data/classi";
import type { Aspetto } from "./data/aspetto";
import type { Traccia } from "./logic/traccia";
import type { DatiGilda } from "./data/gilde";

export type Personaggio = {
  id: string;
  uid: string;
  nome: string;
  id_razza: string;
  nome_razza: string;
  aspetto?: Aspetto;        // scelte del menu di creazione; assente nei personaggi creati prima
  loc_attuale: string;
  posizione?: { x: number; y: number }; // punto esatto nel mondo, in unità della mappa di Alyseum
  luoghi_visitati?: string[];           // insediamenti in cui è entrato (chiavi di lib/game/luoghi.ts): solo lì ci si teletrasporta
  tutorial?: number;        // tappa dei primi passi (lib/logic/tutorial.ts); assente nei personaggi creati prima
  traccia?: Traccia | null; // missione o luogo indicato dalla freccia nel mondo
  livello: number;
  exp: number;
  hp: number;
  hp_max: number;
  mana: number;
  mana_max: number;
  vigore: number;
  vigore_max: number;
  carico_max: number;
  argento: number;
  oro: number;
  diamanti: number;
  for: number;
  int: number;
  vel: number;
  cos: number;
  luk: number;
  abilita: [string, string, string];
  inventario: ItemInventario[];
  equip: EquipSlots;
  slot_permanenti: (string | null)[];
  effetti?: EffettiAttivi;  // pozioni ancora attive (lib/logic/pozioni.ts)
  esperienza_artigiano?: number; // punti dell'artigiano fatti in fucina (lib/data/crafting.ts); assente finché non si forgia
  contatore_fame: number;
  ultima_fame_update: number;
  ultima_regen_update: number;
  archetipo: string | null; // classe scelta alla creazione (lib/data/classi.ts)
  elemento_a: string | null;
  elemento_b: string | null;
  assicurazioni: string[];
  quest_attive: string[];
  quest_completate: string[];
  quest_progresso: Record<string, number>;
  npc_parlati: string[];
  gilda_id: string | null;
  gilda_dati?: DatiGilda;   // reputazione, incarichi e storia della gilda (lib/data/gilde.ts)
  farming_attivo: { materiale_id: string; started_at: number; durata_minuti: number } | null;
  lavoro_attivo:  Turno | null;            // turno lungo in corso
  lavoro_breve?:  Turno | null;            // turno breve in corso
  mestieri?:      Record<string, number>;  // turni completati per ogni lavoro: danno il grado
  incarichi_lavoro?: IncarichiLavoro;      // incarichi del giorno delle bacheche
  torneo_attivo:  {
    tier_id:          string;
    round_corrente:   number;
    rounds_totali:    number;
    completato:       boolean;
    prize_riscosso:   boolean;
    avversari?:       string[]; // un avversario per turno, sorteggiati all'iscrizione
  } | null;
  npc_uccisi:   number;
  morti:        number;
  tornei_vinti: number;
  passi:        number;
  boss_livello: number;
  creato_il: number;

  // Campi estesi per compatibilità componenti
  quick_slots?: (string | null)[];
  elementi?: { elemento_id: string; livello: number }[];
  expProssimo?: number;
  expMax?: number;
  forza?: number;
  intelligenza?: number;
  velocita?: number;
  resistenza?: number;
  razza?: string;

  // ── FINANZA ────────────────────────────────────────────────
  banca_argento?: number;
  banca_oro?: number;
  banca_diamanti?: number;
  investimenti?: Investimento[];
  merci?: Record<string, MerceInMagazzino>;  // merci comprate in Borsa (lib/data/merci.ts)
  movimenti_banca?: MovimentoBanca[];        // ultime operazioni, dalla più recente

  // Alias usati da alcuni componenti legacy
  hpMax?: number;
  mp?: number;
  mpMax?: number;
  equipaggiamento?: EquipSlots;
};

// Turno di lavoro preso a una bacheca (lib/data/lavori.ts)
export type Turno = { lavoro_id: string; started_at: number; durata_minuti: number; citta?: string };

// Quello che si è fatto oggi per ogni città; "riscossi" sono i numeri degli incarichi già pagati
export type ContoCitta = { turni: Record<string, number>; prove: number; riscossi: number[] };
export type IncarichiLavoro = { giorno: string; citta: Record<string, ContoCitta> };

export type Investimento = {
  id: string;
  tipo: "fisso" | "variabile";
  valuta: "oro" | "diamanti";
  importo: number;
  tasso_perc: number;       // tasso applicato (calcolato al momento dell'apertura)
  periodo_giorni: number;   // 5 / 15 / 30 / 60
  started_at: number;       // timestamp ms
  completato: boolean;
  ritirato: boolean;
  tasso_nascosto?: boolean; // fondi variabili: il tasso si scopre solo alla scadenza
};

export type MerceInMagazzino = { quantita: number; spesa: number }; // spesa = argento pagato in tutto
export type MovimentoBanca = { quando: number; testo: string; voci: { valuta: "argento" | "oro" | "diamanti"; importo: number }[] };

/** Tasso ufficiale di cambio: quanti Argento valgono 1 Oro. Usato dalla Banca. */
export const ARGENTO_PER_ORO = 500;

// ── Stato locale ──────────────────────────────────────────────
// Le modifiche si vedono subito a schermo e vengono inviate a Supabase in ordine.
type Ascoltatore = (p: Personaggio | null) => void;
const statoLocale = new Map<string, Personaggio>();
const versioni    = new Map<string, number>();
const inAttesa    = new Map<string, number>();
const code        = new Map<string, Promise<unknown>>();
const ascoltatori = new Map<string, Set<Ascoltatore>>();

// Personaggi letti con HP, mana o vigore oltre il massimo: la prossima scrittura corregge anche il dato salvato
const daCorreggere = new Set<string>();

// Riporta nei limiti un personaggio arrivato dal server e ricorda se il dato salvato va corretto
function controlla(pgId: string, dati: Personaggio): Personaggio {
  const limitato = limitaVitali(dati);
  if (limitato !== dati) daCorreggere.add(pgId);
  return limitato;
}

// Avvisa le schermate che il personaggio è cambiato
function notifica(pgId: string, p: Personaggio | null) {
  ascoltatori.get(pgId)?.forEach((cb) => cb(p));
}

// Mette in fila le scritture dello stesso personaggio, così non si sovrascrivono
function accoda<T>(pgId: string, lavoro: () => Promise<T>): Promise<T> {
  inAttesa.set(pgId, (inAttesa.get(pgId) ?? 0) + 1);
  const precedente = code.get(pgId) ?? Promise.resolve();
  const esito = precedente.catch(() => {}).then(lavoro).finally(() => {
    inAttesa.set(pgId, (inAttesa.get(pgId) ?? 1) - 1);
  });
  code.set(pgId, esito.catch(() => {}));
  return esito;
}

// Applica una riga arrivata dal server, ignorando quelle vecchie o superate da scritture in corso
function applicaDalServer(pgId: string, dati: Personaggio, versione: number) {
  if (versione <= (versioni.get(pgId) ?? 0)) return;
  versioni.set(pgId, versione);
  if ((inAttesa.get(pgId) ?? 0) > 0) return;
  const limitato = controlla(pgId, dati);
  statoLocale.set(pgId, limitato);
  notifica(pgId, limitato);
}

// ── Slot attivo ───────────────────────────────────────────────
// Legge l'ultimo personaggio selezionato dall'utente
export async function getSlotAttivo(uid: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("mmo_utenti").select("slot_attivo").eq("uid", uid).maybeSingle();
  if (error) throw error;
  return data?.slot_attivo ?? null;
}

// Salva il personaggio selezionato dall'utente
export async function setSlotAttivo(uid: string, pgId: string | null): Promise<void> {
  const { error } = await supabase.from("mmo_utenti").upsert({ uid, slot_attivo: pgId });
  if (error) throw error;
}

// ── Personaggi ────────────────────────────────────────────────
// Legge tutti i personaggi dell'utente; oggetti e razze servono per i massimi reali e l'elemento
export async function getPersonaggi(uid: string): Promise<Personaggio[]> {
  const { data, error } = await supabase
    .from("mmo_personaggi").select("id, dati, versione").eq("uid", uid).order("creato_il");
  if (error) throw error;
  if (data?.length) await Promise.all([fetchItemsFromSupabase(), fetchRazzeFromSupabase()]).catch(() => {});
  return (data ?? []).map((r) => {
    if ((inAttesa.get(r.id) ?? 0) > 0) return statoLocale.get(r.id) ?? (r.dati as Personaggio);
    versioni.set(r.id, r.versione);
    const limitato = controlla(r.id, r.dati as Personaggio);
    statoLocale.set(r.id, limitato);
    return limitato;
  });
}

// Legge un singolo personaggio
export async function getPersonaggio(uid: string, pgId: string): Promise<Personaggio | null> {
  const { data, error } = await supabase
    .from("mmo_personaggi").select("dati").eq("uid", uid).eq("id", pgId).maybeSingle();
  if (error) throw error;
  return data?.dati ? controlla(pgId, data.dati as Personaggio) : null;
}

// Salva un personaggio intero (creazione)
export async function salvaPersonaggio(uid: string, personaggio: Personaggio): Promise<void> {
  const { error } = await supabase
    .from("mmo_personaggi").insert({ uid, id: personaggio.id, dati: personaggio });
  if (error) throw error;
  statoLocale.set(personaggio.id, personaggio);
  versioni.set(personaggio.id, 1);
}

// Aggiorna solo i campi indicati: prima a schermo, poi sul server. HP, mana e vigore non superano mai il massimo
export async function aggiornaPersonaggio(
  uid: string,
  pgId: string,
  updates: Partial<Personaggio>
): Promise<void> {
  const locale = statoLocale.get(pgId);
  if (locale) {
    const unito = { ...locale, ...updates };
    const nuovo = limitaVitali(unito);
    if (nuovo.hp     !== unito.hp)     updates = { ...updates, hp: nuovo.hp };
    if (nuovo.mana   !== unito.mana)   updates = { ...updates, mana: nuovo.mana };
    if (nuovo.vigore !== unito.vigore) updates = { ...updates, vigore: nuovo.vigore };
    if (daCorreggere.delete(pgId)) updates = { ...updates, hp: nuovo.hp, mana: nuovo.mana, vigore: nuovo.vigore };
    statoLocale.set(pgId, nuovo);
    notifica(pgId, nuovo);
  }
  try {
    await accoda(pgId, async () => {
      const { data, error } = await supabase.rpc("mmo_aggiorna_personaggio", {
        p_id: pgId, p_modifiche: updates,
      });
      if (error) throw error;
      versioni.set(pgId, Math.max(versioni.get(pgId) ?? 0, Number(data)));
    });
  } catch (e) {
    // Scrittura fallita: se non ce ne sono altre in corso, torna ai dati del server
    if ((inAttesa.get(pgId) ?? 0) === 0) {
      const reale = await getPersonaggio(uid, pgId).catch(() => null);
      if (reale) { statoLocale.set(pgId, reale); notifica(pgId, reale); }
    }
    throw e;
  }
}

// Elimina definitivamente un personaggio
export async function eliminaPersonaggio(uid: string, pgId: string): Promise<void> {
  const { error } = await supabase
    .from("mmo_personaggi").delete().eq("uid", uid).eq("id", pgId);
  if (error) throw error;
  statoLocale.delete(pgId);
  versioni.delete(pgId);
  notifica(pgId, null);
}

// Ascolta il personaggio: modifiche locali e modifiche fatte da altri dispositivi
export function listenPersonaggio(
  uid: string,
  pgId: string,
  callback: Ascoltatore
): () => void {
  const gruppo = ascoltatori.get(pgId) ?? new Set<Ascoltatore>();
  gruppo.add(callback);
  ascoltatori.set(pgId, gruppo);

  const canale = supabase
    .channel(`mmo-pg-${pgId}-${Date.now()}`)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "mmo_personaggi", filter: `id=eq.${pgId}` },
      (evento) => {
        const riga = evento.new as { dati: Personaggio; versione: number };
        applicaDalServer(pgId, riga.dati, riga.versione);
      }
    )
    .subscribe();

  return () => {
    gruppo.delete(callback);
    supabase.removeChannel(canale);
  };
}

// ── Nuovo personaggio ─────────────────────────────────────────
// Crea il personaggio di livello 1 con razza, aspetto, classe e vestiti scelti
export function nuovoPersonaggioBase(
  uid: string,
  nome: string,
  razza: {
    id: string; nome: string; hp: number; mana: number; vigore: number;
    carico: number; for: number; int: number; vel: number; cos: number;
    luk: number; loc_nascita: string; abilita: [string, string, string];
  },
  aspetto?: Aspetto,
  classe: IdClasse | null = null
): Personaggio {
  const now = Date.now();
  const id = now.toString() + Math.random().toString(36).substr(2, 9);
  return {
    id,
    uid,
    nome,
    id_razza: razza.id,
    nome_razza: razza.nome,
    ...(aspetto ? { aspetto } : {}),
    loc_attuale: razza.loc_nascita,
    tutorial: 0,
    livello: 1,
    exp: 0,
    hp: razza.hp,
    hp_max: razza.hp,
    mana: razza.mana,
    mana_max: razza.mana,
    vigore: razza.vigore,
    vigore_max: razza.vigore,
    carico_max: razza.carico,
    argento: 500,
    oro: 0,
    diamanti: 0,
    for: razza.for,
    int: razza.int,
    vel: razza.vel,
    cos: razza.cos,
    luk: razza.luk,
    abilita: razza.abilita,
    inventario: [],
    equip: equipIniziale(aspetto),
    slot_permanenti: [null, null, null, null, null],
    contatore_fame: 259200,
    ultima_fame_update: now,
    ultima_regen_update: now,
    archetipo: classe,
    elemento_a: null,
    elemento_b: null,
    assicurazioni: [],
    quest_attive: [],
    quest_completate: [],
    quest_progresso: {},
    npc_parlati: [],
    gilda_id: null,
    farming_attivo: null,
    lavoro_attivo: null,
    torneo_attivo: null,
    npc_uccisi:   0,
    morti:        0,
    tornei_vinti: 0,
    passi:        0,
    boss_livello: 0,
    creato_il: now,
  };
}

// Nota: expPerLivello e checkLevelUp sono in components/Condivisi/Formulario.ts