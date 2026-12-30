import React, { memo, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { GILDE, type Gilda } from "@/lib/data/gilde";
import { norm } from "@/src/schermo";
import { Griglia, Intestazione } from "@/components/UI/Adattivi";


const BG      = "#050508";
const GOLD    = "#C9A84C";
const GOLD_LT = "#E8C97A";
const BORDER  = "rgba(201,168,76,0.18)";
const TEXT    = "#EDE8DC";
const DIM     = "#4A4540";
const DIM2    = "#6B6560";
const PANEL   = "#0A0A0E";

// ─────────────────────────────────────────────────────────────
// Card gilda
// ─────────────────────────────────────────────────────────────
const GildaCard = memo(function GildaCard({
  gilda, iscritta, altroIscritto, onIscrivi,
}: {
  gilda: Gilda;
  iscritta: boolean;
  altroIscritto: boolean;
  onIscrivi: () => void;
}) {
  const canJoin = !altroIscritto;

  return (
    <View style={[s.card, iscritta && { borderColor: gilda.colore + "88" }]}>
      {/* Badge iscrizione attuale */}
      {iscritta && (
        <View style={[s.badgeIscritto, { backgroundColor: gilda.colore + "22" }]}>
          <Ionicons name="shield-checkmark" size={norm(11)} color={gilda.colore} />
          <Text style={[s.badgeIscrittoTxt, { color: gilda.colore }]}>LA TUA GILDA</Text>
        </View>
      )}

      {/* Header */}
      <View style={s.cardHeader}>
        <View style={[s.emojiBox, { backgroundColor: gilda.colore + "22" }]}>
          <Text style={s.cardEmoji}>{gilda.emoji}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.cardNome, { color: iscritta ? gilda.colore : TEXT }]}>{gilda.nome}</Text>
          <Text style={[s.cardMotto, { color: gilda.colore + "BB" }]}>"{gilda.motto}"</Text>
        </View>
      </View>

      {/* Descrizione */}
      <Text style={s.cardDesc}>{gilda.descrizione}</Text>

      {/* Bonus */}
      <View style={[s.bonusBox, { backgroundColor: gilda.colore + "12", borderColor: gilda.colore + "33" }]}>
        <Text style={s.bonusLabel}>⚡ Bonus iscrizione</Text>
        <Text style={[s.bonusTxt, { color: gilda.colore }]}>{gilda.bonus_label}</Text>
      </View>

      {/* Pulsante */}
      {!iscritta && (
        <TouchableOpacity
          style={[
            s.btnIscrivi,
            { borderColor: canJoin ? gilda.colore + "66" : "rgba(255,255,255,0.06)" },
            canJoin && { backgroundColor: gilda.colore + "18" },
          ]}
          onPress={onIscrivi}
          disabled={!canJoin}
        >
          <Text style={[s.btnIscriviTxt, { color: canJoin ? gilda.colore : DIM }]}>
            {altroIscritto ? "GIÀ ISCRITTO A UN'ALTRA GILDA" : "🤝 UNISCITI ALLA GILDA"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

// ─────────────────────────────────────────────────────────────
// Schermata
// ─────────────────────────────────────────────────────────────
export default function Gilde() {
  const { personaggio, aggiornaStat } = useAuth();

  const iscrivi = useCallback(async (gilda: Gilda) => {
    if (!personaggio) return;
    if (personaggio.gilda_id) return;

    Alert.alert(
      `Unirsi a ${gilda.nome}?`,
      `Otterrai il bonus: ${gilda.bonus_label}\n\nATTENZIONE: Non potrai cambiare gilda (V1.0).`,
      [
        { text: "Annulla", style: "cancel" },
        {
          text: "Conferma",
          style: "default",
          onPress: async () => {
            const bonus = gilda.bonus;
            const updates: Record<string, any> = { gilda_id: gilda.id };

            if (bonus.for)        updates["for"]        = (personaggio.for        ?? 0) + bonus.for;
            if (bonus.int)        updates["int"]        = (personaggio.int        ?? 0) + bonus.int;
            if (bonus.vel)        updates["vel"]        = (personaggio.vel        ?? 0) + bonus.vel;
            if (bonus.res)        updates["cos"]        = (personaggio.cos        ?? 0) + bonus.res;
            if (bonus.luk)        updates["luk"]        = (personaggio.luk        ?? 0) + bonus.luk;
            if (bonus.hp_max)     updates["hp_max"]     = (personaggio.hp_max     ?? 0) + bonus.hp_max;
            if (bonus.mana_max)   updates["mana_max"]   = (personaggio.mana_max   ?? 0) + bonus.mana_max;
            if (bonus.vigore_max) updates["vigore_max"] = (personaggio.vigore_max ?? 0) + bonus.vigore_max;

            await aggiornaStat(updates);
            Alert.alert(`${gilda.emoji} Benvenuto!`, `Sei entrato nella ${gilda.nome}.\n${gilda.bonus_label}`);
          },
        },
      ]
    );
  }, [personaggio, aggiornaStat]);

  if (!personaggio) return null;

  const pg         = personaggio;
  const gildaAttId = pg.gilda_id ?? null;
  const gildaAtt   = gildaAttId ? GILDE.find(g => g.id === gildaAttId) : null;

  return (
    <View style={s.container}>
      {/* Header */}
      <Intestazione style={s.header}>
        <Text style={s.headerTitle}>🏰 Gilde</Text>
        <Text style={s.headerSub}>
          {gildaAtt ? `Membro: ${gildaAtt.nome}` : "Scegli la tua gilda — una sola, per sempre"}
        </Text>
      </Intestazione>

      {/* Info banner */}
      {!gildaAttId && (
        <View style={s.infoBanner}>
          <Ionicons name="information-circle-outline" size={norm(14)} color={GOLD} />
          <Text style={s.infoTxt}>
            Ogni gilda offre bonus permanenti alle statistiche. Non è possibile cambiare gilda.
          </Text>
        </View>
      )}

      <ScrollView contentContainerStyle={s.lista} showsVerticalScrollIndicator={false}>
        <Griglia gap={norm(12)}>
        {GILDE.map(g => (
          <GildaCard
            key={g.id}
            gilda={g}
            iscritta={g.id === gildaAttId}
            altroIscritto={!!gildaAttId && g.id !== gildaAttId}
            onIscrivi={() => iscrivi(g)}
          />
        ))}
        </Griglia>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: BG },
  header:      { paddingHorizontal: norm(16), paddingTop: norm(14), paddingBottom: norm(10) },
  headerTitle: { color: GOLD_LT, fontSize: norm(18), fontWeight: "900", letterSpacing: 1 },
  headerSub:   { color: DIM2, fontSize: norm(11), marginTop: norm(2) },

  infoBanner:  { marginHorizontal: norm(12), marginBottom: norm(8), flexDirection: "row", alignItems: "flex-start", gap: norm(8), backgroundColor: GOLD + "10", borderRadius: norm(10), padding: norm(10), borderWidth: 1, borderColor: GOLD + "22" },
  infoTxt:     { color: DIM2, fontSize: norm(11), flex: 1, lineHeight: norm(15) },

  lista:       { paddingHorizontal: norm(12), paddingBottom: norm(40), gap: norm(12) },

  card:        { backgroundColor: PANEL, borderRadius: norm(14), borderWidth: 1, borderColor: BORDER, padding: norm(16), gap: norm(12) },
  badgeIscritto: { flexDirection: "row", alignItems: "center", gap: norm(4), alignSelf: "flex-start", paddingHorizontal: norm(8), paddingVertical: norm(3), borderRadius: norm(8) },
  badgeIscrittoTxt: { fontSize: norm(9), fontWeight: "900", letterSpacing: 0.5 },

  cardHeader:  { flexDirection: "row", gap: norm(12), alignItems: "center" },
  emojiBox:    { width: norm(50), height: norm(50), borderRadius: norm(12), alignItems: "center", justifyContent: "center" },
  cardEmoji:   { fontSize: norm(26) },
  cardNome:    { color: TEXT, fontSize: norm(15), fontWeight: "900" },
  cardMotto:   { fontSize: norm(10), fontStyle: "italic", marginTop: norm(2) },

  cardDesc:    { color: DIM2, fontSize: norm(12), lineHeight: norm(17) },

  bonusBox:    { borderRadius: norm(10), borderWidth: 1, padding: norm(10), gap: norm(4) },
  bonusLabel:  { color: DIM2, fontSize: norm(10), fontWeight: "700" },
  bonusTxt:    { fontSize: norm(13), fontWeight: "900", letterSpacing: 0.3 },

  btnIscrivi:      { paddingVertical: norm(11), borderRadius: norm(10), borderWidth: 1, alignItems: "center" },
  btnIscriviTxt:   { fontSize: norm(12), fontWeight: "900", letterSpacing: 0.5 },
});