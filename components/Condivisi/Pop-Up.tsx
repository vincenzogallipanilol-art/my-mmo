/**
 * Pop-Up.tsx
 * ─────────────────────────────────────────────────────────────
 * Popup universale per equipaggiare/vendere/desequipare item.
 * Accetta un array di azioni generiche, così è riutilizzabile
 * sia da Eroe.tsx che da Battaglia.tsx o qualsiasi altra schermata.
 * ─────────────────────────────────────────────────────────────
 */

import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Dimensions,
  PixelRatio,
} from "react-native";
import { RARITA_COLOR } from "@/lib/data/items";
import type { Item } from "@/lib/data/items";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const PANEL  = "#111111";
const GOLD   = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT   = "#F5F5F5";
const DIM    = "#666";
const ROSSO  = "#E74C3C";

// ─────────────────────────────────────────────
// Tipi pubblici
// ─────────────────────────────────────────────

/** Singola azione mostrata come pulsante nel popup */
export interface PopUpAzione {
  label: string;
  /** Colore del bordo e del testo del pulsante (default: oro) */
  colore?: string;
  onPress: () => void;
}

/** Info aggiuntiva mostrata nel box statistiche */
export interface PopUpInfoExtra {
  label: string;
  valore: string;
}

interface PopUpProps {
  visible: boolean;
  /** Item da mostrare. Se null, il modal non si renderizza. */
  item: Item | null;
  /** Lista di azioni (bottoni) da mostrare in fondo */
  azioni?: PopUpAzione[];
  /** Chiude il modal */
  onClose: () => void;
  /** Righe extra nel box informazioni (es. Slot, Livello minimo) */
  extraInfo?: PopUpInfoExtra[];
}

// ─────────────────────────────────────────────
// Componente
// ─────────────────────────────────────────────

export default function PopUp({
  visible,
  item,
  azioni = [],
  onClose,
  extraInfo,
}: PopUpProps) {
  if (!item) return null;

  const rc = RARITA_COLOR[item.rarita] ?? GOLD;
  const bonus = formatBonus(item);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <View style={s.modal}>

          {/* Avatar emoji */}
          <View style={[s.avatarBox, { borderColor: rc }]}>
            <Text style={s.avatarEmoji}>{item.emoji}</Text>
          </View>

          {/* Nome e rarità */}
          <Text style={[s.nome, { color: rc }]}>{item.nome.toUpperCase()}</Text>
          <Text style={s.sub}>{item.rarita} · {item.categoria}</Text>

          {/* Box statistiche */}
          <ScrollView style={{ width: "100%" }} showsVerticalScrollIndicator={false}>
            <View style={s.statsBox}>

              {bonus !== "—" && (
                <>
                  <Text style={s.statsLabel}>STATISTICHE</Text>
                  <Text style={s.statsTxt}>{bonus}</Text>
                </>
              )}

              {item.effetto ? (
                <>
                  <Text style={s.statsLabel}>EFFETTO</Text>
                  <Text style={s.statsTxt}>{item.effetto}</Text>
                </>
              ) : null}

              <Text style={s.statsLabel}>VALORE</Text>
              <Text style={[s.statsTxt, { color: GOLD }]}>{item.prezzo_oro} Argento</Text>

              {item.livello_min > 1 && (
                <>
                  <Text style={s.statsLabel}>LIVELLO MINIMO</Text>
                  <Text style={s.statsTxt}>{item.livello_min}</Text>
                </>
              )}

              {extraInfo?.map((info) => (
                <React.Fragment key={info.label}>
                  <Text style={s.statsLabel}>{info.label.toUpperCase()}</Text>
                  <Text style={s.statsTxt}>{info.valore}</Text>
                </React.Fragment>
              ))}

            </View>
          </ScrollView>

          {/* Pulsanti azione */}
          {azioni.length > 0 && (
            <View style={s.btnRow}>
              {azioni.map((az, i) => (
                <TouchableOpacity
                  key={i}
                  style={[s.btn, { borderColor: az.colore ?? GOLD, backgroundColor: (az.colore ?? GOLD) + "14" }]}
                  onPress={az.onPress}
                  activeOpacity={0.7}
                >
                  <Text style={[s.btnTxt, { color: az.colore ?? GOLD }]}>{az.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Chiudi */}
          <TouchableOpacity style={s.closeBtn} onPress={onClose}>
            <Text style={s.closeTxt}>CHIUDI</Text>
          </TouchableOpacity>

        </View>
      </View>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// Helper interno — formattazione bonus item
// ─────────────────────────────────────────────

function formatBonus(item: Item): string {
  const parts: string[] = [];
  if (item.bonus_for) parts.push(`+${item.bonus_for} FOR`);
  if (item.bonus_int) parts.push(`+${item.bonus_int} INT`);
  if (item.bonus_vel) parts.push(`+${item.bonus_vel} VEL`);
  if (item.bonus_res) parts.push(`+${item.bonus_res} RES`);
  if (item.bonus_luk) parts.push(`+${item.bonus_luk} LUK`);
  if ((item as any).bonus_cos) parts.push(`+${(item as any).bonus_cos} COS`);
  if (item.bonus_hp)  parts.push(`+${item.bonus_hp} HP`);
  if (item.bonus_man) parts.push(`+${item.bonus_man} MP`);
  if ((item as any).bonus_vig) parts.push(`+${(item as any).bonus_vig} VIG`);
  if (item.cura_hp)         parts.push(`+${item.cura_hp} cura HP`);
  if (item.recupero_mana)   parts.push(`+${item.recupero_mana} cura MP`);
  if (item.recupero_vigore) parts.push(`+${item.recupero_vigore} cura VIG`);
  return parts.join("  ") || item.effetto || "—";
}

// ─────────────────────────────────────────────
// Stili
// ─────────────────────────────────────────────

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.88)",
    justifyContent: "center",
    alignItems: "center",
    padding: norm(20),
  },
  modal: {
    backgroundColor: PANEL,
    borderRadius: norm(16),
    borderWidth: 1,
    borderColor: BORDER,
    padding: norm(20),
    width: "100%",
    maxHeight: "85%",
    gap: norm(10),
    alignItems: "center",
  },
  avatarBox: {
    width: norm(80),
    height: norm(80),
    borderRadius: norm(12),
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  avatarEmoji: { fontSize: norm(40) },
  nome: {
    fontSize: norm(16),
    fontWeight: "900",
    letterSpacing: 0.5,
    textAlign: "center",
    color: TEXT,
  },
  sub: {
    color: DIM,
    fontSize: norm(11),
    fontWeight: "600",
    textAlign: "center",
  },
  statsBox: {
    backgroundColor: "#000",
    borderRadius: norm(8),
    padding: norm(12),
    width: "100%",
    gap: norm(4),
  },
  statsLabel: {
    color: DIM,
    fontSize: norm(9),
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: norm(6),
  },
  statsTxt: {
    color: TEXT,
    fontSize: norm(12),
    fontWeight: "600",
  },
  btnRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: norm(8),
    width: "100%",
    marginTop: norm(4),
  },
  btn: {
    flex: 1,
    minWidth: norm(80),
    borderWidth: 1,
    borderRadius: norm(8),
    paddingVertical: norm(12),
    alignItems: "center",
  },
  btnTxt: {
    fontWeight: "900",
    fontSize: norm(11),
    letterSpacing: 0.5,
  },
  closeBtn: {
    paddingVertical: norm(10),
    alignItems: "center",
    width: "100%",
    marginTop: norm(2),
  },
  closeTxt: {
    color: DIM,
    fontSize: norm(11),
    fontWeight: "800",
    letterSpacing: 1,
  },
});
