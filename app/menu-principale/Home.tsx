import React, { useState, useRef } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, Alert, Dimensions, PixelRatio, Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { useSistemaGioco } from "@/hooks/useSistemaGioco";
import { LUOGHI, getLuogoById, NPC_MYTHALIA } from "@/lib/data/luoghi";
import { ITEMS } from "@/lib/data/items";
import { checkLevelUp } from "@/lib/firestore";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG    = "#0A0A0A";
const PANEL = "#141414";
const GOLD  = "#D4AF37";
const BORDER = "rgba(212,175,55,0.22)";
const TEXT  = "#F0F0F0";
const DIM   = "#666";
const ROSSO = "#E74C3C";
const VERDE = "#27AE60";

// ── Tipi evento passo ──────────────────────────────────────────
type EventoPasso =
  | { tipo: "niente";   testo: string }
  | { tipo: "monete";   quantita: number }
  | { tipo: "loot";     item_id: string }
  | { tipo: "npc";      npc_id: string }
  | { tipo: "creatura"; nome: string; luk_creatura: number; loot_id: string; exp: number }
  | { tipo: "mercante"; items: string[] };

type Creatura = { nome: string; luk: number; exp: number; loot_id: string };

const CREATURE_ZONA: Record<string, Creatura[]> = {
  Loc_0002: [
    { nome: "Ratto di Fogna",    luk: 1, exp: 15,  loot_id: "itm_01" },
    { nome: "Lupo Randagio",     luk: 3, exp: 40,  loot_id: "itm_02" },
    { nome: "Brigante",          luk: 4, exp: 80,  loot_id: "itm_02" },
    { nome: "Goblin Lacché",     luk: 2, exp: 30,  loot_id: "itm_01" },
  ],
  Loc_0001: [
    { nome: "Guardia Rinnegata", luk: 3, exp: 45,  loot_id: "itm_02" },
    { nome: "Topo di Ferraglia", luk: 1, exp: 12,  loot_id: "itm_01" },
  ],
  Loc_0017: [
    { nome: "Spettro Errante",      luk: 5, exp: 100, loot_id: "itm_02" },
    { nome: "Pipistrello Abissale", luk: 2, exp: 35,  loot_id: "itm_01" },
  ],
};

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function getCreature(loc: string) { return CREATURE_ZONA[loc] ?? CREATURE_ZONA["Loc_0002"]; }
function getItem(id: string) { return ITEMS.find((i) => i.id === id) ?? ITEMS[0]; }

// ── Colore per tipo luogo ──────────────────────────────────────
const TIPO_COLOR: Record<string, string> = {
  Città:    "#D4AF37",
  Montagna: "#7F8C8D",
  Foresta:  "#27AE60",
  Dungeon:  "#8E44AD",
  Isola:    "#2E86C1",
};

export default function Home() {
  const { personaggio, aggiornaStat, signOut } = useAuth();
  useSistemaGioco();

  const [showMappa, setShowMappa]         = useState(false);
  const [showNpc, setShowNpc]             = useState(false);
  const [showInfo, setShowInfo]           = useState(false);
  const [npcSel, setNpcSel]              = useState<typeof NPC_MYTHALIA[0] | null>(null);
  const [viaggioMsg, setViaggioMsg]       = useState<string | null>(null);
  const [tickAttivo, setTickAttivo]       = useState(false);
  const [risultato, setRisultato]         = useState<EventoPasso | null>(null);
  const progresso = useRef(new Animated.Value(0)).current;

  const p     = personaggio;
  const luogo = getLuogoById(p?.loc_attuale ?? "Loc_0002");
  const tipoC = TIPO_COLOR[luogo?.tipo ?? "Città"] ?? GOLD;

  // ── Navigazione ───────────────────────────────────────────────
  async function viaggia(id: string) {
    const dest = getLuogoById(id);
    if (!dest) return;
    setShowMappa(false);
    await aggiornaStat({ loc_attuale: id });
    setViaggioMsg(`Sei arrivato a ${dest.nome}! 🗺️`);
    setTimeout(() => setViaggioMsg(null), 3000);
  }

  // ── NPC ────────────────────────────────────────────────────────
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

  // ── Inventario ────────────────────────────────────────────────
  function addItem(itemId: string) {
    if (!p) return [];
    const inv = [...p.inventario];
    const idx = inv.findIndex((s) => s.id_item === itemId);
    if (idx >= 0) inv[idx] = { ...inv[idx], quantita: inv[idx].quantita + 1 };
    else inv.push({ id_item: itemId, quantita: 1, assicurato: false });
    return inv;
  }

  // ── EXP ────────────────────────────────────────────────────────
  async function addExp(exp: number) {
    if (!p) return;
    const stato = checkLevelUp({ ...p, exp: p.exp + exp });
    const oldLv = p.livello;
    await aggiornaStat(stato);
    if ((stato.livello ?? p.livello) > oldLv) Alert.alert("🎉 Level Up!", `Livello ${stato.livello}!`);
  }

  // ── Genera evento ─────────────────────────────────────────────
  function genera(): EventoPasso {
    if (!p) return { tipo: "niente", testo: "Cammini tranquillamente." };
    const r = Math.random();
    const loc = p.loc_attuale ?? "Loc_0002";
    if (r < 0.20) return { tipo: "niente", testo: pick(["Cammini tranquillamente.", "Niente di insolito.", "Una brezza fresca ti accompagna."]) };
    if (r < 0.38) return { tipo: "monete", quantita: Math.floor(Math.random() * 20) + 5 };
    if (r < 0.53) return { tipo: "loot", item_id: pick(ITEMS).id };
    if (r < 0.68) return { tipo: "npc", npc_id: pick(NPC_MYTHALIA).id };
    if (r < 0.84) { const c = pick(getCreature(loc)); return { tipo: "creatura", nome: c.nome, luk_creatura: c.luk, loot_id: c.loot_id, exp: c.exp }; }
    return { tipo: "mercante", items: Array.from({ length: 3 }, () => pick(ITEMS).id) };
  }

  function faiUnPasso() {
    if (tickAttivo || !p) return;
    setTickAttivo(true);
    progresso.setValue(0);
    Animated.timing(progresso, { toValue: 1, duration: 2000, useNativeDriver: false })
      .start(() => setRisultato(genera()));
  }

  function chiudi() { setTickAttivo(false); progresso.setValue(0); setRisultato(null); }

  // ── Azioni evento ─────────────────────────────────────────────
  async function onMonete(q: number) { if (p) await aggiornaStat({ argento: p.argento + q }); chiudi(); }
  async function onLoot(id: string)  { if (p) await aggiornaStat({ inventario: addItem(id) }); chiudi(); }
  async function onQuest(npcId: string) {
    if (p) await aggiornaStat({ quest_attive: [...(p.quest_attive ?? []), npcId] });
    chiudi();
  }
  async function onCombatti(ev: Extract<EventoPasso, { tipo: "creatura" }>) {
    if (!p) return;
    await aggiornaStat({ inventario: addItem(ev.loot_id) });
    await addExp(ev.exp);
    chiudi();
  }
  async function onFuggi(ev: Extract<EventoPasso, { tipo: "creatura" }>) {
    if (!p) return;
    if (p.luk > ev.luk_creatura) { Alert.alert("Fuga!", "Sei scappato!"); }
    else { await aggiornaStat({ hp: Math.max(0, p.hp - 5) }); Alert.alert("Fuga fallita!", "-5 HP."); }
    chiudi();
  }
  async function onMercante(id: string, prezzo: number) {
    if (!p) return;
    if (p.argento < prezzo) { Alert.alert("Argento insufficiente", `Servono ${prezzo} Ag.`); return; }
    await aggiornaStat({ argento: p.argento - prezzo, inventario: addItem(id) });
    Alert.alert("Acquistato!", "Item aggiunto alla borsa.");
  }

  const barW = progresso.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });

  if (!p) return <View style={s.container} />;

  return (
    <View style={s.container}>

      {/* ── Messaggi flash ── */}
      {viaggioMsg && (
        <View style={s.flashBanner}>
          <Text style={s.flashTxt}>{viaggioMsg}</Text>
        </View>
      )}

      {/* ── Contenuto principale ── */}
      <View style={s.main}>

        {/* Card luogo */}
        <View style={[s.luogoCard, { borderColor: (luogo?.safe_zone ? tipoC : ROSSO) + "50" }]}>
          <View style={s.luogoTop}>
            <View style={s.luogoLeft}>
              <View style={s.luogoNomeRow}>
                <Text style={s.luogoNome}>{luogo?.nome ?? "?"}</Text>
                <View style={[s.tipoBadge, { backgroundColor: tipoC + "25", borderColor: tipoC + "60" }]}>
                  <Text style={[s.tipoTxt, { color: tipoC }]}>{luogo?.tipo}</Text>
                </View>
              </View>
              <Text style={s.luogoLv}>Lv. {luogo?.livello}</Text>
              <Text style={s.elementiLabel}>Elementi</Text>
              <Text style={s.elementiGem}>{luogo?.emoji ?? "✨"}</Text>
            </View>
          </View>
          <View style={s.luogoBottom}>
            {luogo?.fazione && luogo.fazione !== "N/A" && (
              <View style={s.tagRow}>
                <Ionicons name="flag" size={norm(10)} color="#666" />
                <Text style={s.tagTxt}>{luogo.fazione}</Text>
              </View>
            )}
            <View style={s.tagRow}>
              <Ionicons name="partly-sunny" size={norm(10)} color="#666" />
              <Text style={s.tagTxt}>{luogo?.meteo}</Text>
            </View>
            <View style={[s.safeDot, { backgroundColor: luogo?.safe_zone ? VERDE : ROSSO }]} />
          </View>
        </View>

        {/* 3 bottoni azione */}
        <View style={s.btnGrid}>
          <TouchableOpacity style={s.aBtn} onPress={() => setShowInfo(true)}>
            <Ionicons name="business" size={norm(26)} color={GOLD} />
            <Text style={s.aBtnTxt}>Info Luogo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.aBtn} onPress={() => setShowMappa(true)}>
            <Ionicons name="map" size={norm(26)} color={GOLD} />
            <Text style={s.aBtnTxt}>Mappa</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.aBtn, p.loc_attuale !== "Loc_0002" && { opacity: 0.4 }]}
            onPress={() => setShowNpc(true)}
            disabled={p.loc_attuale !== "Loc_0002"}
          >
            <Ionicons name="chatbubbles" size={norm(26)} color={GOLD} />
            <Text style={s.aBtnTxt}>NPC Mythalia</Text>
          </TouchableOpacity>
        </View>

      </View>

      {/* ── Sezione bassa: barra + pulsante ── */}
      <View style={s.bottom}>
        {tickAttivo && (
          <View style={s.progressoTrack}>
            <Animated.View style={[s.progressoFill, { width: barW }]} />
          </View>
        )}
        <TouchableOpacity
          style={[s.btnPasso, tickAttivo && s.btnPassoDis]}
          onPress={faiUnPasso}
          disabled={tickAttivo}
          activeOpacity={0.8}
        >
          <Ionicons name="footsteps" size={norm(18)} color="#000" style={{ marginRight: norm(8) }} />
          <Text style={s.btnPassoTxt}>Fai un Passo</Text>
        </TouchableOpacity>
      </View>

      {/* ══ MODAL EVENTO PASSO ══ */}
      <Modal visible={!!risultato} transparent animationType="fade" onRequestClose={chiudi}>
        <View style={s.overlay}>
          <View style={s.modal}>

            {risultato?.tipo === "niente" && (
              <>
                <Text style={s.mTitle}>🚶 Passo</Text>
                <Text style={s.mBody}>{risultato.testo}</Text>
                <TouchableOpacity style={s.mBtn} onPress={chiudi}><Text style={s.mBtnTxt}>OK</Text></TouchableOpacity>
              </>
            )}

            {risultato?.tipo === "monete" && (
              <>
                <Text style={s.mTitle}>🪙 Monete Trovate!</Text>
                <Text style={s.mBody}>Hai trovato {risultato.quantita} argento!</Text>
                <TouchableOpacity style={[s.mBtn, s.mBtnGold]} onPress={() => onMonete(risultato.quantita)}>
                  <Text style={s.mBtnGoldTxt}>Raccogli</Text>
                </TouchableOpacity>
              </>
            )}

            {risultato?.tipo === "loot" && (() => {
              const item = getItem(risultato.item_id);
              return (
                <>
                  <Text style={s.mTitle}>{item.emoji} Loot!</Text>
                  <Text style={s.mBody}>{item.nome}</Text>
                  <Text style={s.mSub}>{item.effetto}</Text>
                  <TouchableOpacity style={[s.mBtn, s.mBtnGold]} onPress={() => onLoot(risultato.item_id)}>
                    <Text style={s.mBtnGoldTxt}>Prendi</Text>
                  </TouchableOpacity>
                </>
              );
            })()}

            {risultato?.tipo === "npc" && (() => {
              const npc = NPC_MYTHALIA.find((n) => n.id === risultato.npc_id) ?? NPC_MYTHALIA[0];
              return (
                <>
                  <Text style={s.mTitle}>{npc.emoji} {npc.nome}</Text>
                  <Text style={s.mBody}>{npc.ruolo} — ti offre una missione</Text>
                  <TouchableOpacity style={[s.mBtn, s.mBtnGold]} onPress={() => onQuest(risultato.npc_id)}>
                    <Text style={s.mBtnGoldTxt}>Accetta</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={s.mBtn} onPress={chiudi}><Text style={s.mBtnTxt}>Ignora</Text></TouchableOpacity>
                </>
              );
            })()}

            {risultato?.tipo === "creatura" && (
              <>
                <Text style={s.mTitle}>⚔️ {risultato.nome}</Text>
                <Text style={s.mBody}>Una creatura ti blocca il cammino!</Text>
                <Text style={s.mSub}>LUK: {risultato.luk_creatura} · EXP: {risultato.exp}</Text>
                <TouchableOpacity style={[s.mBtn, s.mBtnGold]}
                  onPress={() => risultato.tipo === "creatura" && onCombatti(risultato)}>
                  <Text style={s.mBtnGoldTxt}>⚔️ Combatti</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.mBtn}
                  onPress={() => risultato.tipo === "creatura" && onFuggi(risultato)}>
                  <Text style={s.mBtnTxt}>🏃 Fuggi</Text>
                </TouchableOpacity>
              </>
            )}

            {risultato?.tipo === "mercante" && (() => {
              const items = risultato.items.map(getItem);
              return (
                <>
                  <Text style={s.mTitle}>🧑‍🤝‍🧑 Mercante</Text>
                  <Text style={s.mSub}>Prezzi scontati del 30%!</Text>
                  {items.map((item, i) => {
                    const prezzo = Math.floor(item.prezzo_oro * 0.7);
                    return (
                      <View key={`${item.id}-${i}`} style={s.mRow}>
                        <Text style={s.mRowEmoji}>{item.emoji}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={s.mRowNome}>{item.nome}</Text>
                          <Text style={s.mRowPrezzo}>🪙 {prezzo} Ag</Text>
                        </View>
                        <TouchableOpacity style={s.mRowBtn} onPress={() => onMercante(item.id, prezzo)}>
                          <Text style={s.mRowBtnTxt}>Compra</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                  <TouchableOpacity style={[s.mBtn, { marginTop: 8 }]} onPress={chiudi}>
                    <Text style={s.mBtnTxt}>Vai via</Text>
                  </TouchableOpacity>
                </>
              );
            })()}

          </View>
        </View>
      </Modal>

      {/* ══ MODAL INFO LUOGO ══ */}
      <Modal visible={showInfo} transparent animationType="slide" onRequestClose={() => setShowInfo(false)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.mTitle}>{luogo?.emoji} {luogo?.nome}</Text>
            <View style={s.infoGrid}>
              <InfoRow label="Tipo"     value={luogo?.tipo ?? "-"} />
              <InfoRow label="Livello"  value={`Lv. ${luogo?.livello}`} />
              <InfoRow label="Meteo"    value={luogo?.meteo ?? "-"} />
              <InfoRow label="Fazione"  value={luogo?.fazione ?? "-"} />
              <InfoRow label="Sicurezza" value={luogo?.safe_zone ? "✓ Zona Sicura" : "⚠ Zona Pericolosa"} />
            </View>
            <TouchableOpacity style={[s.mBtn, s.mBtnGold]} onPress={() => { setShowInfo(false); mangia(); }}>
              <Text style={s.mBtnGoldTxt}>🍞 Mangia (Sazietà)</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.mBtn} onPress={() => setShowInfo(false)}>
              <Text style={s.mBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══ MODAL MAPPA ══ */}
      <Modal visible={showMappa} transparent animationType="slide" onRequestClose={() => setShowMappa(false)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.mTitle}>🗺️ Mappa del Mondo</Text>
            <ScrollView style={{ maxHeight: 400 }}>
              {LUOGHI.filter((l) => l.safe_zone || parseInt(l.livello.split("-")[0]) <= p.livello + 5)
                .map((l) => (
                  <TouchableOpacity
                    key={l.id}
                    style={[s.mapRow, l.id === p.loc_attuale && s.mapRowCurrent]}
                    onPress={() => viaggia(l.id)}
                    disabled={l.id === p.loc_attuale}
                  >
                    <Text style={s.mapEmoji}>{l.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.mapNome}>{l.nome}</Text>
                      <Text style={s.mapMeta}>{l.tipo} · Lv.{l.livello}</Text>
                    </View>
                    {!l.safe_zone && <Text style={{ color: ROSSO, fontSize: norm(12) }}>⚠️</Text>}
                    {l.id === p.loc_attuale && <Text style={{ color: GOLD, fontSize: norm(10), fontWeight: "700" }}>◆</Text>}
                  </TouchableOpacity>
                ))}
            </ScrollView>
            <TouchableOpacity style={s.mBtn} onPress={() => setShowMappa(false)}>
              <Text style={s.mBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══ MODAL NPC LIST ══ */}
      <Modal visible={showNpc} transparent animationType="slide" onRequestClose={() => setShowNpc(false)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.mTitle}>💬 NPC a {luogo?.nome}</Text>
            {NPC_MYTHALIA.map((npc) => (
              <TouchableOpacity key={npc.id} style={s.mapRow}
                onPress={() => { setNpcSel(npc); setShowNpc(false); }}>
                <Text style={s.mapEmoji}>{npc.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.mapNome}>{npc.nome}</Text>
                  <Text style={s.mapMeta}>{npc.ruolo} · {npc.tipo} · {npc.orario}</Text>
                </View>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={s.mBtn} onPress={() => setShowNpc(false)}>
              <Text style={s.mBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══ MODAL NPC DETTAGLIO ══ */}
      <Modal visible={!!npcSel} transparent animationType="fade" onRequestClose={() => setNpcSel(null)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            {npcSel && (
              <>
                <Text style={s.mTitle}>{npcSel.emoji} {npcSel.nome}</Text>
                <Text style={s.mSub}>{npcSel.ruolo} — {npcSel.tipo}</Text>
                {npcSel.id === "npc_aria" && (
                  <TouchableOpacity style={[s.mBtn, s.mBtnGold]} onPress={guarisci}>
                    <Text style={s.mBtnGoldTxt}>💊 Cura HP al 100% — 50 Ag</Text>
                  </TouchableOpacity>
                )}
                {npcSel.id === "npc_barnaby" && (
                  <>
                    <TouchableOpacity style={[s.mBtn, s.mBtnGold]} onPress={riposa}>
                      <Text style={s.mBtnGoldTxt}>🛏️ Riposa — Vigore 100% — 10 Ag</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[s.mBtn, s.mBtnGold]} onPress={mangia}>
                      <Text style={s.mBtnGoldTxt}>🍞 Mangia — Sazietà piena</Text>
                    </TouchableOpacity>
                  </>
                )}
                {(npcSel.id === "npc_kael" || npcSel.id === "npc_elara") && (
                  <Text style={[s.mSub, { fontStyle: "italic", marginTop: 8, lineHeight: norm(20) }]}>
                    {npcSel.id === "npc_kael"
                      ? '"Mantieni la pace in questa città, avventuriero."'
                      : '"Il mondo arcano è vasto. Studia la magia prima di agire."'}
                  </Text>
                )}
              </>
            )}
            <TouchableOpacity style={s.mBtn} onPress={() => setNpcSel(null)}>
              <Text style={s.mBtnTxt}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={ir.row}>
      <Text style={ir.label}>{label}</Text>
      <Text style={ir.value}>{value}</Text>
    </View>
  );
}
const ir = StyleSheet.create({
  row:   { flexDirection: "row", justifyContent: "space-between", paddingVertical: norm(6), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  label: { color: "#666", fontSize: norm(12) },
  value: { color: "#F0F0F0", fontSize: norm(12), fontWeight: "600" },
});

const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: BG },
  flashBanner:  { backgroundColor: "#0A2A0A", padding: norm(8), alignItems: "center", borderBottomWidth: 1, borderBottomColor: VERDE + "40" },
  flashTxt:     { color: VERDE, fontSize: norm(12) },

  /* Layout principale */
  main:         { flex: 1, padding: norm(16), gap: norm(16) },

  /* Card luogo */
  luogoCard:    { backgroundColor: PANEL, borderRadius: norm(14), borderWidth: 1.5, padding: norm(16), gap: norm(10) },
  luogoTop:     {},
  luogoLeft:    { gap: norm(4) },
  luogoNomeRow: { flexDirection: "row", alignItems: "center", gap: norm(8), flexWrap: "wrap" },
  luogoNome:    { color: GOLD, fontSize: norm(18), fontWeight: "800" },
  tipoBadge:    { paddingHorizontal: norm(7), paddingVertical: norm(2), borderRadius: norm(5), borderWidth: 1 },
  tipoTxt:      { fontSize: norm(10), fontWeight: "700" },
  luogoLv:      { color: "#888", fontSize: norm(11), marginTop: norm(2) },
  elementiLabel:{ color: "#555", fontSize: norm(11), marginTop: norm(4) },
  elementiGem:  { fontSize: norm(28), marginTop: norm(2) },
  luogoBottom:  { flexDirection: "row", alignItems: "center", gap: norm(10), flexWrap: "wrap" },
  tagRow:       { flexDirection: "row", alignItems: "center", gap: norm(4) },
  tagTxt:       { color: "#666", fontSize: norm(11) },
  safeDot:      { width: norm(7), height: norm(7), borderRadius: norm(4), marginLeft: "auto" },

  /* 3 bottoni azione */
  btnGrid:      { flexDirection: "row", gap: norm(10) },
  aBtn:         { flex: 1, backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, borderColor: BORDER, paddingVertical: norm(18), alignItems: "center", gap: norm(8) },
  aBtnTxt:      { color: TEXT, fontSize: norm(11), fontWeight: "600", textAlign: "center" },

  /* Bottom */
  bottom:       { paddingHorizontal: norm(16), paddingBottom: norm(16), gap: norm(8) },
  progressoTrack:{ height: norm(5), backgroundColor: "#1A1A1A", borderRadius: 3, overflow: "hidden" },
  progressoFill: { height: "100%", backgroundColor: GOLD, borderRadius: 3 },
  btnPasso:     { flexDirection: "row", backgroundColor: GOLD, borderRadius: norm(14), paddingVertical: norm(17), justifyContent: "center", alignItems: "center" },
  btnPassoDis:  { opacity: 0.5 },
  btnPassoTxt:  { color: "#000", fontWeight: "900", fontSize: norm(15), letterSpacing: 0.5 },

  /* Modal */
  overlay:      { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "flex-end" },
  modal:        { backgroundColor: "#111", borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderColor: BORDER, padding: norm(20), gap: norm(8) },
  mTitle:       { color: GOLD, fontSize: norm(18), fontWeight: "700", textAlign: "center" },
  mBody:        { color: TEXT, fontSize: norm(14), textAlign: "center" },
  mSub:         { color: DIM, fontSize: norm(11), textAlign: "center" },
  mBtn:         { backgroundColor: "#1A1A1A", borderRadius: 8, padding: norm(13), alignItems: "center" },
  mBtnTxt:      { color: DIM, fontSize: norm(13), fontWeight: "600" },
  mBtnGold:     { backgroundColor: GOLD },
  mBtnGoldTxt:  { color: "#000", fontWeight: "800", fontSize: norm(14) },
  infoGrid:     { gap: 0 },
  mapRow:       { flexDirection: "row", alignItems: "center", gap: norm(10), paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  mapRowCurrent:{ opacity: 0.4 },
  mapEmoji:     { fontSize: norm(20) },
  mapNome:      { color: TEXT, fontSize: norm(13), fontWeight: "600" },
  mapMeta:      { color: DIM, fontSize: norm(10), marginTop: 2 },
  mRow:         { flexDirection: "row", alignItems: "center", gap: norm(8), paddingVertical: norm(8), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  mRowEmoji:    { fontSize: norm(22) },
  mRowNome:     { color: TEXT, fontSize: norm(12), fontWeight: "700" },
  mRowPrezzo:   { color: GOLD, fontSize: norm(11) },
  mRowBtn:      { backgroundColor: GOLD, paddingHorizontal: norm(10), paddingVertical: norm(6), borderRadius: 6 },
  mRowBtnTxt:   { color: "#000", fontWeight: "800", fontSize: norm(11) },
});
