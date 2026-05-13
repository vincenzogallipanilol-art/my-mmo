import React, { useState, useRef, useEffect } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, Alert, Dimensions, PixelRatio, Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { useSistemaGioco } from "@/hooks/useSistemaGioco";
import {
  LUOGHI, getLuogoById, getNpcByLuogo, minLivello,
  ELEMENTI_EMOJI, type NpcRecord,
} from "@/lib/data/luoghi";
// Importa ITEMS, fetchItemsFromFirestore e getItemById per gestione Firestore-safe
import { ITEMS, fetchItemsFromFirestore, getItemById } from "@/lib/data/items";
import type { Item } from "@/lib/data/items";
import { checkLevelUp } from "@/lib/firestore";

const { width: W, height: H } = Dimensions.get("window");
// Normalizza le dimensioni in base alla larghezza dello schermo
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG     = "#0A0A0A";
const PANEL  = "#111111";
const GOLD   = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT   = "#F5F5F5";
const DIM    = "#666";
const ROSSO  = "#E74C3C";
const VERDE  = "#27AE60";
const VIOLA  = "#8E44AD";
const PLAT   = "#C0C0C0";

// ── Tipi evento passo ─────────────────────────────────────────
// Definisce le possibili tipologie di evento che si possono incontrare camminando
type EventoPasso =
  | { tipo: "niente";   testo: string }
  | { tipo: "monete";   quantita: number }
  | { tipo: "loot";     item_id: string }
  | { tipo: "npc";      npc_id: string }
  | { tipo: "creatura"; nome: string; luk_creatura: number; loot_id: string; exp: number }
  | { tipo: "mercante"; items: string[] };

// Tipo che rappresenta una creatura nemica
type Creatura = { nome: string; luk: number; exp: number; loot_id: string };

// Mappa delle creature per zona
const CREATURE_ZONA: Record<string, Creatura[]> = {
  Loc_0002: [{ nome: "Ratto di Fogna", luk: 1, exp: 15, loot_id: "itm_01" }, { nome: "Lupo Randagio", luk: 3, exp: 40, loot_id: "itm_02" }, { nome: "Brigante", luk: 4, exp: 80, loot_id: "itm_02" }],
  Loc_0001: [{ nome: "Guardia Rinnegata", luk: 3, exp: 45, loot_id: "itm_02" }, { nome: "Topo di Ferraglia", luk: 1, exp: 12, loot_id: "itm_01" }],
  Loc_0017: [{ nome: "Spettro Errante", luk: 5, exp: 100, loot_id: "itm_02" }, { nome: "Pipistrello Abissale", luk: 2, exp: 35, loot_id: "itm_01" }],
};

// Estrae un elemento casuale da un array
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

// Restituisce le creature disponibili per la zona indicata
function getCreature(loc: string): Creatura[] { return CREATURE_ZONA[loc] ?? CREATURE_ZONA["Loc_0002"]; }

// Recupera un item per ID usando getItemById (Firestore-safe), con fallback al primo elemento
function getItem(id: string) {
  const item = getItemById(id);
  return item ?? ITEMS[0];
}

// Restituisce un item casuale dalla lista ITEMS caricata; restituisce null se la lista è vuota
function pickItem(): Item | null {
  if (!ITEMS || ITEMS.length === 0) return null;
  return ITEMS[Math.floor(Math.random() * ITEMS.length)];
}

// Colori per i cerchi delle stories degli NPC
const STORY_COLORS = ["#8B0000","#1A3A5C","#2D4A1E","#4A2060","#5C3A1A","#1A4A4A"];

export default function Home() {
  const { personaggio, aggiornaStat } = useAuth();
  useSistemaGioco();

  // Stato che indica se gli items da Firestore sono stati caricati
  const [itemsLoaded, setItemsLoaded]   = useState(false);

  const [showMappa,   setShowMappa]   = useState(false);
  const [showNpc,     setShowNpc]     = useState(false);
  const [showInfo,    setShowInfo]    = useState(false);
  const [showProfilo, setShowProfilo] = useState(false);
  const [npcSel,      setNpcSel]      = useState<NpcRecord | null>(null);
  const [risultato,   setRisultato]   = useState<EventoPasso | null>(null);
  const [viaggioMsg,  setViaggioMsg]  = useState<string | null>(null);
  const [tickAttivo,  setTickAttivo]  = useState(false);
  const [fuoriMura,   setFuoriMura]   = useState(false);
  const progresso = useRef(new Animated.Value(0)).current;

  // Carica gli items da Firestore al mount del componente; blocca il gioco finché non sono pronti
  useEffect(() => {
    let mounted = true;
    (async () => {
      await fetchItemsFromFirestore();
      if (mounted) setItemsLoaded(true);
    })();
    return () => { mounted = false; };
  }, []);

  const p                 = personaggio;
  const livelloAttuale    = p?.livello ?? 1;
  const idLuogoAttuale    = p?.loc_attuale ?? "Loc_0002";
  const luogo             = getLuogoById(idLuogoAttuale);
  const npcPresenti       = getNpcByLuogo(idLuogoAttuale);
  const morto             = (p?.hp ?? 1) <= 0;
  const isSafeZone        = (luogo?.safe_zone ?? false) && !fuoriMura;
  const luoghiAccessibili = LUOGHI.filter((l) => minLivello(l) <= livelloAttuale);

  const npcIds     = new Set(npcPresenti.map((n) => n.id));
  const questLuogo = Array.from(new Set((p?.quest_attive ?? []).filter((q) => npcIds.has(q))));

  // ── Valori derivati personaggio ──
  const hpPerc   = p ? Math.max(0, Math.min(100, (p.hp / p.hp_max) * 100)) : 0;
  const vigPerc  = p ? Math.max(0, Math.min(100, (p.vigore / p.vigore_max) * 100)) : 0;
  const manaPerc = p ? Math.max(0, Math.min(100, (p.mana / p.mana_max) * 100)) : 0;
  const expMax   = p?.livello ? p.livello * 100 : 100;
  const expPerc  = p ? Math.min(100, (p.exp / expMax) * 100) : 0;

  // ── Navigazione verso un luogo ──
  async function viaggiaVers(id: string) {
    const dest = getLuogoById(id);
    if (!dest) return;
    setShowMappa(false);
    setFuoriMura(false);
    await aggiornaStat({ loc_attuale: id });
    setViaggioMsg(`Sei arrivato a ${dest.nome}! 🗺️`);
    setTimeout(() => setViaggioMsg(null), 3000);
  }

  // ── Esce dalle mura della città attuale ──
  function usciFuoriMura() {
    setShowMappa(false);
    setFuoriMura(true);
    setViaggioMsg(`Sei uscito fuori dalle mura di ${luogo?.nome}. ⚠️ Zona pericolosa attiva.`);
    setTimeout(() => setViaggioMsg(null), 3500);
  }

  // ── Cura il personaggio dall'NPC medico ──
  async function guarisci() {
    if (!p || p.argento < 50) { Alert.alert("Argento insufficiente", "Servono 50 Ag."); return; }
    await aggiornaStat({ hp: p.hp_max, argento: p.argento - 50 });
    Alert.alert("Guarita!", "HP al 100%. -50 Ag.");
  }

  // ── Aggiunge un item all'inventario del personaggio ──
  function addItem(itemId: string) {
    if (!p) return [];
    const inv = [...p.inventario];
    const idx = inv.findIndex((s) => s.id_item === itemId);
    if (idx >= 0) inv[idx] = { ...inv[idx], quantita: inv[idx].quantita + 1 };
    else inv.push({ id_item: itemId, quantita: 1, assicurato: false });
    return inv;
  }

  // ── Aggiunge esperienza e controlla il level up ──
  async function addExp(exp: number) {
    if (!p) return;
    const stato = checkLevelUp({ ...p, exp: p.exp + exp });
    const oldLv = p.livello;
    await aggiornaStat(stato);
    if ((stato.livello ?? p.livello) > oldLv) Alert.alert("🎉 Level Up!", `Livello ${stato.livello}!`);
  }

  // ── Genera un evento casuale al passo ──
  function genera(): EventoPasso {
    if (!p) return { tipo: "niente", testo: "Cammini tranquillamente." };
    const r   = Math.random();
    const loc = idLuogoAttuale;

    // Evento tranquillo senza conseguenze
    if (r < 0.20) return { tipo: "niente", testo: pick(["Cammini tranquillamente.", "Niente di insolito.", "Una brezza fresca ti accompagna."]) };

    // Trovate monete
    if (r < 0.35) return { tipo: "monete", quantita: Math.floor(Math.random() * 20) + 5 };

    // Loot casuale — usa pickItem per sicurezza Firestore
    if (r < 0.53) {
      const item = pickItem();
      if (!item) return { tipo: "niente", testo: "Non trovi nulla." };
      return { tipo: "loot", item_id: item.id };
    }

    // Creatura o NPC in base alla zona
    if (r < 0.68) {
      if (!isSafeZone) {
        const c = pick(getCreature(loc));
        return { tipo: "creatura", nome: c.nome, luk_creatura: c.luk, loot_id: c.loot_id, exp: c.exp };
      }
      if (npcPresenti.length > 0) return { tipo: "npc", npc_id: pick(npcPresenti).id };
      return { tipo: "monete", quantita: Math.floor(Math.random() * 15) + 5 };
    }

    // NPC in zona
    if (r < 0.80) {
      if (npcPresenti.length === 0) return { tipo: "monete", quantita: Math.floor(Math.random() * 15) + 5 };
      return { tipo: "npc", npc_id: pick(npcPresenti).id };
    }

    // Seconda possibilità creatura o loot
    if (r < 0.92) {
      if (!isSafeZone) {
        const c = pick(getCreature(loc));
        return { tipo: "creatura", nome: c.nome, luk_creatura: c.luk, loot_id: c.loot_id, exp: c.exp };
      }
      const item = pickItem();
      if (!item) return { tipo: "niente", testo: "Non trovi nulla." };
      return { tipo: "loot", item_id: item.id };
    }

    // Mercante ambulante con 3 item casuali — filtra null
    const mercanteItems = Array.from({ length: 3 })
      .map(() => pickItem())
      .filter((i): i is Item => i !== null);

    return { tipo: "mercante", items: mercanteItems.map((i) => i.id) };
  }

  // ── Avvia l'animazione del passo e genera l'evento ──
  function faiUnPasso() {
    if (tickAttivo || !p) return;
    setRisultato(null);
    setTickAttivo(true);
    progresso.setValue(0);
    Animated.timing(progresso, { toValue: 1, duration: 2000, useNativeDriver: false })
      .start(() => setRisultato(genera()));
  }

  // ── Chiude il pannello evento e resetta lo stato del passo ──
  function chiudi() { setTickAttivo(false); progresso.setValue(0); setRisultato(null); }

  // ── Raccoglie monete trovate ──
  async function onMonete(q: number) { if (p) await aggiornaStat({ argento: p.argento + q }); chiudi(); }

  // ── Raccoglie loot trovato ──
  async function onLoot(id: string) { if (p) await aggiornaStat({ inventario: addItem(id) }); chiudi(); }

  // ── Accetta una quest da un NPC ──
  async function onQuest(npcId: string) {
    if (!p) return;
    const npc = npcPresenti.find((n) => n.id === npcId);
    const questId = `quest_npc_${npcId}_${Date.now()}`;
    await aggiornaStat({ quest_attive: [...(p.quest_attive ?? []), questId] });
    Alert.alert("Quest accettata!", `Hai accettato la missione di ${npc?.nome ?? "NPC"}.`);
    chiudi();
  }

  // ── Avvia la schermata di battaglia con la creatura incontrata ──
  function onCombatti(ev: Extract<EventoPasso, { tipo: "creatura" }>) {
    chiudi();
    router.push({ pathname: "/menu-principale/Battaglia", params: { nome: ev.nome } });
  }

  // ── Tenta la fuga dalla creatura incontrata ──
  async function onFuggi(ev: Extract<EventoPasso, { tipo: "creatura" }>) {
    if (!p) return;
    if (p.luk > ev.luk_creatura) Alert.alert("Fuga!", "Sei scappato!");
    else { await aggiornaStat({ hp: Math.max(0, p.hp - 5) }); Alert.alert("Fuga fallita!", "-5 HP."); }
    chiudi();
  }

  // ── Acquista un item dal mercante ambulante ──
  async function onMercante(id: string, prezzo: number) {
    if (!p) return;
    if (p.argento < prezzo) { Alert.alert("Argento insufficiente", `Servono ${prezzo} Ag.`); return; }
    await aggiornaStat({ argento: p.argento - prezzo, inventario: addItem(id) });
    chiudi();
  }

  // Interpola la larghezza della barra di progresso durante il passo
  const barWidth = progresso.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });

  // Blocca il render se il personaggio non è caricato
  if (!p) return <View style={s.container} />;

  // Mostra schermata di caricamento finché gli items non sono pronti da Firestore
  if (!itemsLoaded) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ color: "#fff" }}>Caricamento mondo...</Text>
      </View>
    );
  }

  // ── Rendering del pannello evento in base al tipo ──
  function renderEvento() {
    if (!risultato) {
      return (
        <View style={s.eventoIdle}>
          {tickAttivo
            ? <Text style={s.eventoIdleTxt}>🚶 In cammino…</Text>
            : <>
                <Ionicons name="compass-outline" size={norm(32)} color="#2A2A2A" />
                <Text style={s.eventoIdleTxt}>Premi il pulsante per esplorare</Text>
              </>
          }
        </View>
      );
    }

    const ev = risultato;

    // Evento tranquillo: si chiude automaticamente dopo 1.8 secondi
    if (ev.tipo === "niente") {
      setTimeout(() => { if (risultato?.tipo === "niente") chiudi(); }, 1800);
      return (
        <View style={s.eventoContent}>
          <Text style={s.eventoEmoji}>🌿</Text>
          <Text style={s.eventoTitolo}>Passo tranquillo</Text>
          <Text style={s.eventoDescr}>Niente di insolito.</Text>
        </View>
      );
    }

    // Evento monete: mostra la quantità trovata con pulsante raccolta
    if (ev.tipo === "monete") return (
      <View style={s.eventoContent}>
        <Text style={s.eventoEmoji}>🪙</Text>
        <Text style={s.eventoTitolo}>Monete trovate!</Text>
        <Text style={s.eventoDescr}>Hai trovato <Text style={{ color: GOLD, fontWeight: "800" }}>{ev.quantita} argento</Text>!</Text>
        <TouchableOpacity style={s.btnAzione} onPress={() => onMonete(ev.quantita)}>
          <Text style={s.btnAzioneTxt}>Raccogli</Text>
        </TouchableOpacity>
      </View>
    );

    // Evento loot: mostra l'oggetto trovato con pulsante raccolta
    if (ev.tipo === "loot") {
      const item = getItem(ev.item_id);
      return (
        <View style={s.eventoContent}>
          <Text style={s.eventoEmoji}>{item.emoji}</Text>
          <Text style={s.eventoTitolo}>Loot!</Text>
          <Text style={s.eventoDescr}>{item.nome}</Text>
          <Text style={s.eventoSub}>{item.effetto}</Text>
          <TouchableOpacity style={s.btnAzione} onPress={() => onLoot(ev.item_id)}>
            <Text style={s.btnAzioneTxt}>Prendi</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // Evento NPC: offre una missione con scelta accetta/ignora
    if (ev.tipo === "npc") {
      const npc = npcPresenti.find((n) => n.id === ev.npc_id);
      if (!npc) return null;
      return (
        <View style={s.eventoContent}>
          <Text style={s.eventoEmoji}>{npc.emoji}</Text>
          <Text style={s.eventoTitolo}>{npc.nome}</Text>
          <Text style={s.eventoDescr}>{npc.ruolo} ti offre una missione</Text>
          <View style={s.eventoActions}>
            <TouchableOpacity style={s.btnAzioneHalf} onPress={() => onQuest(ev.npc_id)}>
              <Text style={s.btnAzioneTxt}>Accetta</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.btnAzioneHalf, s.btnSecondario]} onPress={chiudi}>
              <Text style={[s.btnAzioneTxt, { color: DIM }]}>Ignora</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    // Evento creatura: mostra le opzioni combatti o fuggi
    if (ev.tipo === "creatura") return (
      <View style={s.eventoContent}>
        <Text style={s.eventoEmoji}>⚔️</Text>
        <Text style={s.eventoTitolo}>{ev.nome}</Text>
        <Text style={s.eventoDescr}>Una creatura ti blocca il cammino!</Text>
        <Text style={s.eventoSub}>LUK {ev.luk_creatura} · EXP +{ev.exp}</Text>
        <View style={s.eventoActions}>
          <TouchableOpacity style={s.btnAzioneHalf} onPress={() => onCombatti(ev)}>
            <Text style={s.btnAzioneTxt}>⚔️ Combatti</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.btnAzioneHalf, s.btnSecondario]} onPress={() => onFuggi(ev)}>
            <Text style={[s.btnAzioneTxt, { color: DIM }]}>🏃 Fuggi</Text>
          </TouchableOpacity>
        </View>
      </View>
    );

    // Evento mercante: mostra 3 item scontati acquistabili
    if (ev.tipo === "mercante") return (
      <View style={s.eventoContent}>
        <Text style={s.eventoEmoji}>🧑‍🤝‍🧑</Text>
        <Text style={s.eventoTitolo}>Mercante ambulante</Text>
        <Text style={s.eventoSub}>Prezzi scontati del 30%!</Text>
        {ev.items.map((itemId, i) => {
          const item = getItem(itemId);
          const prezzo = Math.floor(item.prezzo_oro * 0.7);
          return (
            <View key={`m-${itemId}-${i}`} style={s.mercanteRow}>
              <Text style={s.mercanteEmoji}>{item.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.mercanteNome}>{item.nome}</Text>
                <Text style={s.mercantePz}>🪙 {prezzo} Ag</Text>
              </View>
              <TouchableOpacity style={s.btnMercante} onPress={() => onMercante(itemId, prezzo)}>
                <Text style={s.btnAzioneTxt}>Compra</Text>
              </TouchableOpacity>
            </View>
          );
        })}
        <TouchableOpacity style={[s.btnAzione, { marginTop: norm(8) }]} onPress={chiudi}>
          <Text style={[s.btnAzioneTxt, { color: DIM }]}>Vai via</Text>
        </TouchableOpacity>
      </View>
    );

    return null;
  }

  return (
    <View style={s.container}>

      {/* ══════════════════════════════════════════
          WORLD CANVAS — immagine full-width del luogo
          con stats sinistra e valute destra in overlay
      ══════════════════════════════════════════ */}
      <View style={s.worldCanvas}>
        {/* Gradiente scuro in alto */}
        <View style={s.canvasGradTop} pointerEvents="none" />
        {/* Gradiente scuro in basso */}
        <View style={s.canvasGradBottom} pointerEvents="none" />

        {/* Nome città centrato in overlay — tap apre info luogo */}
        <TouchableOpacity style={s.cityNameContainer} onPress={() => setShowInfo(true)} activeOpacity={0.8}>
          <Text style={s.cityName}>{luogo?.nome ?? "Posizione sconosciuta"}</Text>
          <Text style={s.cityMeta}>{luogo?.tipo} · {isSafeZone ? "✓ Sicura" : "⚠ Pericolosa"}</Text>
        </TouchableOpacity>

        {/* Pulsante Mappa — piccolo e circolare, accanto al nome città */}
        <TouchableOpacity style={s.mappaBtn} onPress={() => setShowMappa(true)}>
          <Text style={s.mappaBtnIcon}>🗺️</Text>
        </TouchableOpacity>

        {/* Sinistra: Stats circolari HP/VIG/MANA */}
        <View style={s.statsLeft} pointerEvents="none">
          <StatCircle label="HP"  value={hpPerc}  color={ROSSO}  />
          <StatCircle label="VIG" value={vigPerc}  color={VERDE}  />
          <StatCircle label="MAN" value={manaPerc} color="#4A90D9" />
        </View>

        {/* Destra: Badge valute Argento/Oro/Diamanti */}
        <View style={s.currencyRight} pointerEvents="none">
          <CurrencyBadge emoji="🪙" value={p.argento ?? 0}  color="#C0C0C0" />
          <CurrencyBadge emoji="💰" value={p.oro ?? 0}      color={GOLD}    />
          <CurrencyBadge emoji="💎" value={p.diamanti ?? 0} color="#4FC3F7" />
        </View>

        {/* Banner messaggio di viaggio */}
        {viaggioMsg && (
          <View style={s.canvasBanner}>
            <Text style={s.canvasBannerTxt}>{viaggioMsg}</Text>
          </View>
        )}
        {/* Banner morte per fame */}
        {morto && (
          <View style={[s.canvasBanner, { borderColor: ROSSO, backgroundColor: "rgba(26,0,0,0.9)" }]}>
            <Text style={[s.canvasBannerTxt, { color: ROSSO }]}>💀 Sei morto di fame — mangia!</Text>
          </View>
        )}

        {/* Pannello evento — overlay al centro del canvas */}
        <View style={s.eventoOverlay}>
          {renderEvento()}
        </View>
      </View>

      {/* ══════════════════════════════════════════
          ACTION HUB — stories NPC + passo
      ══════════════════════════════════════════ */}
      <View style={s.actionHub}>

        {/* Stories NPC — scrollabile orizzontalmente */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={s.storiesScroll}
          contentContainerStyle={s.storiesContent}
        >
          {npcPresenti.length === 0
            ? <Text style={s.storiesEmpty}>Nessun NPC in zona</Text>
            : npcPresenti.map((npc, i) => (
                <TouchableOpacity
                  key={npc.id}
                  style={s.storyItem}
                  onPress={() => setNpcSel(npc)}
                >
                  <View style={[s.storyRing, { borderColor: STORY_COLORS[i % STORY_COLORS.length] }]}>
                    <View style={[s.storyCircle, { backgroundColor: STORY_COLORS[i % STORY_COLORS.length] + "44" }]}>
                      <Text style={s.storyEmoji}>{npc.emoji}</Text>
                    </View>
                  </View>
                  <Text style={s.storyLabel} numberOfLines={1}>{npc.nome.split(" ")[0]}</Text>
                </TouchableOpacity>
              ))
          }
        </ScrollView>

        {/* Pulsante Fai un Passo con barra di progresso */}
        <View style={s.passoContainer}>
          {tickAttivo && (
            <View style={s.progressoTrack}>
              <Animated.View style={[s.progressoFill, { width: barWidth }]} />
            </View>
          )}
          <TouchableOpacity
            style={[s.btnPasso, tickAttivo && s.btnPassoDis]}
            onPress={faiUnPasso}
            disabled={tickAttivo}
          >
            <Text style={s.btnPassoTxt}>🚶 Fai un Passo</Text>
          </TouchableOpacity>
        </View>

      </View>

      {/* ══ MODAL PROFILO PERSONAGGIO ══ */}
      <Modal visible={showProfilo} transparent animationType="fade" onRequestClose={() => setShowProfilo(false)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <View style={s.profiloHeader}>
              <View style={s.profiloAvatarLarge}>
                <Text style={{ fontSize: norm(32) }}>
                  {p.razza === "Elfo" ? "🧝" : p.razza === "Nano" ? "⛏️" : p.razza === "Orco" ? "👹" : p.razza === "Non Morto" ? "💀" : "⚔️"}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: norm(12) }}>
                <Text style={s.profiloNome}>{p.nome ?? "Eroe"}</Text>
                <Text style={s.profiloRazza}>{p.razza} · LV. {livelloAttuale}</Text>
              </View>
            </View>
            <Text style={s.sectionLabel}>⚔️ STATISTICHE</Text>
            <View style={s.statsGrid}>
              {[
                { k: "FOR", v: p.forza ?? 0 },
                { k: "INT", v: p.intelligenza ?? 0 },
                { k: "VEL", v: p.velocita ?? 0 },
                { k: "RES", v: p.resistenza ?? 0 },
                { k: "LUK", v: p.luk ?? 0 },
              ].map(({ k, v }) => (
                <View key={k} style={s.statChip}>
                  <Text style={s.statChipKey}>{k}</Text>
                  <Text style={s.statChipVal}>{v}</Text>
                </View>
              ))}
            </View>
            <Text style={s.sectionLabel}>🛡️ EQUIPAGGIAMENTO</Text>
            {(p.equipaggiamento && Object.keys(p.equipaggiamento).length > 0)
              ? Object.entries(p.equipaggiamento).map(([slot, nome]) => (
                  <View key={slot} style={s.equipRow}>
                    <Text style={s.equipSlot}>{slot.toUpperCase()}</Text>
                    <Text style={s.equipNome}>{nome as string}</Text>
                  </View>
                ))
              : <Text style={s.modalSub}>Nessun elemento equipaggiato.</Text>
            }
            <Text style={s.sectionLabel}>💰 VALUTE</Text>
            <View style={s.valutaRow}>
              <View style={s.valutaChip}>
                <Text style={s.valutaEmoji}>🪙</Text>
                <Text style={s.valutaVal}>{p.argento ?? 0}</Text>
                <Text style={s.valutaLabel}>Argento</Text>
              </View>
              <View style={s.valutaChip}>
                <Text style={s.valutaEmoji}>💰</Text>
                <Text style={s.valutaVal}>{p.oro ?? 0}</Text>
                <Text style={s.valutaLabel}>Oro</Text>
              </View>
              <View style={s.valutaChip}>
                <Text style={s.valutaEmoji}>💎</Text>
                <Text style={s.valutaVal}>{p.diamanti ?? 0}</Text>
                <Text style={s.valutaLabel}>Diamanti</Text>
              </View>
            </View>
            <TouchableOpacity style={s.closeBtn} onPress={() => setShowProfilo(false)}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══ MODAL INFO LUOGO ══ */}
      <Modal visible={showInfo} transparent animationType="fade" onRequestClose={() => setShowInfo(false)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.modalTitle}>{luogo?.emoji} {luogo?.nome}</Text>
            <Text style={s.sectionLabel}>⚗️ Elementi</Text>
            <View style={s.elementiRow}>
              {(luogo?.elementi ?? []).map((el) => (
                <View key={el} style={s.elChip}>
                  <Text style={s.elEmoji}>{ELEMENTI_EMOJI[el] ?? "✨"}</Text>
                  <Text style={s.elTxt}>{el}</Text>
                </View>
              ))}
            </View>
            <Text style={s.sectionLabel}>☠️ Corruzione</Text>
            <View style={s.percRow}>
              <View style={s.percTrack}>
                <View style={[s.percFill, { width: `${luogo?.corruzione ?? 0}%` as `${number}%`, backgroundColor: VIOLA }]} />
              </View>
              <Text style={[s.percTxt, { color: VIOLA }]}>{luogo?.corruzione ?? 0}%</Text>
            </View>
            {(luogo?.religione ?? "N/A") !== "N/A" && (
              <>
                <Text style={s.sectionLabel}>🙏 Fedeli — {luogo?.religione}</Text>
                <View style={s.percRow}>
                  <View style={s.percTrack}>
                    <View style={[s.percFill, { width: `${luogo?.fedeli ?? 0}%` as `${number}%`, backgroundColor: GOLD }]} />
                  </View>
                  <Text style={[s.percTxt, { color: GOLD }]}>{luogo?.fedeli ?? 0}%</Text>
                </View>
              </>
            )}
            <Text style={s.sectionLabel}>📜 Quest attive qui</Text>
            {questLuogo.length === 0
              ? <Text style={s.modalSub}>Nessuna quest attiva in questo luogo.</Text>
              : questLuogo.map((qId) => {
                  const npc = npcPresenti.find((n) => n.id === qId);
                  return (
                    <View key={qId} style={s.questRow}>
                      <Text style={s.questEmoji}>{npc?.emoji ?? "📜"}</Text>
                      <Text style={s.questTxt}>{npc ? `Quest da ${npc.nome}` : qId}</Text>
                    </View>
                  );
                })
            }
            <View style={s.infoBox}>
              <Text style={s.infoText}>⚑ Fazione: {luogo?.fazione !== "N/A" ? luogo?.fazione : "Nessuna"}</Text>
              <Text style={s.infoText}>{isSafeZone ? "✓ Zona Sicura" : "⚠ Zona Pericolosa"}</Text>
            </View>
            <TouchableOpacity style={s.closeBtn} onPress={() => setShowInfo(false)}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══ MODAL MAPPA ══ */}
      <Modal visible={showMappa} transparent animationType="slide" onRequestClose={() => setShowMappa(false)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.modalTitle}>🗺️ Mappa — Lv. {livelloAttuale}</Text>
            <ScrollView>
              {luoghiAccessibili.map((l) => {
                const isCurrent = l.id === idLuogoAttuale;
                return (
                  <TouchableOpacity
                    key={l.id}
                    style={[s.rowItem, isCurrent && s.rowItemCurrent]}
                    onPress={() => {
                      if (isCurrent) { if (l.safe_zone) usciFuoriMura(); }
                      else { viaggiaVers(l.id); }
                    }}
                  >
                    <Text style={s.rowEmoji}>{l.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.rowNome}>{l.nome}</Text>
                      <Text style={s.rowSub}>{l.tipo} · Lv. {l.livello} · {l.meteo}</Text>
                      {isCurrent && l.safe_zone && (
                        <Text style={s.rowSubHint}>Tocca di nuovo per uscire fuori le mura</Text>
                      )}
                    </View>
                    {!l.safe_zone && <Ionicons name="warning" size={norm(14)} color={ROSSO} />}
                  </TouchableOpacity>
                );
              })}
              {luoghiAccessibili.length === 0 && <Text style={s.modalSub}>Nessuna destinazione disponibile.</Text>}
            </ScrollView>
            <TouchableOpacity style={s.closeBtn} onPress={() => setShowMappa(false)}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══ MODAL NPC LIST ══ */}
      <Modal visible={showNpc} transparent animationType="slide" onRequestClose={() => setShowNpc(false)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.modalTitle}>💬 NPC a {luogo?.nome}</Text>
            <ScrollView>
              {npcPresenti.map((npc) => (
                <TouchableOpacity
                  key={npc.id}
                  style={s.rowItem}
                  onPress={() => { setShowNpc(false); setNpcSel(npc); }}
                >
                  <Text style={s.rowEmoji}>{npc.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.rowNome}>{npc.nome}</Text>
                    <Text style={s.rowSub}>{npc.ruolo} · {npc.orario}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={norm(14)} color={DIM} />
                </TouchableOpacity>
              ))}
              {npcPresenti.length === 0 && <Text style={s.modalSub}>Non sembra esserci nessuno qui.</Text>}
            </ScrollView>
            <TouchableOpacity style={s.closeBtn} onPress={() => setShowNpc(false)}>
              <Text style={s.closeBtnTxt}>Indietro</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══ MODAL NPC DETTAGLIO (solo dialogo e azione cura per npc_aria) ══ */}
      <Modal visible={!!npcSel} transparent animationType="fade" onRequestClose={() => setNpcSel(null)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            {npcSel && (
              <>
                <Text style={s.modalTitle}>{npcSel.emoji} {npcSel.nome}</Text>
                <Text style={s.modalBody}>{npcSel.dialogo}</Text>
                {/* Azione speciale per l'NPC medico */}
                {npcSel.id === "npc_aria" && (
                  <TouchableOpacity style={s.npcAction} onPress={() => { setNpcSel(null); guarisci(); }}>
                    <Text style={s.npcActionTxt}>💊 Cura HP al 100% — 50 Ag</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
            <TouchableOpacity style={s.closeBtn} onPress={() => setNpcSel(null)}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

// ── Componente cerchio statistico con arco colorato approssimato ──
function StatCircle({ label, value, color }: { label: string; value: number; color: string }) {
  const size = norm(44);
  return (
    <View style={{ alignItems: "center", marginBottom: norm(6) }}>
      <View style={{ width: size, height: size, position: "relative", alignItems: "center", justifyContent: "center" }}>
        {/* Cerchio di sfondo semitrasparente */}
        <View style={{
          position: "absolute",
          width: size, height: size,
          borderRadius: size / 2,
          borderWidth: norm(3),
          borderColor: color + "33",
        }} />
        {/* Arco colorato approssimato con i bordi del cerchio */}
        <View style={{
          position: "absolute",
          width: size, height: size,
          borderRadius: size / 2,
          borderWidth: norm(3),
          borderColor: "transparent",
          borderTopColor: value > 0 ? color : "transparent",
          borderRightColor: value > 25 ? color : "transparent",
          borderBottomColor: value > 50 ? color : "transparent",
          borderLeftColor: value > 75 ? color : "transparent",
          transform: [{ rotate: "-45deg" }],
        }} />
        {/* Percentuale al centro */}
        <Text style={{ color: color, fontSize: norm(9), fontWeight: "800" }}>{Math.round(value)}%</Text>
      </View>
      {/* Label sotto il cerchio */}
      <Text style={{ color: color, fontSize: norm(8), fontWeight: "700", letterSpacing: 0.5, marginTop: norm(2) }}>{label}</Text>
    </View>
  );
}

// ── Componente badge valuta con emoji e valore abbreviato ──
function CurrencyBadge({ emoji, value, color }: { emoji: string; value: number; color: string }) {
  return (
    <View style={s.currencyBadge}>
      <Text style={s.currencyEmoji}>{emoji}</Text>
      <Text style={[s.currencyVal, { color }]}>{value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  // ── World Canvas ──────────────────────────────────────────────
  worldCanvas: {
    flex: 1,
    backgroundColor: "#0D0D0D",
    position: "relative",
    overflow: "hidden",
  },
  canvasGradTop: {
    position: "absolute",
    top: 0, left: 0, right: 0,
    height: norm(80),
    backgroundColor: "rgba(0,0,0,0.5)",
    zIndex: 1,
  },
  canvasGradBottom: {
    position: "absolute",
    bottom: 0, left: 0, right: 0,
    height: norm(80),
    backgroundColor: "rgba(0,0,0,0.5)",
    zIndex: 1,
  },
  cityNameContainer: {
    position: "absolute",
    top: norm(12),
    left: 0, right: 0,
    alignItems: "center",
    zIndex: 2,
  },
  cityName: {
    color: TEXT,
    fontSize: norm(20),
    fontWeight: "800",
    letterSpacing: 2,
    textShadowColor: "rgba(0,0,0,0.9)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
    textTransform: "uppercase",
  },
  cityMeta: {
    color: GOLD + "AA",
    fontSize: norm(9),
    letterSpacing: 1,
    marginTop: norm(2),
    textShadowColor: "rgba(0,0,0,0.9)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  mappaBtn: {
    position: "absolute",
    top: norm(10),
    right: norm(12),
    zIndex: 3,
    width: norm(30),
    height: norm(30),
    borderRadius: norm(15),
    backgroundColor: "rgba(10,10,10,0.8)",
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  mappaBtnIcon: { fontSize: norm(14) },

  // Stats circolari sinistra
  statsLeft: {
    position: "absolute",
    left: norm(10),
    top: norm(60),
    zIndex: 2,
    gap: norm(2),
  },

  // Valute destra
  currencyRight: {
    position: "absolute",
    right: norm(10),
    top: norm(60),
    zIndex: 2,
    alignItems: "flex-end",
    gap: norm(4),
  },
  currencyBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: norm(4),
    backgroundColor: "rgba(10,10,10,0.75)",
    borderRadius: norm(10),
    paddingHorizontal: norm(8),
    paddingVertical: norm(3),
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  currencyEmoji: { fontSize: norm(12) },
  currencyVal:   { fontSize: norm(11), fontWeight: "800" },

  // Banner in canvas
  canvasBanner: {
    position: "absolute",
    bottom: norm(10),
    left: norm(10),
    right: norm(10),
    zIndex: 3,
    backgroundColor: "rgba(10,42,10,0.9)",
    padding: norm(7),
    borderRadius: 8,
    borderWidth: 1,
    borderColor: VERDE,
  },
  canvasBannerTxt: { color: VERDE, textAlign: "center", fontSize: norm(11) },

  // Evento overlay al centro del canvas
  eventoOverlay: {
    position: "absolute",
    top: norm(80),
    left: norm(60),
    right: norm(60),
    bottom: norm(60),
    zIndex: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  eventoIdle:    { alignItems: "center", gap: norm(8) },
  eventoIdleTxt: { color: "#333", fontSize: norm(11), textAlign: "center" },
  eventoContent: { width: "100%", alignItems: "center", gap: norm(6), backgroundColor: "rgba(10,10,10,0.85)", borderRadius: 12, borderWidth: 1, borderColor: BORDER, padding: norm(12) },
  eventoEmoji:   { fontSize: norm(36) },
  eventoTitolo:  { color: GOLD, fontSize: norm(14), fontWeight: "800", textAlign: "center" },
  eventoDescr:   { color: TEXT, fontSize: norm(12), textAlign: "center", lineHeight: 18 },
  eventoSub:     { color: DIM, fontSize: norm(10), textAlign: "center" },
  eventoActions: { flexDirection: "row", gap: norm(8), marginTop: norm(4), width: "100%" },
  btnAzione:     { backgroundColor: GOLD + "20", borderRadius: 8, borderWidth: 1, borderColor: GOLD + "50", paddingVertical: norm(10), paddingHorizontal: norm(16), alignItems: "center", marginTop: norm(4) },
  btnAzioneHalf: { flex: 1, backgroundColor: GOLD + "20", borderRadius: 8, borderWidth: 1, borderColor: GOLD + "50", paddingVertical: norm(10), alignItems: "center" },
  btnSecondario: { backgroundColor: "#1A1A1A", borderColor: "#2A2A2A" },
  btnAzioneTxt:  { color: GOLD, fontSize: norm(12), fontWeight: "700" },
  mercanteRow:   { flexDirection: "row", alignItems: "center", width: "100%", paddingVertical: norm(5), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  mercanteEmoji: { fontSize: norm(16), marginRight: norm(8) },
  mercanteNome:  { color: TEXT, fontSize: norm(11), fontWeight: "600" },
  mercantePz:    { color: DIM, fontSize: norm(9) },
  btnMercante:   { backgroundColor: GOLD + "20", borderRadius: 6, borderWidth: 1, borderColor: GOLD + "50", paddingVertical: norm(5), paddingHorizontal: norm(8) },

  // ── Action Hub ────────────────────────────────────────────────
  actionHub: {
    backgroundColor: BG,
    borderTopWidth: 1,
    borderTopColor: "rgba(212,175,55,0.1)",
    paddingTop: norm(8),
  },
  storiesScroll:  { flexGrow: 0, marginBottom: norm(8) },
  storiesContent: { paddingHorizontal: norm(12), gap: norm(12) },
  storiesEmpty:   { color: DIM, fontSize: norm(11), paddingVertical: norm(10), paddingHorizontal: norm(4) },
  storyItem:      { alignItems: "center", gap: norm(4), width: norm(52) },
  storyRing:      { width: norm(44), height: norm(44), borderRadius: norm(22), borderWidth: 2, padding: 2, alignItems: "center", justifyContent: "center" },
  storyCircle:    { width: norm(36), height: norm(36), borderRadius: norm(18), alignItems: "center", justifyContent: "center" },
  storyEmoji:     { fontSize: norm(18) },
  storyLabel:     { color: TEXT, fontSize: norm(9), fontWeight: "600", textAlign: "center" },

  // Passo
  passoContainer: { paddingHorizontal: norm(16), paddingBottom: norm(10) },
  progressoTrack: { height: norm(3), backgroundColor: "#1A1A1A", borderRadius: 2, marginBottom: norm(6), overflow: "hidden" },
  progressoFill:  { height: "100%", backgroundColor: GOLD },
  btnPasso:       { backgroundColor: GOLD, borderRadius: 12, paddingVertical: norm(14), alignItems: "center" },
  btnPassoDis:    { opacity: 0.5 },
  btnPassoTxt:    { color: "#000", fontWeight: "800", fontSize: norm(14) },

  // ── Profilo ───────────────────────────────────────────────────
  profiloHeader: { flexDirection: "row", alignItems: "center", marginBottom: norm(12) },
  profiloAvatarLarge: {
    width: norm(56), height: norm(56), borderRadius: norm(28),
    borderWidth: 2, borderColor: GOLD,
    backgroundColor: "#1A1A1A",
    alignItems: "center", justifyContent: "center",
  },
  profiloNome:  { color: GOLD, fontSize: norm(18), fontWeight: "800" },
  profiloRazza: { color: DIM, fontSize: norm(12), marginTop: norm(2) },
  statsGrid:    { flexDirection: "row", flexWrap: "wrap", gap: norm(6), marginBottom: norm(6) },
  statChip:     { backgroundColor: "#1A1A1A", borderRadius: 8, borderWidth: 1, borderColor: BORDER, paddingHorizontal: norm(10), paddingVertical: norm(6), alignItems: "center", minWidth: norm(52) },
  statChipKey:  { color: DIM, fontSize: norm(9), fontWeight: "700", letterSpacing: 1 },
  statChipVal:  { color: GOLD, fontSize: norm(16), fontWeight: "800" },
  equipRow:     { flexDirection: "row", justifyContent: "space-between", paddingVertical: norm(5), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  equipSlot:    { color: DIM, fontSize: norm(10), fontWeight: "700", letterSpacing: 1 },
  equipNome:    { color: TEXT, fontSize: norm(12), fontWeight: "600" },
  valutaRow:    { flexDirection: "row", gap: norm(8), marginTop: norm(4) },
  valutaChip:   { flex: 1, backgroundColor: "#1A1A1A", borderRadius: 8, borderWidth: 1, borderColor: BORDER, alignItems: "center", paddingVertical: norm(8) },
  valutaEmoji:  { fontSize: norm(18) },
  valutaVal:    { color: GOLD, fontSize: norm(14), fontWeight: "800", marginTop: norm(2) },
  valutaLabel:  { color: DIM, fontSize: norm(9), marginTop: norm(1) },

  // ── Modali condivisi ──────────────────────────────────────────
  overlay:        { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", alignItems: "center", padding: 20 },
  modal:          { backgroundColor: "#111", borderRadius: 15, borderWidth: 1, borderColor: BORDER, padding: 20, width: "100%", maxHeight: "85%" },
  modalTitle:     { color: GOLD, fontSize: norm(18), fontWeight: "bold", marginBottom: 12, textAlign: "center" },
  modalBody:      { color: TEXT, fontSize: norm(13), textAlign: "center", marginBottom: 10, lineHeight: 20, fontStyle: "italic" },
  modalSub:       { color: DIM, fontSize: norm(11), textAlign: "center", marginVertical: 8 },
  rowItem:        { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#222" },
  rowItemCurrent: { borderWidth: 2.5, borderColor: GOLD, borderRadius: 8, paddingHorizontal: 8, marginVertical: 5 },
  rowEmoji:       { fontSize: 25, marginRight: 15 },
  rowNome:        { color: TEXT, fontSize: norm(14), fontWeight: "600" },
  rowSub:         { color: DIM, fontSize: norm(11) },
  rowSubHint:     { color: GOLD + "80", fontSize: norm(9), marginTop: 2, fontStyle: "italic" },
  closeBtn:       { marginTop: 12, backgroundColor: "#222", padding: 12, borderRadius: 8, alignItems: "center" },
  closeBtnTxt:    { color: TEXT, fontWeight: "600" },
  npcAction:      { backgroundColor: GOLD + "20", borderRadius: 8, borderWidth: 1, borderColor: GOLD + "50", padding: norm(12), alignItems: "center", marginTop: 8 },
  npcActionTxt:   { color: GOLD, fontSize: norm(13), fontWeight: "700" },
  infoBox:        { backgroundColor: "#000", padding: 10, borderRadius: 8, marginTop: 10, gap: 4 },
  infoText:       { color: GOLD, fontSize: norm(11) },
  sectionLabel:   { color: "#999", fontSize: norm(11), fontWeight: "700", letterSpacing: 1, marginTop: norm(12), marginBottom: norm(4) },
  elementiRow:    { flexDirection: "row", flexWrap: "wrap", gap: norm(6) },
  elChip:         { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#1A1A1A", paddingHorizontal: norm(8), paddingVertical: norm(4), borderRadius: 8, borderWidth: 1, borderColor: BORDER },
  elEmoji:        { fontSize: norm(13) },
  elTxt:          { color: TEXT, fontSize: norm(11), fontWeight: "600" },
  percRow:        { flexDirection: "row", alignItems: "center", gap: norm(8) },
  percTrack:      { flex: 1, height: norm(6), backgroundColor: "#1A1A1A", borderRadius: 3, overflow: "hidden" },
  percFill:       { height: "100%", borderRadius: 3 },
  percTxt:        { fontSize: norm(12), fontWeight: "700", width: norm(36), textAlign: "right" },
  questRow:       { flexDirection: "row", alignItems: "center", gap: norm(8), paddingVertical: norm(6), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  questEmoji:     { fontSize: norm(16) },
  questTxt:       { color: TEXT, fontSize: norm(12), fontWeight: "600" },
});