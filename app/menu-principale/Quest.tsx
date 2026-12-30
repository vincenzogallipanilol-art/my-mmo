import React, { useState, useEffect, useCallback, useMemo, memo } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import {
  QUESTS, fetchQuestsFromSupabase, getQuestDisponibili,
  TIPO_BADGE, OBIETTIVO_ICONA,
} from "@/lib/data/Quest";
import type { Quest } from "@/lib/data/Quest";
import { adattaQuest } from "@/lib/data/accoglienza";
import { checkLevelUp } from "@/components/Condivisi/Formulario";
import {
  puoAccettareQuest,
  accettaQuestUpdate,
  isQuestCompletata,
  riscuotiPremioUpdate,
  getProgressoPercent,
  getProgressoTesto,
  aggiornaProgressoLuogo,
} from "@/lib/logic/questLogic";
import { norm } from "@/src/schermo";
import { Griglia, Intestazione } from "@/components/UI/Adattivi";


// ── Palette ──────────────────────────────────────────────────
const BG      = "#050508";
const GOLD    = "#C9A84C";
const GOLD_LT = "#E8C97A";
const BORDER  = "rgba(201,168,76,0.18)";
const BORDER2 = "rgba(201,168,76,0.08)";
const TEXT    = "#EDE8DC";
const DIM     = "#4A4540";
const DIM2    = "#6B6560";
const PANEL   = "#0A0A0E";
const GREEN   = "#2ECC71";
const CYAN    = "#4ECDC4";

type TabQ = "disponibili" | "attive" | "completate";

// ─────────────────────────────────────────────────────────────
// Barra progresso
// ─────────────────────────────────────────────────────────────
function ProgressBar({ percent, completata }: { percent: number; completata: boolean }) {
  const color = completata ? GREEN : GOLD;
  return (
    <View style={pb.track}>
      <View style={[pb.fill, { width: `${percent}%` as any, backgroundColor: color }]} />
    </View>
  );
}
const pb = StyleSheet.create({
  track: { height: norm(4), backgroundColor: "rgba(255,255,255,0.06)", borderRadius: norm(2), overflow: "hidden", marginTop: norm(4) },
  fill:  { height: "100%", borderRadius: norm(2) },
});

// ─────────────────────────────────────────────────────────────
// Card missione disponibile
// ─────────────────────────────────────────────────────────────
const QuestCardDisponibile = memo(function QuestCardDisponibile({
  quest, onAccetta,
}: { quest: Quest; onAccetta: () => void }) {
  const [loreAperta, setLoreAperta] = useState(false);
  const badgeColor = TIPO_BADGE[quest.tipo];

  return (
    <View style={s.card}>
      <View style={s.cardHeader}>
        <View style={[s.tipoBadge, { borderColor: badgeColor }]}>
          <Text style={[s.tipoTxt, { color: badgeColor }]}>{quest.tipo.toUpperCase()}</Text>
        </View>
        {quest.livello_min > 1 && (
          <View style={s.lvlBox}>
            <Ionicons name="shield-outline" size={norm(9)} color={DIM2} />
            <Text style={s.lvlTxt}>Lv {quest.livello_min}+</Text>
          </View>
        )}
      </View>

      <Text style={s.cardTitle}>{quest.titolo}</Text>
      <Text style={s.cardDesc}>{quest.descrizione}</Text>

      {/* Obiettivo */}
      <View style={s.obiettivoBox}>
        <Text style={s.obiettivoIco}>{OBIETTIVO_ICONA[quest.obiettivo_tipo]}</Text>
        <Text style={s.obiettivoTxt}>{quest.obiettivo_testo}</Text>
      </View>

      {/* Lore espandibile */}
      {quest.lore !== "" && (
        <TouchableOpacity style={s.loreBtn} onPress={() => setLoreAperta(v => !v)}>
          <Ionicons name={loreAperta ? "chevron-up" : "chevron-down"} size={norm(11)} color={DIM2} />
          <Text style={s.loreBtnTxt}>{loreAperta ? "Nascondi lore" : "Mostra lore"}</Text>
        </TouchableOpacity>
      )}
      {loreAperta && <Text style={s.loreTxt}>{quest.lore}</Text>}

      {/* Footer premi + pulsante */}
      <View style={s.footer}>
        <View style={s.premioGroup}>
          <View style={s.premioMini}>
            <Ionicons name="star" size={norm(10)} color={GOLD} />
            <Text style={s.premioVal}>{quest.premio_exp} XP</Text>
          </View>
          <View style={s.premioMini}>
            <Text style={s.premioVal}>{quest.premio_oro} Au</Text>
          </View>
          {quest.premio_diamanti > 0 && (
            <View style={s.premioMini}>
              <Text style={s.premioVal}>💎 {quest.premio_diamanti}</Text>
            </View>
          )}
          {quest.cooldown_ore > 0 && (
            <View style={s.cooldownBox}>
              <Ionicons name="time-outline" size={norm(9)} color={DIM2} />
              <Text style={s.cooldown}>{quest.cooldown_ore}h</Text>
            </View>
          )}
        </View>
        <TouchableOpacity style={s.btnAccetta} onPress={onAccetta}>
          <Text style={s.btnAccettaTxt}>ACCETTA</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

// ─────────────────────────────────────────────────────────────
// Card missione attiva (con progresso)
// ─────────────────────────────────────────────────────────────
const QuestCardAttiva = memo(function QuestCardAttiva({
  quest, percent, progressoTesto, completata, tracciata, onConsegna, onTraccia,
}: {
  quest: Quest;
  percent: number;
  progressoTesto: string;
  completata: boolean;
  tracciata: boolean;
  onConsegna: () => void;
  onTraccia: () => void;
}) {
  const badgeColor = TIPO_BADGE[quest.tipo];

  return (
    <View style={[s.card, completata && s.cardCompleta]}>
      <View style={s.cardHeader}>
        <View style={[s.tipoBadge, { borderColor: badgeColor }]}>
          <Text style={[s.tipoTxt, { color: badgeColor }]}>{quest.tipo.toUpperCase()}</Text>
        </View>
        {completata && (
          <View style={s.completaBadge}>
            <Ionicons name="checkmark-circle" size={norm(11)} color={GREEN} />
            <Text style={[s.accettataTxt, { color: GREEN }]}>PRONTA</Text>
          </View>
        )}
      </View>

      <Text style={s.cardTitle}>{quest.titolo}</Text>

      {/* Progresso obiettivo */}
      <View style={s.obiettivoBox}>
        <Text style={s.obiettivoIco}>{OBIETTIVO_ICONA[quest.obiettivo_tipo]}</Text>
        <Text style={[s.obiettivoTxt, completata && { color: GREEN }]}>{progressoTesto}</Text>
      </View>
      <ProgressBar percent={percent} completata={completata} />

      {/* Footer */}
      <View style={s.footer}>
        <View style={s.premioGroup}>
          <View style={s.premioMini}>
            <Ionicons name="star" size={norm(10)} color={GOLD} />
            <Text style={s.premioVal}>{quest.premio_exp} XP</Text>
          </View>
          <View style={s.premioMini}>
            <Text style={s.premioVal}>{quest.premio_oro} Au</Text>
          </View>
          {quest.premio_diamanti > 0 && (
            <View style={s.premioMini}>
              <Text style={s.premioVal}>💎 {quest.premio_diamanti}</Text>
            </View>
          )}
        </View>
        {/* Accende la freccia guida verso questa missione e torna nel mondo */}
        <TouchableOpacity style={[s.btnTraccia, tracciata && s.tracciata]} onPress={onTraccia} accessibilityRole="button" accessibilityLabel={`Traccia ${quest.titolo}`}>
          <Ionicons name="navigate" size={norm(11)} color={tracciata ? "#1A1206" : GOLD_LT} />
          <Text style={[s.btnTracciaTxt, tracciata && { color: "#1A1206" }]}>{tracciata ? "Tracciata" : "Traccia"}</Text>
        </TouchableOpacity>
        {completata ? (
          <TouchableOpacity style={s.btnConsegna} onPress={onConsegna}>
            <Text style={s.btnConsegnaTxt}>CONSEGNA</Text>
          </TouchableOpacity>
        ) : (
          <View style={s.percentBox}>
            <Text style={s.percentTxt}>{percent}%</Text>
          </View>
        )}
      </View>
    </View>
  );
});

// ─────────────────────────────────────────────────────────────
// Card missione completata (storico)
// ─────────────────────────────────────────────────────────────
const QuestCardCompletata = memo(function QuestCardCompletata({ quest }: { quest: Quest }) {
  const badgeColor = TIPO_BADGE[quest.tipo];
  return (
    <View style={[s.card, s.cardDim]}>
      <View style={s.cardHeader}>
        <View style={[s.tipoBadge, { borderColor: badgeColor + "66" }]}>
          <Text style={[s.tipoTxt, { color: badgeColor + "66" }]}>{quest.tipo.toUpperCase()}</Text>
        </View>
        <Ionicons name="checkmark-done-circle" size={norm(14)} color={DIM} />
      </View>
      <Text style={[s.cardTitle, { color: DIM2 }]}>{quest.titolo}</Text>
      <Text style={[s.cardDesc, { color: DIM }]}>{quest.descrizione}</Text>
    </View>
  );
});

// ─────────────────────────────────────────────────────────────
// SCHERMATA PRINCIPALE
// ─────────────────────────────────────────────────────────────
export default function Quest() {
  const { personaggio, aggiornaStat } = useAuth();
  const [tabQ, setTabQ] = useState<TabQ>("disponibili");
  const [questBase, setQuestBase] = useState<Quest[]>([]);
  // La prima missione cambia persona e città in base alla razza
  const quests = useMemo(() => adattaQuest(questBase, personaggio?.id_razza ?? ""), [questBase, personaggio?.id_razza]);
  const [caricando, setCaricando] = useState(true);

  // Fetch quests da Supabase al mount
  useEffect(() => {
    fetchQuestsFromSupabase().then(q => {
      setQuestBase(q);
      setCaricando(false);
    });
  }, []);

  // ── Location tracker: aggiorna progresso "raggiungi" al cambio posizione ──
  useEffect(() => {
    if (!personaggio || quests.length === 0) return;
    const loc = personaggio.loc_attuale;
    if (!loc) return;

    const update = aggiornaProgressoLuogo(personaggio, loc, quests);
    if (update) aggiornaStat(update);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personaggio?.loc_attuale, quests.length]);

  if (!personaggio) return null;

  const pg = personaggio;
  const npc_parlati    = pg.npc_parlati     ?? [];
  const quest_attive   = pg.quest_attive    ?? [];
  const quest_completate = pg.quest_completate ?? [];

  // ── Liste per tab ──────────────────────────────────────────
  const listaDisponibili = getQuestDisponibili(
    quests, npc_parlati, pg.id_razza, pg.livello,
    quest_attive, quest_completate
  );

  const listaAttive = quests.filter(q => quest_attive.includes(q.id));

  const listaCompletate = quests.filter(q => quest_completate.includes(q.id));

  // ── Azioni ────────────────────────────────────────────────
  async function handleAccetta(quest: Quest) {
    const check = puoAccettareQuest(pg, quest);
    if (!check.ok) {
      Alert.alert("Non disponibile", check.motivo);
      return;
    }
    Alert.alert(
      "⚔️ Accetta missione",
      `"${quest.titolo}"\n\n${quest.descrizione}`,
      [
        { text: "Annulla", style: "cancel" },
        {
          text: "ACCETTA",
          onPress: async () => {
            await aggiornaStat(accettaQuestUpdate(pg, quest.id));
            setTabQ("attive");
          },
        },
      ]
    );
  }

  async function handleConsegna(quest: Quest) {
    Alert.alert(
      "🏆 Consegna missione",
      `"${quest.titolo}" completata!\n\n+${quest.premio_exp} XP  |  +${quest.premio_oro} Au${quest.premio_diamanti > 0 ? `  |  💎 +${quest.premio_diamanti}` : ""}`,
      [
        { text: "Annulla", style: "cancel" },
        {
          text: "RISCUOTI",
          onPress: async () => {
            const premio = riscuotiPremioUpdate(pg, quest);
            await aggiornaStat({ ...premio, ...checkLevelUp({ ...pg, ...premio }) });
          },
        },
      ]
    );
  }

  // ── Tab labels ────────────────────────────────────────────
  const tabLabels: { key: TabQ; label: string; count: number }[] = [
    { key: "disponibili", label: "DISPONIBILI", count: listaDisponibili.length },
    { key: "attive",      label: "ATTIVE",      count: listaAttive.length },
    { key: "completate",  label: "COMPLETATE",  count: listaCompletate.length },
  ];

  return (
    <View style={s.container}>

      {/* Header */}
      <Intestazione style={s.header}>
        <Text style={s.headerTitle}>📜 Missioni</Text>
        <Text style={s.headerSub}>
          {listaAttive.length} attive · {listaCompletate.length} completate
        </Text>
        {/* Porta ad arene, lavoro, farming, forgia, finanza e gilde */}
        <TouchableOpacity style={s.attivitaBtn} onPress={() => router.push("/menu-principale/World")} accessibilityRole="button" accessibilityLabel="Attività del mondo">
          <Text style={s.attivitaTxt}>🌍 Attività</Text>
          <Ionicons name="chevron-forward" size={norm(14)} color={GOLD_LT} />
        </TouchableOpacity>
      </Intestazione>

      {/* Tab */}
      <View style={s.tabRow}>
        {tabLabels.map(({ key, label, count }) => (
          <TouchableOpacity
            key={key}
            style={[s.tabBtn, tabQ === key && s.tabBtnActive]}
            onPress={() => setTabQ(key)}
          >
            <Text style={[s.tabLabel, tabQ === key && s.tabLabelActive]}>
              {label}
            </Text>
            {count > 0 && (
              <View style={[s.tabBadge, tabQ === key && s.tabBadgeActive]}>
                <Text style={[s.tabBadgeTxt, tabQ === key && s.tabBadgeTxtActive]}>
                  {count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Contenuto */}
      {caricando ? (
        <View style={s.loadingBox}>
          <ActivityIndicator size="small" color={GOLD} />
          <Text style={s.loadingTxt}>Caricamento missioni...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.lista} showsVerticalScrollIndicator={false}>

          {/* TAB: DISPONIBILI */}
          {tabQ === "disponibili" && (
            listaDisponibili.length === 0 ? (
              <View style={s.emptyBox}>
                <Ionicons name="lock-closed-outline" size={norm(48)} color={DIM} />
                <Text style={s.emptyTxt}>Nessuna missione disponibile</Text>
                <Text style={s.emptySub}>Parla con gli NPC per sbloccare nuove missioni</Text>
              </View>
            ) : (
              <Griglia>
              {listaDisponibili.map(q => (
                <QuestCardDisponibile key={q.id} quest={q} onAccetta={() => handleAccetta(q)} />
              ))}
              </Griglia>
            )
          )}

          {/* TAB: ATTIVE */}
          {tabQ === "attive" && (
            listaAttive.length === 0 ? (
              <View style={s.emptyBox}>
                <Ionicons name="clipboard-outline" size={norm(48)} color={DIM} />
                <Text style={s.emptyTxt}>Nessuna missione attiva</Text>
                <Text style={s.emptySub}>Accetta una missione dalla scheda Disponibili</Text>
              </View>
            ) : (
              <Griglia>
              {listaAttive.map(q => {
                const percent = getProgressoPercent(pg, q);
                const testo   = getProgressoTesto(pg, q);
                const completata = isQuestCompletata(pg, q);
                return (
                  <QuestCardAttiva
                    key={q.id}
                    quest={q}
                    percent={percent}
                    progressoTesto={testo}
                    completata={completata}
                    tracciata={!pg.traccia?.luogo && (pg.traccia?.quest && quest_attive.includes(pg.traccia.quest) ? pg.traccia.quest === q.id : listaAttive[0] === q)}
                    onConsegna={() => handleConsegna(q)}
                    onTraccia={() => { aggiornaStat({ traccia: { quest: q.id } }).catch((e) => console.error("Traccia non salvata:", e)); router.replace("/menu-principale/Home"); }}
                  />
                );
              })}
              </Griglia>
            )
          )}

          {/* TAB: COMPLETATE */}
          {tabQ === "completate" && (
            listaCompletate.length === 0 ? (
              <View style={s.emptyBox}>
                <Ionicons name="checkmark-done-circle-outline" size={norm(48)} color={DIM} />
                <Text style={s.emptyTxt}>Nessuna missione completata</Text>
              </View>
            ) : (
              <Griglia>
              {listaCompletate.map(q => (
                <QuestCardCompletata key={q.id} quest={q} />
              ))}
              </Griglia>
            )
          )}

        </ScrollView>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────
// STILI
// ─────────────────────────────────────────────────────────────
const s = StyleSheet.create({

  container: { flex: 1, backgroundColor: BG },

  header:      { paddingHorizontal: norm(16), paddingTop: norm(14), paddingBottom: norm(10) },
  headerTitle: { color: GOLD_LT, fontSize: norm(18), fontWeight: "900", letterSpacing: 1 },
  headerSub:   { color: DIM2, fontSize: norm(11), marginTop: norm(2) },

  // Pulsante attività
  attivitaBtn: { position: "absolute", right: norm(16), top: 0, bottom: 0, marginVertical: "auto", height: norm(34), flexDirection: "row", alignItems: "center", gap: norm(4), paddingHorizontal: norm(12), borderRadius: norm(8), borderWidth: 1, borderColor: GOLD + "55", backgroundColor: GOLD + "18" },
  attivitaTxt: { color: GOLD_LT, fontSize: norm(12), fontWeight: "800" },

  // Tab
  tabRow:          { flexDirection: "row", paddingHorizontal: norm(16), gap: norm(6), marginBottom: norm(10) },
  tabBtn:          { flex: 1, flexDirection: "row", paddingVertical: norm(8), borderRadius: norm(8), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", gap: norm(4), backgroundColor: "rgba(255,255,255,0.02)" },
  tabBtnActive:    { borderColor: BORDER, backgroundColor: GOLD + "12" },
  tabLabel:        { color: DIM2, fontSize: norm(9), fontWeight: "800", letterSpacing: 0.8 },
  tabLabelActive:  { color: GOLD_LT },
  tabBadge:        { backgroundColor: "rgba(255,255,255,0.06)", borderRadius: norm(8), paddingHorizontal: norm(5), paddingVertical: norm(1) },
  tabBadgeActive:  { backgroundColor: GOLD + "22" },
  tabBadgeTxt:     { color: DIM2, fontSize: norm(8), fontWeight: "800" },
  tabBadgeTxtActive: { color: GOLD_LT },

  // Lista
  lista: { paddingHorizontal: norm(12), paddingBottom: norm(40), gap: norm(10) },

  // Card base
  card:         { backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, borderColor: BORDER, padding: norm(14), gap: norm(8) },
  cardHeader:   { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardCompleta: { borderColor: "#2ECC71" + "44" },
  cardDim:      { opacity: 0.5 },

  // Badge tipo
  tipoBadge: { paddingHorizontal: norm(8), paddingVertical: norm(3), borderRadius: norm(6), borderWidth: 1 },
  tipoTxt:   { fontSize: norm(9), fontWeight: "800", letterSpacing: 0.5 },

  // Badge livello
  lvlBox: { flexDirection: "row", alignItems: "center", gap: norm(3) },
  lvlTxt: { color: DIM2, fontSize: norm(9) },

  // Testi card
  cardTitle: { color: TEXT, fontSize: norm(14), fontWeight: "800" },
  cardDesc:  { color: DIM2, fontSize: norm(12), lineHeight: norm(18) },

  // Obiettivo
  obiettivoBox: { flexDirection: "row", alignItems: "center", gap: norm(6), backgroundColor: "rgba(0,0,0,0.4)", padding: norm(8), borderRadius: norm(6), borderWidth: 1, borderColor: BORDER2 },
  obiettivoIco: { fontSize: norm(12) },
  obiettivoTxt: { color: GOLD, fontSize: norm(11), flex: 1 },

  // Lore
  loreBtn:    { flexDirection: "row", alignItems: "center", gap: norm(4) },
  loreBtnTxt: { color: DIM2, fontSize: norm(10) },
  loreTxt:    { color: DIM2, fontSize: norm(11), lineHeight: norm(17), fontStyle: "italic", backgroundColor: "rgba(0,0,0,0.3)", padding: norm(10), borderRadius: norm(6), borderLeftWidth: 2, borderLeftColor: GOLD + "44" },

  // Footer
  footer:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: norm(4) },
  premioGroup: { flexDirection: "row", flexWrap: "wrap", gap: norm(8) },
  premioMini:  { flexDirection: "row", alignItems: "center", gap: norm(4) },
  premioVal:   { color: GOLD_LT, fontSize: norm(11), fontWeight: "700" },

  // Cooldown
  cooldownBox: { flexDirection: "row", alignItems: "center", gap: norm(3) },
  cooldown:    { color: DIM2, fontSize: norm(9) },

  // Pulsanti
  btnAccetta:         { backgroundColor: GOLD + "18", paddingHorizontal: norm(16), paddingVertical: norm(8), borderRadius: norm(8), borderWidth: 1, borderColor: GOLD + "55" },
  btnAccettaTxt:      { color: GOLD_LT, fontSize: norm(11), fontWeight: "900", letterSpacing: 0.5 },
  btnTraccia:         { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 38, marginRight: 8, paddingHorizontal: norm(11), borderRadius: norm(8), borderWidth: 1, borderColor: GOLD_LT + "88" },
  tracciata:          { backgroundColor: GOLD_LT },
  btnTracciaTxt:      { color: GOLD_LT, fontSize: norm(11), fontWeight: "800" },
  btnConsegna:        { backgroundColor: "#2ECC71" + "20", paddingHorizontal: norm(14), paddingVertical: norm(8), borderRadius: norm(8), borderWidth: 1, borderColor: "#2ECC71" + "66" },
  btnConsegnaTxt:     { color: GREEN, fontSize: norm(11), fontWeight: "900", letterSpacing: 0.5 },

  // % percentuale attiva
  percentBox: { backgroundColor: "rgba(255,255,255,0.04)", paddingHorizontal: norm(10), paddingVertical: norm(6), borderRadius: norm(6) },
  percentTxt: { color: DIM2, fontSize: norm(11), fontWeight: "700" },

  // Badge completata (nella card attiva)
  completaBadge: { flexDirection: "row", alignItems: "center", gap: norm(4) },
  accettataTxt:  { fontSize: norm(9), fontWeight: "800", letterSpacing: 0.5 },

  // Loading
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center", gap: norm(10) },
  loadingTxt: { color: DIM2, fontSize: norm(12) },

  // Empty state
  emptyBox: { alignItems: "center", justifyContent: "center", paddingVertical: norm(60), gap: norm(8) },
  emptyTxt: { color: DIM2, fontSize: norm(13), fontWeight: "700" },
  emptySub: { color: DIM, fontSize: norm(11), textAlign: "center", paddingHorizontal: norm(30) },
});