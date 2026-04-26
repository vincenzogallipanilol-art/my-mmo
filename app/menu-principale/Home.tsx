import React, { useState, useRef } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, Alert, Dimensions, PixelRatio, Animated,
} from "react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useSistemaGioco } from "@/hooks/useSistemaGioco";
import { LUOGHI, getLuogoById, NPC_MYTHALIA } from "@/lib/data/luoghi";
import { ITEMS } from "@/lib/data/items";
import { checkLevelUp } from "@/lib/firestore";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG    = "#0A0A0A";
const PANEL = "#111111";
const GOLD  = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT  = "#F5F5F5";
const DIM   = "#666";
const ROSSO = "#E74C3C";
const VERDE = "#27AE60";

const METEO_EMOJI: Record<string, string> = {
  Nevoso:"❄️", Sereno:"☀️", Piovoso:"🌧️", Tempestoso:"⛈️",
  Ventoso:"💨", Nebbiolino:"🌫️", Torrido:"🔥", Nebbioloso:"🌫️",
  Luminoso:"✨", Nebbioso:"🌫️", Nuvoloso:"☁️", Buio:"🌑", Temporale:"⛈️",
};

// ── Tipi "Fai un Passo" ─────────────────────────────────────────
type EventoPasso =
  | { tipo: "niente";   testo: string }
  | { tipo: "monete";   quantita: number; valuta: "argento" }
  | { tipo: "loot";     item_id: string }
  | { tipo: "npc";      npc_id: string; testo: string }
  | { tipo: "creatura"; nome: string; luk_creatura: number; loot_id: string; exp: number }
  | { tipo: "mercante"; items: string[] };

type Creatura = { nome: string; luk: number; exp: number; loot_id: string };

const CREATURE_ZONA: Record<string, Creatura[]> = {
  Loc_0002: [
    { nome: "Ratto di Fogna", luk: 1, exp: 15,  loot_id: "itm_01" },
    { nome: "Lupo Randagio",  luk: 3, exp: 40,  loot_id: "itm_02" },
    { nome: "Brigante",       luk: 4, exp: 80,  loot_id: "itm_02" },
    { nome: "Goblin Lacché",  luk: 2, exp: 30,  loot_id: "itm_01" },
  ],
  Loc_0001: [
    { nome: "Guardia Rinnegata", luk: 3, exp: 45, loot_id: "itm_02" },
    { nome: "Topo di Ferraglia", luk: 1, exp: 12, loot_id: "itm_01" },
  ],
  Loc_0017: [
    { nome: "Spettro Errante",   luk: 5, exp: 100, loot_id: "itm_02" },
    { nome: "Pipistrello Abissale", luk: 2, exp: 35, loot_id: "itm_01" },
  ],
};
const CREATURE_DEFAULT = CREATURE_ZONA["Loc_0002"];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getCreatureForZone(loc: string): Creatura[] {
  return CREATURE_ZONA[loc] ?? CREATURE_DEFAULT;
}

function getItemById(id: string) {
  return ITEMS.find((i) => i.id === id) ?? ITEMS[0];
}

export default function Home() {
  const { personaggio, aggiornaStat, signOut } = useAuth();
  useSistemaGioco();

  const [showMappa, setShowMappa]       = useState(false);
  const [showNpc, setShowNpc]           = useState(false);
  const [npcSelezionato, setNpcSelezionato] = useState<typeof NPC_MYTHALIA[0] | null>(null);
  const [viaggioMsg, setViaggioMsg]     = useState<string | null>(null);

  // ── Fai un Passo ──
  const [tickAttivo, setTickAttivo]   = useState(false);
  const [risultato, setRisultato]     = useState<EventoPasso | null>(null);
  const progresso = useRef(new Animated.Value(0)).current;

  const luogo   = getLuogoById(personaggio?.loc_attuale ?? "Loc_0002");
  const meteoEmoji = METEO_EMOJI[luogo?.meteo ?? ""] ?? "🌤️";
  const morto   = (personaggio?.hp ?? 1) <= 0;
  const fame    = personaggio?.contatore_fame ?? 259200;
  const haSato  = fame > 43200;

  // ── Navigazione ──
  async function viaggiaVers(idLuogo: string) {
    const dest = getLuogoById(idLuogo);
    if (!dest) return;
    setShowMappa(false);
    await aggiornaStat({ loc_attuale: idLuogo });
    setViaggioMsg(`Sei arrivato a ${dest.nome}! 🗺️`);
    setTimeout(() => setViaggioMsg(null), 3000);
  }

  // ── NPC ──
  async function guarisciHP() {
    if (!personaggio) return;
    if (personaggio.argento < 50) { Alert.alert("Argento insufficiente", "Ti servono 50 Ag."); return; }
    await aggiornaStat({ hp: personaggio.hp_max, argento: personaggio.argento - 50 });
    Alert.alert("Guarita!", "HP ripristinati al 100%. -50 Ag.");
  }
  async function riposati() {
    if (!personaggio) return;
    if (personaggio.argento < 10) { Alert.alert("Argento insufficiente", "Ti servono 10 Ag."); return; }
    await aggiornaStat({ vigore: personaggio.vigore_max, argento: personaggio.argento - 10 });
    Alert.alert("Riposato!", "Vigore ripristinato al 100%. -10 Ag.");
  }
  async function mangiaItem() {
    if (!personaggio) return;
    await aggiornaStat({
      contatore_fame: 259200,
      ultima_fame_update: Date.now(),
      hp: Math.min(personaggio.hp + Math.floor(personaggio.hp_max * 0.1), personaggio.hp_max),
    });
    Alert.alert("Pasto", "Hai mangiato! HP +10% e sazietà ripristinata.");
  }
  function apriNpc(npc: typeof NPC_MYTHALIA[0]) {
    setNpcSelezionato(npc);
    setShowNpc(false);
  }

  // ── Helper per aggiornare inventario con un item ──
  function addItemToInv(itemId: string) {
    if (!personaggio) return [];
    const newInv = [...personaggio.inventario];
    const idx = newInv.findIndex((s) => s.id_item === itemId);
    if (idx >= 0) {
      newInv[idx] = { ...newInv[idx], quantita: newInv[idx].quantita + 1 };
    } else {
      newInv.push({ id_item: itemId, quantita: 1, assicurato: false });
    }
    return newInv;
  }

  // ── Exp + Level Up ──
  async function addExpAndLevelUp(expGuadagnata: number) {
    if (!personaggio) return;
    const pOld = { ...personaggio, exp: personaggio.exp + expGuadagnata };
    const delta = checkLevelUp(pOld);
    const oldLv = personaggio.livello;
    await aggiornaStat(delta);
    if ((delta.livello ?? personaggio.livello) > oldLv) {
      Alert.alert("🎉 Level Up!", `Livello ${delta.livello} raggiunto!`);
    }
  }

  // ── Genera evento ──
  function generaEventoPasso(): EventoPasso {
    if (!personaggio) return { tipo: "niente", testo: "Cammini tranquillamente." };
    const rand = Math.random();
    const loc  = personaggio.loc_attuale ?? "Loc_0002";

    if (rand < 0.20) {
      return { tipo: "niente", testo: "Cammini tranquillamente lungo la strada." };
    } else if (rand < 0.40) {
      const quantita = Math.floor(Math.random() * 20) + 5;
      return { tipo: "monete", quantita, valuta: "argento" };
    } else if (rand < 0.55) {
      const item = pick(ITEMS);
      return { tipo: "loot", item_id: item.id };
    } else if (rand < 0.70) {
      const npc = pick(NPC_MYTHALIA);
      return { tipo: "npc", npc_id: npc.id, testo: "Ti offre una missione" };
    } else if (rand < 0.85) {
      const c = pick(getCreatureForZone(loc));
      return { tipo: "creatura", nome: c.nome, luk_creatura: c.luk, loot_id: c.loot_id, exp: c.exp };
    } else {
      const items = Array.from({ length: 3 }, () => pick(ITEMS).id);
      return { tipo: "mercante", items };
    }
  }

  function faiUnPasso() {
    if (tickAttivo || !personaggio) return;
    setTickAttivo(true);
    progresso.setValue(0);
    Animated.timing(progresso, { toValue: 1, duration: 2000, useNativeDriver: false }).start(() => {
      const evento = generaEventoPasso();
      setRisultato(evento);
    });
  }

  function chiudiRisultato() {
    setTickAttivo(false);
    progresso.setValue(0);
    setRisultato(null);
  }

  // ── Azioni evento ──
  async function raccogliMonete(q: number) {
    if (!personaggio) return;
    await aggiornaStat({ argento: personaggio.argento + q });
    chiudiRisultato();
  }

  async function raccogliLoot(itemId: string) {
    if (!personaggio) return;
    await aggiornaStat({ inventario: addItemToInv(itemId) });
    chiudiRisultato();
  }

  async function accettaQuest(npcId: string) {
    if (!personaggio) return;
    const newQuest = [...(personaggio.quest_attive ?? []), npcId];
    await aggiornaStat({ quest_attive: newQuest });
    chiudiRisultato();
  }

  async function combattiCreatura(ev: Extract<EventoPasso, { tipo: "creatura" }>) {
    if (!personaggio) return;
    const newInv = addItemToInv(ev.loot_id);
    await aggiornaStat({ inventario: newInv });
    await addExpAndLevelUp(ev.exp);
    chiudiRisultato();
  }

  async function ignoraCreatura(ev: Extract<EventoPasso, { tipo: "creatura" }>) {
    if (!personaggio) return;
    const scappato = personaggio.luk > ev.luk_creatura;
    if (scappato) {
      Alert.alert("Fuga riuscita!", "Sei riuscito a evitare la creatura.");
    } else {
      const nuovoHP = Math.max(0, personaggio.hp - 5);
      await aggiornaStat({ hp: nuovoHP });
      Alert.alert("Fuga fallita!", "Non sei riuscito a fuggire! Perdi 5 HP.");
    }
    chiudiRisultato();
  }

  async function compraMercante(itemId: string, prezzoScontato: number) {
    if (!personaggio) return;
    if (personaggio.argento < prezzoScontato) {
      Alert.alert("Argento insufficiente", `Servono ${prezzoScontato} Ag.`);
      return;
    }
    await aggiornaStat({ argento: personaggio.argento - prezzoScontato, inventario: addItemToInv(itemId) });
    Alert.alert("Acquistato!", "Item aggiunto alla borsa.");
  }

  const barWidth = progresso.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });

  return (
    <View style={s.container}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {morto && (
          <View style={s.morteBanner}>
            <Text style={s.morteTxt}>💀 IL TUO PERSONAGGIO È MORTO DI FAME</Text>
            <Text style={s.morteSubTxt}>Mangia per recuperare HP e tornare in vita.</Text>
          </View>
        )}
        {!haSato && !morto && (
          <View style={s.fameBanner}>
            <Text style={s.fameTxt}>⚠️ Il tuo personaggio ha fame! ({Math.round(fame / 3600)}h rimaste)</Text>
          </View>
        )}
        {viaggioMsg && <View style={s.viaggioMsg}><Text style={s.viaggioTxt}>{viaggioMsg}</Text></View>}

        {/* Luogo corrente */}
        <View style={s.luogoCard}>
          <View style={s.luogoHeader}>
            <Text style={s.luogoEmoji}>{luogo?.emoji ?? "🗺️"}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.luogoNome}>{luogo?.nome ?? "Posizione sconosciuta"}</Text>
              <Text style={s.luogoTipo}>{luogo?.tipo} · Lv. {luogo?.livello}</Text>
            </View>
            <View style={[s.safeBadge, { backgroundColor: luogo?.safe_zone ? "#1A3A1A" : "#3A1A1A" }]}>
              <Text style={[s.safeTxt, { color: luogo?.safe_zone ? VERDE : ROSSO }]}>
                {luogo?.safe_zone ? "✓ Sicura" : "⚠ Pericolo"}
              </Text>
            </View>
          </View>
          <View style={s.luogoMeta}>
            <Text style={s.meteoTxt}>{meteoEmoji} {luogo?.meteo}</Text>
            <Text style={s.fazione}>{luogo?.fazione !== "N/A" ? `⚑ ${luogo?.fazione}` : ""}</Text>
          </View>
        </View>

        {/* Bottoni azione */}
        <View style={s.azioniGrid}>
          <TouchableOpacity style={s.azioneBtn} onPress={() => setShowMappa(true)}>
            <Text style={s.azioneBtnIcon}>🗺️</Text>
            <Text style={s.azioneBtnTxt}>Muoviti</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.azioneBtn}
            onPress={() => setShowNpc(true)}
            disabled={personaggio?.loc_attuale !== "Loc_0002"}
          >
            <Text style={s.azioneBtnIcon}>💬</Text>
            <Text style={s.azioneBtnTxt}>NPC</Text>
            {personaggio?.loc_attuale !== "Loc_0002" && <Text style={s.presto}>Solo a Mythalia</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={s.azioneBtn} onPress={mangiaItem}>
            <Text style={s.azioneBtnIcon}>🍞</Text>
            <Text style={s.azioneBtnTxt}>Mangia</Text>
          </TouchableOpacity>
        </View>

        {/* ── FAI UN PASSO ── */}
        <View style={s.passoCard}>
          <TouchableOpacity
            style={[s.btnPasso, tickAttivo && s.btnPassoDis]}
            onPress={faiUnPasso}
            disabled={tickAttivo}
          >
            <Text style={s.btnPassoTxt}>🚶 Fai un Passo</Text>
          </TouchableOpacity>
          {tickAttivo && (
            <View style={s.progressoTrack}>
              <Animated.View style={[s.progressoFill, { width: barWidth }]} />
            </View>
          )}
        </View>

        <TouchableOpacity style={s.btnEsci} onPress={signOut}>
          <Text style={s.btnEsciTxt}>Esci dal Gioco</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ── MODAL RISULTATO PASSO ── */}
      <Modal visible={!!risultato} transparent animationType="fade" onRequestClose={chiudiRisultato}>
        <View style={s.overlay}>
          <View style={s.modal}>
            {risultato?.tipo === "niente" && (
              <>
                <Text style={s.modalTitle}>🚶 Passo</Text>
                <Text style={s.modalBody}>{risultato.testo}</Text>
                <TouchableOpacity style={s.closeBtn} onPress={chiudiRisultato}>
                  <Text style={s.closeBtnTxt}>OK</Text>
                </TouchableOpacity>
              </>
            )}

            {risultato?.tipo === "monete" && (
              <>
                <Text style={s.modalTitle}>🪙 Monete Trovate!</Text>
                <Text style={s.modalBody}>Hai trovato {risultato.quantita} argento!</Text>
                <TouchableOpacity style={[s.closeBtn, s.btnGold]} onPress={() => raccogliMonete(risultato.quantita)}>
                  <Text style={s.btnGoldTxt}>Raccogli</Text>
                </TouchableOpacity>
              </>
            )}

            {risultato?.tipo === "loot" && (() => {
              const item = getItemById(risultato.item_id);
              return (
                <>
                  <Text style={s.modalTitle}>{item.emoji} Loot Trovato!</Text>
                  <Text style={s.modalBody}>Hai trovato: {item.nome}</Text>
                  <Text style={s.modalSub}>{item.effetto}</Text>
                  <TouchableOpacity style={[s.closeBtn, s.btnGold]} onPress={() => raccogliLoot(risultato.item_id)}>
                    <Text style={s.btnGoldTxt}>Prendi</Text>
                  </TouchableOpacity>
                </>
              );
            })()}

            {risultato?.tipo === "npc" && (() => {
              const npc = NPC_MYTHALIA.find((n) => n.id === risultato.npc_id) ?? NPC_MYTHALIA[0];
              return (
                <>
                  <Text style={s.modalTitle}>{npc.emoji} {npc.nome}</Text>
                  <Text style={s.modalBody}>{npc.ruolo} — {risultato.testo}</Text>
                  <TouchableOpacity style={[s.closeBtn, s.btnGold]} onPress={() => accettaQuest(risultato.npc_id)}>
                    <Text style={s.btnGoldTxt}>Accetta</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={s.closeBtn} onPress={chiudiRisultato}>
                    <Text style={s.closeBtnTxt}>Ignora</Text>
                  </TouchableOpacity>
                </>
              );
            })()}

            {risultato?.tipo === "creatura" && (
              <>
                <Text style={s.modalTitle}>⚔️ {risultato.nome}</Text>
                <Text style={s.modalBody}>Una creatura ti blocca il cammino!</Text>
                <Text style={s.modalSub}>LUK: {risultato.luk_creatura} · EXP: {risultato.exp}</Text>
                <TouchableOpacity style={[s.closeBtn, s.btnGold]}
                  onPress={() => risultato.tipo === "creatura" && combattiCreatura(risultato)}>
                  <Text style={s.btnGoldTxt}>⚔️ Combatti</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.closeBtn}
                  onPress={() => risultato.tipo === "creatura" && ignoraCreatura(risultato)}>
                  <Text style={s.closeBtnTxt}>🏃 Fuggi</Text>
                </TouchableOpacity>
              </>
            )}

            {risultato?.tipo === "mercante" && (() => {
              const items = risultato.items.map(getItemById);
              return (
                <>
                  <Text style={s.modalTitle}>🧑‍🤝‍🧑 Mercante Ambulante</Text>
                  <Text style={s.modalSub}>Prezzi scontati del 30%!</Text>
                  {items.map((item, i) => {
                    const prezzoPieno = item.prezzo_oro;
                    const prezzo = Math.floor(prezzoPieno * 0.7);
                    return (
                      <View key={`${item.id}-${i}`} style={s.mercanteRow}>
                        <Text style={s.mercanteEmoji}>{item.emoji}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={s.mercanteNome}>{item.nome}</Text>
                          <Text style={s.mercantePrezzo}>🪙 {prezzo} Ag</Text>
                        </View>
                        <TouchableOpacity
                          style={s.btnCompraM}
                          onPress={() => compraMercante(item.id, prezzo)}
                        >
                          <Text style={s.btnCompraMTxt}>Compra</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                  <TouchableOpacity style={[s.closeBtn, { marginTop: 8 }]} onPress={chiudiRisultato}>
                    <Text style={s.closeBtnTxt}>Vai via</Text>
                  </TouchableOpacity>
                </>
              );
            })()}
          </View>
        </View>
      </Modal>

      {/* MODAL MAPPA */}
      <Modal visible={showMappa} transparent animationType="slide" onRequestClose={() => setShowMappa(false)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.modalTitle}>🗺️ Scegli Destinazione</Text>
            <ScrollView>
              {LUOGHI.filter((l) => l.safe_zone || parseInt(l.livello.split("-")[0]) <= (personaggio?.livello ?? 1) + 5)
                .map((l) => (
                  <TouchableOpacity
                    key={l.id}
                    style={[s.luogoRow, l.id === personaggio?.loc_attuale && s.luogoRowCurrent]}
                    onPress={() => viaggiaVers(l.id)}
                    disabled={l.id === personaggio?.loc_attuale}
                  >
                    <Text style={s.luogoRowEmoji}>{l.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.luogoRowNome}>{l.nome}</Text>
                      <Text style={s.luogoRowMeta}>{l.tipo} · Lv.{l.livello} · {l.meteo}</Text>
                    </View>
                    {!l.safe_zone && <Text style={s.pericoloTxt}>⚠️</Text>}
                    {l.id === personaggio?.loc_attuale && <Text style={s.corrente}>◆ Qui</Text>}
                  </TouchableOpacity>
                ))}
            </ScrollView>
            <TouchableOpacity style={s.closeBtn} onPress={() => setShowMappa(false)}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL NPC LIST */}
      <Modal visible={showNpc} transparent animationType="slide" onRequestClose={() => setShowNpc(false)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.modalTitle}>💬 NPC a {luogo?.nome}</Text>
            {NPC_MYTHALIA.map((npc) => (
              <TouchableOpacity key={npc.id} style={s.npcRow} onPress={() => apriNpc(npc)}>
                <Text style={s.npcEmoji}>{npc.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.npcNome}>{npc.nome}</Text>
                  <Text style={s.npcMeta}>{npc.ruolo} · {npc.tipo} · {npc.orario}</Text>
                </View>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={s.closeBtn} onPress={() => setShowNpc(false)}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL NPC DETTAGLIO */}
      <Modal visible={!!npcSelezionato} transparent animationType="fade" onRequestClose={() => setNpcSelezionato(null)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            {npcSelezionato && (
              <>
                <Text style={s.modalTitle}>{npcSelezionato.emoji} {npcSelezionato.nome}</Text>
                <Text style={s.modalSub}>{npcSelezionato.ruolo} — {npcSelezionato.tipo}</Text>
                {npcSelezionato.id === "npc_aria" && (
                  <TouchableOpacity style={s.npcAction} onPress={guarisciHP}>
                    <Text style={s.npcActionTxt}>💊 Cura HP al 100% — 50 Ag</Text>
                  </TouchableOpacity>
                )}
                {npcSelezionato.id === "npc_barnaby" && (
                  <>
                    <TouchableOpacity style={s.npcAction} onPress={riposati}>
                      <Text style={s.npcActionTxt}>🛏️ Riposa — Vigore al 100% — 10 Ag</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.npcAction} onPress={mangiaItem}>
                      <Text style={s.npcActionTxt}>🍞 Mangia un pasto — Sazietà +72h</Text>
                    </TouchableOpacity>
                  </>
                )}
                {(npcSelezionato.id === "npc_aldric" || npcSelezionato.id === "npc_marcus") && (
                  <>
                    <Text style={[s.modalSub, { marginTop: 8 }]}>ARTICOLI IN VENDITA</Text>
                    {ITEMS.filter((i) => !i.consumabile).slice(0, 4).map((item) => (
                      <View key={item.id} style={s.shopRow}>
                        <Text style={s.shopEmoji}>{item.emoji}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={s.shopNome}>{item.nome}</Text>
                          <Text style={s.shopEff}>{item.effetto}</Text>
                        </View>
                        <Text style={s.shopPrezzo}>{item.prezzo_oro} 🪙</Text>
                      </View>
                    ))}
                  </>
                )}
                {(npcSelezionato.id === "npc_kael" || npcSelezionato.id === "npc_elara") && (
                  <Text style={s.npcDialogo}>
                    {npcSelezionato.id === "npc_kael"
                      ? '"Benvenuto, avventuriero. Mantieni la pace in questa città."'
                      : '"Il mondo arcano è vasto. Studia bene la magia prima di agire."'}
                  </Text>
                )}
              </>
            )}
            <TouchableOpacity style={s.closeBtn} onPress={() => setNpcSelezionato(null)}>
              <Text style={s.closeBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container:     { flex: 1, backgroundColor: BG },
  content:       { padding: norm(16), paddingBottom: norm(100) },
  morteBanner:   { backgroundColor: "#1A0000", borderRadius: 8, borderWidth: 1, borderColor: ROSSO + "60", padding: norm(14), alignItems: "center", marginBottom: norm(12), gap: 4 },
  morteTxt:      { color: ROSSO, fontWeight: "bold", fontSize: norm(12), textAlign: "center" },
  morteSubTxt:   { color: "#666", fontSize: norm(11), textAlign: "center" },
  fameBanner:    { backgroundColor: "#1A1000", borderRadius: 8, borderWidth: 1, borderColor: "#F39C12" + "60", padding: norm(10), marginBottom: norm(12) },
  fameTxt:       { color: "#F39C12", fontSize: norm(11), textAlign: "center" },
  viaggioMsg:    { backgroundColor: "#0A2A0A", borderRadius: 8, borderWidth: 1, borderColor: VERDE + "60", padding: norm(10), marginBottom: norm(12) },
  viaggioTxt:    { color: VERDE, fontSize: norm(12), textAlign: "center" },

  luogoCard:     { backgroundColor: PANEL, borderRadius: 12, borderWidth: 1, borderColor: BORDER, padding: norm(16), marginBottom: norm(16) },
  luogoHeader:   { flexDirection: "row", alignItems: "center", gap: norm(10), marginBottom: norm(10) },
  luogoEmoji:    { fontSize: norm(28) },
  luogoNome:     { color: GOLD, fontSize: norm(18), fontWeight: "700" },
  luogoTipo:     { color: DIM, fontSize: norm(11), marginTop: 2 },
  safeBadge:     { paddingHorizontal: norm(8), paddingVertical: norm(4), borderRadius: 6 },
  safeTxt:       { fontSize: norm(10), fontWeight: "700" },
  luogoMeta:     { flexDirection: "row", gap: norm(12) },
  meteoTxt:      { color: "#aaa", fontSize: norm(11) },
  fazione:       { color: DIM, fontSize: norm(11) },

  azioniGrid:    { flexDirection: "row", flexWrap: "wrap", gap: norm(8), marginBottom: norm(12) },
  azioneBtn:     { flex: 1, minWidth: "30%", backgroundColor: PANEL, borderRadius: 10, borderWidth: 1, borderColor: BORDER, padding: norm(14), alignItems: "center", gap: 6 },
  azioneBtnIcon: { fontSize: norm(22) },
  azioneBtnTxt:  { color: TEXT, fontSize: norm(12), fontWeight: "600" },
  presto:        { color: DIM, fontSize: norm(9) },

  passoCard:     { backgroundColor: PANEL, borderRadius: 12, borderWidth: 1, borderColor: BORDER, padding: norm(16), marginBottom: norm(16), gap: norm(10) },
  btnPasso:      { backgroundColor: GOLD, borderRadius: 10, paddingVertical: norm(14), alignItems: "center" },
  btnPassoDis:   { opacity: 0.5 },
  btnPassoTxt:   { color: "#000", fontWeight: "800", fontSize: norm(14), letterSpacing: 1 },
  progressoTrack:{ height: norm(6), backgroundColor: "#1a1a1a", borderRadius: 3, overflow: "hidden" },
  progressoFill: { height: "100%", backgroundColor: GOLD, borderRadius: 3 },

  btnEsci:       { alignItems: "center", paddingVertical: norm(16) },
  btnEsciTxt:    { color: "#444", fontSize: norm(12), letterSpacing: 1 },

  overlay:       { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "flex-end" },
  modal:         { backgroundColor: "#111", borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderColor: BORDER, padding: norm(20), maxHeight: "80%" },
  modalTitle:    { color: GOLD, fontSize: norm(18), fontWeight: "700", marginBottom: norm(8), textAlign: "center" },
  modalBody:     { color: TEXT, fontSize: norm(14), textAlign: "center", marginBottom: norm(4) },
  modalSub:      { color: DIM, fontSize: norm(11), textAlign: "center", marginBottom: norm(12) },
  closeBtn:      { backgroundColor: "#1A1A1A", borderRadius: 8, padding: norm(12), alignItems: "center", marginTop: norm(8) },
  closeBtnTxt:   { color: DIM, fontSize: norm(13), fontWeight: "600" },
  btnGold:       { backgroundColor: GOLD },
  btnGoldTxt:    { color: "#000", fontWeight: "800", fontSize: norm(14) },

  mercanteRow:   { flexDirection: "row", alignItems: "center", gap: norm(8), paddingVertical: norm(8), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  mercanteEmoji: { fontSize: norm(22) },
  mercanteNome:  { color: TEXT, fontSize: norm(12), fontWeight: "700" },
  mercantePrezzo:{ color: GOLD, fontSize: norm(11) },
  btnCompraM:    { backgroundColor: GOLD, paddingHorizontal: norm(10), paddingVertical: norm(6), borderRadius: 6 },
  btnCompraMTxt: { color: "#000", fontWeight: "800", fontSize: norm(11) },

  luogoRow:      { flexDirection: "row", alignItems: "center", gap: norm(10), paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  luogoRowCurrent: { opacity: 0.4 },
  luogoRowEmoji: { fontSize: norm(20) },
  luogoRowNome:  { color: TEXT, fontSize: norm(13), fontWeight: "600" },
  luogoRowMeta:  { color: DIM, fontSize: norm(10), marginTop: 2 },
  pericoloTxt:   { fontSize: norm(14) },
  corrente:      { color: GOLD, fontSize: norm(10), fontWeight: "700" },

  npcRow:        { flexDirection: "row", alignItems: "center", gap: norm(10), paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  npcEmoji:      { fontSize: norm(22) },
  npcNome:       { color: TEXT, fontSize: norm(13), fontWeight: "600" },
  npcMeta:       { color: DIM, fontSize: norm(10), marginTop: 2 },
  npcAction:     { backgroundColor: GOLD + "20", borderRadius: 8, borderWidth: 1, borderColor: GOLD + "50", padding: norm(12), marginBottom: norm(8) },
  npcActionTxt:  { color: GOLD, fontSize: norm(13), fontWeight: "600", textAlign: "center" },
  npcDialogo:    { color: "#aaa", fontSize: norm(13), fontStyle: "italic", textAlign: "center", padding: norm(12), lineHeight: norm(20) },

  shopRow:       { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  shopEmoji:     { fontSize: 18 },
  shopNome:      { color: TEXT, fontSize: norm(12), fontWeight: "600" },
  shopEff:       { color: DIM, fontSize: norm(10) },
  shopPrezzo:    { color: GOLD, fontSize: norm(12), fontWeight: "700" },
});
