import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, Alert, Dimensions, PixelRatio,
} from "react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useSistemaGioco } from "@/hooks/useSistemaGioco";
import { LUOGHI, getLuogoById, NPC_MYTHALIA } from "@/lib/data/luoghi";
import { ITEMS } from "@/lib/data/items";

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

export default function Home() {
  const { personaggio, aggiornaStat, signOut } = useAuth();
  useSistemaGioco();

  const [showMappa, setShowMappa] = useState(false);
  const [showNpc, setShowNpc] = useState(false);
  const [npcSelezionato, setNpcSelezionato] = useState<typeof NPC_MYTHALIA[0] | null>(null);
  const [viaggioMsg, setViaggioMsg] = useState<string | null>(null);

  const luogo = getLuogoById(personaggio?.loc_attuale ?? "Loc_0002");
  const meteoEmoji = METEO_EMOJI[luogo?.meteo ?? ""] ?? "🌤️";
  const morto = (personaggio?.hp ?? 1) <= 0;
  const fame = personaggio?.contatore_fame ?? 259200;
  const haSato = fame > 43200;

  async function viaggiaVers(idLuogo: string) {
    const dest = getLuogoById(idLuogo);
    if (!dest) return;
    setShowMappa(false);
    await aggiornaStat({ loc_attuale: idLuogo });
    setViaggioMsg(`Sei arrivato a ${dest.nome}! 🗺️`);
    setTimeout(() => setViaggioMsg(null), 3000);
  }

  async function guarisciHP() {
    if (!personaggio) return;
    if (personaggio.oro < 50) { Alert.alert("Oro insufficiente", "Ti servono 50 oro."); return; }
    await aggiornaStat({ hp: personaggio.hp_max, oro: personaggio.oro - 50 });
    Alert.alert("Guarita!", "HP ripristinati al 100%. -50 oro.");
  }

  async function riposati() {
    if (!personaggio) return;
    if (personaggio.oro < 10) { Alert.alert("Oro insufficiente", "Ti servono 10 oro."); return; }
    await aggiornaStat({ vigore: personaggio.vigore_max, oro: personaggio.oro - 10 });
    Alert.alert("Riposato!", "Vigore ripristinato al 100%. -10 oro.");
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
                {luogo?.safe_zone ? "✓ Sicura" : "⚠ Pericolosa"}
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
          <TouchableOpacity style={s.azioneBtn} onPress={() => setShowNpc(true)} disabled={personaggio?.loc_attuale !== "Loc_0002"}>
            <Text style={s.azioneBtnIcon}>💬</Text>
            <Text style={s.azioneBtnTxt}>NPC</Text>
            {personaggio?.loc_attuale !== "Loc_0002" && <Text style={s.presto}>Solo a Mythalia</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={s.azioneBtn} onPress={mangiaItem}>
            <Text style={s.azioneBtnIcon}>🍞</Text>
            <Text style={s.azioneBtnTxt}>Mangia</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.azioneBtn, s.azioneDis]} disabled>
            <Text style={s.azioneBtnIcon}>⚔️</Text>
            <Text style={s.azioneBtnTxt}>Combatti</Text>
            <Text style={s.presto}>Presto</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={s.btnEsci} onPress={signOut}>
          <Text style={s.btnEsciTxt}>Esci dal Gioco</Text>
        </TouchableOpacity>
      </ScrollView>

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
                <Text style={s.npcDetailTitle}>{npcSelezionato.emoji} {npcSelezionato.nome}</Text>
                <Text style={s.npcDetailSub}>{npcSelezionato.ruolo} — {npcSelezionato.tipo}</Text>
                {npcSelezionato.id === "npc_aria" && (
                  <TouchableOpacity style={s.npcAction} onPress={guarisciHP}>
                    <Text style={s.npcActionTxt}>💊 Cura HP al 100% — 50 oro</Text>
                  </TouchableOpacity>
                )}
                {npcSelezionato.id === "npc_barnaby" && (
                  <>
                    <TouchableOpacity style={s.npcAction} onPress={riposati}>
                      <Text style={s.npcActionTxt}>🛏️ Riposa — Vigore al 100% — 10 oro</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.npcAction} onPress={mangiaItem}>
                      <Text style={s.npcActionTxt}>🍞 Mangia un pasto — Sazietà +72h</Text>
                    </TouchableOpacity>
                  </>
                )}
                {(npcSelezionato.id === "npc_aldric" || npcSelezionato.id === "npc_marcus") && (
                  <>
                    <Text style={s.npcShopTitle}>Articoli in vendita:</Text>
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
                {npcSelezionato.id === "npc_kael" && (
                  <Text style={s.npcDialogo}>
                    "Benvenuto, avventuriero. Mantieni la pace in questa città."
                  </Text>
                )}
                {npcSelezionato.id === "npc_elara" && (
                  <Text style={s.npcDialogo}>
                    "Il mondo arcano è vasto. Studia bene la magia prima di agire."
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
  container:    { flex: 1, backgroundColor: BG },
  content:      { padding: norm(16), paddingBottom: norm(100) },
  morteBanner:  { backgroundColor: "#1A0000", borderRadius: 8, borderWidth: 1, borderColor: ROSSO + "60", padding: norm(14), alignItems: "center", marginBottom: norm(12), gap: 4 },
  morteTxt:     { color: ROSSO, fontWeight: "bold", fontSize: norm(12), textAlign: "center" },
  morteSubTxt:  { color: "#666", fontSize: norm(11), textAlign: "center" },
  fameBanner:   { backgroundColor: "#1A1000", borderRadius: 8, borderWidth: 1, borderColor: "#F39C12" + "60", padding: norm(10), marginBottom: norm(12) },
  fameTxt:      { color: "#F39C12", fontSize: norm(11), textAlign: "center" },
  viaggioMsg:   { backgroundColor: "#0A2A0A", borderRadius: 8, borderWidth: 1, borderColor: VERDE + "60", padding: norm(10), marginBottom: norm(12) },
  viaggioTxt:   { color: VERDE, fontSize: norm(12), textAlign: "center" },
  luogoCard:    { backgroundColor: PANEL, borderRadius: 12, borderWidth: 1, borderColor: BORDER, padding: norm(16), marginBottom: norm(16) },
  luogoHeader:  { flexDirection: "row", alignItems: "center", gap: norm(10), marginBottom: norm(10) },
  luogoEmoji:   { fontSize: norm(28) },
  luogoNome:    { color: GOLD, fontSize: norm(18), fontWeight: "700" },
  luogoTipo:    { color: DIM, fontSize: norm(11), marginTop: 2 },
  safeBadge:    { paddingHorizontal: norm(8), paddingVertical: norm(4), borderRadius: 6 },
  safeTxt:      { fontSize: norm(10), fontWeight: "700" },
  luogoMeta:    { flexDirection: "row", gap: norm(12) },
  meteoTxt:     { color: "#aaa", fontSize: norm(11) },
  fazione:      { color: DIM, fontSize: norm(11) },
  azioniGrid:   { flexDirection: "row", flexWrap: "wrap", gap: norm(8), marginBottom: norm(16) },
  azioneBtn:    { flex: 1, minWidth: "40%", backgroundColor: PANEL, borderRadius: 10, borderWidth: 1, borderColor: BORDER, padding: norm(14), alignItems: "center", gap: 6 },
  azioneDis:    { opacity: 0.4 },
  azioneBtnIcon:{ fontSize: norm(24) },
  azioneBtnTxt: { color: TEXT, fontSize: norm(12), fontWeight: "600" },
  presto:       { color: DIM, fontSize: norm(9) },
  btnEsci:      { alignItems: "center", paddingVertical: norm(16) },
  btnEsciTxt:   { color: "#444", fontSize: norm(12), letterSpacing: 1 },
  overlay:      { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "flex-end" },
  modal:        { backgroundColor: "#111", borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderColor: BORDER, padding: norm(20), maxHeight: "80%" },
  modalTitle:   { color: GOLD, fontSize: norm(16), fontWeight: "700", marginBottom: norm(14), textAlign: "center" },
  luogoRow:     { flexDirection: "row", alignItems: "center", gap: norm(10), paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  luogoRowCurrent: { opacity: 0.4 },
  luogoRowEmoji:{ fontSize: norm(20) },
  luogoRowNome: { color: TEXT, fontSize: norm(13), fontWeight: "600" },
  luogoRowMeta: { color: DIM, fontSize: norm(10), marginTop: 2 },
  pericoloTxt:  { fontSize: norm(14) },
  corrente:     { color: GOLD, fontSize: norm(10), fontWeight: "700" },
  npcRow:       { flexDirection: "row", alignItems: "center", gap: norm(10), paddingVertical: norm(10), borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  npcEmoji:     { fontSize: norm(22) },
  npcNome:      { color: TEXT, fontSize: norm(13), fontWeight: "600" },
  npcMeta:      { color: DIM, fontSize: norm(10), marginTop: 2 },
  npcDetailTitle: { color: GOLD, fontSize: norm(18), fontWeight: "700", textAlign: "center", marginBottom: 4 },
  npcDetailSub: { color: DIM, fontSize: norm(12), textAlign: "center", marginBottom: norm(14) },
  npcAction:    { backgroundColor: GOLD + "20", borderRadius: 8, borderWidth: 1, borderColor: GOLD + "50", padding: norm(12), marginBottom: norm(8) },
  npcActionTxt: { color: GOLD, fontSize: norm(13), fontWeight: "600", textAlign: "center" },
  npcShopTitle: { color: DIM, fontSize: norm(11), letterSpacing: 2, marginBottom: 8, marginTop: 4 },
  shopRow:      { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#1A1A1A" },
  shopEmoji:    { fontSize: 18 },
  shopNome:     { color: TEXT, fontSize: norm(12), fontWeight: "600" },
  shopEff:      { color: DIM, fontSize: norm(10) },
  shopPrezzo:   { color: GOLD, fontSize: norm(12), fontWeight: "700" },
  npcDialogo:   { color: "#aaa", fontSize: norm(13), fontStyle: "italic", textAlign: "center", padding: norm(12), lineHeight: norm(20) },
  closeBtn:     { backgroundColor: "#1A1A1A", borderRadius: 8, padding: norm(12), alignItems: "center", marginTop: norm(10) },
  closeBtnTxt:  { color: DIM, fontSize: norm(13), fontWeight: "600" },
});
