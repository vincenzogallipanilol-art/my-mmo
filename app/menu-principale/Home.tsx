import React, { useState, useRef } from "react";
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
import { ITEMS } from "@/lib/data/items";
import { checkLevelUp } from "@/lib/firestore";

const { width: W } = Dimensions.get("window");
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

// ── Tipi evento passo ─────────────────────────────────────────
type EventoPasso =
  | { tipo: "niente";   testo: string }
  | { tipo: "monete";   quantita: number }
  | { tipo: "loot";     item_id: string }
  | { tipo: "npc";      npc_id: string }
  | { tipo: "creatura"; nome: string; luk_creatura: number; loot_id: string; exp: number }
  | { tipo: "mercante"; items: string[] };

type Creatura = { nome: string; luk: number; exp: number; loot_id: string };
const CREATURE_ZONA: Record<string, Creatura[]> = {
  Loc_0002: [{ nome: "Ratto di Fogna", luk: 1, exp: 15, loot_id: "itm_01" }, { nome: "Lupo Randagio", luk: 3, exp: 40, loot_id: "itm_02" }, { nome: "Brigante", luk: 4, exp: 80, loot_id: "itm_02" }],
  Loc_0001: [{ nome: "Guardia Rinnegata", luk: 3, exp: 45, loot_id: "itm_02" }, { nome: "Topo di Ferraglia", luk: 1, exp: 12, loot_id: "itm_01" }],
  Loc_0017: [{ nome: "Spettro Errante", luk: 5, exp: 100, loot_id: "itm_02" }, { nome: "Pipistrello Abissale", luk: 2, exp: 35, loot_id: "itm_01" }],
};

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function getCreature(loc: string): Creatura[] { return CREATURE_ZONA[loc] ?? CREATURE_ZONA["Loc_0002"]; }
function getItem(id: string) { return ITEMS.find((i) => i.id === id) ?? ITEMS[0]; }

export default function Home() {
  const { personaggio, aggiornaStat } = useAuth();
  useSistemaGioco();

  const [showMappa,    setShowMappa]    = useState(false);
  const [showNpc,      setShowNpc]      = useState(false);
  const [showInfo,     setShowInfo]     = useState(false);
  const [showNegozio,  setShowNegozio]  = useState(false);
  const [npcSel,       setNpcSel]       = useState<NpcRecord | null>(null);
  const [risultato,    setRisultato]    = useState<EventoPasso | null>(null);
  const [viaggioMsg,   setViaggioMsg]   = useState<string | null>(null);
  const [tickAttivo,   setTickAttivo]   = useState(false);
  // luogo esterno: null = dentro le mura, string = id luogo ma fuori mura
  const [fuoriMura,    setFuoriMura]    = useState(false);
  const progresso = useRef(new Animated.Value(0)).current;

  const p                = personaggio;
  const livelloAttuale   = p?.livello ?? 1;
  const idLuogoAttuale   = p?.loc_attuale ?? "Loc_0002";
  const luogo            = getLuogoById(idLuogoAttuale);
  const npcPresenti      = getNpcByLuogo(idLuogoAttuale);
  const morto            = (p?.hp ?? 1) <= 0;
  // safe_zone effettiva: luogo safe E non si è fuori mura
  const isSafeZone       = (luogo?.safe_zone ?? false) && !fuoriMura;
  const luoghiAccessibili = LUOGHI.filter((l) => minLivello(l) <= livelloAttuale);

  const npcIds     = new Set(npcPresenti.map((n) => n.id));
  const questLuogo = Array.from(new Set((p?.quest_attive ?? []).filter((q) => npcIds.has(q))));

  // ── Navigazione ──
  async function viaggiaVers(id: string) {
    const dest = getLuogoById(id);
    if (!dest) return;
    setShowMappa(false);
    setFuoriMura(false);
    await aggiornaStat({ loc_attuale: id });
    setViaggioMsg(`Sei arrivato a ${dest.nome}! 🗺️`);
    setTimeout(() => setViaggioMsg(null), 3000);
  }

  // Doppio tap sul luogo corrente in mappa → esci fuori mura
  function usciFuoriMura() {
    setShowMappa(false);
    setFuoriMura(true);
    setViaggioMsg(`Sei uscito fuori dalle mura di ${luogo?.nome}. ⚠️ Zona pericolosa attiva.`);
    setTimeout(() => setViaggioMsg(null), 3500);
  }

  // ── NPC ──
  async function guarisci() {
    if (!p || p.argento < 50) { Alert.alert("Argento insufficiente", "Servono 50 Ag."); return; }
    await aggiornaStat({ hp: p.hp_max, argento: p.argento - 50 });
    Alert.alert("Guarita!", "HP al 100%. -50 Ag.");
  }
  async function riposa() {
    if (!p || p.argento < 10) { Alert.alert("Argento insufficiente", "Servono 10 Ag."); return; }
    await aggiornaStat({ vigore: p.vigore_max, argento: p.argento - 10 });
    Alert.alert("Riposato!", "Vigore al 100%. -10 Ag.");
  }
  async function mangia() {
    if (!p) return;
    await aggiornaStat({ contatore_fame: 259200, ultima_fame_update: Date.now(), hp: Math.min(p.hp + Math.floor(p.hp_max * 0.1), p.hp_max) });
    Alert.alert("Pasto", "Sazietà ripristinata! HP +10%.");
  }

  function addItem(itemId: string) {
    if (!p) return [];
    const inv = [...p.inventario];
    const idx = inv.findIndex((s) => s.id_item === itemId);
    if (idx >= 0) inv[idx] = { ...inv[idx], quantita: inv[idx].quantita + 1 };
    else inv.push({ id_item: itemId, quantita: 1, assicurato: false });
    return inv;
  }

  async function addExp(exp: number) {
    if (!p) return;
    const stato = checkLevelUp({ ...p, exp: p.exp + exp });
    const oldLv = p.livello;
    await aggiornaStat(stato);
    if ((stato.livello ?? p.livello) > oldLv) Alert.alert("🎉 Level Up!", `Livello ${stato.livello}!`);
  }

  // ── Genera evento ──
  function genera(): EventoPasso {
    if (!p) return { tipo: "niente", testo: "Cammini tranquillamente." };
    const r   = Math.random();
    const loc = idLuogoAttuale;
    if (r < 0.20) return { tipo: "niente", testo: pick(["Cammini tranquillamente.", "Niente di insolito.", "Una brezza fresca ti accompagna."]) };
    if (r < 0.35) return { tipo: "monete", quantita: Math.floor(Math.random() * 20) + 5 };
    if (r < 0.53) return { tipo: "loot", item_id: pick(ITEMS).id };
    if (r < 0.68) {
      // In safe zone non escono creature — scala su NPC o loot
      if (!isSafeZone) {
        const c = pick(getCreature(loc));
        return { tipo: "creatura", nome: c.nome, luk_creatura: c.luk, loot_id: c.loot_id, exp: c.exp };
      }
      // Fallback: NPC o monete
      if (npcPresenti.length > 0) return { tipo: "npc", npc_id: pick(npcPresenti).id };
      return { tipo: "monete", quantita: Math.floor(Math.random() * 15) + 5 };
    }
    if (r < 0.80) {
      if (npcPresenti.length === 0) return { tipo: "monete", quantita: Math.floor(Math.random() * 15) + 5 };
      return { tipo: "npc", npc_id: pick(npcPresenti).id };
    }
    if (r < 0.92) {
      // Creatura solo fuori safe zone
      if (!isSafeZone) {
        const c = pick(getCreature(loc));
        return { tipo: "creatura", nome: c.nome, luk_creatura: c.luk, loot_id: c.loot_id, exp: c.exp };
      }
      return { tipo: "loot", item_id: pick(ITEMS).id };
    }
    return { tipo: "mercante", items: Array.from({ length: 3 }, () => pick(ITEMS).id) };
  }

  function faiUnPasso() {
    if (tickAttivo || !p) return;
    setRisultato(null);
    setTickAttivo(true);
    progresso.setValue(0);
    Animated.timing(progresso, { toValue: 1, duration: 2000, useNativeDriver: false })
      .start(() => setRisultato(genera()));
  }

  // chiudi senza bottone aggiuntivo — ripristina il passo direttamente
  function chiudi() { setTickAttivo(false); progresso.setValue(0); setRisultato(null); }

  async function onMonete(q: number) { if (p) await aggiornaStat({ argento: p.argento + q }); chiudi(); }
  async function onLoot(id: string)  { if (p) await aggiornaStat({ inventario: addItem(id) }); chiudi(); }

  // Quest: salva un oggetto strutturato in quest_attive invece del solo npcId
  async function onQuest(npcId: string) {
    if (!p) return;
    const npc = npcPresenti.find((n) => n.id === npcId);
    // Aggiunge l'id della quest strutturata se disponibile, altrimenti npcId come fallback
    const questId = `quest_npc_${npcId}_${Date.now()}`;
    await aggiornaStat({ quest_attive: [...(p.quest_attive ?? []), questId] });
    Alert.alert("Quest accettata!", `Hai accettato la missione di ${npc?.nome ?? "NPC"}.`);
    chiudi();
  }

  function onCombatti(ev: Extract<EventoPasso, { tipo: "creatura" }>) {
    chiudi();
    router.push({ pathname: "/menu-principale/Battaglia", params: { nome: ev.nome } });
  }
  async function onFuggi(ev: Extract<EventoPasso, { tipo: "creatura" }>) {
    if (!p) return;
    if (p.luk > ev.luk_creatura) Alert.alert("Fuga!", "Sei scappato!");
    else { await aggiornaStat({ hp: Math.max(0, p.hp - 5) }); Alert.alert("Fuga fallita!", "-5 HP."); }
    chiudi();
  }
  async function onMercante(id: string, prezzo: number) {
    if (!p) return;
    if (p.argento < prezzo) { Alert.alert("Argento insufficiente", `Servono ${prezzo} Ag.`); return; }
    await aggiornaStat({ argento: p.argento - prezzo, inventario: addItem(id) });
    chiudi();
  }

  // Acquisto da NPC negozio
  async function compraItemNpc(id: string, prezzo: number) {
    if (!p) return;
    if (p.argento < prezzo) { Alert.alert("Argento insufficiente", `Servono ${prezzo} Ag.`); return; }
    await aggiornaStat({ argento: p.argento - prezzo, inventario: addItem(id) });
    Alert.alert("Acquistato!", "Item aggiunto alla borsa.");
  }

  const barWidth = progresso.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });

  if (!p) return <View style={s.container} />;

  // Items venduti da NPC negozio selezionato
  const itemsNegozio = npcSel?.tipo === "Negozio" && npcSel.id !== "npc_barnaby"
    ? ITEMS.filter((i) => !i.consumabile).slice(0, 6)
    : ITEMS.filter((i) => i.consumabile).slice(0, 4);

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

    // "niente": nessun bottone Continua, il timer riparte subito
    if (ev.tipo === "niente") {
      // auto-chiudi dopo breve display
      setTimeout(() => { if (risultato?.tipo === "niente") chiudi(); }, 1800);
      return (
        <View style={s.eventoContent}>
          <Text style={s.eventoEmoji}>🌿</Text>
          <Text style={s.eventoTitolo}>Passo tranquillo</Text>
          <Text style={s.eventoDescr}>Niente di insolito.</Text>
        </View>
      );
    }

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
            {/* Ignora: chiude direttamente senza Alert */}
            <TouchableOpacity style={[s.btnAzioneHalf, s.btnSecondario]} onPress={chiudi}>
              <Text style={[s.btnAzioneTxt, { color: DIM }]}>Ignora</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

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

      {/* ── Header luogo compatto ── */}
      <View style={s.luogoHeader}>
        <Text style={s.luogoEmoji}>{luogo?.emoji ?? "🗺️"}</Text>
        <View style={{ flex: 1 }}>
          <View style={s.luogoNomeRow}>
            <Text style={s.luogoNome}>{luogo?.nome ?? "Posizione sconosciuta"}</Text>
            {/* Pallino safe/pericolo a destra del nome */}
            <View style={[s.safeDot, { backgroundColor: isSafeZone ? VERDE : ROSSO }]} />
          </View>
          <Text style={s.luogoMeta}>
            {luogo?.tipo} · Lv. {luogo?.livello} · {luogo?.meteo}
            {fuoriMura ? " · ⚠️ Fuori Mura" : ""}
          </Text>
        </View>
      </View>

      {/* ── Banner viaggio ── */}
      <View style={{ paddingHorizontal: norm(14) }}>
        {viaggioMsg && (
          <View style={s.banner}><Text style={s.bannerTxt}>{viaggioMsg}</Text></View>
        )}
        {morto && (
          <View style={[s.banner, { borderColor: ROSSO, backgroundColor: "#1A0000" }]}>
            <Text style={[s.bannerTxt, { color: ROSSO }]}>💀 Il personaggio è morto di fame — mangia!</Text>
          </View>
        )}
      </View>

      {/* ── Pannello evento centrale ── */}
      <View style={s.eventoWrapper}>
        {renderEvento()}
      </View>

      {/* ── 3 Bottoni azione — più schiacciati ── */}
      <View style={s.azioniGridSotto}>
        <TouchableOpacity style={s.azioneBtn} onPress={() => setShowInfo(true)}>
          <Text style={s.azioneBtnIcon}>🏰</Text>
          <Text style={s.azioneBtnTxt}>Info Luogo</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.azioneBtn} onPress={() => setShowMappa(true)}>
          <Text style={s.azioneBtnIcon}>🗺️</Text>
          <Text style={s.azioneBtnTxt}>Mappa</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.azioneBtn} onPress={() => setShowNpc(true)}>
          <Text style={s.azioneBtnIcon}>💬</Text>
          <Text style={s.azioneBtnTxt}>NPC</Text>
        </TouchableOpacity>
      </View>

      {/* ── Footer Fai un Passo ── */}
      <View style={s.passoContainer}>
        {tickAttivo && (
          <View style={s.progressoTrack}>
            <Animated.View style={[s.progressoFill, { width: barWidth }]} />
          </View>
        )}
        <TouchableOpacity style={[s.btnPasso, tickAttivo && s.btnPassoDis]} onPress={faiUnPasso} disabled={tickAttivo}>
          <Text style={s.btnPassoTxt}>🚶 Fai un Passo</Text>
        </TouchableOpacity>
      </View>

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
                      if (isCurrent) {
                        // Secondo tap sul luogo corrente → esci fuori mura
                        if (l.safe_zone) usciFuoriMura();
                      } else {
                        viaggiaVers(l.id);
                      }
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
                  onPress={() => {
                    setShowNpc(false);
                    if (npc.tipo === "Negozio") {
                      // Apre direttamente il negozio
                      setNpcSel(npc);
                      setShowNegozio(true);
                    } else {
                      setNpcSel(npc);
                    }
                  }}
                >
                  <Text style={s.rowEmoji}>{npc.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.rowNome}>{npc.nome}</Text>
                    <Text style={s.rowSub}>{npc.ruolo} · {npc.orario}</Text>
                  </View>
                  {npc.tipo === "Negozio" && (
                    <Text style={s.negozioTag}>🛒</Text>
                  )}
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

      {/* ══ MODAL NPC NEGOZIO (apre automaticamente se tipo Negozio) ══ */}
      <Modal visible={showNegozio} transparent animationType="fade" onRequestClose={() => { setShowNegozio(false); setNpcSel(null); }}>
        <View style={s.overlay}>
          <View style={s.modal}>
            {npcSel && (
              <>
                <Text style={s.modalTitle}>{npcSel.emoji} {npcSel.nome}</Text>
                <Text style={s.modalBody}>{npcSel.dialogo}</Text>
                <Text style={s.sectionLabel}>🛒 BANCONE</Text>
                <ScrollView>
                  {itemsNegozio.map((item) => (
                    <View key={item.id} style={s.shopRow}>
                      <Text style={s.shopEmoji}>{item.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={s.shopNome}>{item.nome}</Text>
                        <Text style={s.shopEff}>{item.effetto}</Text>
                      </View>
                      <View style={s.shopDx}>
                        <Text style={s.shopPrezzo}>🪙 {item.prezzo_oro} Ag</Text>
                        <TouchableOpacity style={s.btnCompra} onPress={() => compraItemNpc(item.id, item.prezzo_oro)}>
                          <Text style={s.btnCompraTxt}>Compra</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              </>
            )}
            {npcSel?.id === "npc_barnaby" && (
              <>
                <TouchableOpacity style={s.npcAction} onPress={() => { setShowNegozio(false); riposa(); }}>
                  <Text style={s.npcActionTxt}>🛏️ Riposa — Vigore 100% — 10 Ag</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.npcAction} onPress={() => { setShowNegozio(false); mangia(); }}>
                  <Text style={s.npcActionTxt}>🍞 Mangia — Sazietà piena</Text>
                </TouchableOpacity>
              </>
            )}
            <TouchableOpacity style={s.closeBtn} onPress={() => { setShowNegozio(false); setNpcSel(null); }}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══ MODAL NPC DETTAGLIO (solo per non-negozio) ══ */}
      <Modal visible={!!npcSel && !showNegozio} transparent animationType="fade" onRequestClose={() => setNpcSel(null)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            {npcSel && (
              <>
                <Text style={s.modalTitle}>{npcSel.emoji} {npcSel.nome}</Text>
                <Text style={s.modalBody}>{npcSel.dialogo}</Text>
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

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  /* Header luogo — compatto, una riga */
  luogoHeader:   {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: norm(14),
    paddingVertical: norm(10),
    borderBottomWidth: 1,
    borderBottomColor: "#1A1A1A",
    gap: norm(10),
  },
  luogoEmoji:    { fontSize: norm(22) },
  luogoNomeRow:  { flexDirection: "row", alignItems: "center", gap: norm(6) },
  luogoNome:     { color: GOLD, fontSize: norm(15), fontWeight: "800" },
  safeDot:       { width: norm(8), height: norm(8), borderRadius: norm(4) },
  luogoMeta:     { color: DIM, fontSize: norm(10), marginTop: 2 },

  /* Banner */
  banner:    { backgroundColor: "#0A2A0A", padding: norm(7), borderRadius: 8, marginBottom: norm(6), borderWidth: 1, borderColor: VERDE },
  bannerTxt: { color: VERDE, textAlign: "center", fontSize: norm(11) },

  /* Griglia Azioni — più schiacciata */
  azioniGridSotto: { flexDirection: "row", gap: norm(8), paddingHorizontal: norm(14), marginBottom: norm(8) },
  azioneBtn:       { flex: 1, backgroundColor: PANEL, borderRadius: 10, borderWidth: 1, borderColor: BORDER, paddingVertical: norm(10), alignItems: "center", gap: norm(3) },
  azioneBtnIcon:   { fontSize: norm(18) },
  azioneBtnTxt:    { color: TEXT, fontSize: norm(10), fontWeight: "600" },

  /* Pannello evento */
  eventoWrapper: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: norm(14) },
  eventoIdle:    { alignItems: "center", gap: norm(8) },
  eventoIdleTxt: { color: "#2A2A2A", fontSize: norm(12), textAlign: "center" },
  eventoContent: { width: "100%", alignItems: "center", gap: norm(6) },
  eventoEmoji:   { fontSize: norm(40) },
  eventoTitolo:  { color: GOLD, fontSize: norm(16), fontWeight: "800", textAlign: "center" },
  eventoDescr:   { color: TEXT, fontSize: norm(13), textAlign: "center", lineHeight: 20 },
  eventoSub:     { color: DIM, fontSize: norm(11), textAlign: "center" },
  eventoActions: { flexDirection: "row", gap: norm(8), marginTop: norm(4), width: "100%" },
  btnAzione:     { backgroundColor: GOLD + "20", borderRadius: 8, borderWidth: 1, borderColor: GOLD + "50", paddingVertical: norm(11), paddingHorizontal: norm(20), alignItems: "center", marginTop: norm(4) },
  btnAzioneHalf: { flex: 1, backgroundColor: GOLD + "20", borderRadius: 8, borderWidth: 1, borderColor: GOLD + "50", paddingVertical: norm(11), alignItems: "center" },
  btnSecondario: { backgroundColor: "#1A1A1A", borderColor: "#2A2A2A" },
  btnAzioneTxt:  { color: GOLD, fontSize: norm(13), fontWeight: "700" },

  mercanteRow:   { flexDirection: "row", alignItems: "center", width: "100%", paddingVertical: norm(6), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  mercanteEmoji: { fontSize: norm(18), marginRight: norm(10) },
  mercanteNome:  { color: TEXT, fontSize: norm(12), fontWeight: "600" },
  mercantePz:    { color: DIM, fontSize: norm(10) },
  btnMercante:   { backgroundColor: GOLD + "20", borderRadius: 6, borderWidth: 1, borderColor: GOLD + "50", paddingVertical: norm(6), paddingHorizontal: norm(10) },

  /* Footer passo */
  passoContainer: { padding: norm(16), backgroundColor: BG, borderTopWidth: 1, borderTopColor: "rgba(212,175,55,0.1)" },
  btnPasso:        { backgroundColor: GOLD, borderRadius: 12, paddingVertical: norm(16), alignItems: "center" },
  btnPassoDis:     { opacity: 0.5 },
  btnPassoTxt:     { color: "#000", fontWeight: "800", fontSize: norm(14) },
  progressoTrack: { height: norm(4), backgroundColor: "#1A1A1A", borderRadius: 2, marginBottom: norm(8), overflow: "hidden" },
  progressoFill:  { height: "100%", backgroundColor: GOLD },

  /* Modali */
  overlay:     { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", alignItems: "center", padding: 20 },
  modal:       { backgroundColor: "#111", borderRadius: 15, borderWidth: 1, borderColor: BORDER, padding: 20, width: "100%", maxHeight: "85%" },
  modalTitle:  { color: GOLD, fontSize: norm(18), fontWeight: "bold", marginBottom: 12, textAlign: "center" },
  modalBody:   { color: TEXT, fontSize: norm(13), textAlign: "center", marginBottom: 10, lineHeight: 20, fontStyle: "italic" },
  modalSub:    { color: DIM, fontSize: norm(11), textAlign: "center", marginVertical: 8 },

  rowItem:       { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#222" },
  // Cornice dorata/bianca per il luogo corrente — NON grigio non selezionabile
  rowItemCurrent:{ borderWidth: 2.5, borderColor: GOLD, borderRadius: 8, paddingHorizontal: 8, marginVertical: 5 },
  rowEmoji:    { fontSize: 25, marginRight: 15 },
  rowNome:     { color: TEXT, fontSize: norm(14), fontWeight: "600" },
  rowSub:      { color: DIM, fontSize: norm(11) },
  rowSubHint:  { color: GOLD + "80", fontSize: norm(9), marginTop: 2, fontStyle: "italic" },

  negozioTag:  { color: GOLD, fontSize: norm(16), marginRight: norm(4) },

  closeBtn:    { marginTop: 12, backgroundColor: "#222", padding: 12, borderRadius: 8, alignItems: "center" },
  closeBtnTxt: { color: TEXT, fontWeight: "600" },
  npcAction:   { backgroundColor: GOLD + "20", borderRadius: 8, borderWidth: 1, borderColor: GOLD + "50", padding: norm(12), alignItems: "center", marginTop: 8 },
  npcActionTxt:{ color: GOLD, fontSize: norm(13), fontWeight: "700" },
  infoBox:     { backgroundColor: "#000", padding: 10, borderRadius: 8, marginTop: 10, gap: 4 },
  infoText:    { color: GOLD, fontSize: norm(11) },

  sectionLabel: { color: "#999", fontSize: norm(11), fontWeight: "700", letterSpacing: 1, marginTop: norm(12), marginBottom: norm(4) },
  elementiRow:  { flexDirection: "row", flexWrap: "wrap", gap: norm(6) },
  elChip:       { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#1A1A1A", paddingHorizontal: norm(8), paddingVertical: norm(4), borderRadius: 8, borderWidth: 1, borderColor: BORDER },
  elEmoji:      { fontSize: norm(13) },
  elTxt:        { color: TEXT, fontSize: norm(11), fontWeight: "600" },
  percRow:      { flexDirection: "row", alignItems: "center", gap: norm(8) },
  percTrack:    { flex: 1, height: norm(6), backgroundColor: "#1A1A1A", borderRadius: 3, overflow: "hidden" },
  percFill:     { height: "100%", borderRadius: 3 },
  percTxt:      { fontSize: norm(12), fontWeight: "700", width: norm(36), textAlign: "right" },
  questRow:     { flexDirection: "row", alignItems: "center", gap: norm(8), paddingVertical: norm(6), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  questEmoji:   { fontSize: norm(16) },
  questTxt:     { color: TEXT, fontSize: norm(12), fontWeight: "600" },

  /* Negozio NPC */
  shopRow:     { flexDirection: "row", alignItems: "center", paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: "#1A1A1A", gap: norm(8) },
  shopEmoji:   { fontSize: norm(20) },
  shopNome:    { color: TEXT, fontSize: norm(12), fontWeight: "600" },
  shopEff:     { color: DIM, fontSize: norm(10), marginTop: 2 },
  shopDx:      { alignItems: "flex-end", gap: norm(4) },
  shopPrezzo:  { color: GOLD, fontSize: norm(11), fontWeight: "700" },
  btnCompra:   { backgroundColor: GOLD, borderRadius: 6, paddingHorizontal: norm(10), paddingVertical: norm(5) },
  btnCompraTxt:{ color: "#000", fontWeight: "800", fontSize: norm(11) },
});