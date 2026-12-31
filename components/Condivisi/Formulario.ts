/**
 * Formulario.tsx
 * ─────────────────────────────────────────────────────────────
 * File centralizzato per tutte le formule e i calcoli di gioco.
 * Importa da qui in ogni altro file invece di ridefinire le logiche.
 * ─────────────────────────────────────────────────────────────
 */

import { ITEMS } from "@/lib/data/items";
import type { Item, EquipSlots } from "@/lib/data/items";
import { getBonusClasse } from "@/lib/data/classi";
import { getBonusGradi } from "@/lib/data/gilde";
import type { Personaggio } from "@/lib/personaggi";
import { bonusPozioni, leggiEffetto } from "@/lib/logic/pozioni";
import type { DimensionValue } from "react-native";

// ─────────────────────────────────────────────────────────────
// 1. ESPERIENZA E LIVELLO
// ─────────────────────────────────────────────────────────────

/**
 * Calcola la soglia di EXP necessaria per passare al livello successivo.
 * Formula: livello × 100 + 20 × (livello - 1)². Livelli 1-6: 100, 220, 380, 580, 820, 1100.
 * Usata in Home.tsx, HeaderRPG.tsx e ovunque si mostri la barra EXP.
 */
export function calcolaExpMax(livello: number): number {
  const l = Math.max(1, livello);
  return l * 100 + 20 * (l - 1) ** 2;
}

/**
 * Restituisce la percentuale di EXP attuale rispetto alla soglia del livello.
 * Clampata tra 0 e 100.
 * Usata in HeaderRPG.tsx (barra di progresso) e Home.tsx.
 */
export function calcolaExpPerc(exp: number, livello: number, expMaxOverride?: number): number {
  const soglia = expMaxOverride && expMaxOverride > 0 ? expMaxOverride : calcolaExpMax(livello);
  return Math.min(100, Math.max(0, (exp / soglia) * 100));
}

/**
 * Controlla se il personaggio ha raggiunto uno o più livelli successivi
 * e restituisce lo stato aggiornato (livello, exp, hp_max, mana_max, vigore_max).
 * Tratta da personaggi.ts → checkLevelUp.
 */
export function checkLevelUp(p: Personaggio): Partial<Personaggio> {
  const soglia = calcolaExpMax(p.livello);
  if (p.exp < soglia) return { exp: p.exp, livello: p.livello };

  // Sale di tutti i livelli coperti dall'exp, così la barra non resta mai oltre il 100%
  let nuovoLivello = p.livello;
  let expAvanzata  = p.exp;
  while (expAvanzata >= calcolaExpMax(nuovoLivello)) {
    expAvanzata -= calcolaExpMax(nuovoLivello);
    nuovoLivello++;
  }
  const saliti = nuovoLivello - p.livello;

  const nuovoHpMax     = (p.hp_max     ?? 0) + 10 * saliti;
  const nuovoManaMax   = (p.mana_max   ?? 0) + 5 * saliti;
  const nuovoVigoreMax = (p.vigore_max ?? 0) + 5 * saliti;

  // Bonus di equipaggiamento e grado di gilda — per ripristinare al massimo reale
  const bonusEquip = calcolaBonusEquip(p.equip), gradi = getBonusGradi(p);

  return {
    livello:    nuovoLivello,
    exp:        expAvanzata,
    hp_max:     nuovoHpMax,
    mana_max:   nuovoManaMax,
    vigore_max: nuovoVigoreMax,
    hp:         nuovoHpMax     + bonusEquip.hp     + gradi.hp_max,
    mana:       nuovoManaMax   + bonusEquip.mana   + gradi.mana_max,
    vigore:     nuovoVigoreMax + bonusEquip.vigore + gradi.vigore_max,
  };
}

// ─────────────────────────────────────────────────────────────
// 2. STATISTICHE E BONUS EQUIPAGGIAMENTO
// ─────────────────────────────────────────────────────────────

/**
 * Calcola il totale dei bonus alle statistiche derivanti dall'equipaggiamento.
 * Usata in StatsTab.tsx → calcolaBonus.
 */
export function calcolaBonusEquip(equip: EquipSlots): {
  for: number; int: number; vel: number; cos: number; luk: number;
  hp: number; mana: number; vigore: number;
} {
  const bonus = { for: 0, int: 0, vel: 0, cos: 0, luk: 0, hp: 0, mana: 0, vigore: 0 };
  Object.values(equip).forEach((itemId) => {
    if (!itemId) return;
    const item = ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    bonus.for    += item.bonus_for ?? 0;
    bonus.int    += item.bonus_int ?? 0;
    bonus.vel    += item.bonus_vel ?? 0;
    bonus.cos    += item.bonus_cos ?? 0;
    bonus.luk    += item.bonus_luk ?? 0;
    bonus.hp     += item.bonus_hp  ?? 0;
    bonus.mana   += item.bonus_man ?? 0;
    bonus.vigore += item.bonus_vig ?? 0;
  });
  return bonus;
}

/**
 * Restituisce le statistiche totali del personaggio (base + bonus equip + bonus classe + gradi di gilda).
 * Usata ovunque si mostri il valore effettivo delle stat.
 */
export function calcolaStatTotali(p: Personaggio) {
  const bonus  = calcolaBonusEquip(p.equip);
  const classe = getBonusClasse(p.archetipo);
  const pozioni = bonusPozioni(p), gradi = getBonusGradi(p);
  return {
    for: (p.for ?? 0) + bonus.for + classe.for + pozioni.for + gradi.for,
    int: (p.int ?? 0) + bonus.int + classe.int + gradi.int,
    vel: (p.vel ?? 0) + bonus.vel + classe.vel + gradi.vel,
    cos: (p.cos ?? 0) + bonus.cos + classe.cos + pozioni.cos + gradi.cos,
    luk: (p.luk ?? 0) + bonus.luk + classe.luk + gradi.luk,
    hp_max:     (p.hp_max     ?? 0) + bonus.hp + gradi.hp_max,
    mana_max:   (p.mana_max   ?? 0) + bonus.mana + gradi.mana_max,
    vigore_max: (p.vigore_max ?? 0) + bonus.vigore + gradi.vigore_max,
  };
}

/**
 * Tiene HP, mana e vigore tra 0 e il massimo reale (base + equipaggiamento).
 * Se gli oggetti equipaggiati non sono ancora caricati lascia tutto com'è, per non togliere punti veri.
 * Usata in lib/personaggi.ts in lettura e in scrittura.
 */
export function limitaVitali(p: Personaggio): Personaggio {
  const equipaggiati = Object.values(p.equip ?? {}).filter(Boolean);
  if (equipaggiati.length > 0 && ITEMS.length === 0) return p;
  const tot = calcolaStatTotali({ ...p, equip: p.equip ?? {} } as Personaggio);
  // Riporta un singolo valore nei limiti
  const limita = (valore: number, massimo: number) =>
    typeof valore === "number" && !isNaN(valore) && massimo > 0 ? Math.max(0, Math.min(valore, massimo)) : valore;
  const hp = limita(p.hp, tot.hp_max), mana = limita(p.mana, tot.mana_max), vigore = limita(p.vigore, tot.vigore_max);
  return hp === p.hp && mana === p.mana && vigore === p.vigore ? p : { ...p, hp, mana, vigore };
}

/**
 * Indica se un item da zaino è migliore di quello attualmente equipaggiato nello stesso slot.
 * Usata in Eroe.tsx → isMigliore.
 */
export function isItemMigliore(item: Item, equip: EquipSlots, slotKey: keyof EquipSlots): boolean {
  const equipId = equip[slotKey];
  if (!equipId) return true;
  const equipItem = ITEMS.find((i) => i.id === equipId);
  if (!equipItem) return true;
  const sommaBonus = (x: Item) =>
    (x.bonus_for ?? 0) + (x.bonus_int ?? 0) + (x.bonus_vel ?? 0) +
    (x.bonus_cos ?? 0) + (x.bonus_luk ?? 0);
  return sommaBonus(item) > sommaBonus(equipItem);
}

// ─────────────────────────────────────────────────────────────
// 3. BARRE VITALI (percentuali e DimensionValue)
// ─────────────────────────────────────────────────────────────

/**
 * Restituisce una percentuale come DimensionValue ("XX%") per le barre vitali.
 * Clampata tra 0% e 100%. Usata in StatsTab.tsx → perc.
 */
export function percBarValue(v: number, max: number): DimensionValue {
  if (max <= 0) return "0%";
  return `${Math.round(Math.max(0, Math.min(1, v / max)) * 100)}%` as `${number}%`;
}

/**
 * Restituisce la percentuale numerica (0–100) di HP, Vigore o Mana.
 * Usata in Home.tsx (hpPerc, vigPerc, manaPerc) e Battaglia.tsx.
 */
export function calcolaPercVitale(valore: number, massimo: number): number {
  if (massimo <= 0) return 0;
  return Math.max(0, Math.min(100, (valore / massimo) * 100));
}

/**
 * Restituisce il colore della barra HP in base alla percentuale residua.
 * > 50% → verde, > 25% → arancione, altrimenti rosso.
 * Usata in Battaglia.tsx → hpBarColor.
 */
export function coloreBarraHp(pct: number): string {
  if (pct > 0.5) return "#2ECC71";   // verde
  if (pct > 0.25) return "#E87D2E";  // arancione
  return "#D63A3A";                   // rosso
}

// ─────────────────────────────────────────────────────────────
// 4. FAME / SAZIETÀ
// ─────────────────────────────────────────────────────────────

/**
 * Durata massima della sazietà in secondi (72 ore = 259200).
 * Usata in StatsTab.tsx e Store.tsx.
 */
export const FAME_MAX_SECONDI = 259200;

/**
 * Restituisce le ore di sazietà rimanenti a partire dal contatore in secondi.
 * Usata in StatsTab.tsx → fameOre.
 */
export function calcolaFameOre(contatoreSecondi: number): number {
  return Math.max(0, Math.round(contatoreSecondi / 3600));
}

/**
 * Restituisce la percentuale di sazietà residua (0–1).
 * Usata in StatsTab.tsx → famePct.
 */
export function calcolaFamePerc(contatoreSecondi: number): number {
  return Math.min(contatoreSecondi / FAME_MAX_SECONDI, 1);
}

// ─────────────────────────────────────────────────────────────
// 5. COMBATTIMENTO — DADO A 20 FACCE
// ─────────────────────────────────────────────────────────────

/**
 * Scarto tra i due dadi da cui un colpo riuscito diventa pieno (critico).
 */
export const SCARTO_CRITICO = 10;

/**
 * Lancia un dado a 20 facce.
 * Usata in Battaglia.tsx → lancia().
 */
export function lanciaD20(): number {
  return Math.floor(Math.random() * 20) + 1;
}

/**
 * Confronta il dado di chi attacca con quello di chi si difende: vince il più alto, il pareggio va al difensore.
 * Restituisce i punti usati dalle formule del danno: 2 a 1 se l'attacco riesce,
 * 3 a 0 se supera il difensore di 10 o più, 0 a 3 se fallisce.
 * Usata in Battaglia.tsx → attacca() e difendi().
 */
export function confrontaD20(atk: number, def: number): { winsAtk: number; winsDef: number } {
  if (atk <= def) return { winsAtk: 0, winsDef: 3 };
  return atk - def >= SCARTO_CRITICO ? { winsAtk: 3, winsDef: 0 } : { winsAtk: 2, winsDef: 1 };
}

/**
 * Venti del giocatore: il nemico muore subito e il duello è vinto, in attacco e in difesa.
 * Usata in Battaglia.tsx → lancia().
 */
export function ventiVincente(dado: number): boolean {
  return dado === 20;
}

// ─────────────────────────────────────────────────────────────
// 6. COMBATTIMENTO — DANNO
// ─────────────────────────────────────────────────────────────

/**
 * Calcola il danno base di un attacco fisico o magico.
 * Formula: max(0, (statAtk × puntiAtk) - (statDef × puntiDef))
 * Usata in Battaglia.tsx all'interno di attacca().
 */
export function calcolaDannoBase(
  statAtk: number,
  winsAtk: number,
  statDef: number,
  winsDef: number
): number {
  return Math.max(0, statAtk * winsAtk - statDef * winsDef);
}

/**
 * Applica il moltiplicatore critico al danno se il dado dell'attaccante supera l'altro di 10 o più
 * e c'è vigore residuo. Moltiplicatore: ×1.25.
 * Usata in Battaglia.tsx all'interno di attacca().
 */
export function calcolaDannoCritico(dannoBase: number): number {
  return Math.floor(dannoBase * 1.25);
}

/**
 * Indica se un attacco è critico: scarto di 10 o più tra i dadi e vigore > 0.
 * Usata in Battaglia.tsx all'interno di attacca().
 */
export function isCritico(winsAtk: number, vigore: number): boolean {
  return winsAtk === 3 && vigore > 0;
}

/**
 * Calcola la perdita di vigore in caso di attacco parzialmente riuscito.
 * Formula: danno × (3 - punti dell'attaccante).
 * Usata in Battaglia.tsx all'interno di attacca() e difendi().
 */
export function calcolaVigoreLoss(danno: number, winsAtk: number): number {
  return danno * (3 - winsAtk);
}

// ─────────────────────────────────────────────────────────────
// 7. COMBATTIMENTO — LOOT
// ─────────────────────────────────────────────────────────────

export type LootVittoria = {
  exp:      number;
  argento:  number;
  oro:      number;
  diamanti: number;
  item_id:  string | null;
};

// EXP base per vittoria — scala con il livello del giocatore (+8% per livello sopra il 1)
const EXP_BASE_VITTORIA = 50;

/**
 * Elenca gli oggetti che il giocatore può trovare: livello_min <= livello giocatore + 10.
 * Esclude consumabili e oggetti da zaino (non equipaggiabili), e i vestiti iniziali.
 * Usata in generaLoot e nei drop camminando (lib/data/drop.ts).
 */
export function itemTrovabili(livelloGiocatore: number): Item[] {
  return ITEMS.filter(
    (i) =>
      !i.iniziale &&
      i.livello_min <= livelloGiocatore + 10 &&
      i.slot_equip !== "SLOT_CONSUMABILE" &&
      i.slot_equip !== "SLOT_MAGIA" &&
      i.slot_equip !== "SLOT_ZAINO"
  );
}

/**
 * Genera il loot di vittoria proporzionale al livello del giocatore.
 * - EXP e valute scalano con il livello (+8% per livello sopra il 1).
 * - Gli item droppabili sono casuali, limitati a livello_min <= livelloGiocatore + 10.
 * Usata in Battaglia.tsx → generaLoot.
 */
export function generaLoot(
  crLuk: number,
  pLuk: number,
  livelloGiocatore: number
): LootVittoria {
  const forte = crLuk > pLuk;
  const r     = Math.random();

  // Moltiplicatore livello: +8% EXP e valute per ogni livello sopra il 1
  const molt = 1 + (Math.max(1, livelloGiocatore) - 1) * 0.08;
  const expFinale = Math.floor(EXP_BASE_VITTORIA * molt);

  const base: LootVittoria = { exp: expFinale, argento: 0, oro: 0, diamanti: 0, item_id: null };

  // Bonus argento scalato per livello (+2 argento per livello sopra il 1)
  const argentoExtra = Math.floor((Math.max(1, livelloGiocatore) - 1) * 2);

  const itemEligibili = itemTrovabili(livelloGiocatore);

  // Item casuale dal pool eligibile per il livello
  const itemId = itemEligibili.length > 0
    ? itemEligibili[Math.floor(Math.random() * itemEligibili.length)].id
    : null;

  if (forte) {
    // Creatura più fortunata: ricompense sbilanciate verso item rari
    base.argento = Math.floor(Math.random() * 20) + 10 + argentoExtra;
    if      (r < 0.15) base.diamanti = Math.floor(Math.random() * 2) + 1;
    else if (r < 0.45) base.oro      = Math.floor(Math.random() * 4) + 2;
    else if (r < 0.80) base.item_id  = itemId;
  } else {
    // Giocatore più fortunato: più argento e maggiore probabilità di item
    base.argento = Math.floor(Math.random() * 30) + 5 + argentoExtra;
    if      (r < 0.05) base.diamanti = 1;
    else if (r < 0.25) base.oro      = Math.floor(Math.random() * 2) + 1;
    else if (r < 0.65) base.item_id  = itemId;
  }
  return base;
}

/**
 * Calcola l'EXP parziale ottenuta in caso di sconfitta,
 * proporzionale al danno inflitto rispetto agli HP massimi della creatura
 * e scalata sul livello del giocatore (stessa base di generaLoot).
 * Usata in Battaglia.tsx → difendi() quando hp <= 0.
 */
export function calcolaExpParziale(
  dannoInflitto: number,
  hpMaxCreatura: number,
  livelloGiocatore: number
): number {
  const molt = 1 + (Math.max(1, livelloGiocatore) - 1) * 0.08;
  return Math.floor((dannoInflitto / hpMaxCreatura) * EXP_BASE_VITTORIA * molt * 0.3);
}

// ─────────────────────────────────────────────────────────────
// 8. FUGA
// ─────────────────────────────────────────────────────────────

/**
 * Determina se il tentativo di fuga riesce.
 * Riesce se la LUK del giocatore è maggiore o uguale a quella della creatura.
 * Usata in Battaglia.tsx → fuggi() e Home.tsx → onFuggi().
 */
export function fugaRiuscita(lukGiocatore: number, lukCreatura: number): boolean {
  return lukGiocatore >= lukCreatura;
}

/**
 * Danno subito in caso di fuga fallita.
 * Fisso a 5 HP.
 * Usata in Battaglia.tsx → fuggi().
 */
export const DANNO_FUGA_FALLITA = 5;

// ─────────────────────────────────────────────────────────────
// 9. INVENTARIO
// ─────────────────────────────────────────────────────────────

/**
 * Aggiunge un item all'inventario del personaggio (incrementa la quantità se già presente).
 * Restituisce il nuovo array inventario senza mutare quello originale.
 * Usata in Battaglia.tsx, Home.tsx, Eroe.tsx, Store.tsx.
 */
export function aggiungiItem(
  inventario: Personaggio["inventario"],
  itemId: string
): Personaggio["inventario"] {
  const inv = [...inventario];
  const idx = inv.findIndex((s) => s.id_item === itemId);
  if (idx >= 0) {
    inv[idx] = { ...inv[idx], quantita: inv[idx].quantita + 1 };
  } else {
    inv.push({ id_item: itemId, quantita: 1, assicurato: false });
  }
  return inv;
}

/**
 * Rimuove (o decrementa) un item dall'inventario.
 * Restituisce il nuovo array inventario senza mutare quello originale.
 * Usata in Battaglia.tsx → usaPozione, Eroe.tsx → equipItem/vendiItem.
 */
export function rimuoviItem(
  inventario: Personaggio["inventario"],
  idx: number
): Personaggio["inventario"] {
  const inv = [...inventario];
  const slot = inv[idx];
  if (!slot) return inv;
  if (slot.quantita <= 1) inv.splice(idx, 1);
  else inv[idx] = { ...slot, quantita: slot.quantita - 1 };
  return inv;
}

/**
 * Conta quante unità di un determinato item sono presenti nell'inventario.
 * Usata in Battaglia.tsx → contaPozioni.
 */
export function contaItem(
  inventario: Personaggio["inventario"],
  itemId: string
): number {
  const slot = inventario.find((s) => s.id_item === itemId);
  return slot?.quantita ?? 0;
}

/**
 * Usa un consumabile dell'inventario: calcola cosa cambia nel personaggio e il testo da mostrare.
 * Se adesso non serve a niente "modifiche" è null e l'oggetto non si consuma.
 * Usata in Eroe.tsx → usaItem e Battaglia.tsx → bevi.
 */
export function usaConsumabile(p: Personaggio, item: Item, inBattaglia = false): { modifiche: Partial<Personaggio> | null; testo: string } {
  const idx = p.inventario.findIndex((s) => s.id_item === item.id && s.quantita > 0);
  if (idx < 0) return { modifiche: null, testo: `${item.nome}: non ne hai più.` };
  const e = leggiEffetto(item.descrizione), stat = calcolaStatTotali(p), ora = Date.now();
  const modifiche: Partial<Personaggio> = {}, fatto: string[] = [], pieni: string[] = [];

  // Ripristina HP, mana e vigore senza superare il massimo
  for (const [campo, punti, massimo, nome] of [
    ["hp", e.tutto ? Infinity : e.hp, stat.hp_max, "HP"], ["mana", e.tutto ? Infinity : e.mana, stat.mana_max, "MP"], ["vigore", e.vigore, stat.vigore_max, "Vigore"],
  ] as const) {
    if (!punti) continue;
    const prima = p[campo] ?? 0, dopo = Math.min(prima + punti, massimo);
    if (dopo > prima) { modifiche[campo] = dopo; fatto.push(`+${dopo - prima} ${nome}`); } else pieni.push(nome);
  }

  // Effetti che durano: la stessa pozione bevuta due volte riparte da capo, non si somma
  const boni = (p.effetti?.boni ?? []).filter((b) => b.fino > ora);
  if (e.for || e.cos) {
    modifiche.effetti = { ...p.effetti, boni: [...boni.filter((b) => b.oggetto !== item.id), { oggetto: item.id, for: e.for, cos: e.cos, fino: ora + e.minuti * 60000 }] };
    fatto.push(`${[e.for && `+${e.for} FOR`, e.cos && `+${e.cos} COS`].filter(Boolean).join(" ")} per ${e.minuti} minuti`);
  } else if (e.exp) {
    modifiche.effetti = { ...p.effetti, boni, exp: (p.effetti?.exp ?? 0) + e.exp };
    fatto.push(`+${e.exp} EXP al prossimo scontro vinto`);
  } else if (e.invisibile) {
    if (inBattaglia) return { modifiche: null, testo: "Funziona solo fuori dal combattimento." };
    modifiche.effetti = { ...p.effetti, boni, invisibile_fino: ora + e.invisibile * 1000 };
    fatto.push(`Invisibile per ${e.invisibile} secondi`);
  }

  if (fatto.length === 0) return { modifiche: null, testo: pieni.length ? `${pieni.join(" e ")} già al massimo.` : "Adesso non ti serve." };
  return { modifiche: { ...modifiche, inventario: rimuoviItem(p.inventario, idx) }, testo: fatto.join(", ") };
}

// ─────────────────────────────────────────────────────────────
// 10. NEGOZIO / PREZZO
// ─────────────────────────────────────────────────────────────

/**
 * Calcola il prezzo scontato di un item (sconto percentuale intero).
 * Usata in Home.tsx → onMercante (sconto 30%).
 */
export function calcolaPrezzoScontato(prezzoBase: number, scontoPct: number): number {
  return Math.floor(prezzoBase * (1 - scontoPct / 100));
}

// ─────────────────────────────────────────────────────────────
// 11. RADAR CHART — LIMITE MASSIMO STATISTICHE
// ─────────────────────────────────────────────────────────────

/**
 * Calcola il limite massimo di una statistica nel RadarChart
 * in base al livello del personaggio.
 * Formula: 10 + livello × 2.
 * Usata in StatsTab.tsx → RadarChart.
 */
export function calcolaLimiteMassimoStat(livello: number): number {
  return 10 + livello * 2;
}

// ─────────────────────────────────────────────────────────────
// 12. FORMATTAZIONE BONUS ITEM (UI)
// ─────────────────────────────────────────────────────────────

/**
 * Formatta i bonus di un item in una stringa leggibile (es. "+2 FOR  +1 INT").
 * Se non ci sono bonus, restituisce l'effetto dell'item o "—".
 * Usata in Eroe.tsx, Store.tsx, InventoryTab.tsx.
 */
export function formatBonus(item: Item): string {
  const parts: string[] = [];
  if (item.bonus_for) parts.push(`+${item.bonus_for} FOR`);
  if (item.bonus_int) parts.push(`+${item.bonus_int} INT`);
  if (item.bonus_vel) parts.push(`+${item.bonus_vel} VEL`);
  if (item.bonus_cos) parts.push(`+${item.bonus_cos} COS`);
  if (item.bonus_luk) parts.push(`+${item.bonus_luk} LUK`);
  if (item.bonus_hp)  parts.push(`+${item.bonus_hp} HP`);
  if (item.bonus_man) parts.push(`+${item.bonus_man} MP`);
  if (item.bonus_vig) parts.push(`+${item.bonus_vig} VIG`);
  if (item.cura_hp)         parts.push(`+${item.cura_hp} cura`);
  if (item.recupero_mana)   parts.push(`+${item.recupero_mana} MP`);
  if (item.recupero_vigore) parts.push(`+${item.recupero_vigore} VIG`);
  return parts.join("  ") || item.effetto || "—";
}

// ─────────────────────────────────────────────────────────────
// 13. COSTO MANA ABILITÀ
// ─────────────────────────────────────────────────────────────

/**
 * Costo fisso in mana per usare un'abilità razziale in battaglia.
 * Usata in Battaglia.tsx → COSTO_MANA.
 */
export const COSTO_MANA_ABILITA = 20;

// ─────────────────────────────────────────────────────────────
// 14. SERVIZI NPC (cura, riposo, cibo)
// ─────────────────────────────────────────────────────────────

/**
 * Costo in argento per la cura HP al 100% dall'NPC medico.
 * Usata in Home.tsx → guarisci() e Store.tsx.
 */
export const COSTO_CURA_NPC = 50;

/**
 * Costo in argento per riposare e ripristinare il vigore al 100%.
 * Usata in Store.tsx → riposa().
 */
export const COSTO_RIPOSO_NPC = 10;

/**
 * Percentuale di HP ripristinata mangiando (10% dell'HP massimo).
 * Usata in Store.tsx → mangia().
 */
export const PERC_CURA_CIBO = 0.10;

/**
 * Calcola gli HP guadagnati mangiando in base all'HP massimo del personaggio.
 * Usata in Store.tsx → mangia().
 */
export function calcolaCuraConCibo(hpMax: number): number {
  return Math.floor(hpMax * PERC_CURA_CIBO);
}

// ─────────────────────────────────────────────────────────────
// FORMATTAZIONE NUMERI — fonte unica
// ─────────────────────────────────────────────────────────────

/**
 * Formato abbreviato per schermate: 100,9K · 10,720M · 1,4m
 * Usare nelle barre, header, card — dove lo spazio è limitato.
 */
export function formatNum(n: number | null | undefined): string {
  if (n == null || isNaN(n)) return "0";
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1).replace(".", ",") + "m";
  if (n >= 1_000_000)     return (n / 1_000_000).toFixed(3).replace(".", ",") + "M";
  if (n >= 1_000)         return (n / 1_000).toFixed(1).replace(".", ",") + "K";
  return String(Math.round(n));
}

/**
 * Formato intero con punti per i popup: 1.500.000
 * Usare solo nei popup / modal dove c'è spazio.
 */
export function formatFull(n: number | null | undefined): string {
  if (n == null || isNaN(n)) return "0";
  return Math.round(n).toLocaleString("it-IT");
}