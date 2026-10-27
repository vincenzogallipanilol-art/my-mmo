import React, { useState, useEffect, useCallback, memo } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, PixelRatio, Alert, ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { LAVORI, getLavoroById, type Lavoro } from "@/lib/data/lavori";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG      = "#050508";
const GOLD    = "#C9A84C";
const GOLD_LT = "#E8C97A";
const BORDER  = "rgba(201,168,76,0.18)";
const TEXT    = "#EDE8DC";
const DIM     = "#4A4540";
const DIM2    = "#6B6560";
const PANEL   = "#0A0A0E";
const GREEN   = "#2ECC71";
const BLUE    = "#3A8ED6";
const PURPLE  = "#9B59B6";

// ─────────────────────────────────────────────────────────────
// Helpers timer
// ─────────────────────────────────────────────────────────────
function minutiRimanenti(started_at: number, durata_minuti: number): number {
  const elapsed = (Date.now() - started_at) / 60000;
  return Math.max(0, durata_minuti - elapsed);
}

function formatTimer(minuti: number): string {
  if (minuti <= 0) return "00:00";
  const m = Math.floor(minuti);
  const s = Math.floor((minuti - m) * 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function percentuale(started_at: number, durata_minuti: number): number {
  const elapsed = (Date.now() - started_at) / 60000;
  return Math.min(1, elapsed / durata_minuti);
}

// ─────────────────────────────────────────────────────────────
// Card lavoro attivo in corso (passivo AFK)
// ─────────────────────────────────────────────────────────────
const CardLavoroInCorso = memo(function CardLavoroInCorso({
  lavoro, started_at, onRitira,
}: {
  lavoro: Lavoro;
  started_at: number;
  onRitira: () => void;
}) {
  const [rimasti, setRimasti] = useState(minutiRimanenti(started_at, lavoro.durata_minuti));

  useEffect(() => {
    const id = setInterval(() => {
      const r = minutiRimanenti(started_at, lavoro.durata_minuti);
      setRimasti(r);
      if (r <= 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [started_at, lavoro.durata_minuti]);

  const completato = rimasti <= 0;
  const pct        = percentuale(started_at, lavoro.durata_minuti);

  const pagaTxt = lavoro.paga_argento > 0
    ? `${lavoro.paga_argento} Ag`
    : lavoro.paga_oro > 0
      ? `${lavoro.paga_oro} Au`
      : lavoro.paga_item_id
        ? `${lavoro.paga_item_qty}x ${lavoro.paga_item_id}`
        : "—";

  return (
    <View style={[s.cardInCorso, completato && s.cardInCorsoDone]}>
      <View style={s.inCorsoRow}>
        <Text style={s.inCorsoEmoji}>{lavoro.emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={s.inCorsoNome}>{lavoro.nome}</Text>
          <Text style={s.inCorsoSub}>Compenso: {pagaTxt}</Text>
        </View>
        <View style={s.timerBox}>
          {completato ? (
            <Ionicons name="checkmark-circle" size={norm(22)} color={GREEN} />
          ) : (
            <>
              <Ionicons name="time-outline" size={norm(13)} color={GOLD} />
              <Text style={s.timerTxt}>{formatTimer(rimasti)}</Text>
            </>
          )}
        </View>
      </View>

      {/* barra progresso */}
      <View style={s.progressBar}>
        <View style={[s.progressFill, { width: `${Math.round(pct * 100)}%` as any }]} />
      </View>

      {completato && (
        <TouchableOpacity style={s.btnRitira} onPress={onRitira}>
          <Text style={s.btnRitiraTxt}>💰 RITIRA COMPENSO</Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

// ─────────────────────────────────────────────────────────────
// Card singolo lavoro nella lista
// ─────────────────────────────────────────────────────────────
const LavoroCard = memo(function LavoroCard({
  lavoro, locked, occupato, onAvvia,
}: {
  lavoro: Lavoro;
  locked: boolean;
  occupato: boolean;
  onAvvia: () => void;
}) {
  const pagaTxt = lavoro.paga_argento > 0
    ? `${lavoro.paga_argento} Ag`
    : lavoro.paga_oro > 0
      ? `${lavoro.paga_oro} Au`
      : lavoro.paga_item_id
        ? `${lavoro.paga_item_qty}x ${lavoro.paga_item_id}`
        : "—";

  const duraTxt = lavoro.durata_minuti < 60
    ? `${lavoro.durata_minuti} min`
    : `${Math.round(lavoro.durata_minuti / 60 * 10) / 10}h`;

  return (
    <View style={[s.card, (locked || occupato) && s.cardDim]}>
      <View style={s.cardRow}>
        <View style={[s.emojiBox, { backgroundColor: lavoro.tipo === "passivo" ? PURPLE + "22" : BLUE + "22" }]}>
          <Text style={s.cardEmoji}>{lavoro.emoji}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={s.cardTitleRow}>
            <Text style={[s.cardNome, (locked || occupato) && { color: DIM2 }]}>{lavoro.nome}</Text>
            <View style={[s.tipoBadge, { backgroundColor: lavoro.tipo === "passivo" ? PURPLE + "22" : BLUE + "22" }]}>
              <Text style={[s.tipoBadgeTxt, { color: lavoro.tipo === "passivo" ? PURPLE : BLUE }]}>
                {lavoro.tipo === "passivo" ? "AFK" : "ATTIVO"}
              </Text>
            </View>
          </View>
          <Text style={s.cardDesc}>{lavoro.descrizione}</Text>
        </View>
      </View>

      <View style={s.cardStats}>
        <View style={s.statChip}>
          <Ionicons name="time-outline" size={norm(10)} color={DIM2} />
          <Text style={s.statTxt}>{duraTxt}</Text>
        </View>
        <View style={s.statChip}>
          <Ionicons name="cash-outline" size={norm(10)} color={GOLD} />
          <Text style={[s.statTxt, { color: GOLD }]}>{pagaTxt}</Text>
        </View>
        {locked && (
          <View style={s.statChip}>
            <Ionicons name="lock-closed" size={norm(10)} color={DIM2} />
            <Text style={s.statTxt}>Lv {lavoro.livello_min}</Text>
          </View>
        )}
      </View>

      {!locked && (
        <TouchableOpacity
          style={[s.btnAvvia, occupato && s.btnAvviaDisabled]}
          onPress={onAvvia}
          disabled={occupato}
        >
          <Text style={[s.btnAvviaTxt, occupato && { color: DIM }]}>
            {occupato ? "GIÀ AL LAVORO" : "▶ AVVIA"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

// ─────────────────────────────────────────────────────────────
// Schermata
// ─────────────────────────────────────────────────────────────
type TabType = "attivi" | "passivi";

export default function Lavoro() {
  const { personaggio, aggiornaStat } = useAuth();
  const [tab, setTab] = useState<TabType>("attivi");

  const ritiraLavoro = useCallback(async () => {
    if (!personaggio?.lavoro_attivo) return;
    const lav = getLavoroById(personaggio.lavoro_attivo.lavoro_id);
    if (!lav) return;

    const nuovoInv = [...(personaggio.inventario ?? [])];
    let argDelta = 0;
    let oroDelta = 0;

    if (lav.paga_argento > 0) argDelta = lav.paga_argento;
    if (lav.paga_oro > 0)     oroDelta = lav.paga_oro;

    if (lav.paga_item_id && lav.paga_item_qty > 0) {
      const idx = nuovoInv.findIndex(i => i.id_item === lav.paga_item_id);
      if (idx >= 0) {
        nuovoInv[idx] = { ...nuovoInv[idx], quantita: nuovoInv[idx].quantita + lav.paga_item_qty };
      } else {
        nuovoInv.push({ id_item: lav.paga_item_id!, quantita: lav.paga_item_qty, assicurato: false });
      }
    }

    await aggiornaStat({
      lavoro_attivo: null,
      inventario: nuovoInv,
      argento: (personaggio.argento ?? 0) + argDelta,
      oro:     (personaggio.oro     ?? 0) + oroDelta,
    });

    const pagaTxt = lav.paga_argento > 0
      ? `${lav.paga_argento} Ag`
      : lav.paga_oro > 0
        ? `${lav.paga_oro} Au`
        : `${lav.paga_item_qty}x ${lav.paga_item_id}`;

    Alert.alert("💰 Compenso!", `Hai ricevuto: ${pagaTxt}`);
  }, [personaggio, aggiornaStat]);

  const avviaLavoro = useCallback(async (lav: Lavoro) => {
    if (!personaggio) return;

    if (personaggio.lavoro_attivo) {
      Alert.alert("Occupato", "Stai già lavorando. Ritira prima il compenso.");
      return;
    }
    if (personaggio.livello < lav.livello_min) return;

    // Lavori attivi si completano subito (durata breve → simulate come completati)
    if (lav.tipo === "attivo") {
      const nuovoInv = [...(personaggio.inventario ?? [])];
      let argDelta = lav.paga_argento;
      let oroDelta = lav.paga_oro;

      if (lav.paga_item_id && lav.paga_item_qty > 0) {
        const idx = nuovoInv.findIndex(i => i.id_item === lav.paga_item_id);
        if (idx >= 0) {
          nuovoInv[idx] = { ...nuovoInv[idx], quantita: nuovoInv[idx].quantita + lav.paga_item_qty };
        } else {
          nuovoInv.push({ id_item: lav.paga_item_id!, quantita: lav.paga_item_qty, assicurato: false });
        }
      }

      await aggiornaStat({
        inventario: nuovoInv,
        argento: (personaggio.argento ?? 0) + argDelta,
        oro:     (personaggio.oro     ?? 0) + oroDelta,
      });

      const pagaTxt = lav.paga_argento > 0 ? `${lav.paga_argento} Ag` : lav.paga_oro > 0 ? `${lav.paga_oro} Au` : `${lav.paga_item_qty}x ${lav.paga_item_id}`;
      Alert.alert(`${lav.emoji} Lavoro completato!`, `Hai guadagnato: ${pagaTxt}`);
      return;
    }

    // Lavori passivi → avvia timer AFK
    await aggiornaStat({
      lavoro_attivo: {
        lavoro_id: lav.id,
        started_at: Date.now(),
        durata_minuti: lav.durata_minuti,
      },
    });
  }, [personaggio, aggiornaStat]);

  if (!personaggio) return null;

  const pg        = personaggio;
  const lavoroAtt = pg.lavoro_attivo;
  const lavoroAttivoObj = lavoroAtt ? getLavoroById(lavoroAtt.lavoro_id) : null;
  const occupato  = !!lavoroAtt;

  const lista = LAVORI.filter(l => l.tipo === tab);

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerTitle}>💼 Lavori</Text>
        <Text style={s.headerSub}>Guadagna argento, oro e materiali</Text>
      </View>

      {/* Banner lavoro in corso */}
      {lavoroAtt && lavoroAttivoObj && (
        <View style={s.bannerWrap}>
          <CardLavoroInCorso
            lavoro={lavoroAttivoObj}
            started_at={lavoroAtt.started_at}
            onRitira={ritiraLavoro}
          />
        </View>
      )}

      {/* Tab */}
      <View style={s.tabRow}>
        {(["attivi", "passivi"] as TabType[]).map(t => (
          <TouchableOpacity
            key={t}
            style={[s.tabBtn, tab === t && s.tabBtnActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[s.tabTxt, tab === t && s.tabTxtActive]}>
              {t === "attivi" ? "⚡ ATTIVI" : "⏳ PASSIVI AFK"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={s.lista} showsVerticalScrollIndicator={false}>
        {lista.map(lav => (
          <LavoroCard
            key={lav.id}
            lavoro={lav}
            locked={pg.livello < lav.livello_min}
            occupato={occupato && lav.tipo === "passivo"}
            onAvvia={() => avviaLavoro(lav)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: BG },
  header:       { paddingHorizontal: norm(16), paddingTop: norm(14), paddingBottom: norm(10) },
  headerTitle:  { color: GOLD_LT, fontSize: norm(18), fontWeight: "900", letterSpacing: 1 },
  headerSub:    { color: DIM2,    fontSize: norm(11), marginTop: norm(2) },

  bannerWrap:   { paddingHorizontal: norm(12), paddingBottom: norm(6) },

  tabRow:       { flexDirection: "row", paddingHorizontal: norm(12), gap: norm(8), marginBottom: norm(10) },
  tabBtn:       { flex: 1, paddingVertical: norm(8), borderRadius: norm(10), borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", alignItems: "center" },
  tabBtnActive: { borderColor: GOLD, backgroundColor: GOLD + "18" },
  tabTxt:       { color: DIM2, fontSize: norm(11), fontWeight: "800" },
  tabTxtActive: { color: GOLD_LT },

  lista:        { paddingHorizontal: norm(12), paddingBottom: norm(40), gap: norm(10) },

  // Card in corso
  cardInCorso:      { backgroundColor: "#0A0F0A", borderRadius: norm(12), borderWidth: 1, borderColor: "rgba(46,204,113,0.25)", padding: norm(14), gap: norm(10) },
  cardInCorsoDone:  { borderColor: GREEN + "55" },
  inCorsoRow:       { flexDirection: "row", alignItems: "center", gap: norm(10) },
  inCorsoEmoji:     { fontSize: norm(26) },
  inCorsoNome:      { color: TEXT, fontSize: norm(14), fontWeight: "800" },
  inCorsoSub:       { color: DIM2, fontSize: norm(11), marginTop: norm(2) },
  timerBox:         { flexDirection: "row", alignItems: "center", gap: norm(4) },
  timerTxt:         { color: GOLD_LT, fontSize: norm(13), fontWeight: "900", letterSpacing: 0.5 },
  progressBar:      { height: norm(4), backgroundColor: "rgba(255,255,255,0.06)", borderRadius: norm(2), overflow: "hidden" },
  progressFill:     { height: "100%", backgroundColor: GREEN, borderRadius: norm(2) },
  btnRitira:        { backgroundColor: GREEN + "18", paddingVertical: norm(10), borderRadius: norm(10), borderWidth: 1, borderColor: GREEN + "55", alignItems: "center" },
  btnRitiraTxt:     { color: GREEN, fontSize: norm(12), fontWeight: "900", letterSpacing: 0.5 },

  // Card lista
  card:         { backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, borderColor: BORDER, padding: norm(14), gap: norm(10) },
  cardDim:      { opacity: 0.45 },
  cardRow:      { flexDirection: "row", gap: norm(10), alignItems: "flex-start" },
  emojiBox:     { width: norm(42), height: norm(42), borderRadius: norm(10), alignItems: "center", justifyContent: "center" },
  cardEmoji:    { fontSize: norm(22) },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: norm(6), flexWrap: "wrap" },
  cardNome:     { color: TEXT, fontSize: norm(14), fontWeight: "800" },
  tipoBadge:    { paddingHorizontal: norm(6), paddingVertical: norm(2), borderRadius: norm(6) },
  tipoBadgeTxt: { fontSize: norm(9), fontWeight: "900" },
  cardDesc:     { color: DIM2, fontSize: norm(11), marginTop: norm(2), lineHeight: norm(15) },
  cardStats:    { flexDirection: "row", gap: norm(8), flexWrap: "wrap" },
  statChip:     { flexDirection: "row", alignItems: "center", gap: norm(4), paddingHorizontal: norm(8), paddingVertical: norm(4), borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.04)" },
  statTxt:      { color: DIM2, fontSize: norm(10), fontWeight: "700" },
  btnAvvia:          { backgroundColor: GOLD + "18", paddingVertical: norm(10), borderRadius: norm(10), borderWidth: 1, borderColor: GOLD + "55", alignItems: "center" },
  btnAvviaDisabled:  { backgroundColor: "transparent", borderColor: "rgba(255,255,255,0.06)" },
  btnAvviaTxt:       { color: GOLD_LT, fontSize: norm(12), fontWeight: "900", letterSpacing: 0.5 },
});