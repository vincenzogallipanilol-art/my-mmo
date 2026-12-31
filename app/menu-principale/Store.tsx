import { prezzoScontato } from "@/lib/data/gilde";
import React, { useState, useMemo, useEffect } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Modal, TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { ARGENTO_PER_ORO } from "@/lib/personaggi";
import { ITEMS, RARITA_COLOR, SLOT_MAP, getIconaItem, fetchItemsFromSupabase } from "@/lib/data/items";
import type { Item } from "@/lib/data/items";
import { getNpcByLuogo, fetchNpcsFromSupabase } from "@/lib/data/Npc";
import type { NpcRecord } from "@/lib/data/Npc";
import {
  aggiungiItem,
  formatBonus,
  COSTO_RIPOSO_NPC,
  calcolaCuraConCibo,
  calcolaStatTotali,
  formatNum,
  formatFull,
} from "@/components/Condivisi/Formulario";
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";
import { DueColonne, FinestraScorrevole, Griglia } from "@/components/UI/Adattivi";

// Normalizza le dimensioni in base alla larghezza dello schermo

// Palette dark fantasy — da theme.ts, fonte unica
const { BG, GOLD, GOLD_LT, BORDER, BORDER2, TEXT, DIM, DIM2,
        PANEL, ROSSO, VERDE_LT: VERDE } = P;

type TabPrincipale = "Generale" | "NPC" | "Premium";
const TABS: TabPrincipale[] = ["Generale", "NPC", "Premium"];

// Categorie disponibili negli item
const CATEGORIE_ITEM = [
  "COLLEZIONABILE", "CONSUMABILE", "UTILITA", "ARMA", "CORAZZA",
  "ANELLO", "COLLANA", "GUANTI", "STIVALI", "ELMO", "GAMBALI", "SCUDO",
] as const;
type CategoriaItem = typeof CATEGORIE_ITEM[number];

// Rarità filtrabili
const RARITA_KEYS = [
  "Tutti", "Comune", "Insolito", "Raro", "Eletto", "Nobile",
  "Epico", "Leggendario", "Etereo", "Ancestrale",
] as const;
type RaritaFilter = typeof RARITA_KEYS[number];

// Ordine numerico rarità per sorting
const RARITA_ORDER: Record<string, number> = {
  Rovinato: 0, Comune: 1, Insolito: 2, Raro: 3, Eletto: 4,
  Nobile: 5, Epico: 6, Leggendario: 7, Etereo: 8, Ancestrale: 9,
};


// Chiavi stat confrontabili nel modal dettaglio
const STAT_KEYS: Array<{ key: keyof Item; label: string }> = [
  { key: "bonus_for", label: "FOR" }, { key: "bonus_int", label: "INT" },
  { key: "bonus_vel", label: "VEL" }, { key: "bonus_cos", label: "COS" },
  { key: "bonus_luk", label: "LUK" }, { key: "bonus_hp",  label: "HP"  },
  { key: "bonus_man", label: "MP"  }, { key: "cura_hp",   label: "CURA" },
];

// Sezione "Per iniziare": oggetti indossabili dal livello 1, comprabili con le monete di partenza
const MONETE_INIZIALI = 500;
const LIVELLO_MASSIMO_INIZIO = 9; // oltre questo livello la sezione sparisce

type SortCol = "nome" | "rarita" | "stats" | "val" | null;
type SortDir = "asc" | "desc";

// Mappa Ruolo NPC → categorie item vendibili
const RUOLO_CATEGORIE: Record<string, string[]> = {
  "Armaiolo":     ["ARMA", "SCUDO"],
  "Fabbro":       ["ARMA", "SCUDO", "GUANTI"],
  "Alchimista":   ["CONSUMABILE", "UTILITA"],
  "Erborista":    ["CONSUMABILE"],
  "Farmacista":   ["CONSUMABILE"],
  "Gioielliere":  ["ANELLO", "COLLANA"],
  "Sarto":        ["CORAZZA", "ELMO", "GAMBALI", "STIVALI", "GUANTI"],
  "Armatura":     ["CORAZZA", "ELMO", "GAMBALI", "STIVALI"],
  "Mercante":     ["ARMA", "CORAZZA", "CONSUMABILE", "UTILITA", "ANELLO", "COLLANA"],
  "Fornitore":    ["CONSUMABILE", "UTILITA"],
  "Commerciante": ["ARMA", "CORAZZA", "CONSUMABILE", "UTILITA"],
};

// Shuffle deterministico con seed per bancone giornaliero
function seedRandom(seed: string): () => number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x9e3779b9);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h = (h ^ (h >>> 16)) >>> 0;
  return () => {
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h = (h ^ (h >>> 16)) >>> 0;
    return h / 0xffffffff;
  };
}

function seedShuffle<T>(arr: T[], seed: string): T[] {
  const rng = seedRandom(seed);
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Schermata del negozio
export default function Store() {
  const orizzontale = useOrizzontale();
  const { personaggio, aggiornaStat } = useAuth();

  // Stato tab principale
  const [tab, setTab]                     = useState<TabPrincipale>("Generale");
  // Categoria selezionata nel tab generale (usata solo per dettaglio)
  const [catSel, setCatSel]               = useState<CategoriaItem | null>(null);
  // Filtro rarità attivo
  const [raritaFilter, setRaritaFilter]   = useState<RaritaFilter>("Tutti");
  // Item aperto nel modal dettaglio
  const [itemDettaglio, setItemDettaglio] = useState<Item | null>(null);
  // Valuta acquisto item dettaglio ("argento"|"oro"|"diamanti")
  const [valutaAcquisto, setValutaAcquisto] = useState<"argento" | "oro" | "diamanti">("argento");
  // ID item in acquisto
  const [acquistando, setAcquistando]     = useState<string | null>(null);
  // NPC selezionato
  const [npcSel, setNpcSel]               = useState<NpcRecord | null>(null);
  // Visibilità modal negozio NPC
  const [showNegozio, setShowNegozio]     = useState(false);
  // NPC con acquisto già effettuato questa sessione (max 1 per NPC)
  const [acquistatiNpc, setAcquistatiNpc] = useState<Record<string, boolean>>({});
  // Colonna sorting attiva
  const [sortCol, setSortCol]             = useState<SortCol>(null);
  // Direzione sorting
  const [sortDir, setSortDir]             = useState<SortDir>("asc");
  // Modal Banca
  const [showBanca, setShowBanca]           = useState(false);
  // Direzione conversione: "ag2oro" | "oro2ag"
  const [bancaDir, setBancaDir]             = useState<"ag2oro" | "oro2ag">("ag2oro");
  // Input unico conversione
  const [bancaInput, setBancaInput]         = useState("");

  // Carica NPC da Supabase (no-op se già caricati da Home.tsx)
  const [pronti, setPronti] = useState(ITEMS.length); // cambia quando gli oggetti arrivano, così le liste si riempiono
  useEffect(() => { fetchNpcsFromSupabase(); fetchItemsFromSupabase().then((x) => setPronti(x.length)); }, []);

  if (!personaggio) return null;
  const p = personaggio;

  // NPC di tipo Negozio nella location attuale
  const npcPresenti = getNpcByLuogo(p.loc_attuale ?? "Loc_0002");
  const npcNegozi   = npcPresenti.filter((n) => n.tipo === "Negozio");

  // Bancone NPC: 5 item giornalieri per ruolo, filtrati per livello
  const itemsNegozio = useMemo(() => {
    if (!npcSel || npcSel.id === "npc_barnaby") return [];
    const today = new Date().toISOString().slice(0, 10);
    const seed  = `${npcSel.id}_${today}`;
    // Categorie ammesse per il ruolo NPC (default: tutto se ruolo sconosciuto)
    const catList = RUOLO_CATEGORIE[npcSel.ruolo];
    const eligible = ITEMS.filter((i) => {
      if (!i || i.iniziale) return false;
      if (catList) {
        const match = catList.some(c => i.categoria.toUpperCase() === c.toUpperCase());
        if (!match) return false;
      }
      return (i.livello_min ?? 0) <= p.livello + 10;
    });
    return seedShuffle(eligible, seed).slice(0, 5);
  }, [npcSel, p.livello, pronti]);

  // Item filtrati, ordinati per la categoria selezionata
  const itemsCategoria: Item[] = useMemo(() => {
    if (!catSel) return [];
    let lista = ITEMS.filter((i) => {
      if (!i || i.iniziale || i.categoria !== catSel) return false;
      if (raritaFilter !== "Tutti" && i.rarita !== raritaFilter) return false;
      return true;
    });
    if (sortCol === "nome") {
      lista = [...lista].sort((a, b) => sortDir === "asc" ? a.nome.localeCompare(b.nome) : b.nome.localeCompare(a.nome));
    } else if (sortCol === "rarita") {
      lista = [...lista].sort((a, b) => { const d = (RARITA_ORDER[a.rarita] ?? 0) - (RARITA_ORDER[b.rarita] ?? 0); return sortDir === "asc" ? d : -d; });
    } else if (sortCol === "stats") {
      const sum = (i: Item) => (i.bonus_for ?? 0) + (i.bonus_int ?? 0) + (i.bonus_vel ?? 0) + (i.bonus_cos ?? 0) + (i.bonus_luk ?? 0) + (i.bonus_hp ?? 0) + (i.bonus_man ?? 0) + (i.cura_hp ?? 0);
      lista = [...lista].sort((a, b) => sortDir === "asc" ? sum(a) - sum(b) : sum(b) - sum(a));
    } else if (sortCol === "val") {
      lista = [...lista].sort((a, b) => sortDir === "asc" ? (a.prezzo_oro ?? 0) - (b.prezzo_oro ?? 0) : (b.prezzo_oro ?? 0) - (a.prezzo_oro ?? 0));
    } else {
      lista = [...lista].sort((a, b) => { const r = (RARITA_ORDER[b.rarita] ?? 0) - (RARITA_ORDER[a.rarita] ?? 0); return r !== 0 ? r : (b.prezzo_oro ?? 0) - (a.prezzo_oro ?? 0); });
    }
    return lista;
  }, [catSel, raritaFilter, sortCol, sortDir, pronti]);

  // ── BOTTEGA GIORNALIERA: 6 item, rarità Comune→Nobile ──────────────────
  const TASSO_CAMBIO = ARGENTO_PER_ORO; // da personaggi.ts — fonte unica

  // formatNum da Formulario.ts — abbreviato (K/M/m) per header e card
  // formatFull da Formulario.ts — con punti (1.500.000) per i popup
  const fmtVal = formatNum;

  const itemsBottega: Item[] = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const seed  = `bottega_${today}`;
    const SLOT_RARITA: Array<{ min: number; max: number }> = [
      { min: 1, max: 2 }, { min: 1, max: 2 }, // 2 Comune/Insolito
      { min: 3, max: 4 }, { min: 3, max: 4 }, // 2 Raro/Eletto
      { min: 5, max: 5 }, { min: 2, max: 5 }, // 1 Nobile + 1 wildcard
    ];
    const eligible = ITEMS.filter(i => i && !i.iniziale && (RARITA_ORDER[i.rarita] ?? 0) <= 5 && (i.livello_min ?? 0) <= p.livello + 15);
    const shuffled = seedShuffle(eligible, seed);
    const result: Item[] = [];
    for (const slot of SLOT_RARITA) {
      const match = shuffled.find(i => {
        const r = RARITA_ORDER[i.rarita] ?? 0;
        return r >= slot.min && r <= slot.max && !result.find(x => x.id === i.id);
      });
      if (match) result.push(match);
    }
    // Se mancano slot, riempi con qualsiasi eligible non ancora scelto
    if (result.length < 6) {
      shuffled.forEach(i => { if (result.length < 6 && !result.find(x => x.id === i.id)) result.push(i); });
    }
    return result;
  }, [p.livello, pronti]);

  // ── PER INIZIARE: tutto ciò che un livello 1 può comprare e indossare subito ──
  const itemsIniziali: Item[] = useMemo(() => {
    if (p.livello > LIVELLO_MASSIMO_INIZIO) return [];
    return ITEMS
      .filter((i) => !i.iniziale && i.livello_min <= 1 && !!SLOT_MAP[i.slot_equip] && prezzoBottega(i) > 0 && prezzoBottega(i) <= MONETE_INIZIALI)
      .sort((a, b) => prezzoBottega(a) - prezzoBottega(b));
  }, [p.livello, pronti]);

  // ── MERCATO OSCURO: 3 item, rarità Epico+ ───────────────────────────────
  const itemsMercato: Item[] = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const seed  = `mercato_${today}`;
    const eligible = ITEMS.filter(i => i && (RARITA_ORDER[i.rarita] ?? 0) >= 6);
    return seedShuffle(eligible, seed).slice(0, 3);
  }, [pronti]);

  // Prezzo Bottega in argento (fallback su prezzo_oro * 10 se prezzo_argento === 0), con lo sconto di chi è nella Gilda dei Mercanti
  function prezzoBottega(item: Item): number {
    return prezzoScontato(item.prezzo_argento > 0 ? item.prezzo_argento : item.prezzo_oro * 10, p);
  }

  // Prezzo nella valuta scelta: è quello mostrato nel dettaglio e quello pagato davvero
  function prezzoDettaglio(item: Item): { val: number; testo: string; basta: boolean } {
    if (valutaAcquisto !== "argento") {
      const { val, valuta } = prezzoMercato(item);
      return { val, testo: `${formatFull(val)} ${valuta === "oro" ? "Oro" : "💎"}`, basta: ((valuta === "oro" ? p.oro : p.diamanti) ?? 0) >= val };
    }
    const val = prezzoBottega(item);
    return { val, testo: `${formatFull(val)} Ag`, basta: p.argento >= val };
  }

  // Prezzo Mercato: usa oro per Epico/Leggendario, diamanti per Etereo/Ancestrale
  function prezzoMercato(item: Item): { val: number; valuta: "oro" | "diamanti" } {
    const r = RARITA_ORDER[item.rarita] ?? 0;
    if (r >= 8) return { val: item.prezzo_diamanti > 0 ? item.prezzo_diamanti : 5, valuta: "diamanti" };
    return { val: item.prezzo_oro > 0 ? item.prezzo_oro : 100, valuta: "oro" };
  }

  // Numero stelle per rarità (stile Clash Royale)
  function raritaStelle(rarita: string): string {
    const r = RARITA_ORDER[rarita] ?? 0;
    if (r <= 1) return "★";
    if (r <= 2) return "★★";
    if (r <= 3) return "★★★";
    if (r <= 4) return "★★★★";
    if (r <= 5) return "★★★★★";
    return "✦✦✦";
  }

  // Acquisto bottega (argento)
  async function compraBottega(item: Item) {
    const prezzo = prezzoBottega(item);
    if (p.argento < prezzo) { Alert.alert("Argento insufficiente", `Servono ${prezzo} Ag.`); return; }
    setAcquistando(item.id);
    try {
      await aggiornaStat({ argento: p.argento - prezzo, inventario: aggiungiItem(p.inventario, item.id) });
      Alert.alert("Acquistato!", `${item.nome} aggiunto all'inventario.`);
    } catch { Alert.alert("Errore", "Transazione fallita."); }
    finally { setAcquistando(null); }
  }

  // Acquisto mercato oscuro (oro o diamanti)
  async function compraMercato(item: Item) {
    const { val, valuta } = prezzoMercato(item);
    if (valuta === "oro" && p.oro < val) { Alert.alert("Oro insufficiente", `Servono ${val} Oro.`); return; }
    if (valuta === "diamanti" && p.diamanti < val) { Alert.alert("Diamanti insufficienti", `Servono ${val} 💎.`); return; }
    setAcquistando(item.id);
    try {
      const update: any = { inventario: aggiungiItem(p.inventario, item.id) };
      if (valuta === "oro") update.oro = (p.oro ?? 0) - val;
      else update.diamanti = (p.diamanti ?? 0) - val;
      await aggiornaStat(update);
      Alert.alert("Acquistato!", `${item.nome} aggiunto all'inventario.`);
    } catch { Alert.alert("Errore", "Transazione fallita."); }
    finally { setAcquistando(null); }
  }

  // Conversione valute Banca (unica funzione per entrambe le direzioni)
  async function convertiBanca() {
    const val = parseInt(bancaInput, 10);
    if (isNaN(val) || val <= 0) { Alert.alert("Importo non valido"); return; }
    if (bancaDir === "ag2oro") {
      if (val > p.argento) { Alert.alert("Argento insufficiente"); return; }
      if (val < TASSO_CAMBIO) { Alert.alert("Minimo", `Minimo ${TASSO_CAMBIO} Ag per 1 Oro.`); return; }
      const oroOttenuto = Math.floor(val / TASSO_CAMBIO);
      await aggiornaStat({ argento: p.argento - oroOttenuto * TASSO_CAMBIO, oro: (p.oro ?? 0) + oroOttenuto });
      setBancaInput("");
      Alert.alert("✅ Conversione", `${oroOttenuto * TASSO_CAMBIO} Ag → ${oroOttenuto} Oro`);
    } else {
      if (val > (p.oro ?? 0)) { Alert.alert("Oro insufficiente"); return; }
      const agOttenuto = val * TASSO_CAMBIO;
      await aggiornaStat({ oro: (p.oro ?? 0) - val, argento: p.argento + agOttenuto });
      setBancaInput("");
      Alert.alert("✅ Conversione", `${val} Oro → ${agOttenuto} Ag`);
    }
  }

  // Calcola il risultato preview della conversione
  const bancaPreview = (() => {
    const val = parseInt(bancaInput, 10);
    if (isNaN(val) || val <= 0) return "—";
    if (bancaDir === "ag2oro") {
      const oro = Math.floor(val / TASSO_CAMBIO);
      return oro > 0 ? `${oro} Oro` : "< 1 Oro";
    } else {
      return `${(val * TASSO_CAMBIO).toLocaleString()} Ag`;
    }
  })();

  // Item equipaggiato nello stesso slot dell'item in dettaglio
  const itemEquipaggiato: Item | null = useMemo(() => {
    if (!itemDettaglio) return null;
    const slotKey = SLOT_MAP[itemDettaglio.slot_equip];
    if (!slotKey) return null;
    const idEquip = p.equip[slotKey];
    if (!idEquip) return null;
    return ITEMS.find((i) => i && i.id === idEquip) ?? null;
  }, [itemDettaglio, p]);

  // Alterna direzione sorting o imposta nuova colonna
  function handleSort(col: SortCol) {
    if (sortCol === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortCol(col); setSortDir("asc"); }
  }

  // Freccia direzione colonna sorting
  function sortArrow(col: SortCol) {
    if (sortCol !== col) return " ↕";
    return sortDir === "asc" ? " ↑" : " ↓";
  }

  // Acquisto dal modal dettaglio (valuta dinamica)
  async function compra(item: Item) {
    const valuta = valutaAcquisto;
    const prezzo = prezzoDettaglio(item).val;
    if (valuta === "argento" && p.argento < prezzo) { Alert.alert("Argento insufficiente", `Servono ${prezzo} Ag.`); return; }
    if (valuta === "oro"     && (p.oro ?? 0) < prezzo) { Alert.alert("Oro insufficiente", `Servono ${prezzo} Oro.`); return; }
    if (valuta === "diamanti" && (p.diamanti ?? 0) < prezzo) { Alert.alert("Diamanti insufficienti", `Servono ${prezzo} 💎.`); return; }
    setAcquistando(item.id);
    try {
      const update: any = { inventario: aggiungiItem(p.inventario, item.id) };
      if (valuta === "argento") update.argento = p.argento - prezzo;
      else if (valuta === "oro") update.oro = (p.oro ?? 0) - prezzo;
      else update.diamanti = (p.diamanti ?? 0) - prezzo;
      await aggiornaStat(update);
      Alert.alert("Acquistato!", `${item.nome} aggiunto all'inventario.`);
      setItemDettaglio(null);
    } catch { Alert.alert("Errore", "Transazione fallita."); }
    finally { setAcquistando(null); }
  }

  // Acquisto da negozio NPC (max 1 per sessione per NPC)
  async function compraItemNpc(id: string, prezzo: number) {
    if (!npcSel) return;
    if (acquistatiNpc[npcSel.id]) {
      Alert.alert("Limite raggiunto", "Puoi acquistare solo un oggetto da questo NPC per sessione.");
      return;
    }
    if (p.argento < prezzo) { Alert.alert("Argento insufficiente", `Servono ${prezzo} Ag.`); return; }
    await aggiornaStat({ argento: p.argento - prezzo, inventario: aggiungiItem(p.inventario, id) });
    setAcquistatiNpc(prev => ({ ...prev, [npcSel.id]: true }));
    Alert.alert("Acquistato!", "Item aggiunto all'inventario. Torna domani per nuovi articoli.");
    setShowNegozio(false);
    setNpcSel(null);
  }

  // Riposo dalla locanda
  async function riposa() {
    if (p.argento < COSTO_RIPOSO_NPC) { Alert.alert("Argento insufficiente", `Servono ${COSTO_RIPOSO_NPC} Ag per riposare.`); return; }
    await aggiornaStat({ vigore: calcolaStatTotali(p).vigore_max, argento: p.argento - COSTO_RIPOSO_NPC });
    Alert.alert("Riposato!", `Vigore al 100%. -${COSTO_RIPOSO_NPC} Ag.`);
    setShowNegozio(false);
  }

  // Guaritore locanda: ripristina HP completo, costo proporzionale agli HP mancanti
  function costoGuaritore(): number {
    const hpMax = calcolaStatTotali(p).hp_max;
    const hpMancanti = Math.max(0, hpMax - p.hp);
    return Math.max(10, Math.ceil(hpMancanti / 30));
  }

  async function mangia() {
    const hpMax = calcolaStatTotali(p).hp_max;
    const hpMancanti = Math.max(0, hpMax - p.hp);
    if (hpMancanti === 0) { Alert.alert("HP al massimo!", "Non hai bisogno di cure."); return; }
    const costo = costoGuaritore();
    if (p.argento < costo) {
      Alert.alert("Argento insufficiente", `Servono ${costo} Ag per ripristinare ${hpMancanti} HP.`);
      return;
    }
    await aggiornaStat({ hp: hpMax, argento: p.argento - costo });
    Alert.alert("✅ Curato!", `HP ripristinati al massimo.\n-${costo} Ag`);
    setShowNegozio(false);
  }

  // Scheda di un oggetto comprabile con l'argento: Per iniziare e Bottega giornaliera
  function renderCartaBottega(item: Item) {
    const quanti    = p.inventario?.find((x) => x.id_item === item.id)?.quantita ?? 0;
    const rc        = RARITA_COLOR[item.rarita] ?? DIM2;
    const prezzo    = prezzoBottega(item);
    const canBuy    = p.argento >= prezzo;
    return (
      <TouchableOpacity
        key={item.id}
        style={[s.crCard, orizzontale && s.crCardOrizzontale, { borderColor: rc + "55" }]}
        onPress={() => { setItemDettaglio(item); setValutaAcquisto("argento"); }}
        activeOpacity={0.8}
      >
        {/* Glow bordo superiore rarità */}
        <View style={[s.crCardTopBar, { backgroundColor: rc }]} />

        {/* Icona */}
        <View style={[s.crIconBox, { backgroundColor: rc + "18" }]}>
          <Text style={s.crIcon}>{getIconaItem(item)}</Text>
        </View>

        {/* Nome + stelle */}
        <Text style={[s.crStelle, { color: rc }]}>{raritaStelle(item.rarita)}</Text>
        <Text style={[s.crNome, { color: rc }]} numberOfLines={2}>{item.nome}</Text>
        <Text style={s.crLv}>Lv. {item.livello_min}{quanti > 0 ? ` · ne hai ${quanti}` : ""}</Text>

        {/* Bonus */}
        {formatBonus(item) !== "—" && (
          <Text style={s.crBonus} numberOfLines={1}>{formatBonus(item)}</Text>
        )}

        {/* Prezzo */}
        <TouchableOpacity
          style={[s.crBuyBtn, !canBuy && s.crBuyBtnDisabled]}
          onPress={() => compraBottega(item)}
          disabled={!canBuy || acquistando === item.id}
          activeOpacity={0.8}
        >
          <Text style={s.crBuyBtnIcon}>🥈</Text>
          <Text style={[s.crBuyBtnTxt, !canBuy && { color: DIM2 }]}>
            {acquistando === item.id ? "..." : formatNum(prezzo) + " Ag"}
          </Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  }

  // Modal dettaglio item con tabella stats comparativa
  function renderModalDettaglio(item: Item) {
    const rc         = RARITA_COLOR[item.rarita] ?? DIM2;
    const { testo: prezzoTesto, basta: affordable } = prezzoDettaglio(item);
    const cat        = item.categoria as CategoriaItem;
    const isCollezionabile = cat === "COLLEZIONABILE";
    const isConsumabile    = cat === "CONSUMABILE" || cat === "UTILITA";
    const isEquipaggiabile = !isCollezionabile && !isConsumabile;

    return (
      <>
        {/* Avatar item con bordo colorato per rarità */}
        <View style={[s.modalAvatar, { borderColor: rc }]}>
          <Text style={{ fontSize: norm(40) }}>{getIconaItem(item)}</Text>
        </View>
        <Text style={[s.modalTitle, { color: rc }]}>{item.nome.toUpperCase()}</Text>
        <Text style={s.modalSub}>{item.rarita} · {item.categoria}</Text>

        <View style={s.modalStatsBox}>
          <View style={s.modalStatRow}>
            <Text style={s.modalStatLabel}>TIPO</Text>
            <Text style={s.modalStatVal}>{item.categoria}</Text>
          </View>

          {/* Collezionabile: descrizione + valore */}
          {isCollezionabile && (
            <>
              <View style={s.modalStatRow}>
                <Text style={s.modalStatLabel}>DESCRIZIONE</Text>
                <Text style={s.modalStatVal}>{item.descrizione || item.effetto || "—"}</Text>
              </View>
              <View style={s.modalStatRow}>
                <Text style={s.modalStatLabel}>PREZZO</Text>
                <Text style={[s.modalStatVal, { color: GOLD_LT }]}>{prezzoTesto}</Text>
              </View>
            </>
          )}

          {/* Consumabile: effetto + valore */}
          {isConsumabile && (
            <>
              <View style={s.modalStatRow}>
                <Text style={s.modalStatLabel}>EFFETTO</Text>
                <Text style={[s.modalStatVal, { color: VERDE }]}>{item.effetto || "—"}</Text>
              </View>
              <View style={s.modalStatRow}>
                <Text style={s.modalStatLabel}>PREZZO</Text>
                <Text style={[s.modalStatVal, { color: GOLD_LT }]}>{prezzoTesto}</Text>
              </View>
            </>
          )}

          {/* Equipaggiabile: tabella stats con confronto */}
          {isEquipaggiabile && (
            <>
              {item.descrizione ? (
                <View style={s.modalStatRow}>
                  <Text style={s.modalStatLabel}>DESCRIZIONE</Text>
                  <Text style={s.modalStatVal}>{item.descrizione}</Text>
                </View>
              ) : null}
              <View style={s.statTable}>
                <View style={s.statTableHead}>
                  <Text style={[s.statTableHeaderTxt, { flex: 1, textAlign: "left" }]}>STAT</Text>
                  <Text style={s.statTableHeaderTxt}>ATT.</Text>
                  <Text style={s.statTableHeaderTxt}>NUOVO</Text>
                  <Text style={s.statTableHeaderTxt}>Δ</Text>
                </View>
                {STAT_KEYS.map(({ key, label }) => {
                  const valNuovo   = (item[key] as number) || 0;
                  const valAttuale = itemEquipaggiato ? ((itemEquipaggiato[key] as number) || 0) : 0;
                  const diff       = valNuovo - valAttuale;
                  const diffColor  = diff > 0 ? VERDE : diff < 0 ? ROSSO : DIM2;
                  const diffTxt    = diff > 0 ? `+${diff}` : diff < 0 ? `${diff}` : "—";
                  if (valNuovo === 0 && valAttuale === 0) return null;
                  return (
                    <View key={label} style={s.statTableRow}>
                      <Text style={[s.statTableCell, { flex: 1, textAlign: "left", color: DIM2 }]}>{label}</Text>
                      <Text style={[s.statTableCell, { color: TEXT }]}>{valAttuale || "—"}</Text>
                      <Text style={[s.statTableCell, { color: diffColor }]}>{valNuovo || "—"}</Text>
                      <Text style={[s.statTableCell, { color: diffColor, fontWeight: "900" }]}>{diffTxt}</Text>
                    </View>
                  );
                })}
              </View>
              <View style={s.modalStatRow}>
                <Text style={s.modalStatLabel}>PREZZO</Text>
                <Text style={[s.modalStatVal, { color: GOLD_LT }]}>{prezzoTesto}</Text>
              </View>
            </>
          )}
        </View>

        {/* Bottoni acquisto e chiusura */}
        <View style={s.modalBtnRow}>
          <TouchableOpacity
            style={[s.btnPrimario, !affordable && s.btnDisabled]}
            onPress={() => compra(item)}
            disabled={!affordable || acquistando === item.id}
          >
            <Text style={[s.btnPrimarioTxt, !affordable && { color: DIM2 }]}>
              {acquistando === item.id ? "…" : "COMPRA"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnSecondario} onPress={() => setItemDettaglio(null)}>
            <Text style={s.btnSecondarioTxt}>CHIUDI</Text>
          </TouchableOpacity>
        </View>
      </>
    );
  }

  // Modal negozio NPC
  function renderModalNpc() {
    if (!npcSel) return null;
    return (
      <>
        <DueColonne>
        <View style={s.npcColonna}>
        <View style={[s.modalAvatar, { borderColor: GOLD }]}>
          <Text style={{ fontSize: norm(40) }}>{npcSel.emoji}</Text>
        </View>
        <Text style={[s.modalTitle, { color: GOLD_LT }]}>{npcSel.nome.toUpperCase()}</Text>
        <Text style={s.modalSub}>{npcSel.ruolo} · {npcSel.orario}</Text>
        <Text style={[s.modalSub, { fontStyle: "italic", marginTop: -norm(4) }]}>"{npcSel.dialogo}"</Text>

        </View>
        <View style={s.npcColonna}>
        {/* Bancone item NPC */}
        {npcSel.id !== "npc_barnaby" && (
          <>
            <SectionLabel label="🛒 BANCONE GIORNALIERO" />
            {acquistatiNpc[npcSel.id] && (
              <Text style={s.npcAcquistatoMsg}>✓ Acquisto già effettuato oggi. Torna domani!</Text>
            )}
            <ScrollView style={{ maxHeight: norm(orizzontale ? 175 : 260), width: "100%" }} showsVerticalScrollIndicator={false}>
              {itemsNegozio.length === 0 ? (
                <Text style={[s.modalSub, { marginTop: norm(8) }]}>Nessun articolo disponibile per il tuo livello.</Text>
              ) : itemsNegozio.map((item) => {
                const rc         = RARITA_COLOR[item.rarita] ?? DIM2;
                const affordable = p.argento >= item.prezzo_oro;
                const bloccato   = !!acquistatiNpc[npcSel.id];
                return (
                  <View key={item.id} style={[s.shopRow, { borderLeftColor: rc }, bloccato && { opacity: 0.4 }]}>
                    <Text style={s.shopEmoji}>{getIconaItem(item)}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.shopNome, { color: rc }]}>{item.nome}</Text>
                      <Text style={s.shopEff}>{item.effetto || formatBonus(item)}</Text>
                    </View>
                    <View style={s.shopDx}>
                      <Text style={[s.shopPrezzo, { color: affordable ? GOLD_LT : ROSSO }]}>🥈 {item.prezzo_oro} Ag</Text>
                      <TouchableOpacity
                        style={[s.btnShopCompra, (!affordable || bloccato) && s.btnDisabled]}
                        onPress={() => compraItemNpc(item.id, item.prezzo_oro)}
                        disabled={!affordable || bloccato}
                      >
                        <Text style={[s.btnShopCompraTxt, (!affordable || bloccato) && { color: DIM2 }]}>COMPRA</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </>
        )}

        {/* Servizi locanda */}
        {npcSel.id === "npc_barnaby" && (() => {
          const hpMax     = calcolaStatTotali(p).hp_max;
          const hpMancanti = Math.max(0, hpMax - p.hp);
          const costo      = costoGuaritore();
          return (
            <>
              <SectionLabel label="🛏 SERVIZI" />
              <TouchableOpacity style={s.npcAction} onPress={riposa}>
                <Text style={s.npcActionTxt}>🛌 Riposa — Vigore 100% — {COSTO_RIPOSO_NPC} Ag</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.npcAction} onPress={mangia}>
                <Text style={s.npcActionTxt}>
                  🩺 Guarisci — HP +{formatNum(hpMancanti)}{hpMancanti > 0 ? ` — ${costo} Ag` : " (al max)"}
                </Text>
              </TouchableOpacity>
            </>
          );
        })()}

        <TouchableOpacity style={s.closeBtn} onPress={() => { setShowNegozio(false); setNpcSel(null); }}>
          <Text style={s.closeBtnTxt}>Chiudi</Text>
        </TouchableOpacity>
        </View>
        </DueColonne>
      </>
    );
  }

  return (
    <View style={s.container}>

      {/* Header — nessun pannello separato */}
      <View style={[s.header, orizzontale && { paddingVertical: norm(4) }]}>
        <View>
          <Text style={s.headerTitle}>🏪 Negozio</Text>
          <Text style={s.headerSub}>Equipaggiamento e Risorse</Text>
        </View>
        {/* Tutte le valute su una riga con formato K/M */}
        <View style={s.valutaRow}>
          <View style={s.valutaChip}>
            <Text style={s.valutaIcon}>🥈</Text>
            <Text style={s.valutaNum}>{fmtVal(p.argento ?? 0)}</Text>
          </View>
          <View style={s.valutaChip}>
            <Text style={s.valutaIcon}>🪙</Text>
            <Text style={[s.valutaNum, { color: GOLD_LT }]}>{fmtVal(p.oro ?? 0)}</Text>
          </View>
          <View style={s.valutaChip}>
            <Text style={s.valutaIcon}>💎</Text>
            <Text style={[s.valutaNum, { color: "#4FC3F7" }]}>{fmtVal(p.diamanti ?? 0)}</Text>
          </View>
        </View>
      </View>

      {/* Tab principali */}
      <View style={s.tabRow}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t}
            style={[s.tabBtn, tab === t && s.tabBtnActive]}
            onPress={() => { setTab(t); setCatSel(null); setSortCol(null); setSortDir("asc"); }}
          >
            <Text style={[s.tabTxt, tab === t && s.tabTxtActive]}>{t.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ══ TAB GENERALE — STILE CLASH ROYALE ══ */}
      {tab === "Generale" && (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.shopScroll}>

          {/* ── PER INIZIARE ── */}
          {itemsIniziali.length > 0 && (
            <>
              <View style={s.shopSectionHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.shopSectionTitle, { color: VERDE }]}>🎒 PER INIZIARE</Text>
                  <Text style={s.shopSectionSub}>Dal livello 1 · Alla portata delle tue prime {MONETE_INIZIALI} monete d'argento</Text>
                </View>
              </View>
              <View style={[s.crGrid, { marginBottom: norm(20) }]}>{itemsIniziali.map((item) => renderCartaBottega(item))}</View>
            </>
          )}

          {/* ── SEZIONE 1: BOTTEGA GIORNALIERA ── */}
          <View style={s.shopSectionHeader}>
            <View style={{ flex: 1 }}>
              <Text style={s.shopSectionTitle}>⚔️ BOTTEGA GIORNALIERA</Text>
              <Text style={s.shopSectionSub}>6 oggetti · Si rinnova a mezzanotte · Acquista con Argento</Text>
            </View>
            <View style={s.timerChip}>
              <Ionicons name="time-outline" size={norm(10)} color={GOLD} />
              <Text style={s.timerTxt}>DAILY</Text>
            </View>
          </View>

          <View style={s.crGrid}>
            {itemsBottega.length === 0 ? (
              <Text style={[s.emptyTxt, { paddingVertical: norm(20) }]}>Caricamento items...</Text>
            ) : itemsBottega.map((item) => renderCartaBottega(item))}
          </View>

          {/* ── SEZIONE 2: MERCATO OSCURO ── */}
          <View style={[s.shopSectionHeader, { marginTop: norm(20) }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.shopSectionTitle, { color: "#9B59B6" }]}>🌑 MERCATO OSCURO</Text>
              <Text style={s.shopSectionSub}>Oggetti rari · Solo Oro e Diamanti</Text>
            </View>
            <View style={[s.timerChip, { borderColor: "#9B59B6" + "55" }]}>
              <Ionicons name="diamond-outline" size={norm(10)} color="#9B59B6" />
              <Text style={[s.timerTxt, { color: "#9B59B6" }]}>PREMIUM</Text>
            </View>
          </View>

          <View style={s.crGridMercato}>
            {itemsMercato.length === 0 ? (
              <Text style={[s.emptyTxt, { paddingVertical: norm(20) }]}>Nessun item disponibile</Text>
            ) : itemsMercato.map((item) => {
              const rc             = RARITA_COLOR[item.rarita] ?? "#9B59B6";
              const { val, valuta } = prezzoMercato(item);
              const canBuy         = valuta === "oro" ? (p.oro ?? 0) >= val : (p.diamanti ?? 0) >= val;
              const valIcon        = valuta === "oro" ? "🪙" : "💎";
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[s.crCardMercato, { borderColor: rc + "77" }]}
                  onPress={() => { setItemDettaglio(item); setValutaAcquisto(valuta); }}
                  activeOpacity={0.8}
                >
                  <View style={[s.crCardTopBar, { backgroundColor: rc, height: norm(4) }]} />
                  <View style={{ flexDirection: "row", alignItems: "center", gap: norm(12), flex: 1 }}>
                    <View style={[s.crIconBoxLg, { backgroundColor: rc + "1A" }]}>
                      <Text style={s.crIconLg}>{getIconaItem(item)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.crStelle, { color: rc, textAlign: "left" }]}>{raritaStelle(item.rarita)}</Text>
                      <Text style={[s.crNome, { color: rc, textAlign: "left", fontSize: norm(12) }]} numberOfLines={1}>{item.nome}</Text>
                      <Text style={s.crLv}>{item.rarita} · Lv. {item.livello_min}</Text>
                      {formatBonus(item) !== "—" && (
                        <Text style={[s.crBonus, { textAlign: "left" }]} numberOfLines={1}>{formatBonus(item)}</Text>
                      )}
                    </View>
                    <TouchableOpacity
                      style={[s.crBuyBtn, { paddingHorizontal: norm(10) }, !canBuy && s.crBuyBtnDisabled]}
                      onPress={() => compraMercato(item)}
                      disabled={!canBuy || acquistando === item.id}
                      activeOpacity={0.8}
                    >
                      <Text style={s.crBuyBtnIcon}>{valIcon}</Text>
                      <Text style={[s.crBuyBtnTxt, !canBuy && { color: DIM2 }]}>
                        {acquistando === item.id ? "..." : formatNum(val)}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* ── SEZIONE 3: BANCA ── */}
          <TouchableOpacity
            style={s.bancaBtn}
            onPress={() => setShowBanca(true)}
            activeOpacity={0.85}
          >
            <Text style={s.bancaBtnEmoji}>🏦</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.bancaBtnTitle}>BANCA</Text>
              <Text style={s.bancaBtnSub}>Converti Argento ↔ Oro · Tasso: {TASSO_CAMBIO} Ag = 1 Oro</Text>
            </View>
            <Ionicons name="chevron-forward" size={norm(16)} color={GOLD} />
          </TouchableOpacity>

          <View style={{ height: norm(30) }} />
        </ScrollView>
      )}

      {/* ══ TAB NPC ══ */}
      {tab === "NPC" && (
        <ScrollView contentContainerStyle={s.npcContent} showsVerticalScrollIndicator={false}>
          {npcNegozi.length === 0 ? (
            <View style={s.emptyBox}>
              <Ionicons name="storefront-outline" size={norm(40)} color={DIM} />
              <Text style={s.emptyTxt}>Nessun NPC mercante in zona</Text>
              <Text style={[s.emptyTxt, { fontSize: norm(11) }]}>Spostati in una città per trovare commercianti</Text>
            </View>
          ) : (
            <Griglia>
            {npcNegozi.map((npc) => (
              <TouchableOpacity key={npc.id} style={s.cardNpc} onPress={() => { setNpcSel(npc); setShowNegozio(true); }}>
                <Text style={s.cardNpcEmoji}>{npc.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.cardNpcNome}>{npc.nome.toUpperCase()}</Text>
                  <Text style={s.cardNpcRuolo}>{npc.ruolo}</Text>
                  <Text style={s.cardNpcOrario}>{npc.orario}</Text>
                </View>
                <Ionicons name="chevron-forward" size={norm(16)} color={GOLD} />
              </TouchableOpacity>
            ))}
            </Griglia>
          )}
        </ScrollView>
      )}

      {/* ══ TAB PREMIUM ══ */}
      {tab === "Premium" && (
        <View style={s.wip}>
          <Text style={s.wipEmoji}>🚧</Text>
          <Text style={s.wipTitle}>LAVORI IN CORSO</Text>
          <Text style={s.wipSub}>Il negozio premium sarà disponibile in un prossimo aggiornamento.</Text>
        </View>
      )}

      {/* Modal dettaglio item */}
      <Modal visible={!!itemDettaglio} transparent animationType="fade" onRequestClose={() => setItemDettaglio(null)}>
        <View style={s.overlay}>
          <ScrollView contentContainerStyle={s.modalScroll} showsVerticalScrollIndicator={false}>
            <View style={s.modal}>
              {itemDettaglio && renderModalDettaglio(itemDettaglio)}
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Modal negozio NPC */}
      <Modal visible={showNegozio} transparent animationType="fade" onRequestClose={() => { setShowNegozio(false); setNpcSel(null); }}>
        <View style={s.overlay}>
          <ScrollView contentContainerStyle={s.modalScroll} showsVerticalScrollIndicator={false}>
            <View style={[s.modal, orizzontale && { maxWidth: norm(680) }]}>
              {renderModalNpc()}
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ════ MODAL BANCA ════ */}
      <Modal visible={showBanca} transparent animationType="slide" onRequestClose={() => { setShowBanca(false); setBancaInput(""); }}>
        <View style={s.overlay}>
          <FinestraScorrevole larga>
          <View style={[s.bancaModal, orizzontale && s.bancaModalOrizzontale]}>

            {/* Header */}
            <View style={s.bancaHeader}>
              <Text style={s.bancaTitle}>🏦 BANCA</Text>
              <TouchableOpacity onPress={() => { setShowBanca(false); setBancaInput(""); }}>
                <Ionicons name="close" size={norm(20)} color={DIM2} />
              </TouchableOpacity>
            </View>

            <DueColonne>
            <>
            {/* Saldi */}
            <View style={s.bancaSaldi}>
              <View style={[s.bancaSaldoChip, bancaDir === "ag2oro" && s.bancaSaldoActive]}>
                <Text style={s.bancaSaldoIcon}>🥈</Text>
                <Text style={s.bancaSaldoVal}>{fmtVal(p.argento ?? 0)}</Text>
                <Text style={s.bancaSaldoLabel}>Argento</Text>
              </View>
              <Ionicons name="swap-horizontal" size={norm(18)} color={DIM} />
              <View style={[s.bancaSaldoChip, bancaDir === "oro2ag" && s.bancaSaldoActive]}>
                <Text style={s.bancaSaldoIcon}>🪙</Text>
                <Text style={s.bancaSaldoVal}>{fmtVal(p.oro ?? 0)}</Text>
                <Text style={s.bancaSaldoLabel}>Oro</Text>
              </View>
            </View>

            <Text style={s.bancaTasso}>Tasso: {TASSO_CAMBIO} Ag = 1 Oro · 💎 non convertibili</Text>

            {/* Toggle direzione */}
            <View style={s.bancaToggleRow}>
              <TouchableOpacity
                style={[s.bancaToggleBtn, bancaDir === "ag2oro" && s.bancaToggleActive]}
                onPress={() => { setBancaDir("ag2oro"); setBancaInput(""); }}
              >
                <Text style={[s.bancaToggleTxt, bancaDir === "ag2oro" && { color: GOLD_LT }]}>🥈 Ag → Oro 🪙</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.bancaToggleBtn, bancaDir === "oro2ag" && s.bancaToggleActive]}
                onPress={() => { setBancaDir("oro2ag"); setBancaInput(""); }}
              >
                <Text style={[s.bancaToggleTxt, bancaDir === "oro2ag" && { color: GOLD_LT }]}>🪙 Oro → Ag 🥈</Text>
              </TouchableOpacity>
            </View>

            </>
            <>
            {/* Input + preview */}
            <View style={s.bancaBox}>
              <Text style={s.bancaBoxTitle}>
                {bancaDir === "ag2oro" ? "Quanti Argento vuoi convertire?" : "Quanti Oro vuoi convertire?"}
              </Text>
              <View style={s.bancaInputRow}>
                <TextInput
                  style={s.bancaInput}
                  placeholder={bancaDir === "ag2oro" ? `min. ${TASSO_CAMBIO} Ag` : "Quantità Oro"}
                  placeholderTextColor={DIM}
                  keyboardType="numeric"
                  value={bancaInput}
                  onChangeText={setBancaInput}
                />
                <View style={s.bancaArrow}>
                  <Text style={s.bancaArrowTxt}>→</Text>
                </View>
                <View style={s.bancaResult}>
                  <Text style={s.bancaResultTxt}>{bancaPreview}</Text>
                </View>
              </View>
              <TouchableOpacity
                style={[s.bancaConvBtn, (!bancaInput || parseInt(bancaInput) <= 0) && { opacity: 0.4 }]}
                onPress={convertiBanca}
                disabled={!bancaInput || parseInt(bancaInput) <= 0}
              >
                <Text style={s.bancaConvBtnTxt}>⚡ CONVERTI</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={s.closeBtn} onPress={() => { setShowBanca(false); setBancaInput(""); }}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
            </>
            </DueColonne>
          </View>
          </FinestraScorrevole>
        </View>
      </Modal>

    </View>
  );
}

// ── Componente label sezione con linea divisoria — identico a Home ──
function SectionLabel({ label }: { label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: norm(6), marginTop: norm(10), marginBottom: norm(6), width: "100%" }}>
      <Text style={{ color: GOLD, fontSize: norm(9), fontWeight: "800", letterSpacing: 1 }}>{label}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: BORDER }} />
    </View>
  );
}

const s = StyleSheet.create({

  // Contenitore radice
  container: { flex: 1, backgroundColor: BG },

  // Header senza pannello separato
  header:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: norm(16), paddingTop: norm(14), paddingBottom: norm(10) },
  headerTitle: { color: GOLD_LT, fontSize: norm(16), fontWeight: "900", letterSpacing: 1 },
  headerSub:   { color: DIM2, fontSize: norm(10), marginTop: 1 },
  valutaCol:   { alignItems: "flex-end", gap: norm(3) },
  valutaTxt:   { color: GOLD_LT, fontSize: norm(11), fontWeight: "800" },

  valutaRow:   { flexDirection: "row", alignItems: "center", gap: norm(6) },
  valutaChip:  { flexDirection: "row", alignItems: "center", gap: norm(3), backgroundColor: "rgba(255,255,255,0.05)", borderRadius: norm(8), paddingHorizontal: norm(7), paddingVertical: norm(4), borderWidth: 1, borderColor: "rgba(255,255,255,0.07)" },
  valutaIcon:  { fontSize: norm(11) },
  valutaNum:   { color: "#BDC3C7", fontSize: norm(10), fontWeight: "800" },

  // Tab principali — bordo inferiore attivo
  tabRow:       { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: BORDER2 },
  tabBtn:       { flex: 1, paddingVertical: norm(12), alignItems: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabBtnActive: { borderBottomColor: GOLD },
  tabTxt:       { color: DIM2, fontSize: norm(11), fontWeight: "800", letterSpacing: 1 },
  tabTxtActive: { color: GOLD_LT },

  // ── Shop Generale ──
  shopScroll:       { padding: norm(14), paddingBottom: norm(40) },
  shopSectionHeader:{ flexDirection: "row", alignItems: "center", marginBottom: norm(14), gap: norm(10), paddingBottom: norm(10), borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)" },
  shopSectionTitle: { color: GOLD_LT, fontSize: norm(13), fontWeight: "900", letterSpacing: 1 },
  shopSectionSub:   { color: DIM2, fontSize: norm(9), marginTop: 2 },
  timerChip:        { flexDirection: "row", alignItems: "center", gap: norm(4), backgroundColor: GOLD + "15", borderRadius: norm(10), paddingHorizontal: norm(10), paddingVertical: norm(5), borderWidth: 1, borderColor: GOLD + "40" },
  timerTxt:         { color: GOLD, fontSize: norm(8), fontWeight: "900", letterSpacing: 1 },

  // ── Griglia Clash Royale (2 colonne) ──
  crGrid:           { flexDirection: "row", flexWrap: "wrap", gap: norm(8) },
  crCard:           {
    flexBasis: "30%", flexGrow: 1, maxWidth: "32%", // tre per riga in verticale
    backgroundColor: "#0D0D14",
    borderRadius: norm(14),
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    paddingBottom: norm(12),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
  },
  crCardOrizzontale: { flexBasis: "14%", maxWidth: "16%" }, // sei per riga in orizzontale
  crCardTopBar:     { width: "100%", height: norm(4), marginBottom: norm(12) },
  crIconBox:        { width: norm(46), height: norm(46), borderRadius: norm(10), alignItems: "center", justifyContent: "center", marginBottom: norm(6), shadowColor: "#000", shadowOpacity: 0.4, shadowRadius: 6, elevation: 4 },
  crIcon:           { fontSize: norm(24) },
  crStelle:         { fontSize: norm(8), fontWeight: "900", letterSpacing: 1, marginBottom: norm(2) },
  crNome:           { fontSize: norm(9), fontWeight: "900", textAlign: "center", paddingHorizontal: norm(4), marginBottom: norm(2), letterSpacing: 0.2 },
  crLv:             { color: DIM2, fontSize: norm(8), marginBottom: norm(4) },
  crBonus:          { color: VERDE, fontSize: norm(7), fontWeight: "700", marginBottom: norm(6), paddingHorizontal: norm(4), textAlign: "center" },
  crBuyBtn:         { flexDirection: "row", alignItems: "center", gap: norm(3), backgroundColor: GOLD + "22", borderRadius: norm(8), paddingVertical: norm(6), paddingHorizontal: norm(8), borderWidth: 1, borderColor: GOLD + "66", marginTop: norm(2), shadowColor: GOLD, shadowOpacity: 0.2, shadowRadius: 4, elevation: 2 },
  crBuyBtnDisabled: { backgroundColor: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.06)", shadowOpacity: 0 },
  crBuyBtnIcon:     { fontSize: norm(10) },
  crBuyBtnTxt:      { color: GOLD_LT, fontSize: norm(8), fontWeight: "900", letterSpacing: 0.3 },
  crBoughtBadge:    { backgroundColor: VERDE + "22", borderRadius: norm(8), paddingVertical: norm(6), paddingHorizontal: norm(8), borderWidth: 1, borderColor: VERDE + "55", marginTop: norm(2) },
  crBoughtTxt:      { color: VERDE, fontSize: norm(8), fontWeight: "900", letterSpacing: 0.3 },

  // ── Mercato Oscuro (riga intera) ──
  crGridMercato:    { gap: norm(8) },
  crCardMercato:    {
    backgroundColor: "#0A0614",
    borderRadius: norm(14),
    borderWidth: 1,
    overflow: "hidden",
    flexDirection: "column",
    paddingBottom: norm(14),
    paddingHorizontal: norm(14),
    paddingTop: 0,
    shadowColor: "#9B59B6",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  crIconBoxLg:      { width: norm(54), height: norm(54), borderRadius: norm(12), alignItems: "center", justifyContent: "center" },
  crIconLg:         { fontSize: norm(28) },

  // ── Banca ──
  bancaBtn:         { flexDirection: "row", alignItems: "center", gap: norm(14), backgroundColor: PANEL, borderRadius: norm(14), borderWidth: 1, borderColor: GOLD + "40", padding: norm(16), marginTop: norm(20) },
  bancaBtnEmoji:    { fontSize: norm(28) },
  bancaBtnTitle:    { color: GOLD_LT, fontSize: norm(13), fontWeight: "900", letterSpacing: 1 },
  bancaBtnSub:      { color: DIM2, fontSize: norm(10), marginTop: 2 },

  bancaModal:       { backgroundColor: PANEL, borderRadius: norm(16), borderWidth: 1, borderColor: BORDER, margin: norm(20), padding: norm(20), gap: norm(12) },
  bancaModalOrizzontale: { alignSelf: "stretch", marginVertical: 0 },
  bancaHeader:      { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: norm(4) },
  bancaTitle:       { color: GOLD_LT, fontSize: norm(16), fontWeight: "900", letterSpacing: 1 },
  bancaSaldi:        { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: norm(16) },
  bancaSaldoChip:    { alignItems: "center", backgroundColor: "rgba(0,0,0,0.5)", borderRadius: norm(10), padding: norm(10), minWidth: norm(80), borderWidth: 1, borderColor: "transparent" },
  bancaSaldoActive:  { borderColor: GOLD + "60", backgroundColor: GOLD + "12" },
  bancaSaldoIcon:    { fontSize: norm(20), marginBottom: norm(2) },
  bancaSaldoVal:     { color: GOLD_LT, fontSize: norm(14), fontWeight: "900" },
  bancaSaldoLabel:   { color: DIM2, fontSize: norm(9), fontWeight: "700", marginTop: 1 },
  bancaTasso:        { color: DIM2, fontSize: norm(9), textAlign: "center", fontStyle: "italic" },
  bancaToggleRow:    { flexDirection: "row", gap: norm(8) },
  bancaToggleBtn:    { flex: 1, backgroundColor: "rgba(255,255,255,0.04)", borderRadius: norm(10), borderWidth: 1, borderColor: "rgba(255,255,255,0.07)", paddingVertical: norm(10), alignItems: "center" },
  bancaToggleActive: { backgroundColor: GOLD + "18", borderColor: GOLD + "55" },
  bancaToggleTxt:    { color: DIM2, fontSize: norm(10), fontWeight: "800" },
  bancaBox:         { backgroundColor: "rgba(0,0,0,0.4)", borderRadius: norm(10), borderWidth: 1, borderColor: BORDER, padding: norm(12), gap: norm(8) },
  bancaBoxTitle:    { color: GOLD, fontSize: norm(11), fontWeight: "800", letterSpacing: 0.5 },
  bancaInputRow:    { flexDirection: "row", alignItems: "center", gap: norm(8) },
  bancaInput:       { flex: 1, minWidth: 0, backgroundColor: "rgba(255,255,255,0.04)", borderRadius: norm(8), borderWidth: 1, borderColor: BORDER, color: TEXT, fontSize: norm(12), paddingVertical: norm(8), paddingHorizontal: norm(10) },
  bancaArrow:       { width: norm(24), alignItems: "center" },
  bancaArrowTxt:    { color: GOLD, fontSize: norm(14), fontWeight: "900" },
  bancaResult:      { flex: 1, backgroundColor: GOLD + "15", borderRadius: norm(8), borderWidth: 1, borderColor: GOLD + "40", paddingVertical: norm(8), paddingHorizontal: norm(10), alignItems: "center" },
  bancaResultTxt:   { color: GOLD_LT, fontSize: norm(11), fontWeight: "800" },
  bancaConvBtn:     { backgroundColor: GOLD + "20", borderRadius: norm(8), borderWidth: 1, borderColor: GOLD + "55", paddingVertical: norm(10), alignItems: "center" },
  bancaConvBtnTxt:  { color: GOLD_LT, fontSize: norm(11), fontWeight: "900", letterSpacing: 0.8 },

  // Legacy (usati dal tab NPC e dai modali)
  emptyBox:  { alignItems: "center", paddingVertical: norm(60), gap: norm(10) },
  emptyTxt:  { color: DIM2, fontSize: norm(13), fontWeight: "700" },

  // Tab NPC
  npcContent:    { padding: norm(14), gap: norm(10) },
  cardNpc:       { backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, borderColor: BORDER, padding: norm(14), flexDirection: "row", alignItems: "center", gap: norm(12) },
  cardNpcEmoji:  { fontSize: norm(30) },
  cardNpcNome:   { color: TEXT, fontSize: norm(13), fontWeight: "800" },
  cardNpcRuolo:  { color: GOLD, fontSize: norm(11) },
  cardNpcOrario: { color: DIM2, fontSize: norm(10) },

  // Premium WIP
  wip:      { flex: 1, alignItems: "center", justifyContent: "center", gap: norm(12), padding: norm(40) },
  wipEmoji: { fontSize: norm(48) },
  wipTitle: { color: GOLD_LT, fontSize: norm(20), fontWeight: "900", letterSpacing: 3 },
  wipSub:   { color: DIM2, fontSize: norm(13), textAlign: "center", lineHeight: norm(20) },

  // Modal
  overlay:     { flex: 1, backgroundColor: "rgba(0,0,0,0.88)", justifyContent: "center", padding: norm(20) },
  modalScroll: { flexGrow: 1, justifyContent: "center" },
  modal:       { maxWidth: norm(420), alignSelf: "center", backgroundColor: PANEL, borderRadius: norm(16), borderWidth: 1, borderColor: BORDER, padding: norm(20), width: "100%", gap: norm(12), alignItems: "center" },

  // Avatar item nel modal
  npcColonna:  { width: "100%", gap: norm(12), alignItems: "center" },
  modalAvatar: { width: norm(80), height: norm(80), borderRadius: norm(12), backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center", borderWidth: 2 },
  modalTitle:  { fontSize: norm(16), fontWeight: "900", letterSpacing: 0.5, textAlign: "center" },
  modalSub:    { color: DIM2, fontSize: norm(11), textAlign: "center" },

  // Box stats nel modal
  modalStatsBox:  { backgroundColor: "rgba(0,0,0,0.5)", borderRadius: norm(8), borderWidth: 1, borderColor: BORDER2, padding: norm(12), width: "100%", gap: norm(8) },
  modalStatRow:   { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  modalStatLabel: { color: DIM2, fontSize: norm(9), fontWeight: "800", letterSpacing: 1 },
  modalStatVal:   { color: TEXT, fontSize: norm(12), fontWeight: "600", flex: 1, textAlign: "right" },

  // Bottoni modal
  modalBtnRow:  { flexDirection: "row", gap: norm(10), width: "100%" },
  btnPrimario:  { flex: 1, backgroundColor: GOLD + "18", borderRadius: norm(8), borderWidth: 1, borderColor: GOLD + "55", paddingVertical: norm(12), alignItems: "center" },
  btnPrimarioTxt: { color: GOLD_LT, fontWeight: "900", fontSize: norm(12), letterSpacing: 0.5 },
  btnSecondario:  { flex: 1, backgroundColor: "rgba(255,255,255,0.03)", borderRadius: norm(8), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", paddingVertical: norm(12), alignItems: "center" },
  btnSecondarioTxt: { color: DIM2, fontWeight: "700", fontSize: norm(12) },
  btnDisabled:    { backgroundColor: "transparent", borderColor: "rgba(255,255,255,0.06)" },

  // Tabella stats comparativa
  statTable:          { backgroundColor: "rgba(0,0,0,0.4)", borderRadius: norm(6), overflow: "hidden", width: "100%", marginTop: norm(4) },
  statTableHead:      { flexDirection: "row", paddingHorizontal: norm(10), paddingVertical: norm(6), borderBottomWidth: 1, borderBottomColor: BORDER2 },
  statTableHeaderTxt: { color: DIM2, fontSize: norm(8), fontWeight: "900", letterSpacing: 0.5, width: norm(38), textAlign: "center" },
  statTableRow:       { flexDirection: "row", paddingHorizontal: norm(10), paddingVertical: norm(7), borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.03)" },
  statTableCell:      { fontSize: norm(11), fontWeight: "700", width: norm(38), textAlign: "center" },

  // Righe shop NPC nel modal
  shopRow:        { flexDirection: "row", alignItems: "center", paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: BORDER2, gap: norm(10), borderLeftWidth: 2, paddingLeft: norm(8) },
  shopEmoji:      { fontSize: norm(20), width: norm(28), textAlign: "center" },
  shopNome:       { fontSize: norm(12), fontWeight: "700" },
  shopEff:        { color: DIM2, fontSize: norm(10) },
  shopDx:         { alignItems: "flex-end", gap: norm(4) },
  shopPrezzo:     { fontSize: norm(11), fontWeight: "800" },
  btnShopCompra:  { backgroundColor: GOLD + "18", paddingHorizontal: norm(10), paddingVertical: norm(5), borderRadius: norm(6), borderWidth: 1, borderColor: GOLD + "55" },
  btnShopCompraTxt: { color: GOLD_LT, fontSize: norm(10), fontWeight: "800" },

  // Azioni NPC locanda
  npcAction:       { backgroundColor: GOLD + "0A", borderRadius: norm(8), borderWidth: 1, borderColor: BORDER, padding: norm(12), width: "100%" },
  npcActionTxt:    { color: GOLD_LT, fontSize: norm(12), fontWeight: "700" },
  npcAcquistatoMsg: { color: VERDE, fontSize: norm(10), fontWeight: "700", textAlign: "center", paddingVertical: norm(6), fontStyle: "italic" },

  // Chiusura modal
  closeBtn:    { marginTop: norm(4), backgroundColor: "rgba(255,255,255,0.03)", paddingVertical: norm(12), borderRadius: norm(8), alignItems: "center", width: "100%", borderWidth: 1, borderColor: "rgba(255,255,255,0.05)" },
  closeBtnTxt: { color: DIM2, fontSize: norm(11), fontWeight: "700", letterSpacing: 0.5 },
});
