import React, { useState, useEffect, useCallback, memo } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, PixelRatio, Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import {
  MATERIALI_FARMING, calcolaRaccolto, minutiRimanentiFarming, farmingCompletato,
  type MaterialeFarming,
} from "@/lib/data/farming";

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

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
function formatTimer(minuti: number): string {
  if (minuti <= 0) return "00:00";
  const m = Math.floor(minuti);
  const s = Math.floor((minuti - m) * 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// ─────────────────────────────────────────────────────────────
// Banner sessione attiva
// ─────────────────────────────────────────────────────────────
const BannerFarming = memo(function BannerFarming({
  materiale, started_at, onRaccogli,
}: {
  materiale: MaterialeFarming;
  started_at: number;
  onRaccogli: () => void;
}) {
  const [rimasti, setRimasti] = useState(
    minutiRimanentiFarming(started_at, materiale.durata_minuti)
  );

  useEffect(() => {
    const id = setInterval(() => {
      const r = minutiRimanentiFarming(started_at, materiale.durata_minuti);
      setRimasti(r);
      if (r <= 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [started_at, materiale.durata_minuti]);

  const completo = rimasti <= 0;
  const pct      = Math.min(1, 1 - rimasti / materiale.durata_minuti);
  const qtyTxt   = materiale.qty_min === materiale.qty_max
    ? `${materiale.qty_min}`
    : `${materiale.qty_min}–${materiale.qty_max}`;

  return (
    <View style={[s.banner, completo && s.bannerDone]}>
      <View style={s.bannerRow}>
        <Text style={s.bannerEmoji}>{materiale.emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={s.bannerNome}>{materiale.nome}</Text>
          <Text style={s.bannerSub}>
            {completo ? "✅ Raccolta pronta!" : `Resa attesa: ${qtyTxt} unità`}
          </Text>
        </View>
        <View style={s.timerBox}>
          {completo
            ? <Ionicons name="checkmark-circle" size={norm(24)} color={GREEN} />
            : <>
                <Ionicons name="time-outline" size={norm(13)} color={GOLD} />
                <Text style={s.timerTxt}>{formatTimer(rimasti)}</Text>
              </>
          }
        </View>
      </View>

      <View style={s.progressBar}>
        <View style={[s.progressFill, { width: `${Math.round(pct * 100)}%` as any }]} />
      </View>

      {completo && (
        <TouchableOpacity style={s.btnRaccogli} onPress={onRaccogli}>
          <Text style={s.btnRaccogliTxt}>🌿 RACCOGLI</Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

// ─────────────────────────────────────────────────────────────
// Card materiale
// ─────────────────────────────────────────────────────────────
const MaterialeCard = memo(function MaterialeCard({
  mat, locked, attivo, onAvvia,
}: {
  mat: MaterialeFarming;
  locked: boolean;
  attivo: boolean;
  onAvvia: () => void;
}) {
  const duraTxt = mat.durata_minuti < 60
    ? `${mat.durata_minuti} min`
    : `${Math.round(mat.durata_minuti / 60 * 10) / 10}h`;
  const qtyTxt = mat.qty_min === mat.qty_max
    ? `${mat.qty_min}`
    : `${mat.qty_min}–${mat.qty_max}`;

  return (
    <View style={[s.card, (locked || attivo) && s.cardDim]}>
      <View style={s.cardRow}>
        <View style={s.emojiBox}>
          <Text style={s.cardEmoji}>{mat.emoji}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.cardNome, locked && { color: DIM2 }]}>{mat.nome}</Text>
          <Text style={s.cardDesc}>{mat.descrizione}</Text>
        </View>
        {locked && (
          <View style={s.lockBadge}>
            <Ionicons name="lock-closed" size={norm(10)} color={DIM2} />
            <Text style={s.lockTxt}>Lv {mat.livello_min}</Text>
          </View>
        )}
      </View>

      <View style={s.statsRow}>
        <View style={s.statChip}>
          <Ionicons name="time-outline" size={norm(10)} color={DIM2} />
          <Text style={s.statTxt}>{duraTxt}</Text>
        </View>
        <View style={s.statChip}>
          <Text style={s.statTxt}>📦 {qtyTxt} unità</Text>
        </View>
        <View style={s.statChip}>
          <Ionicons name="location-outline" size={norm(10)} color={DIM2} />
          <Text style={s.statTxt}>{mat.tipo_luogo}</Text>
        </View>
      </View>

      {!locked && (
        <TouchableOpacity
          style={[s.btnAvvia, attivo && s.btnAvviaDisabled]}
          onPress={onAvvia}
          disabled={attivo}
        >
          <Text style={[s.btnAvviaTxt, attivo && { color: DIM }]}>
            {attivo ? "SESSIONE IN CORSO" : "⛏️ AVVIA RACCOLTA"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

// ─────────────────────────────────────────────────────────────
// Schermata
// ─────────────────────────────────────────────────────────────
export default function Farming() {
  const { personaggio, aggiornaStat } = useAuth();

  const raccogli = useCallback(async () => {
    if (!personaggio?.farming_attivo) return;
    const mat = MATERIALI_FARMING.find(m => m.id === personaggio.farming_attivo!.materiale_id);
    if (!mat) return;

    const qty     = calcolaRaccolto(mat);
    const nuovoInv = [...(personaggio.inventario ?? [])];
    const idx = nuovoInv.findIndex(i => i.id_item === mat.item_id);
    if (idx >= 0) {
      nuovoInv[idx] = { ...nuovoInv[idx], quantita: nuovoInv[idx].quantita + qty };
    } else {
      nuovoInv.push({ id_item: mat.item_id, quantita: qty, assicurato: false });
    }

    await aggiornaStat({ farming_attivo: null, inventario: nuovoInv });
    Alert.alert("🌿 Raccolta completata!", `Hai ottenuto ${qty}x ${mat.nome}`);
  }, [personaggio, aggiornaStat]);

  const avviaFarming = useCallback(async (mat: MaterialeFarming) => {
    if (!personaggio) return;
    if (personaggio.farming_attivo) {
      Alert.alert("Occupato", "Hai già una sessione di farming attiva.");
      return;
    }
    if (personaggio.livello < mat.livello_min) return;

    await aggiornaStat({
      farming_attivo: {
        materiale_id:  mat.id,
        started_at:    Date.now(),
        durata_minuti: mat.durata_minuti,
      },
    });
  }, [personaggio, aggiornaStat]);

  if (!personaggio) return null;

  const pg          = personaggio;
  const sessione    = pg.farming_attivo;
  const matAttivo   = sessione ? MATERIALI_FARMING.find(m => m.id === sessione.materiale_id) : null;
  const hasSessione = !!sessione;

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerTitle}>🌿 Farming & Raccolta</Text>
        <Text style={s.headerSub}>Avvia una sessione AFK e raccogli materiali</Text>
      </View>

      {/* Banner sessione attiva */}
      {sessione && matAttivo && (
        <View style={s.bannerWrap}>
          <BannerFarming
            materiale={matAttivo}
            started_at={sessione.started_at}
            onRaccogli={raccogli}
          />
        </View>
      )}

      {/* Lista materiali */}
      <ScrollView contentContainerStyle={s.lista} showsVerticalScrollIndicator={false}>
        {MATERIALI_FARMING.map(mat => (
          <MaterialeCard
            key={mat.id}
            mat={mat}
            locked={pg.livello < mat.livello_min}
            attivo={hasSessione}
            onAvvia={() => avviaFarming(mat)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: BG },
  header:      { paddingHorizontal: norm(16), paddingTop: norm(14), paddingBottom: norm(10) },
  headerTitle: { color: GOLD_LT, fontSize: norm(18), fontWeight: "900", letterSpacing: 1 },
  headerSub:   { color: DIM2, fontSize: norm(11), marginTop: norm(2) },

  bannerWrap:  { paddingHorizontal: norm(12), paddingBottom: norm(6) },

  // Banner
  banner:        { backgroundColor: "#0A0F0A", borderRadius: norm(12), borderWidth: 1, borderColor: "rgba(46,204,113,0.25)", padding: norm(14), gap: norm(10) },
  bannerDone:    { borderColor: GREEN + "55" },
  bannerRow:     { flexDirection: "row", alignItems: "center", gap: norm(10) },
  bannerEmoji:   { fontSize: norm(28) },
  bannerNome:    { color: TEXT, fontSize: norm(14), fontWeight: "800" },
  bannerSub:     { color: DIM2, fontSize: norm(11), marginTop: norm(2) },
  timerBox:      { flexDirection: "row", alignItems: "center", gap: norm(4) },
  timerTxt:      { color: GOLD_LT, fontSize: norm(14), fontWeight: "900", letterSpacing: 0.5 },
  progressBar:   { height: norm(4), backgroundColor: "rgba(255,255,255,0.06)", borderRadius: norm(2), overflow: "hidden" },
  progressFill:  { height: "100%", backgroundColor: GREEN, borderRadius: norm(2) },
  btnRaccogli:   { backgroundColor: GREEN + "18", paddingVertical: norm(10), borderRadius: norm(10), borderWidth: 1, borderColor: GREEN + "55", alignItems: "center" },
  btnRaccogliTxt:{ color: GREEN, fontSize: norm(12), fontWeight: "900", letterSpacing: 0.5 },

  // Lista
  lista:      { paddingHorizontal: norm(12), paddingTop: norm(4), paddingBottom: norm(40), gap: norm(10) },

  // Card
  card:       { backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, borderColor: BORDER, padding: norm(14), gap: norm(10) },
  cardDim:    { opacity: 0.45 },
  cardRow:    { flexDirection: "row", gap: norm(10), alignItems: "flex-start" },
  emojiBox:   { width: norm(44), height: norm(44), borderRadius: norm(10), alignItems: "center", justifyContent: "center", backgroundColor: "rgba(201,168,76,0.08)" },
  cardEmoji:  { fontSize: norm(24) },
  cardNome:   { color: TEXT, fontSize: norm(14), fontWeight: "800" },
  cardDesc:   { color: DIM2, fontSize: norm(11), marginTop: norm(2), lineHeight: norm(15) },
  lockBadge:  { flexDirection: "row", alignItems: "center", gap: norm(3) },
  lockTxt:    { color: DIM2, fontSize: norm(10) },

  statsRow:   { flexDirection: "row", gap: norm(8), flexWrap: "wrap" },
  statChip:   { flexDirection: "row", alignItems: "center", gap: norm(4), paddingHorizontal: norm(8), paddingVertical: norm(4), borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.04)" },
  statTxt:    { color: DIM2, fontSize: norm(10), fontWeight: "700" },

  btnAvvia:         { backgroundColor: GOLD + "18", paddingVertical: norm(10), borderRadius: norm(10), borderWidth: 1, borderColor: GOLD + "55", alignItems: "center" },
  btnAvviaDisabled: { backgroundColor: "transparent", borderColor: "rgba(255,255,255,0.06)" },
  btnAvviaTxt:      { color: GOLD_LT, fontSize: norm(12), fontWeight: "900", letterSpacing: 0.5 },
});