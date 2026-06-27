import React, { useState, useRef, useEffect } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, Alert, Dimensions, PixelRatio, Animated, ImageBackground, Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { useSistemaGioco } from "@/hooks/useSistemaGioco";
import {
  LUOGHI, getLuogoById, minLivello, ELEMENTI_EMOJI,
} from "@/lib/data/Mappa";
import {
  getNpcByLuogo, fetchNpcsFromFirestore, type NpcRecord,
} from "@/lib/data/Npc";
import { sortegiaCreatura, type CreaturaBattaglia } from "@/lib/data/Creature";
import { fetchRazzeFromFirestore } from "@/lib/data/razze";
import { fetchQuestsFromFirestore, QUESTS } from "@/lib/data/Quest";
import { fetchAbilitaFromFirestore } from "@/lib/data/abilita";
import { accettaQuestUpdate, puoAccettareQuest, registraInterazioneNpc } from "@/lib/logic/questLogic";
import { ITEMS, fetchItemsFromFirestore, getItemById } from "@/lib/data/items";
import type { Item } from "@/lib/data/items";
import {
  checkLevelUp,
  calcolaExpPerc,
  calcolaPercVitale,
  calcolaStatTotali,
  aggiungiItem,
  fugaRiuscita,
  DANNO_FUGA_FALLITA,
  calcolaPrezzoScontato,
  COSTO_CURA_NPC,
  formatNum,
} from "@/components/Condivisi/Formulario";
import { fetchMappaFromFirestore } from "@/lib/data/Mappa";
import { P } from "@/src/theme";

const { width: W, height: H } = Dimensions.get("window");
// Normalizza le dimensioni in base alla larghezza dello schermo
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

// Palette dark fantasy — da theme.ts, fonte unica
const { BG, GOLD, GOLD_LT, BORDER, BORDER2, TEXT, DIM, DIM2,
        ROSSO, ROSSO_LT, VERDE, VERDE_LT, VIOLA_LT } = P;

// Mappa id luogo → immagine di sfondo
const SFONDI_LUOGHI: Record<string, any> = {
  Loc_0002: require("../../attached_assets/Mythalia.png"),
  // Loc_0001: require("../../attached_assets/NomeLuogo.png"),
};

// Restituisce l'immagine di sfondo per il luogo attuale; null se non configurata
function getSfondoLuogo(idLuogo: string): any {
  return SFONDI_LUOGHI[idLuogo] ?? null;
}

// formatNum importato da Formulario.ts — usare quello centralizzato
// (la funzione locale era duplicata, ora rimossa)

// Tipi evento passo
type EventoPasso =
  | { tipo: "niente";    testo: string }
  | { tipo: "ricompensa"; argento: number; oro: number; exp: number; item?: Item }
  | { tipo: "npc";       npc_id: string }
  | { tipo: "creatura";  nome: string; luk_creatura: number }
  | { tipo: "mercante";  items: string[] };

// Estrae elemento casuale da array
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

// Creature nemiche → da Firestore via Creature.ts (sortegiaCreatura usa apparizione_npc)

// Item per ID con fallback
function getItem(id: string) { return getItemById(id) ?? ITEMS[0]; }

// Item casuale dalla lista globale
function pickItem(): Item | null {
  if (!ITEMS || ITEMS.length === 0) return null;
  return ITEMS[Math.floor(Math.random() * ITEMS.length)];
}

// ── GUARITORE — costanti fuori dal componente per evitare ricreazione ad ogni render ──
const RUOLI_GUARITORE = ["guaritore", "guaritrice", "medico", "medica", "curatrice", "curatore", "sacerdote", "sacerdotessa"];
/** Ag per ogni 1000 unità mancanti */
const TARIFFA_HP  = 0.5;
const TARIFFA_VIG = 5;
const TARIFFA_MAN = 2;

// Coppie colori anelli stories NPC
const STORY_COLORS = [
  ["#8B0000", "#C0392B"],
  ["#1A3A6C", "#2980B9"],
  ["#1A4A2E", "#27AE60"],
  ["#4A1060", "#8E44AD"],
  ["#5C3A00", "#D4AC0D"],
  ["#003A4A", "#16A085"],
];

export default function Home() {
  const { personaggio, aggiornaStat } = useAuth();
  useSistemaGioco();

  // Flag caricamento items da Firestore
  const [itemsLoaded, setItemsLoaded] = useState(false);
  const [showMappa,   setShowMappa]   = useState(false);
  const [showNpc,     setShowNpc]     = useState(false);
  const [showInfo,    setShowInfo]    = useState(false);
  const [npcSel,      setNpcSel]      = useState<NpcRecord | null>(null);
  const [risultato,   setRisultato]   = useState<EventoPasso | null>(null);
  const [viaggioMsg,  setViaggioMsg]  = useState<string | null>(null);
  const [tickAttivo,  setTickAttivo]  = useState(false);
  const [fuoriMura,   setFuoriMura]   = useState(false);

  // Ref per evitare doppio respawn
  const respawnatoRef = useRef(false);

  // Animazioni principali
  const progresso  = useRef(new Animated.Value(0)).current;
  const pulseAnim  = useRef(new Animated.Value(1)).current;
  const eventoAnim = useRef(new Animated.Value(0)).current;

  // Carica items e NPC da Firestore al mount (parallelo)
  useEffect(() => {
    let mounted = true;
    (async () => {
      await Promise.all([
        fetchItemsFromFirestore(),
        fetchNpcsFromFirestore(),
        fetchMappaFromFirestore(),
        fetchRazzeFromFirestore(),
        fetchQuestsFromFirestore(),
        fetchAbilitaFromFirestore(),
      ]);
      if (mounted) setItemsLoaded(true);
    })();
    return () => { mounted = false; };
  }, []);

  // Respawn automatico se il pg muore fuori dalle mura
  useEffect(() => {
    const mortoOra = (personaggio?.hp ?? 1) <= 0;
    if (mortoOra && fuoriMura && !respawnatoRef.current) {
      respawnatoRef.current = true;
      setFuoriMura(false);
      setViaggioMsg("💀 Sei caduto! Sei stato riportato dentro le mura della città.");
      setTimeout(() => setViaggioMsg(null), 5000);
    }
    if (!mortoOra) respawnatoRef.current = false;
  }, [personaggio?.hp, fuoriMura]);

  // Pulse continuo sul pulsante passo
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.015, duration: 1800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,     duration: 1800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const p              = personaggio;
  const livello        = p?.livello ?? 1;
  const idLuogo        = p?.loc_attuale ?? "Loc_0002";
  const luogo          = getLuogoById(idLuogo);
  // Tutti gli NPC del luogo — usati per le stories e i popup
  const npcTutti    = getNpcByLuogo(idLuogo);
  // Solo NPC con almeno una quest collegata appaiono negli incontri casuali camminando
  const npcPresenti = npcTutti.filter(npc =>
    QUESTS.some(q => q.npc_assegnatore === npc.id || q.npc_consegna === npc.id)
  );
  const morto          = (p?.hp ?? 1) <= 0;
  const isSafeZone     = (luogo?.safe_zone ?? false) && !fuoriMura;
  const luoghiAccess   = LUOGHI.filter((l) => minLivello(l) <= livello);
  const npcIds         = new Set(npcPresenti.map((n) => n.id));
  const questLuogo     = Array.from(new Set((p?.quest_attive ?? []).filter((q) => npcIds.has(q))));

  // Valori derivati dalle formule di gioco
  const statTotali = p ? calcolaStatTotali(p) : null;
  const hpPerc   = p && statTotali ? calcolaPercVitale(p.hp,     statTotali.hp_max)     : 0;
  const vigPerc  = p && statTotali ? calcolaPercVitale(p.vigore, statTotali.vigore_max) : 0;
  const manaPerc = p && statTotali ? calcolaPercVitale(p.mana,   statTotali.mana_max)   : 0;
  const expPerc  = p ? calcolaExpPerc(p.exp, p.livello, p.expMax) : 0;

  // Naviga verso un luogo
  async function viaggiaVers(id: string) {
    const dest = getLuogoById(id);
    if (!dest) return;
    setShowMappa(false);
    setFuoriMura(false);
    await aggiornaStat({ loc_attuale: id });
    setViaggioMsg(`Sei arrivato a ${dest.nome}! 🗺️`);
    setTimeout(() => setViaggioMsg(null), 3000);
  }

  // Esce dalle mura sicure attivando zona pericolosa
  function usciFuoriMura() {
    setShowMappa(false);
    setFuoriMura(true);
    setViaggioMsg(`Sei uscito fuori dalle mura di ${luogo?.nome}. ⚠️ Zona pericolosa attiva.`);
    setTimeout(() => setViaggioMsg(null), 3500);
  }

  // ── GUARITORE: prezzi dinamici per HP / VIG / MANA ──────────────────────
  const isGuaritore = (npc: typeof npcSel) =>
    npc ? RUOLI_GUARITORE.some(r => npc.ruolo?.toLowerCase().includes(r)) : false;

  function prezzoCura(corrente: number, massimo: number, tariffaPer1000: number): number {
    if (!massimo || massimo <= 0) return 0;
    const mancante = Math.max(0, massimo - (corrente ?? 0));
    return Math.max(1, Math.ceil((mancante / 1000) * tariffaPer1000));
  }

  const hpMax  = statTotali?.hp_max     ?? (p?.hp_max     ?? 1);
  const vigMax = statTotali?.vigore_max ?? (p?.vigore_max ?? 1);
  const manMax = statTotali?.mana_max   ?? (p?.mana_max   ?? 1);

  const costoHP  = prezzoCura(p?.hp     ?? 0, hpMax,  TARIFFA_HP);
  const costoVIG = prezzoCura(p?.vigore ?? 0, vigMax, TARIFFA_VIG);
  const costoMAN = prezzoCura(p?.mana   ?? 0, manMax, TARIFFA_MAN);

  const hpPieno  = (p?.hp     ?? 0) >= hpMax;
  const vigPieno = (p?.vigore ?? 0) >= vigMax;
  const manPieno = (p?.mana   ?? 0) >= manMax;

  async function curaHP() {
    if (!p || hpPieno) { Alert.alert("Già al massimo", "I tuoi HP sono già al 100%."); return; }
    if (p.argento < costoHP) { Alert.alert("Argento insufficiente", `Servono ${costoHP} Ag.`); return; }
    await aggiornaStat({ hp: hpMax, argento: p.argento - costoHP });
    setNpcSel(null);
    Alert.alert("Guarito!", `HP ripristinati al massimo. -${costoHP} Ag.`);
  }

  async function curaVIG() {
    if (!p || vigPieno) { Alert.alert("Già al massimo", "Il tuo Vigore è già al 100%."); return; }
    if (p.argento < costoVIG) { Alert.alert("Argento insufficiente", `Servono ${costoVIG} Ag.`); return; }
    await aggiornaStat({ vigore: vigMax, argento: p.argento - costoVIG });
    setNpcSel(null);
    Alert.alert("Riposato!", `Vigore ripristinato al massimo. -${costoVIG} Ag.`);
  }

  async function curaMAN() {
    if (!p || manPieno) { Alert.alert("Già al massimo", "Il tuo Mana è già al 100%."); return; }
    if (p.argento < costoMAN) { Alert.alert("Argento insufficiente", `Servono ${costoMAN} Ag.`); return; }
    await aggiornaStat({ mana: manMax, argento: p.argento - costoMAN });
    setNpcSel(null);
    Alert.alert("Rigenerato!", `Mana ripristinato al massimo. -${costoMAN} Ag.`);
  }

  // Legacy — mantieni compatibilità con npc_aria
  async function guarisci() {
    await curaHP();
  }

  // Mostra il popup level-up; a lv10 (primo elemento) aggiunge pulsante "Vai"
  function mostraLevelUp(newLv: number, haElemento: boolean) {
    if (newLv === 10 && !haElemento) {
      Alert.alert(
        "🎉 Level Up! Livello 10!",
        "Complimenti! Ora puoi scegliere il tuo primo Elemento Base! 🔥\n\nVai su Eroe → Elementi per sceglierlo.",
        [
          { text: "Vai agli Elementi", onPress: () => router.push("/menu-principale/Eroe") },
          { text: "Dopo", style: "cancel" },
        ]
      );
    } else {
      Alert.alert("🎉 Level Up!", `Livello ${newLv}!`);
    }
  }

  // Aggiunge exp e controlla level up
  async function addExp(exp: number) {
    if (!p) return;
    const stato = checkLevelUp({ ...p, exp: p.exp + exp });
    const oldLv = p.livello;
    await aggiornaStat(stato);
    if ((stato.livello ?? p.livello) > oldLv) mostraLevelUp(stato.livello ?? oldLv + 1, !!p.elemento_a);
  }

  // Genera evento casuale — logica separata per zona sicura / pericolosa
  function genera(): EventoPasso {
    if (!p) return { tipo: "niente", testo: "Cammini tranquillamente." };
    const r = Math.random();

    // ── ZONA SICURA: NPC, mercante, piccole ricompense, niente nemici ──
    if (isSafeZone) {
      if (r < 0.25) return { tipo: "niente", testo: pick(["Cammini tranquillamente.", "Niente di insolito.", "Una brezza fresca ti accompagna."]) };
      if (r < 0.70) {
        if (npcPresenti.length > 0) return { tipo: "npc", npc_id: pick(npcPresenti).id };
        return { tipo: "niente", testo: "Nessun incontro lungo la via." };
      }
      if (r < 0.85) {
        const mercanteItems = Array.from({ length: 3 }).map(() => pickItem()).filter((i): i is Item => i !== null);
        if (mercanteItems.length > 0) return { tipo: "mercante", items: mercanteItems.map((i) => i.id) };
      }
      // Piccola ricompensa in zona sicura (monete + exp, nessun item)
      return {
        tipo: "ricompensa",
        argento: Math.floor(Math.random() * 20) + 5,
        oro: 0,
        exp: Math.floor(Math.random() * 20) + 10,
      };
    }

    // ── ZONA PERICOLOSA: nemici, ricompense da esplorazione, niente NPC ──
    if (r < 0.12) return { tipo: "niente", testo: pick(["Silenzio inquietante.", "Il vento porta echi lontani.", "Nulla si muove… per ora."]) };

    if (r < 0.55) {
      const c = sortegiaCreatura(idLuogo);
      if (c) return { tipo: "creatura", nome: c.nome, luk_creatura: c.luk };
      // Nessuna creatura configurata → cade in ricompensa
    }

    // Ricompensa da esplorazione zona pericolosa (più generosa, item possibile)
    const includiItem = Math.random() < 0.35;
    const itemTrovato = includiItem ? pickItem() : null;
    return {
      tipo: "ricompensa",
      argento: Math.floor(Math.random() * 50) + 10,
      oro: Math.random() < 0.25 ? Math.floor(Math.random() * 3) + 1 : 0,
      exp: Math.floor(Math.random() * 75) + 25,
      ...(itemTrovato ? { item: itemTrovato } : {}),
    };
  }

  // Applica ricompensa automaticamente (fire-and-forget dal callback animazione)
  async function applicaRicompensa(ev: Extract<EventoPasso, { tipo: "ricompensa" }>) {
    if (!p) return;
    let base = { ...p, argento: p.argento + ev.argento, oro: p.oro + ev.oro };
    if (ev.item) base = { ...base, inventario: aggiungiItem(base.inventario, ev.item.id) };
    if (ev.exp > 0) {
      const stato = checkLevelUp({ ...base, exp: base.exp + ev.exp });
      const oldLv = p.livello;
      await aggiornaStat({ ...stato, argento: base.argento, oro: base.oro, inventario: base.inventario });
      if ((stato.livello ?? p.livello) > oldLv) mostraLevelUp(stato.livello ?? oldLv + 1, !!p.elemento_a);
    } else {
      await aggiornaStat({ argento: base.argento, oro: base.oro, inventario: base.inventario });
    }
  }

  // Avvia animazione passo e genera evento al termine
  function faiUnPasso() {
    if (tickAttivo || !p) return;
    if (morto) {
      Alert.alert("💀 Sei morto!", "Non puoi muoverti. Cura il personaggio o aspetta la rigenerazione automatica (5 min).");
      return;
    }
    aggiornaStat({ passi: (p.passi ?? 0) + 1 });
    setRisultato(null);
    setTickAttivo(true);
    eventoAnim.setValue(0);
    progresso.setValue(0);
    Animated.timing(progresso, { toValue: 1, duration: 2000, useNativeDriver: false }).start(() => {
      const ev = genera();
      setRisultato(ev);
      Animated.spring(eventoAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }).start();
      // Ricompense applicate automaticamente senza bottone
      if (ev.tipo === "ricompensa") applicaRicompensa(ev);
    });
  }

  // Resetta pannello evento e sblocca pulsante
  function chiudi() { setTickAttivo(false); progresso.setValue(0); setRisultato(null); eventoAnim.setValue(0); }

  // Registra interazione NPC e accetta la prima quest disponibile
  async function onQuest(npcId: string) {
    if (!p) return;
    const npc = npcPresenti.find((n) => n.id === npcId);
    // Segna NPC come parlato → sblocca quest in tab Quest
    const npcUpdate = registraInterazioneNpc(p, npcId, QUESTS);
    // Cerca la prima quest reale assegnata da questo NPC accettabile
    const questNpc = QUESTS.find(q =>
      q.npc_assegnante === npcId &&
      !p.quest_attive?.includes(q.id) &&
      !p.quest_completate?.includes(q.id) &&
      p.livello >= (q.livello_min ?? 1)
    );
    if (questNpc && puoAccettareQuest(p, questNpc).ok) {
      const pgConNpc = npcUpdate ? { ...p, ...npcUpdate } : p;
      await aggiornaStat({ ...(npcUpdate ?? {}), ...accettaQuestUpdate(pgConNpc, questNpc.id) });
      Alert.alert("Quest accettata!", `"${questNpc.titolo}" aggiunta alle missioni attive. Controlla il tab Quest.`);
    } else {
      if (npcUpdate) await aggiornaStat(npcUpdate);
      Alert.alert(
        npc?.nome ?? "NPC",
        questNpc ? "Hai già questa missione attiva." : "Questo NPC non ha missioni disponibili per te ora. Controlla il tab Quest.",
      );
    }
    chiudi();
  }

  // Avvia battaglia
  function onCombatti(ev: Extract<EventoPasso, { tipo: "creatura" }>) {
    chiudi();
    router.push({ pathname: "/menu-principale/Battaglia", params: { nome: ev.nome } });
  }

  // Tenta fuga con formula probabilità
  async function onFuggi(ev: Extract<EventoPasso, { tipo: "creatura" }>) {
    if (!p) return;
    if (fugaRiuscita(p.luk, ev.luk_creatura)) {
      Alert.alert("Fuga!", "Sei scappato!");
    } else {
      await aggiornaStat({ hp: Math.max(0, p.hp - DANNO_FUGA_FALLITA) });
      Alert.alert("Fuga fallita!", `-${DANNO_FUGA_FALLITA} HP.`);
    }
    chiudi();
  }

  // Acquista item dal mercante a prezzo scontato
  async function onMercante(id: string, prezzo: number) {
    if (!p) return;
    if (p.argento < prezzo) { Alert.alert("Argento insufficiente", `Servono ${prezzo} Ag.`); return; }
    await aggiornaStat({ argento: p.argento - prezzo, inventario: aggiungiItem(p.inventario, id) });
    chiudi();
  }

  // Larghezza barra progresso animata
  const barWidth = progresso.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });

  // Guard personaggio non caricato
  if (!p) return <View style={s.container} />;

  // Schermata attesa Firestore
  if (!itemsLoaded) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={s.loadingRune}>⚜</Text>
        <Text style={s.loadingTxt}>Il mondo si sveglia…</Text>
      </View>
    );
  }

  // Renderizza pannello evento
  function renderEvento() {
    if (!risultato) {
      return (
        <View style={s.eventoIdle}>
          {tickAttivo
            ? <Text style={s.eventoIdleTxt}>· · · in cammino · · ·</Text>
            : <><Text style={s.idleRune}>✦</Text><Text style={s.eventoIdleTxt}>Il destino attende</Text></>
          }
        </View>
      );
    }
    const ev = risultato;
    const anim = {
      opacity: eventoAnim,
      transform: [{ translateY: eventoAnim.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }],
    };

    // Evento tranquillo: scompare dopo 2s
    if (ev.tipo === "niente") {
      setTimeout(() => { if (risultato?.tipo === "niente") chiudi(); }, 2000);
      return (
        <Animated.View style={[s.eventoCard, anim]}>
          <Text style={s.eventoEmoji}>🌿</Text>
          <Text style={s.eventoTitolo}>Passo tranquillo</Text>
          <Text style={s.eventoDescr}>Niente di insolito lungo la via.</Text>
        </Animated.View>
      );
    }

    // Evento ricompensa — già applicata, popup auto-dismiss dopo 2.5s
    if (ev.tipo === "ricompensa") {
      setTimeout(() => { if (risultato?.tipo === "ricompensa") chiudi(); }, 2500);
      return (
        <Animated.View style={[s.eventoCard, { borderColor: "rgba(201,168,76,0.25)" }, anim]}>
          <Text style={s.eventoEmoji}>{ev.item ? ev.item.emoji : "✨"}</Text>
          <Text style={[s.eventoTitolo, { color: GOLD_LT }]}>
            {ev.item ? "Ricompensa trovata!" : "Ricompensa!"}
          </Text>
          <View style={s.ricompensaRow}>
            {ev.argento > 0 && <Text style={s.ricompChip}>🪙 +{ev.argento}</Text>}
            {ev.oro > 0     && <Text style={s.ricompChip}>💰 +{ev.oro}</Text>}
            {ev.exp > 0     && <Text style={s.ricompChip}>⚡ +{ev.exp} EXP</Text>}
          </View>
          {ev.item && <Text style={s.itemNome}>{ev.item.nome}</Text>}
          <Text style={s.eventoSub}>Raccolto automaticamente</Text>
        </Animated.View>
      );
    }

    // Evento NPC
    if (ev.tipo === "npc") {
      const npc = npcPresenti.find((n) => n.id === ev.npc_id);
      if (!npc) return null;
      return (
        <Animated.View style={[s.eventoCard, anim]}>
          <Text style={s.eventoEmoji}>{npc.emoji}</Text>
          <Text style={s.eventoTitolo}>{npc.nome}</Text>
          <Text style={s.eventoDescr}>{npc.ruolo} ti offre una missione</Text>
          <View style={s.eventoActions}>
            <TouchableOpacity style={s.btnPrimarioHalf} onPress={() => onQuest(ev.npc_id)}>
              <Text style={s.btnPrimarioTxt}>Accetta</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.btnSecHalf} onPress={chiudi}>
              <Text style={s.btnSecTxt}>Ignora</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      );
    }

    // Evento creatura
    if (ev.tipo === "creatura") return (
      <Animated.View style={[s.eventoCard, { borderColor: "rgba(192,57,43,0.35)" }, anim]}>
        <Text style={s.eventoEmoji}>⚔️</Text>
        <Text style={[s.eventoTitolo, { color: ROSSO_LT }]}>{ev.nome}</Text>
        <Text style={s.eventoDescr}>Una creatura ti blocca il cammino!</Text>
        <View style={s.metaRow}>
          <View style={s.metaChip}><Text style={s.metaChipTxt}>LUK {ev.luk_creatura}</Text></View>
        </View>
        <View style={s.eventoActions}>
          <TouchableOpacity style={s.btnDanger} onPress={() => onCombatti(ev)}>
            <Text style={s.btnPrimarioTxt}>⚔️ Combatti</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnSecHalf} onPress={() => onFuggi(ev)}>
            <Text style={s.btnSecTxt}>🏃 Fuggi</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    );

    // Evento mercante
    if (ev.tipo === "mercante") return (
      <Animated.View style={[s.eventoCard, anim]}>
        <Text style={s.eventoEmoji}>🧑‍🤝‍🧑</Text>
        <Text style={s.eventoTitolo}>Mercante Ambulante</Text>
        <Text style={s.eventoSub}>Prezzi scontati del 30%</Text>
        <View style={s.mercSep} />
        {ev.items.map((itemId, i) => {
          const item   = getItem(itemId);
          const prezzo = calcolaPrezzoScontato(item.prezzo_oro, 30);
          return (
            <View key={`m-${itemId}-${i}`} style={s.mercRow}>
              <Text style={s.mercEmoji}>{item.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.mercNome}>{item.nome}</Text>
                <Text style={s.mercPz}>🪙 {prezzo} Ag</Text>
              </View>
              <TouchableOpacity style={s.btnMerc} onPress={() => onMercante(itemId, prezzo)}>
                <Text style={s.btnMercTxt}>Compra</Text>
              </TouchableOpacity>
            </View>
          );
        })}
        <TouchableOpacity style={[s.btnSecFull, { marginTop: norm(8) }]} onPress={chiudi}>
          <Text style={s.btnSecTxt}>Vai via</Text>
        </TouchableOpacity>
      </Animated.View>
    );

    return null;
  }

  return (
    <View style={s.container}>

      {/* ══ TUTTO dentro View con Image assoluta — sfondo unico per canvas + actionHub ══ */}
      <View style={s.fullBackground}>
        {/* Image assoluta con resizeMode contain: mostra tutta l'immagine senza tagli */}
        {getSfondoLuogo(idLuogo) && (
          <Image
            source={getSfondoLuogo(idLuogo)}
            style={s.sfondobg}
            resizeMode="stretch"
          />
        )}
        {/* Overlay scuro uniforme su tutta la pagina */}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(4,4,8,0.60)" }]} pointerEvents="none" />

        {/* ══ WORLD CANVAS — area superiore flex ══ */}
        <View style={s.worldCanvas}>

          {/* Nome città centrato in alto */}
          <TouchableOpacity style={s.cityBlock} onPress={() => setShowInfo(true)} activeOpacity={0.8}>
            <View style={s.cityKicker}>
              <View style={[s.safeIndicator, { backgroundColor: isSafeZone ? VERDE : ROSSO }]} />
              <Text style={s.cityKickerTxt}>{isSafeZone ? "ZONA SICURA" : "ZONA PERICOLOSA"}</Text>
            </View>
            <Text style={s.cityName}>{luogo?.nome ?? "???"}</Text>
            <Text style={s.cityType}>{luogo?.tipo}</Text>
          </TouchableOpacity>

          {/* Pulsante mappa — box quadrato con bordi stondati in alto a destra */}
          <TouchableOpacity style={s.mappaBtn} onPress={() => setShowMappa(true)}>
            <Text style={s.mappaBtnIcon}>🌍</Text>
          </TouchableOpacity>

          {/* Barre vitali verticali a sinistra */}
          <View style={s.statsWrap} pointerEvents="none">
            <BarraStatV label="HP"  val={p.hp ?? 0}     max={statTotali?.hp_max ?? p.hp_max ?? 1}     perc={hpPerc}   color={hpPerc < 25 ? ROSSO_LT : ROSSO} />
            <BarraStatV label="VIG" val={p.vigore ?? 0}  max={statTotali?.vigore_max ?? p.vigore_max ?? 1}  perc={vigPerc}  color={VERDE_LT} />
            <BarraStatV label="MAN" val={p.mana ?? 0}    max={statTotali?.mana_max ?? p.mana_max ?? 1}    perc={manaPerc} color="#4A90D9" />
          </View>

          {/* Valute a destra */}
          <View style={s.valute} pointerEvents="none">
            <ValutaBox emoji="🥈" val={p.argento ?? 0}  color="#C8C8C8" />
            <ValutaBox emoji="🪙" val={p.oro ?? 0}      color={GOLD}    />
            <ValutaBox emoji="💎" val={p.diamanti ?? 0} color="#4FC3F7" />
          </View>

          {/* Pannello evento al centro */}
          <View style={s.eventoOverlay} pointerEvents="box-none">
            {renderEvento()}
          </View>

          {/* Banner viaggio e banner morte */}
          {viaggioMsg && (
            <View style={s.banner}>
              <Text style={s.bannerTxt}>{viaggioMsg}</Text>
            </View>
          )}
          {morto && (
            <View style={[s.banner, s.bannerMorte]}>
              <Text style={[s.bannerTxt, { color: ROSSO_LT }]}>💀 Sei morto di fame — mangia!</Text>
            </View>
          )}

        </View>

        {/* ══ ACTION HUB — dentro ImageBackground, nessun backgroundColor ══ */}
        <View style={s.actionHub}>

          <View style={s.hubSep} />

          {/* Stories NPC */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={s.storiesScroll}
            contentContainerStyle={s.storiesContent}
          >
            {npcTutti.length === 0
              ? <View style={s.storiesEmptyWrap}><Text style={s.storiesEmpty}>Nessun NPC in zona</Text></View>
              : npcTutti.map((npc, i) => {
                const [c1, c2] = STORY_COLORS[i % STORY_COLORS.length];
                return (
                  <TouchableOpacity key={npc.id} style={s.storyItem} onPress={() => setNpcSel(npc)} activeOpacity={0.75}>
                    <View style={[s.storyRingOuter, { borderColor: c1 }]}>
                      <View style={[s.storyRingInner, { borderColor: c2 }]}>
                        <View style={[s.storyCircle, { backgroundColor: c1 + "30" }]}>
                          <Text style={s.storyEmoji}>{npc.emoji}</Text>
                        </View>
                      </View>
                    </View>
                    <Text style={s.storyLabel} numberOfLines={1}>{npc.nome.split(" ")[0]}</Text>
                  </TouchableOpacity>
                );
              })
            }
          </ScrollView>

          {/* Pulsante FAI UN PASSO */}
          <View style={s.passoWrap}>
            <Animated.View style={[s.btnPassoContainer, { transform: [{ scale: tickAttivo ? 1 : pulseAnim }] }]}>
              <View style={s.progressoTrack}>
                <Animated.View style={[s.progressoFill, { width: barWidth }]} />
              </View>
              <TouchableOpacity
                style={[s.btnPasso, tickAttivo && s.btnPassoAttivo, morto && s.btnPassoMorto]}
                onPress={faiUnPasso}
                disabled={tickAttivo}
                activeOpacity={0.25}
              >
                <Text style={s.btnPassoRune}>{morto ? "💀" : "✦"}</Text>
                <Text style={s.btnPassoTxt}>{morto ? "Morto — Curati!" : tickAttivo ? "In cammino…" : "Fai un Passo"}</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>

        </View>

      </View>

      {/* ══ MODALI — fuori da ImageBackground per corretto z-order ══ */}

      <Modal visible={showInfo} transparent animationType="fade" onRequestClose={() => setShowInfo(false)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <View style={s.modalDeco} />
            <Text style={s.modalTitle}>{luogo?.emoji} {luogo?.nome}</Text>
            <SectionLabel icon="⚗️" label="ELEMENTI" />
            <View style={s.elementiRow}>
              {(luogo?.elementi ?? []).map((el) => (
                <View key={el} style={s.elChip}>
                  <Text style={s.elEmoji}>{ELEMENTI_EMOJI[el] ?? "✨"}</Text>
                  <Text style={s.elTxt}>{el}</Text>
                </View>
              ))}
            </View>
            <SectionLabel icon="☠️" label="CORRUZIONE" />
            <BarraPercent val={luogo?.corruzione ?? 0} color={VIOLA_LT} />
            {(luogo?.religione ?? "N/A") !== "N/A" && (
              <>
                <SectionLabel icon="🙏" label={`FEDELI — ${luogo?.religione}`} />
                <BarraPercent val={luogo?.fedeli ?? 0} color={GOLD} />
              </>
            )}
            <SectionLabel icon="📜" label="QUEST ATTIVE" />
            {questLuogo.length === 0
              ? <Text style={s.modalSub}>Nessuna quest attiva qui.</Text>
              : questLuogo.map((qId) => {
                const npc = npcTutti.find((n) => n.id === qId);
                return (
                  <View key={qId} style={s.questRow}>
                    <Text style={s.questEmoji}>{npc?.emoji ?? "📜"}</Text>
                    <Text style={s.questTxt}>{npc ? `Quest da ${npc.nome}` : qId}</Text>
                  </View>
                );
              })
            }
            <View style={s.infoBox}>
              <Text style={s.infoText}>⚑  Fazione: {luogo?.fazione !== "N/A" ? luogo?.fazione : "Nessuna"}</Text>
              <Text style={s.infoText}>{isSafeZone ? "✓  Zona Sicura" : "⚠  Zona Pericolosa"}</Text>
            </View>
            {luogo?.safe_zone && !fuoriMura && (
              <TouchableOpacity
                style={s.uscitaMuraBtn}
                onPress={() => { setShowInfo(false); usciFuoriMura(); }}
                activeOpacity={0.75}
              >
                <Text style={s.uscitaMuraTxt}>⚠️  Esci dalle mura — attiva zona pericolosa</Text>
              </TouchableOpacity>
            )}
            {fuoriMura && (
              <TouchableOpacity
                style={s.rientraBtn}
                onPress={() => { setFuoriMura(false); setShowInfo(false); }}
                activeOpacity={0.75}
              >
                <Text style={s.rientraTxt}>🏠  Rientra in città</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={s.closeBtn} onPress={() => setShowInfo(false)}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showMappa} transparent animationType="slide" onRequestClose={() => setShowMappa(false)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <View style={s.modalDeco} />
            <Text style={s.modalTitle}>🗺️ Mappa del Mondo</Text>
            <Text style={s.modalSub}>Lv. {livello} — destinazioni disponibili</Text>
            <ScrollView>
              {luoghiAccess.map((l) => {
                const isCurrent = l.id === idLuogo;
                return (
                  <TouchableOpacity
                    key={l.id}
                    style={[s.rowItem, isCurrent && s.rowItemCurrent]}
                    onPress={() => { if (!isCurrent) viaggiaVers(l.id); }}
                    activeOpacity={0.75}
                  >
                    <Text style={s.rowEmoji}>{l.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.rowNome}>{l.nome}</Text>
                      <Text style={s.rowSub}>{l.tipo} · Lv. {l.livello} · {l.meteo}</Text>
                    </View>
                    {isCurrent
                      ? <View style={s.currentDot} />
                      : !l.safe_zone && <Ionicons name="warning" size={norm(13)} color={ROSSO} />
                    }
                  </TouchableOpacity>
                );
              })}
              {luoghiAccess.length === 0 && <Text style={s.modalSub}>Nessuna destinazione disponibile.</Text>}
            </ScrollView>
            <TouchableOpacity style={s.closeBtn} onPress={() => setShowMappa(false)}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showNpc} transparent animationType="slide" onRequestClose={() => setShowNpc(false)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <View style={s.modalDeco} />
            <Text style={s.modalTitle}>💬 NPC a {luogo?.nome}</Text>
            <ScrollView>
              {npcTutti.map((npc) => (
                <TouchableOpacity key={npc.id} style={s.rowItem} onPress={() => { setShowNpc(false); setNpcSel(npc); }} activeOpacity={0.75}>
                  <Text style={s.rowEmoji}>{npc.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.rowNome}>{npc.nome}</Text>
                    <Text style={s.rowSub}>{npc.ruolo} · {npc.orario}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={norm(13)} color={DIM2} />
                </TouchableOpacity>
              ))}
              {npcTutti.length === 0 && <Text style={s.modalSub}>Non sembra esserci nessuno qui.</Text>}
            </ScrollView>
            <TouchableOpacity style={s.closeBtn} onPress={() => setShowNpc(false)}>
              <Text style={s.closeBtnTxt}>Indietro</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={!!npcSel} transparent animationType="fade" onRequestClose={() => setNpcSel(null)}>
        <View style={s.overlay}>
          <View style={s.npcPopup}>
            {/* Contenuto scrollabile */}
            <ScrollView style={{ width: "100%" }} contentContainerStyle={{ alignItems: "center" }} showsVerticalScrollIndicator={false}>
              {/* Avatar mezzobusto */}
              <View style={s.npcAvatarWrap}>
                {npcSel?.immagine ? (
                  <Image source={npcSel.immagine} style={s.npcAvatarImg} resizeMode="cover" />
                ) : (
                  <Text style={s.npcAvatarEmoji}>{npcSel?.emoji ?? "🧑"}</Text>
                )}
              </View>

              {npcSel && (
                <>
                  <Text style={s.npcPopupNome}>{npcSel.nome}</Text>
                  <Text style={s.npcPopupRuolo}>{npcSel.ruolo}  ·  {npcSel.orario}</Text>

                  <View style={s.npcDialogoBox}>
                    <Text style={s.npcDialogoTxt}>"{npcSel.dialogo}"</Text>
                  </View>

                  <View style={s.npcAzioni}>
                    {/* Quest disponibile */}
                    {QUESTS.some(q =>
                      q.npc_assegnante === npcSel.id &&
                      !p?.quest_attive?.includes(q.id) &&
                      !p?.quest_completate?.includes(q.id) &&
                      (p?.livello ?? 1) >= (q.livello_min ?? 1)
                    ) && (
                      <TouchableOpacity style={[s.npcAzioneBtn, { borderColor: GOLD + "66" }]} onPress={() => { setNpcSel(null); onQuest(npcSel.id); }}>
                        <Text style={[s.npcAzioneTxt, { color: GOLD }]}>📜  ACCETTA QUEST</Text>
                      </TouchableOpacity>
                    )}

                    {/* Cura — qualsiasi NPC con ruolo guaritore */}
                    {isGuaritore(npcSel) && (
                      <>
                        {/* HP */}
                        <TouchableOpacity
                          style={[s.npcAzioneBtn, { borderColor: ROSSO + "66" }, hpPieno && s.npcAzioneBtnDisabled]}
                          onPress={curaHP}
                          disabled={hpPieno}
                        >
                          <View style={s.npcCuraRow}>
                            <Text style={[s.npcAzioneTxt, { color: hpPieno ? DIM : ROSSO_LT }]}>
                              ❤️  Cura HP{hpPieno ? " — Già pieno" : ` — ${costoHP} Ag`}
                            </Text>
                            {!hpPieno && (
                              <Text style={s.npcCuraPerc}>
                                {formatNum(p.hp ?? 0)} / {formatNum(hpMax)}
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>

                        {/* Vigore */}
                        <TouchableOpacity
                          style={[s.npcAzioneBtn, { borderColor: VERDE + "66" }, vigPieno && s.npcAzioneBtnDisabled]}
                          onPress={curaVIG}
                          disabled={vigPieno}
                        >
                          <View style={s.npcCuraRow}>
                            <Text style={[s.npcAzioneTxt, { color: vigPieno ? DIM : VERDE_LT }]}>
                              ⚡  Ripristina Vigore{vigPieno ? " — Già pieno" : ` — ${costoVIG} Ag`}
                            </Text>
                            {!vigPieno && (
                              <Text style={s.npcCuraPerc}>
                                {formatNum(p.vigore ?? 0)} / {formatNum(vigMax)}
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>

                        {/* Mana */}
                        <TouchableOpacity
                          style={[s.npcAzioneBtn, { borderColor: "#4A90D9" + "66" }, manPieno && s.npcAzioneBtnDisabled]}
                          onPress={curaMAN}
                          disabled={manPieno}
                        >
                          <View style={s.npcCuraRow}>
                            <Text style={[s.npcAzioneTxt, { color: manPieno ? DIM : "#6EC6FF" }]}>
                              💧  Ripristina Mana{manPieno ? " — Già pieno" : ` — ${costoMAN} Ag`}
                            </Text>
                            {!manPieno && (
                              <Text style={s.npcCuraPerc}>
                                {formatNum(p.mana ?? 0)} / {formatNum(manMax)}
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                      </>
                    )}

                    {/* Negozio */}
                    {npcSel.tipo === "Negozio" && (
                      <TouchableOpacity style={[s.npcAzioneBtn, { borderColor: BORDER }]} onPress={() => {
                        setNpcSel(null);
                        router.push({ pathname: "/menu-principale/Store", params: { npcId: npcSel.id } } as any);
                      }}>
                        <Text style={[s.npcAzioneTxt, { color: TEXT }]}>🛒  VISITA IL NEGOZIO</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </>
              )}
            </ScrollView>

            {/* Chiudi sempre visibile in fondo */}
            <TouchableOpacity style={[s.closeBtn, { width: "92%", marginBottom: norm(14) }]} onPress={() => setNpcSel(null)}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

// ── Barra stat verticale con bordo nero, fill colorato, label e valori fissi ──
function BarraStatV({ label, val, max, perc, color }: { label: string; val: number; max: number; perc: number; color: string }) {
  const fillH = `${Math.max(2, perc)}%` as `${number}%`;
  return (
    <View style={bsv.wrap}>
      <View style={bsv.track}>
        <View style={[bsv.fill, { height: fillH, backgroundColor: color }]} />
      </View>
      <View style={bsv.valBox}>
        <Text style={[bsv.valTxt, { color }]}>{formatNum(val)}</Text>
      </View>
      <Text style={[bsv.label, { color: color + "CC" }]}>{label}</Text>
    </View>
  );
}
const bsv = StyleSheet.create({
  wrap:   { alignItems: "center", gap: norm(3) },
  track:  { width: norm(10), height: norm(70), backgroundColor: "rgba(0,0,0,0.55)", borderRadius: norm(5), overflow: "hidden", justifyContent: "flex-end", borderWidth: 2, borderColor: "#000000" },
  fill:   { width: "100%", borderRadius: norm(3) },
  valBox: { width: norm(36), height: norm(18), backgroundColor: "rgba(0,0,0,0.70)", borderRadius: norm(4), borderWidth: 1, borderColor: "#000", alignItems: "center", justifyContent: "center" },
  valTxt: { fontSize: norm(8), fontWeight: "900" },
  label:  { fontSize: norm(7), fontWeight: "800", letterSpacing: 0.5 },
});

// ── Box valuta a dimensione fissa ──
function ValutaBox({ emoji, val, color }: { emoji: string; val: number; color: string }) {
  return (
    <View style={vb.wrap}>
      <Text style={vb.emoji}>{emoji}</Text>
      <Text style={[vb.val, { color }]}>{formatNum(val)}</Text>
    </View>
  );
}
const vb = StyleSheet.create({
  wrap:  { width: norm(68), height: norm(22), flexDirection: "row", alignItems: "center", gap: norm(4), backgroundColor: "rgba(0,0,0,0.65)", borderRadius: norm(6), paddingHorizontal: norm(6), borderWidth: 1, borderColor: "rgba(0,0,0,0.8)" },
  emoji: { fontSize: norm(11) },
  val:   { fontSize: norm(10), fontWeight: "900" },
});

// ── Sezione label con icona e linea per modali ──
function SectionLabel({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={sl.wrap}>
      <Text style={sl.icon}>{icon}</Text>
      <Text style={sl.txt}>{label}</Text>
      <View style={sl.line} />
    </View>
  );
}
const sl = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", marginTop: norm(14), marginBottom: norm(6), gap: norm(6) },
  icon: { fontSize: norm(10) },
  txt:  { color: GOLD, fontSize: norm(9), fontWeight: "800", letterSpacing: 1 },
  line: { flex: 1, height: 1, backgroundColor: BORDER },
});

// ── Barra percentuale per modali info luogo ──
function BarraPercent({ val, color }: { val: number; color: string }) {
  return (
    <View style={bp.row}>
      <View style={bp.track}>
        <View style={[bp.fill, { width: `${val}%` as `${number}%`, backgroundColor: color }]} />
      </View>
      <Text style={[bp.txt, { color }]}>{val}%</Text>
    </View>
  );
}
const bp = StyleSheet.create({
  row:   { flexDirection: "row", alignItems: "center", gap: norm(10), marginVertical: norm(2) },
  track: { flex: 1, height: 5, backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 3, overflow: "hidden" },
  fill:  { height: "100%", borderRadius: 3 },
  txt:   { fontSize: norm(10), fontWeight: "800", minWidth: norm(30), textAlign: "right" },
});

const s = StyleSheet.create({

  // Contenitore radice
  container: { flex: 1, backgroundColor: BG },

  // Caricamento
  loadingRune: { fontSize: norm(40), color: GOLD, opacity: 0.6, marginBottom: norm(12) },
  loadingTxt:  { color: DIM2, fontSize: norm(12), letterSpacing: 2, fontStyle: "italic" },

  // View fullscreen — copre canvas + actionHub
  fullBackground: { flex: 1, backgroundColor: "#060608" },
  // Image sfondo: assoluta, copre tutto, contain per vedere intera immagine
  sfondobg: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, width: "100%", height: "100%", opacity: 0.55 },

  // World Canvas — area superiore che cresce
  worldCanvas: { flex: 1, position: "relative", overflow: "hidden" },
  runeTile:    { position: "absolute", fontSize: norm(40), color: GOLD },

  // Nome città
  cityBlock:     { position: "absolute", top: norm(10), left: norm(50), right: norm(50), zIndex: 5, alignItems: "center" },
  cityKicker:    { flexDirection: "row", alignItems: "center", gap: norm(5), marginBottom: norm(3) },
  safeIndicator: { width: norm(5), height: norm(5), borderRadius: norm(2.5) },
  cityKickerTxt: { color: "rgba(255,255,255,0.55)", fontSize: norm(8), fontWeight: "700", letterSpacing: 1.5 },
  cityName:      { color: TEXT, fontSize: norm(20), fontWeight: "900", letterSpacing: 1.5, textTransform: "uppercase", textShadowColor: "#000", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8 },
  cityType:      { color: GOLD + "80", fontSize: norm(9), letterSpacing: 1, marginTop: norm(1) },

  // Pulsante mappa
  mappaBtn:     { position: "absolute", top: norm(14), right: norm(14), zIndex: 6, width: norm(40), height: norm(40), borderRadius: norm(10), backgroundColor: "rgba(30,80,140,0.75)", borderWidth: 1.5, borderColor: "#4FC3F7", alignItems: "center", justifyContent: "center" },
  mappaBtnIcon: { fontSize: norm(22) },

  // Pulsante esci dalle mura
  uscitaMuraBtn: { width: "100%", alignItems: "center", backgroundColor: "rgba(192,57,43,0.15)", borderWidth: 1, borderColor: ROSSO + "88", borderRadius: norm(8), paddingVertical: norm(11), marginTop: norm(6) },
  uscitaMuraTxt: { color: ROSSO_LT, fontSize: norm(11), fontWeight: "800", letterSpacing: 0.3 },
  rientraBtn:    { width: "100%", alignItems: "center", backgroundColor: "rgba(39,174,96,0.15)", borderWidth: 1, borderColor: VERDE + "88", borderRadius: norm(8), paddingVertical: norm(11), marginTop: norm(6) },
  rientraTxt:    { color: VERDE_LT, fontSize: norm(11), fontWeight: "800", letterSpacing: 0.3 },

  // Barre stat
  statsWrap: { position: "absolute", left: norm(10), top: 0, bottom: 0, zIndex: 3, justifyContent: "center", gap: norm(10), flexDirection: "column" },

  // Valute
  valute: { position: "absolute", right: norm(10), top: norm(90), zIndex: 3, gap: norm(5), alignItems: "flex-end" },

  // Pannello evento
  eventoOverlay: { position: "absolute", top: norm(90), left: norm(60), right: norm(50), bottom: norm(50), zIndex: 2, justifyContent: "center", alignItems: "center" },
  eventoIdle:    { alignItems: "center", gap: norm(6) },
  eventoIdleTxt: { color: "rgba(255,255,255,0.18)", fontSize: norm(10), textAlign: "center", letterSpacing: 1.5, fontStyle: "italic" },
  idleRune:      { fontSize: norm(25), color: "rgba(255,255,255,0.12)" },

  // Card evento
  eventoCard: {
    width: "100%",
    alignItems: "center",
    gap: norm(5),
    backgroundColor: "rgba(4,4,8,0.90)",
    borderRadius: norm(14),
    borderWidth: 1,
    borderColor: BORDER,
    padding: norm(14),
    shadowColor: GOLD,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },
  eventoEmoji:   { fontSize: norm(38) },
  eventoTitolo:  { color: GOLD_LT, fontSize: norm(13), fontWeight: "900", textAlign: "center", letterSpacing: 0.5 },
  eventoDescr:   { color: TEXT + "BB", fontSize: norm(11), textAlign: "center", lineHeight: norm(17) },
  eventoSub:     { color: DIM2, fontSize: norm(9), textAlign: "center", letterSpacing: 0.5 },
  highlight:     { color: GOLD_LT, fontWeight: "800" },
  itemNome:      { color: TEXT, fontSize: norm(12), fontWeight: "700", textAlign: "center" },
  eventoActions: { flexDirection: "row", gap: norm(8), marginTop: norm(4), width: "100%" },
  ricompensaRow: { flexDirection: "row", gap: norm(8), flexWrap: "wrap", justifyContent: "center", marginVertical: norm(4) },
  ricompChip:   { color: GOLD_LT, fontSize: norm(11), fontWeight: "800", backgroundColor: "rgba(201,168,76,0.10)", paddingHorizontal: norm(9), paddingVertical: norm(4), borderRadius: norm(6), overflow: "hidden" },
  metaRow:       { flexDirection: "row", gap: norm(6), marginTop: norm(2) },
  metaChip:      { backgroundColor: "rgba(255,255,255,0.04)", borderRadius: norm(6), paddingHorizontal: norm(8), paddingVertical: norm(3), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)" },
  metaChipTxt:   { color: DIM2, fontSize: norm(9), fontWeight: "700" },
  mercSep:       { width: "100%", height: 1, backgroundColor: BORDER2, marginVertical: norm(4) },

  // Bottoni evento
  btnPrimario:     { backgroundColor: GOLD + "18", borderRadius: norm(8), borderWidth: 1, borderColor: GOLD + "55", paddingVertical: norm(10), paddingHorizontal: norm(20), alignItems: "center", marginTop: norm(4) },
  btnPrimarioTxt:  { color: GOLD_LT, fontSize: norm(11), fontWeight: "800", letterSpacing: 0.5 },
  btnPrimarioHalf: { flex: 1, backgroundColor: GOLD + "18", borderRadius: norm(8), borderWidth: 1, borderColor: GOLD + "55", paddingVertical: norm(10), alignItems: "center" },
  btnSecHalf:      { flex: 1, backgroundColor: "rgba(255,255,255,0.03)", borderRadius: norm(8), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", paddingVertical: norm(10), alignItems: "center" },
  btnSecTxt:       { color: DIM2, fontSize: norm(11), fontWeight: "700" },
  btnSecFull:      { width: "100%", backgroundColor: "rgba(255,255,255,0.03)", borderRadius: norm(8), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", paddingVertical: norm(10), alignItems: "center" },
  btnDanger:       { flex: 1, backgroundColor: ROSSO + "22", borderRadius: norm(8), borderWidth: 1, borderColor: ROSSO + "55", paddingVertical: norm(10), alignItems: "center" },

  // Mercante
  mercRow:    { flexDirection: "row", alignItems: "center", width: "100%", paddingVertical: norm(6), borderBottomWidth: 1, borderBottomColor: BORDER2 },
  mercEmoji:  { fontSize: norm(18), marginRight: norm(10) },
  mercNome:   { color: TEXT, fontSize: norm(11), fontWeight: "600" },
  mercPz:     { color: DIM2, fontSize: norm(9), marginTop: 1 },
  btnMerc:    { backgroundColor: GOLD + "18", borderRadius: norm(6), borderWidth: 1, borderColor: GOLD + "44", paddingVertical: norm(5), paddingHorizontal: norm(9) },
  btnMercTxt: { color: GOLD_LT, fontSize: norm(10), fontWeight: "700" },

  // Banner messaggi
  banner:      { position: "absolute", bottom: norm(12), left: norm(10), right: norm(10), zIndex: 6, backgroundColor: "rgba(5,25,5,0.95)", padding: norm(8), borderRadius: norm(8), borderWidth: 1, borderColor: VERDE + "66" },
  bannerTxt:   { color: VERDE_LT, textAlign: "center", fontSize: norm(11), letterSpacing: 0.3 },
  bannerMorte: { backgroundColor: "rgba(30,0,0,0.96)", borderColor: ROSSO + "66" },

  // Action Hub — nessun backgroundColor, trasparente sullo sfondo immagine
  actionHub: { paddingBottom: norm(18) },
  hubSep:    { height: norm(8) },

  // Stories NPC
  storiesScroll:    { flexGrow: 0 },
  storiesContent:   { paddingHorizontal: norm(14), gap: norm(14), alignItems: "center", paddingBottom: norm(4) },
  storiesEmptyWrap: { paddingVertical: norm(12), paddingHorizontal: norm(20) },
  storiesEmpty:     { color: DIM, fontSize: norm(10), fontStyle: "italic", letterSpacing: 0.5 },
  storyItem:        { alignItems: "center", width: norm(64) },
  storyRingOuter:   { width: norm(58), height: norm(58), borderRadius: norm(29), borderWidth: 2, padding: norm(2), justifyContent: "center", alignItems: "center" },
  storyRingInner:   { width: "100%", height: "100%", borderRadius: norm(25), borderWidth: 1, justifyContent: "center", alignItems: "center", padding: norm(2) },
  storyCircle:      { width: "100%", height: "100%", borderRadius: norm(23), justifyContent: "center", alignItems: "center" },
  storyEmoji:       { fontSize: norm(24) },
  storyLabel:       { color: TEXT + "BB", fontSize: norm(9), marginTop: norm(5), textAlign: "center", letterSpacing: 0.3 },

  // Pulsante Passo
  passoWrap:         { paddingHorizontal: norm(16), marginTop: norm(10) },
  btnPassoContainer: { borderRadius: norm(12), overflow: "hidden" },
  progressoTrack:    { width: "100%", height: 2, backgroundColor: "rgba(255,255,255,0.04)", overflow: "hidden" },
  progressoFill:     { height: "100%", backgroundColor: GOLD_LT },
  btnPasso: {
    backgroundColor: "#0D0D10",
    borderWidth: 2,
    borderColor: GOLD_LT,
    borderTopWidth: 0,
    borderRadius: norm(12),
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    paddingVertical: norm(16),
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: norm(8),
    shadowColor: GOLD_LT,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  btnPassoAttivo:  { borderColor: GOLD + "44", backgroundColor: "#0A0A0D", shadowOpacity: 0.1 },
  btnPassoRune:    { color: GOLD_LT, fontSize: norm(13), opacity: 0.8 },
  btnPassoTxt:     { color: GOLD_LT, fontSize: norm(13), fontWeight: "900", letterSpacing: 2, textTransform: "uppercase" },

  // Modal
  overlay:    { flex: 1, backgroundColor: "rgba(0,0,0,0.88)", justifyContent: "center", alignItems: "center", padding: norm(20) },
  modal:      { backgroundColor: "#0A0A0E", width: "100%", maxHeight: H * 0.82, borderRadius: norm(16), borderWidth: 1, borderColor: BORDER, padding: norm(16), overflow: "hidden" },
  modalDeco:  { position: "absolute", top: 0, left: 0, right: 0, height: 2, backgroundColor: GOLD + "44" },
  modalTitle: { color: GOLD_LT, fontSize: norm(15), fontWeight: "900", textAlign: "center", marginBottom: norm(4), letterSpacing: 1, marginTop: norm(4) },
  modalBody:  { color: TEXT + "CC", fontSize: norm(12), textAlign: "center", lineHeight: norm(20), marginVertical: norm(10) },
  modalSub:   { color: DIM, fontSize: norm(10), textAlign: "center", marginVertical: norm(8), fontStyle: "italic", letterSpacing: 0.3 },

  // Info luogo
  elementiRow: { flexDirection: "row", flexWrap: "wrap", gap: norm(6) },
  elChip:      { flexDirection: "row", alignItems: "center", gap: norm(4), backgroundColor: "#0E0E14", paddingHorizontal: norm(8), paddingVertical: norm(4), borderRadius: norm(6), borderWidth: 1, borderColor: "rgba(255,255,255,0.04)" },
  elEmoji:     { fontSize: norm(11) },
  elTxt:       { color: TEXT, fontSize: norm(10), fontWeight: "600" },
  questRow:    { flexDirection: "row", alignItems: "center", gap: norm(8), backgroundColor: "#100E08", padding: norm(8), borderRadius: norm(6), marginBottom: norm(4), borderWidth: 1, borderColor: "rgba(201,168,76,0.08)" },
  questEmoji:  { fontSize: norm(13) },
  questTxt:    { color: TEXT + "CC", fontSize: norm(11) },
  infoBox:     { backgroundColor: "#0E0E14", padding: norm(10), borderRadius: norm(8), marginTop: norm(12), gap: 4, borderWidth: 1, borderColor: "rgba(255,255,255,0.04)" },
  infoText:    { color: DIM2, fontSize: norm(10), fontWeight: "600", letterSpacing: 0.3 },

  // Righe mappa e NPC
  rowItem:        { flexDirection: "row", alignItems: "center", backgroundColor: "#0E0E14", padding: norm(12), borderRadius: norm(10), marginBottom: norm(5), borderWidth: 1, borderColor: "rgba(255,255,255,0.04)" },
  rowItemCurrent: { borderColor: BORDER, backgroundColor: GOLD + "06" },
  rowEmoji:       { fontSize: norm(20), marginRight: norm(12) },
  rowNome:        { color: TEXT, fontSize: norm(12), fontWeight: "700" },
  rowSub:         { color: DIM2, fontSize: norm(9), marginTop: 2, letterSpacing: 0.3 },
  rowSubHint:     { color: GOLD, fontSize: norm(9), fontWeight: "600", marginTop: norm(3) },
  currentDot:     { width: norm(7), height: norm(7), borderRadius: norm(3.5), backgroundColor: GOLD, opacity: 0.8 },

  // NPC medico
  npcAction:    { backgroundColor: GOLD + "12", borderWidth: 1, borderColor: GOLD + "55", borderRadius: norm(8), paddingVertical: norm(12), alignItems: "center", marginTop: norm(10) },
  npcActionTxt: { color: GOLD_LT, fontSize: norm(11), fontWeight: "700" },

  // Chiusura modale
  closeBtn:    { marginTop: norm(14), backgroundColor: "#0E0E14", paddingVertical: norm(12), borderRadius: norm(8), alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.05)" },
  closeBtnTxt: { color: DIM2, fontSize: norm(11), fontWeight: "700", letterSpacing: 0.5 },

  // Pulsante passo — stato morto
  btnPassoMorto: { borderColor: ROSSO + "88", backgroundColor: "#0D0808", shadowColor: ROSSO },

  // NPC Popup Mezzobusto
  npcPopup:       { backgroundColor: "#0A0A0E", width: "92%", maxHeight: "82%", borderRadius: norm(18), borderWidth: 1, borderColor: BORDER, overflow: "hidden", alignItems: "center" },
  npcAvatarWrap:  { width: "100%", height: norm(140), backgroundColor: "#0D0D14", alignItems: "center", justifyContent: "center", borderBottomWidth: 1, borderBottomColor: BORDER2 },
  npcAvatarEmoji: { fontSize: norm(72) },
  npcAvatarImg:   { width: "100%", height: "100%" },
  npcPopupNome:   { color: TEXT, fontSize: norm(16), fontWeight: "900", letterSpacing: 1, marginTop: norm(14), textAlign: "center" },
  npcPopupRuolo:  { color: DIM2, fontSize: norm(9), fontWeight: "700", letterSpacing: 1, marginTop: norm(3), textAlign: "center" },
  npcDialogoBox:  { backgroundColor: "#0D0D14", margin: norm(14), marginBottom: norm(4), padding: norm(12), borderRadius: norm(10), borderWidth: 1, borderColor: BORDER2, width: "88%" },
  npcDialogoTxt:  { color: TEXT + "CC", fontSize: norm(11), fontStyle: "italic", lineHeight: norm(18), textAlign: "center" },
  npcAzioni:      { gap: norm(8), width: "88%", marginVertical: norm(10) },
  npcAzioneBtn:         { paddingVertical: norm(11), paddingHorizontal: norm(12), borderRadius: norm(8), borderWidth: 1, alignItems: "center" },
  npcAzioneBtnDisabled: { opacity: 0.4 },
  npcAzioneTxt:         { fontSize: norm(11), fontWeight: "800", letterSpacing: 0.5 },
  npcCuraRow:           { flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", gap: norm(8) },
  npcCuraPerc:          { color: DIM2, fontSize: norm(9), fontWeight: "700" },
});