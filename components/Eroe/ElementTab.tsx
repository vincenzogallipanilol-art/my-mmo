import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import type { Personaggio } from "@/lib/personaggi";
import {
  ELEMENTI_BASE,
  ELEMENTI_FUSI,
  getElementoById,
  getMagiaById,
  getMaestria,
  MAESTRIA_COLORE,
  puoSbloccare,
  LIVELLO_ELEMENTO,
  calcolaElementoSuggerito,
  sbloccaElementoUpdate,
  type SlotElemento,
} from "@/lib/data/elementi";
import { getElementoNascita } from "@/lib/data/razze";
import { norm, useOrizzontale } from "@/src/schermo";
import { Griglia } from "@/components/UI/Adattivi";


const PANEL  = "#111111";
const GOLD   = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT   = "#F5F5F5";
const DIM    = "#666";
const BG     = "#0A0A0F";

interface ElementiTabProps {
  personaggio: Personaggio;
  aggiornaStat: (partial: Partial<Personaggio>) => Promise<void>;
}

function renderElementoSlot(slot: SlotElemento | undefined) {
  if (!slot) {
    return (
      <View style={s.elemSlotEmpty}>
        <Text style={s.elemPlus}>＋</Text>
      </View>
    );
  }
  const el = getElementoById(slot.elemento_id);
  if (!el) return null;
  const maestria = getMaestria(slot.livello);
  return (
    <View style={[s.elemSlot, { borderColor: el.colore }]}>
      <Text style={s.elemEmoji}>{el.emoji}</Text>
      <Text style={s.elemLvl}>Lv {slot.livello}</Text>
      <Text style={[s.elemMastery, { color: MAESTRIA_COLORE[maestria] }]}>{maestria}</Text>
    </View>
  );
}

function renderMagie(elemento: any) {
  if (!elemento || !elemento.id_incantesimo) {
    return (
      <View style={s.magiaEmpty}>
        <Text style={s.magiaEmptyTxt}>Nessuna magia</Text>
      </View>
    );
  }
  const magia = getMagiaById(elemento.id_incantesimo);
  if (!magia) return null;
  return (
    <View style={s.magiaCard}>
      <Text style={s.magiaNome}>{magia.nome}</Text>
      {magia.descrizione ? <Text style={s.magiaDesc}>{magia.descrizione}</Text> : null}
      <View style={s.magiaStatsRow}>
        {magia.danno_base ? <Text style={s.magiaStat}>🔥 {magia.danno_base}</Text> : null}
        {magia.consumo_mana ? <Text style={s.magiaStat}>🔵 {magia.consumo_mana}</Text> : null}
      </View>
    </View>
  );
}

// Elementi e magie dell'eroe
export default function ElementiTab({ personaggio: p, aggiornaStat }: ElementiTabProps) {
  const orizzontale = useOrizzontale();
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const slot1 = p.elementi?.[0];
  const slot2 = p.elementi?.[1];
  const elem1 = slot1 ? getElementoById(slot1.elemento_id) : null;
  const elem2 = slot2 ? getElementoById(slot2.elemento_id) : null;

  const nascita = getElementoNascita(p.id_razza);
  const sblocco = puoSbloccare(p);
  const suggerito = sblocco ? calcolaElementoSuggerito(p) : null;

  const altriElementi = [...ELEMENTI_BASE, ...ELEMENTI_FUSI];

  async function confermaScelta() {
    if (!selected || loading) return;
    setLoading(true);
    try {
      await aggiornaStat(sbloccaElementoUpdate(selected));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ gap: norm(16) }}>

      {/* ── Elemento della razza e spiegazione dello sblocco ── */}
      {nascita ? (
        <View style={[s.nascita, { borderColor: nascita.colore }]}>
          <Text style={s.elemEmoji}>{nascita.emoji}</Text>
          <View style={{ flex: 1, gap: norm(2) }}>
            <Text style={[s.nascitaNome, { color: nascita.colore }]}>
              {[nascita.nome, nascita.segno].filter(Boolean).join("  ·  ")}
            </Text>
            <Text style={s.nascitaTxt}>
              Elemento di nascita di {p.nome_razza}.{slot1 || sblocco ? "" : ` La magia elementale si sceglie al livello ${LIVELLO_ELEMENTO}.`}
            </Text>
          </View>
        </View>
      ) : null}

      {/* ── Pannello Sblocco Lv 10 ── */}
      {sblocco && (
        <View style={s.sbloccoPanel}>
          <Text style={s.sbloccoTitle}>✨ SBLOCCO ELEMENTALE</Text>
          <Text style={s.sbloccaSub}>Hai raggiunto il livello 10. Scegli il tuo elemento primario.</Text>

          <View style={[s.elemGrid, orizzontale && { gap: norm(6) }]}>
            {ELEMENTI_BASE.map((el) => {
              const isSel  = selected === el.id;
              const isSugg = el.id === suggerito;
              return (
                <TouchableOpacity
                  key={el.id}
                  style={[
                    s.elemCard,
                    { borderColor: isSel ? el.colore : isSugg ? el.colore + "88" : "#2A2A3A" },
                    isSel && { backgroundColor: el.colore + "22" },
                  ]}
                  onPress={() => setSelected(el.id)}
                  activeOpacity={0.75}
                >
                  {isSugg && (
                    <View style={s.suggBadge}>
                      <Text style={s.suggBadgeTxt}>CONSIGLIATO</Text>
                    </View>
                  )}
                  <Text style={s.elemCardEmoji}>{el.emoji}</Text>
                  <Text style={[s.elemCardNome, { color: el.colore }]}>{el.nome}</Text>
                  <Text style={s.elemCardMagia}>{getMagiaById(el.id_incantesimo)?.nome ?? ""}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[s.confermaBtn, (!selected || loading) && s.confermaBtnDisabled]}
            onPress={confermaScelta}
            disabled={!selected || loading}
            activeOpacity={0.8}
          >
            <Text style={s.confermaBtnTxt}>
              {loading ? "..." : selected ? `Scegli ${getElementoById(selected)?.nome}` : "Seleziona un elemento"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Slot elemento normali ── */}
      {!sblocco && (
        <>
          <View style={s.elemTopRow}>
            {renderElementoSlot(slot1)}
            {renderElementoSlot(slot2)}
          </View>
          <View style={s.magieRow}>
            <View style={{ flex: 1 }}>{renderMagie(elem1)}</View>
            <View style={{ flex: 1 }}>{renderMagie(elem2)}</View>
          </View>
        </>
      )}

      <Text style={s.sectionLabel}>TUTTI GLI ELEMENTI</Text>
      <View style={s.elemList}>
        <Griglia gap={norm(6)}>
        {altriElementi.map((el) => {
          const owned = p.elementi?.find((e) => e.elemento_id === el.id);
          const maestria = owned ? getMaestria(owned.livello) : null;
          const glowColor = maestria ? MAESTRIA_COLORE[maestria] : null;
          return (
            <View
              key={el.id}
              style={[
                s.elemRow,
                owned
                  ? { borderColor: glowColor ?? el.colore, borderWidth: 1.5, opacity: 1 }
                  : { opacity: 0.35 },
              ]}
            >
              <Text style={s.elemListEmoji}>{el.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[s.elemListNome, { color: owned ? (el.colore) : "#555" }]}>{el.nome}</Text>
                <Text style={s.elemListSub}>{el.tipo}</Text>
              </View>
              {owned ? (
                <View style={{ alignItems: "flex-end", gap: norm(2) }}>
                  <Text style={[s.elemListLvl]}>Lv {owned.livello}</Text>
                  <Text style={[s.elemMastery, { color: glowColor ?? "#888" }]}>{maestria}</Text>
                </View>
              ) : (
                <Text style={{ color: "#333", fontSize: norm(14) }}>🔒</Text>
              )}
            </View>
          );
        })}
        </Griglia>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sectionLabel: { color: "#555", fontSize: norm(9), fontWeight: "800", letterSpacing: 1.5, marginBottom: norm(6) },

  nascita: {
    flexDirection: "row", alignItems: "center", gap: norm(12),
    backgroundColor: PANEL, borderRadius: 10, borderWidth: 1.5, padding: norm(12),
  },
  nascitaNome: { fontWeight: "800", fontSize: norm(13) },
  nascitaTxt:  { color: "#999", fontSize: norm(11), lineHeight: norm(16) },

  elemTopRow: { flexDirection: "row", justifyContent: "space-between", gap: norm(12) },
  elemSlot: {
    flex: 1, backgroundColor: PANEL, borderRadius: 10, borderWidth: 2,
    padding: norm(12), alignItems: "center", gap: norm(4),
  },
  elemSlotEmpty: {
    flex: 1, backgroundColor: "#111", borderRadius: 10, borderWidth: 1,
    borderColor: "#333", alignItems: "center", justifyContent: "center", height: norm(90),
  },
  elemPlus:    { color: "#444", fontSize: norm(28) },
  elemEmoji:   { fontSize: norm(26) },
  elemLvl:     { color: TEXT, fontWeight: "800", fontSize: norm(12) },
  elemMastery: { fontSize: norm(10), fontWeight: "700" },

  magieRow: { flexDirection: "row", gap: norm(10) },
  magiaCard: {
    backgroundColor: PANEL, padding: norm(10), borderRadius: 10,
    borderWidth: 1, borderColor: BORDER, gap: norm(6),
  },
  magiaNome:     { color: GOLD, fontWeight: "800", fontSize: norm(12) },
  magiaDesc:     { color: DIM, fontSize: norm(10) },
  magiaStatsRow: { flexDirection: "row", justifyContent: "space-between" },
  magiaStat:     { color: TEXT, fontSize: norm(10) },
  magiaEmpty:    { backgroundColor: "#0D0D0D", borderRadius: 10, padding: norm(14), alignItems: "center" },
  magiaEmptyTxt: { color: DIM },

  elemList: { gap: norm(6) },
  elemRow: {
    flexDirection: "row", alignItems: "center", backgroundColor: PANEL,
    padding: norm(10), borderRadius: 8, gap: norm(10),
  },
  elemListEmoji: { fontSize: norm(18) },
  elemListNome:  { fontWeight: "700", fontSize: norm(11) },
  elemListSub:   { color: DIM, fontSize: norm(9) },
  elemListLvl:   { color: GOLD, fontWeight: "800" },

  // Sblocco panel
  sbloccoPanel: {
    backgroundColor: "#0D0D18", borderRadius: norm(14), borderWidth: 1,
    borderColor: GOLD + "66", padding: norm(16), gap: norm(14), alignItems: "center",
  },
  sbloccoTitle: { color: GOLD, fontSize: norm(15), fontWeight: "900", letterSpacing: 2 },
  sbloccaSub:   { color: "#AAAACC", fontSize: norm(11), textAlign: "center", lineHeight: norm(17) },

  elemGrid: {
    flexDirection: "row", flexWrap: "wrap", gap: norm(10),
    justifyContent: "center", width: "100%",
  },
  elemCard: {
    width: norm(100),
    backgroundColor: "#111122", borderRadius: norm(10), borderWidth: 1.5,
    padding: norm(10), alignItems: "center", gap: norm(5), position: "relative",
    overflow: "hidden",
  },
  elemCardEmoji: { fontSize: norm(28) },
  elemCardNome:  { fontWeight: "800", fontSize: norm(11), textAlign: "center" },
  elemCardMagia: { color: DIM, fontSize: norm(9), textAlign: "center" },

  suggBadge: {
    position: "absolute", top: 0, left: 0, right: 0,
    backgroundColor: GOLD + "33", paddingVertical: norm(2),
  },
  suggBadgeTxt: { color: GOLD, fontSize: norm(7), fontWeight: "900", letterSpacing: 1, textAlign: "center" },

  confermaBtn: {
    backgroundColor: GOLD, borderRadius: norm(10), paddingVertical: norm(12),
    paddingHorizontal: norm(24), width: "100%", alignItems: "center",
  },
  confermaBtnDisabled: { backgroundColor: "#333", opacity: 0.6 },
  confermaBtnTxt: { color: "#000", fontWeight: "900", fontSize: norm(13), letterSpacing: 1 },
});
