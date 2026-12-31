// ─────────────────────────────────────────────────────────────
// CRAFTING — ricette della fucina, banchi di lavoro, livello dell'artigiano e potenziamento degli oggetti
// ─────────────────────────────────────────────────────────────

import { leggiRaccolta } from "../supabase";
import type { Personaggio } from "../personaggi";
import { MATERIALI } from "./drop";
import { MATERIALI_FARMING } from "./farming";
import { ITEMS, SLOT_MAP, getItemById, type EquipSlots, type Item, type ItemInventario, type RaritaKey } from "./items";
import { tipoArma } from "./tipiArma";

// ─────────────────────────────────────────────────────────────
// TIPI
// ─────────────────────────────────────────────────────────────

export type Materiale = {
  item_id:  string;
  quantita: number;
};

export type Banco = "fucina" | "alchimia" | "raffinazione";
export type CategoriaRicetta = "Arma" | "Armatura" | "Gioiello" | "Consumabile" | "Materiale";

export type Recipe = {
  id:                  string;
  item_risultato:      string;    // doc.id dell'item ottenuto (corrisponde a Items collection)
  nome_risultato:      string;    // nome display (denormalizzato per velocità)
  emoji_risultato:     string;
  quantita_risultato:  number;
  categoria:           CategoriaRicetta;
  banco:               Banco;
  livello_min:         number;    // livello del personaggio
  livello_artigiano:   number;    // livello dell'artigiano
  costo_forge_argento: number;    // costo in Ag per la forgiatura (oltre ai materiali)
  materiali:           Materiale[];
  descrizione:         string;
};

// Oggetto posseduto che si può potenziare: "idx" è il posto nello zaino, "slot" quello indossato
export type Potenziabile = {
  da:        Item;
  a:         Item;
  materiali: Materiale[];
  costo:     number;
  idx?:      number;
  slot?:     keyof EquipSlots;
};

// ─────────────────────────────────────────────────────────────
// ARRAY GLOBALE
// ─────────────────────────────────────────────────────────────

export let RECIPES: Recipe[] = [];
let _recipesCaricate = false;

// Banco a cui si prepara una categoria, quando la ricetta non lo indica
function bancoDi(categoria: CategoriaRicetta): Banco {
  return categoria === "Consumabile" ? "alchimia" : categoria === "Materiale" ? "raffinazione" : "fucina";
}

// Carica i dati da Supabase una sola volta e li tiene in memoria
export const fetchRecipesFromSupabase = async (): Promise<Recipe[]> => {
  if (_recipesCaricate) return RECIPES;
  try {
    const righe = await leggiRaccolta("CraftingRecipes");
    const fetched: Recipe[] = [];

    righe.forEach((doc) => {
      const d = doc.dati;
      const categoria: CategoriaRicetta = d.categoria ?? "Materiale";

      const materiali: Materiale[] = Array.isArray(d.materiali)
        ? d.materiali.map((m: any) => ({ item_id: m.item_id, quantita: Number(m.quantita ?? 1) }))
        : [];

      fetched.push({
        id:                  doc.id,
        item_risultato:      d.item_risultato      ?? doc.id,
        nome_risultato:      d.nome_risultato      ?? doc.id,
        emoji_risultato:     d.emoji_risultato     ?? "🔧",
        quantita_risultato:  Number(d.quantita_risultato ?? 1),
        categoria,
        banco:               d.banco               ?? bancoDi(categoria),
        livello_min:         Number(d.livello_min  ?? 1),
        livello_artigiano:   Number(d.livello_artigiano ?? 1),
        costo_forge_argento: Number(d.costo_forge_argento ?? 0),
        materiali,
        descrizione:         d.descrizione         ?? "",
      });
    });

    RECIPES = fetched.sort((a, b) => a.livello_artigiano - b.livello_artigiano || a.livello_min - b.livello_min || a.costo_forge_argento - b.costo_forge_argento);
    _recipesCaricate = RECIPES.length > 0;
    console.log(`🔥 Ricette caricate: ${RECIPES.length}`);
    return RECIPES;
  } catch (error) {
    console.error("Errore fetch CraftingRecipes:", error);
    return RECIPES;
  }
};

// ─────────────────────────────────────────────────────────────
// ZAINO
// ─────────────────────────────────────────────────────────────

// Conta quanti pezzi di un oggetto ci sono nello zaino
export function quantiNe(inventario: ItemInventario[], id: string): number {
  return inventario.reduce((somma, x) => somma + (x.id_item === id ? x.quantita : 0), 0);
}

// Toglie dallo zaino una quantità di un oggetto, anche se è diviso in più posti
function togli(inventario: ItemInventario[], id: string, quantita: number): ItemInventario[] {
  let resto = quantita;
  return inventario.flatMap((x) => {
    if (x.id_item !== id || resto <= 0) return [x];
    const presi = Math.min(resto, x.quantita);
    resto -= presi;
    return x.quantita > presi ? [{ ...x, quantita: x.quantita - presi }] : [];
  });
}

// Mette nello zaino una quantità di un oggetto, insieme agli altri uguali se ci sono
function metti(inventario: ItemInventario[], id: string, quantita: number, assicurato = false): ItemInventario[] {
  const i = inventario.findIndex((x) => x.id_item === id && x.assicurato === assicurato);
  return i < 0
    ? [...inventario, { id_item: id, quantita, assicurato }]
    : inventario.map((x, n) => (n === i ? { ...x, quantita: x.quantita + quantita } : x));
}

// ─────────────────────────────────────────────────────────────
// RICETTE
// ─────────────────────────────────────────────────────────────

// Cerca una ricetta dal suo id
export function getRecipeById(id: string): Recipe | undefined {
  return RECIPES.find(r => r.id === id);
}

/**
 * Controlla se il personaggio ha abbastanza materiali in inventario
 * per craftare una ricetta.
 * Ritorna lista di { item_id, richiesti, disponibili } per ogni materiale.
 */
export function checkMateriali(
  inventario: ItemInventario[],
  recipe: Pick<Recipe, "materiali">,
  volte = 1
): { item_id: string; richiesti: number; disponibili: number; ok: boolean }[] {
  return recipe.materiali.map(m => {
    const disponibili = quantiNe(inventario, m.item_id), richiesti = m.quantita * volte;
    return { item_id: m.item_id, richiesti, disponibili, ok: disponibili >= richiesti };
  });
}

/**
 * Può craftare = tutti i materiali disponibili E argento sufficiente.
 */
export function puoCraftare(
  inventario: ItemInventario[],
  recipe: Recipe,
  argento: number,
  volte = 1
): boolean {
  if (argento < recipe.costo_forge_argento * volte) return false;
  return checkMateriali(inventario, recipe, volte).every(m => m.ok);
}

// Quante volte di seguito si può preparare una ricetta con ciò che si ha, al massimo 99
export function volteMassime(inventario: ItemInventario[], recipe: Recipe, argento: number): number {
  const perMateriale = recipe.materiali.map((m) => Math.floor(quantiNe(inventario, m.item_id) / m.quantita));
  const perArgento = recipe.costo_forge_argento > 0 ? Math.floor(argento / recipe.costo_forge_argento) : 99;
  return Math.max(0, Math.min(99, perArgento, ...perMateriale));
}

// Dice se il livello del personaggio e quello dell'artigiano bastano per la ricetta
export function ricettaSbloccata(p: Personaggio, recipe: Recipe): boolean {
  return p.livello >= recipe.livello_min && livelloArtigiano(p.esperienza_artigiano).livello >= recipe.livello_artigiano;
}

// Prepara una ricetta: restituisce i campi del personaggio da salvare, null se manca qualcosa
export function prepara(p: Personaggio, recipe: Recipe, volte = 1): Partial<Personaggio> | null {
  const inventario = p.inventario ?? [];
  if (volte < 1 || !ricettaSbloccata(p, recipe) || !puoCraftare(inventario, recipe, p.argento, volte)) return null;
  const senza = recipe.materiali.reduce((zaino, m) => togli(zaino, m.item_id, m.quantita * volte), inventario);
  return {
    inventario: metti(senza, recipe.item_risultato, recipe.quantita_risultato * volte),
    argento: p.argento - recipe.costo_forge_argento * volte,
    esperienza_artigiano: (p.esperienza_artigiano ?? 0) + esperienzaRicetta(recipe) * volte,
  };
}

// ─────────────────────────────────────────────────────────────
// ARTIGIANO
// ─────────────────────────────────────────────────────────────

export const LIVELLO_ARTIGIANO_MAX = 10;

// Esperienza totale che serve per arrivare a un livello: 10, 30, 60, 100, 150...
function esperienzaPer(livello: number): number {
  return 5 * livello * (livello - 1);
}

// Livello dell'artigiano e punti fatti verso il prossimo
export function livelloArtigiano(esperienza = 0): { livello: number; fatti: number; servono: number } {
  let livello = 1;
  while (livello < LIVELLO_ARTIGIANO_MAX && esperienza >= esperienzaPer(livello + 1)) livello++;
  const servono = esperienzaPer(livello + 1) - esperienzaPer(livello);
  return { livello, fatti: Math.min(servono, esperienza - esperienzaPer(livello)), servono };
}

// Esperienza che dà una ricetta: più è difficile, più insegna
export function esperienzaRicetta(recipe: Recipe): number {
  return recipe.livello_artigiano;
}

// Esperienza che dà un potenziamento, secondo la rarità di ciò che si ottiene
export function esperienzaPotenzia(q: Potenziabile): number {
  return gradoRarita(q.a.rarita) + 1;
}

// ─────────────────────────────────────────────────────────────
// POTENZIA — un oggetto diventa quello superiore dello stesso tipo
// ─────────────────────────────────────────────────────────────

const SCALA_RARITA: RaritaKey[] = ["Rovinato", "Comune", "Insolito", "Raro", "Eletto", "Nobile", "Epico", "Leggendario", "Etereo", "Ancestrale"];
const PARTE_DEL_PREZZO = 0.2; // argento chiesto: un quinto della differenza di prezzo in bottega, più di quanto si guadagna rivendendo

// Posizione di una rarità nella scala, da 0
function gradoRarita(r: RaritaKey): number {
  return Math.max(0, SCALA_RARITA.indexOf(r));
}

// Prezzo in argento della bottega
function prezzoBottega(item: Item): number {
  return item.prezzo_argento > 0 ? item.prezzo_argento : item.prezzo_oro * 10;
}

// Somma dei bonus di un oggetto; vita, mana e vigore pesano un decimo
function forzaOggetto(i: Item): number {
  return i.bonus_for + i.bonus_int + i.bonus_vel + i.bonus_cos + i.bonus_luk + (i.bonus_hp + i.bonus_man + i.bonus_vig) / 10;
}

// Trova l'oggetto superiore dello stesso tipo: il più vicino di prezzo con bonus migliori; null se è già il migliore
export function versioneSuperiore(item: Item): Item | null {
  if (item.iniziale || !SLOT_MAP[item.slot_equip]) return null;
  const adatti = ITEMS.filter((i) =>
    !i.iniziale && i.categoria === item.categoria && i.livello_min >= item.livello_min &&
    prezzoBottega(i) > prezzoBottega(item) && forzaOggetto(i) > forzaOggetto(item) &&
    (item.categoria !== "ARMA" || tipoArma(i.nome) === tipoArma(item.nome)));
  return adatti.sort((a, b) => prezzoBottega(a) - prezzoBottega(b))[0] ?? null;
}

// Materiali per arrivare a un oggetto: dipendono da cosa è fatto (metallo, gemme o magia) e dalla sua rarità
export function materialiPotenzia(a: Item): Materiale[] {
  const genere = a.categoria === "ANELLO" || a.categoria === "COLLANA" ? 1 : a.categoria === "ARMA" && tipoArma(a.nome) === "magia" ? 2 : 0;
  const m = (...coppie: [string, number][]): Materiale[] => coppie.map(([item_id, quantita]) => ({ item_id, quantita }));
  const grado = gradoRarita(a.rarita), n = a.livello_min < 10 ? 1 : a.livello_min < 20 ? 2 : 3;
  if (grado === 0) return [
    a.livello_min < 10 ? m(["Itm_0127", 3]) : m(["Itm_0132", n]), // ferro, poi acciaio
    m(["Itm_0135", n]),                                           // gemma grezza
    m(["Itm_0137", n]),                                           // essenza di fuoco
  ][genere];
  if (grado === 1) return [m(["Itm_0132", 3], ["Itm_0158", 1]), m(["Itm_0135", 3], ["Itm_0160", 1]), m(["Itm_0137", 2], ["Itm_0148", 1])][genere];
  if (grado === 2) return [m(["Itm_0158", 2], ["osso_antico", 1]), m(["Itm_0160", 2], ["cristallo_viola", 1]), m(["Itm_0148", 2], ["cristallo_viola", 1])][genere];
  if (grado === 3) return [m(["Itm_0158", 3], ["gemma_oscura", 1]), m(["Itm_0160", 3], ["gemma_oscura", 1]), m(["Itm_0148", 3], ["gemma_oscura", 1])][genere];
  return m(["Itm_0180", grado - 3], ["Itm_0175", grado - 3], ["gemma_oscura", grado - 2]); // ferro celeste, essenza di vuoto
}

// Prepara la proposta di potenziamento di un oggetto; null se non ha una versione superiore
function proposta(id: string | null | undefined, posto: Pick<Potenziabile, "idx" | "slot">): Potenziabile | null {
  const da = id ? getItemById(id) : undefined, a = da && versioneSuperiore(da);
  if (!da || !a) return null;
  return { da, a, materiali: materialiPotenzia(a), costo: Math.ceil((prezzoBottega(a) - prezzoBottega(da)) * PARTE_DEL_PREZZO), ...posto };
}

// Elenco di ciò che si può potenziare: prima quello che si indossa, poi lo zaino
export function potenziabili(p: Personaggio): Potenziabile[] {
  const addosso = (Object.keys(p.equip ?? {}) as (keyof EquipSlots)[]).map((slot) => proposta(p.equip[slot], { slot }));
  const zaino = (p.inventario ?? []).map((x, idx) => proposta(x.id_item, { idx }));
  return [...addosso, ...zaino].filter((q): q is Potenziabile => q !== null);
}

// Dice se livello, materiali e argento bastano per potenziare
export function puoPotenziare(p: Personaggio, q: Potenziabile): boolean {
  return p.livello >= q.a.livello_min && p.argento >= q.costo && checkMateriali(p.inventario ?? [], q).every((m) => m.ok);
}

// Potenzia un oggetto: restituisce i campi del personaggio da salvare, null se manca qualcosa o l'oggetto non c'è più.
// Se era indossato, quello nuovo resta indossato; se era assicurato, lo resta
export function potenzia(p: Personaggio, q: Potenziabile): Partial<Personaggio> | null {
  if (!puoPotenziare(p, q)) return null;
  const comune = { argento: p.argento - q.costo, esperienza_artigiano: (p.esperienza_artigiano ?? 0) + esperienzaPotenzia(q) };
  const paga = (zaino: ItemInventario[]) => q.materiali.reduce((z, m) => togli(z, m.item_id, m.quantita), zaino);
  if (q.slot) {
    if (p.equip[q.slot] !== q.da.id) return null;
    return { ...comune, equip: { ...p.equip, [q.slot]: q.a.id }, inventario: paga(p.inventario ?? []) };
  }
  const posto = p.inventario?.[q.idx ?? -1];
  if (posto?.id_item !== q.da.id) return null;
  const senza = p.inventario.flatMap((x, i) => (i !== q.idx ? [x] : x.quantita > 1 ? [{ ...x, quantita: x.quantita - 1 }] : []));
  return { ...comune, inventario: metti(paga(senza), q.a.id, 1, posto.assicurato) };
}

// ─────────────────────────────────────────────────────────────
// DOVE SI TROVA
// ─────────────────────────────────────────────────────────────

const NOMI_BANCO: Record<Banco, string> = { fucina: "Fucina", alchimia: "Alchimia", raffinazione: "Raffinazione" };

// Spiega come procurarsi un materiale: raccolta, cammino, banco o bottega
export function doveSiTrova(id: string): string {
  const modi: string[] = [];
  const raccolta = MATERIALI_FARMING.find((m) => m.item_id === id);
  if (raccolta) modi.push(`Si raccoglie fuori città. Luogo: ${raccolta.tipo_luogo.toLowerCase()}. Dal livello ${raccolta.livello_min}.`);
  if (MATERIALI.includes(id)) modi.push(`Si trova camminando nel mondo, dal livello ${getItemById(id)?.livello_min ?? 1}.`);
  const ricetta = RECIPES.find((r) => r.item_risultato === id);
  if (ricetta) modi.push(`Si prepara al banco ${NOMI_BANCO[ricetta.banco]}.`);
  modi.push("A volte è in vendita nello Store.");
  return modi.join("\n");
}
