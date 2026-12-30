/**
 * Pop-Up.tsx
 * ─────────────────────────────────────────────────────────────
 * Modal universale per dettaglio item: equipaggia / vendi /
 * desequipa da qualsiasi schermata.
 *
 * Quando viene passato `personaggio` + `slotKey`, mostra una
 * tabella comparativa verde/rosso rispetto all'item equipaggiato
 * in quello slot. Senza, mostra solo i bonus dell'item.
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
} from "react-native";
import { ITEMS, RARITA_COLOR, getCategoriaIcon, ricavoVendita } from "@/lib/data/items";
import type { Item, EquipSlots } from "@/lib/data/items";
import type { Personaggio } from "@/lib/personaggi";
import { formatBonus } from "@/components/Condivisi/Formulario";
import { norm, useOrizzontale } from "@/src/schermo";
import { FinestraScorrevole } from "@/components/UI/Adattivi";


const PANEL  = "#111111";
const GOLD   = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT   = "#F5F5F5";
const DIM    = "#555566";
const DIM2   = "#888899";
const VERDE  = "#2ECC71";
const ROSSO  = "#E74C3C";

// ─────────────────────────────────────────────
// Tipi pubblici
// ─────────────────────────────────────────────

/** Singola azione mostrata come pulsante nel popup */
export interface PopUpAzione {
  label: string;
  /** Colore del bordo e del testo (default: oro) */
  colore?: string;
  onPress: () => void;
}

/** Riga extra nel box informazioni */
export interface PopUpInfoExtra {
  label: string;
  valore: string;
}

interface PopUpProps {
  visible: boolean;
  /** Item da mostrare. Se null il modal non si renderizza. */
  item: Item | null;
  /** Lista pulsanti in fondo */
  azioni?: PopUpAzione[];
  /** Chiude il modal */
  onClose: () => void;
  /** Righe extra informative */
  extraInfo?: PopUpInfoExtra[];
  /**
   * Personaggio passato per confronto stats.
   * Insieme a slotKey abilita la tabella verde/rosso.
   */
  personaggio?: Personaggio;
  /**
   * Slot da confrontare (es. "Arma_Dx", "Elmo", "Corazza"…).
   * Se undefined non viene mostrato alcun confronto.
   */
  slotKey?: keyof EquipSlots;
}

// ─────────────────────────────────────────────
// Stat keys da confrontare
// ─────────────────────────────────────────────

type NumericItemKey =
  | "bonus_for" | "bonus_int" | "bonus_vel" | "bonus_cos" | "bonus_luk"
  | "bonus_hp"  | "bonus_man" | "bonus_vig"
  | "cura_hp"   | "recupero_mana" | "recupero_vigore";

const STAT_ROWS: { key: NumericItemKey; label: string }[] = [
  { key: "bonus_for",        label: "FOR"      },
  { key: "bonus_int",        label: "INT"      },
  { key: "bonus_vel",        label: "VEL"      },
  { key: "bonus_cos",        label: "COS"      },
  { key: "bonus_luk",        label: "LUK"      },
  { key: "bonus_hp",         label: "HP"       },
  { key: "bonus_man",        label: "MP"       },
  { key: "bonus_vig",        label: "VIG"      },
  { key: "cura_hp",          label: "Cura HP"  },
  { key: "recupero_mana",    label: "Cura MP"  },
  { key: "recupero_vigore",  label: "Cura VIG" },
];

// ─────────────────────────────────────────────
// Riga singola della tabella comparazione
// ─────────────────────────────────────────────

function StatRow({
  label, val, equippedVal,
}: {
  label: string;
  val: number;
  /** null = nessun confronto (non c'è item equipaggiato) */
  equippedVal: number | null;
}) {
  if (val === 0 && (equippedVal === null || equippedVal === 0)) return null;

  const hasComparison = equippedVal !== null;
  const diff = hasComparison ? val - (equippedVal ?? 0) : 0;

  let diffColor = TEXT;
  let diffText  = "";
  if (hasComparison) {
    if (diff > 0)      { diffColor = VERDE; diffText = `+${diff} ↑`; }
    else if (diff < 0) { diffColor = ROSSO; diffText = `${diff} ↓`; }
    else               { diffColor = DIM2;  diffText = "="; }
  }

  return (
    <View style={cr.row}>
      <Text style={cr.label}>{label}</Text>
      <Text style={[cr.val, { color: val > 0 ? GOLD : DIM2 }]}>
        {val > 0 ? `+${val}` : "—"}
      </Text>
      {hasComparison && (
        <>
          <Text style={cr.sep}>vs</Text>
          <Text style={[cr.equipped, { color: (equippedVal ?? 0) > 0 ? TEXT : DIM2 }]}>
            {(equippedVal ?? 0) > 0 ? `+${equippedVal}` : "—"}
          </Text>
          <Text style={[cr.diff, { color: diffColor }]}>{diffText}</Text>
        </>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────
// Componente principale
// ─────────────────────────────────────────────

export default function PopUp({
  visible,
  item,
  azioni = [],
  onClose,
  extraInfo,
  personaggio,
  slotKey,
}: PopUpProps) {
  const orizzontale = useOrizzontale();
  if (!item) return null;

  const rc = RARITA_COLOR[item.rarita] ?? GOLD;

  // Item attualmente equipaggiato nello stesso slot (per confronto)
  const equippedId   = personaggio && slotKey ? personaggio.equip[slotKey] : null;
  const equippedItem = equippedId ? (ITEMS.find(i => i.id === equippedId) ?? null) : null;

  // Determina se mostrare la sezione statistiche
  const hasStats = STAT_ROWS.some(r => {
    const val   = (item[r.key] as number | undefined) ?? 0;
    const eqVal = equippedItem ? ((equippedItem[r.key] as number | undefined) ?? 0) : 0;
    return val > 0 || eqVal > 0;
  });

  const showComparison = !!equippedItem;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <View style={[s.modal, orizzontale && s.modalOrizzontale]}>
          <View style={[s.testa, orizzontale && s.testaOrizzontale]}>

          {/* ── Avatar emoji ── */}
          <View style={[s.avatarBox, { borderColor: rc }]}>
            <Text style={s.avatarEmoji}>{getCategoriaIcon(item.categoria)}</Text>
          </View>

          {/* ── Nome, rarità, categoria ── */}
          <Text style={[s.nome, { color: rc }]}>{item.nome.toUpperCase()}</Text>
          <Text style={s.sub}>{item.rarita} · {item.categoria}</Text>

          {/* ── Badge livello minimo ── */}
          {item.livello_min > 1 && (
            <View style={s.lvlBadge}>
              <Text style={s.lvlTxt}>Lv. {item.livello_min}+ richiesto</Text>
            </View>
          )}

          </View>

          <View style={[s.corpo, orizzontale && { flex: 1 }]}>
          <ScrollView
            style={{ width: "100%", maxHeight: norm(240) }}
            showsVerticalScrollIndicator={false}
          >

            {/* ── Tabella statistiche ── */}
            {hasStats && (
              <View style={s.statsBox}>
                {showComparison ? (
                  <>
                    {/* Header colonne quando c'è confronto */}
                    <View style={cr.header}>
                      <Text style={[cr.label, { color: DIM2 }]}>STAT</Text>
                      <Text style={[cr.val,   { color: DIM2, textAlign: "right" }]}>QUESTO</Text>
                      <Text style={[cr.sep,   { opacity: 0 }]}>vs</Text>
                      <Text style={[cr.equipped, { color: DIM2, textAlign: "right" }]}>EQUIP.</Text>
                      <Text style={[cr.diff,  { color: DIM2, textAlign: "right" }]}>DIFF</Text>
                    </View>
                    {/* Hint item equipaggiato */}
                    <Text style={s.equippedHint}>
                      Confronto con: {equippedItem!.nome}
                    </Text>
                  </>
                ) : (
                  <Text style={s.statsLabel}>STATISTICHE</Text>
                )}

                {STAT_ROWS.map(r => {
                  const val   = (item[r.key] as number | undefined) ?? 0;
                  const eqVal = equippedItem
                    ? ((equippedItem[r.key] as number | undefined) ?? 0)
                    : null;
                  return (
                    <StatRow
                      key={r.key}
                      label={r.label}
                      val={val}
                      equippedVal={eqVal}
                    />
                  );
                })}
              </View>
            )}

            {/* ── Effetto ── */}
            {!!item.effetto && (
              <View style={s.statsBox}>
                <Text style={s.statsLabel}>EFFETTO</Text>
                <Text style={s.statsTxt}>{item.effetto}</Text>
              </View>
            )}

            {/* ── Valore ── */}
            <View style={s.statsBox}>
              <Text style={s.statsLabel}>VALORE</Text>
              <Text style={[s.statsTxt, { color: GOLD }]}>🪙 {ricavoVendita(item).testo}</Text>
            </View>

            {/* ── Info extra ── */}
            {extraInfo?.map(info => (
              <View style={s.statsBox} key={info.label}>
                <Text style={s.statsLabel}>{info.label.toUpperCase()}</Text>
                <Text style={s.statsTxt}>{info.valore}</Text>
              </View>
            ))}

          </ScrollView>

          {/* ── Pulsanti azione ── */}
          {azioni.length > 0 && (
            <View style={s.btnRow}>
              {azioni.map((az, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    s.btn,
                    {
                      borderColor: az.colore ?? GOLD,
                      backgroundColor: (az.colore ?? GOLD) + "14",
                    },
                  ]}
                  onPress={az.onPress}
                  activeOpacity={0.7}
                >
                  <Text style={[s.btnTxt, { color: az.colore ?? GOLD }]}>
                    {az.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* ── Chiudi ── */}
          <TouchableOpacity style={s.closeBtn} onPress={onClose}>
            <Text style={s.closeTxt}>CHIUDI</Text>
          </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// Stili tabella comparazione
// ─────────────────────────────────────────────

const cr = StyleSheet.create({
  header: {
    flexDirection: "row",
    paddingBottom: norm(5),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.1)",
    marginBottom: norm(3),
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: norm(4),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.03)",
  },
  label:    { width: norm(50), color: DIM2, fontSize: norm(10), fontWeight: "800" },
  val:      { width: norm(38), fontSize: norm(11), fontWeight: "700", textAlign: "right" },
  sep:      { width: norm(20), color: DIM, fontSize: norm(8), textAlign: "center" },
  equipped: { width: norm(38), fontSize: norm(11), fontWeight: "700", textAlign: "right" },
  diff:     { flex: 1, fontSize: norm(11), fontWeight: "900", textAlign: "right" },
});

// ─────────────────────────────────────────────
// Stili principali
// ─────────────────────────────────────────────

// ─────────────────────────────────────────────
// InfoPopUp — modale informativo generico
// (titolo + descrizione, tocca per chiudere)
// Usato per: info abilità in Eroe.tsx e Battaglia.tsx
// ─────────────────────────────────────────────

export interface InfoPopUpProps {
  visible: boolean;
  titolo: string;
  descrizione: string;
  /** Emoji opzionale mostrata in alto */
  emoji?: string;
  /** Tipo abilità (es. "Offensiva", "Passiva") */
  tipo?: string;
  /** Livello personaggio necessario */
  livello?: number;
  onClose: () => void;
}

export function InfoPopUp({ visible, titolo, descrizione, emoji, tipo, livello, onClose }: InfoPopUpProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={ip.overlay} activeOpacity={1} onPress={onClose}>
        <View style={ip.box}>
          {emoji ? <Text style={ip.emoji}>{emoji}</Text> : null}
          <Text style={ip.titolo}>{titolo}</Text>
          {(tipo || livello !== undefined) && (
            <View style={ip.metaRow}>
              {tipo ? <Text style={ip.metaTag}>{tipo}</Text> : null}
              {livello !== undefined ? <Text style={ip.metaTag}>LV. {livello}</Text> : null}
            </View>
          )}
          <View style={ip.divider} />
          <Text style={ip.descr}>{descrizione}</Text>
          <Text style={ip.hint}>Tocca per chiudere</Text>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// ComingSoonPopUp — modale "funzione in arrivo"
// Usato per: Eroe.tsx e altre schermate WIP
// ─────────────────────────────────────────────

export interface ComingSoonPopUpProps {
  visible: boolean;
  onClose: () => void;
  emoji?: string;
  titolo?: string;
  messaggio?: string;
}

export function ComingSoonPopUp({
  visible, onClose,
  emoji = "🏆",
  titolo = "COMING SOON",
  messaggio = "Questa funzionalità sarà disponibile in un prossimo aggiornamento.",
}: ComingSoonPopUpProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={ip.overlay} activeOpacity={1} onPress={onClose}>
        <View style={ip.box}>
          <Text style={ip.emoji}>{emoji}</Text>
          <Text style={[ip.titolo, { letterSpacing: 3 }]}>{titolo}</Text>
          <View style={ip.divider} />
          <Text style={ip.descr}>{messaggio}</Text>
          <Text style={ip.hint}>Tocca per chiudere</Text>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// Stili condivisi InfoPopUp / ComingSoonPopUp
// ─────────────────────────────────────────────

const ip = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.78)",
    justifyContent: "center",
    alignItems: "center",
    padding: norm(30),
  },
  box: {
    backgroundColor: "#14141E",
    padding: norm(22),
    borderRadius: norm(16),
    borderWidth: 1,
    borderColor: GOLD + "55",
    width: "100%",
    maxWidth: norm(420),
    alignItems: "center",
    gap: norm(12),
  },
  emoji:   { fontSize: norm(36) },
  titolo:  { color: GOLD, fontSize: norm(16), fontWeight: "900", letterSpacing: 1, textAlign: "center" },
  metaRow: { flexDirection: "row", gap: norm(8), flexWrap: "wrap", justifyContent: "center" },
  metaTag: { color: GOLD, fontSize: norm(10), fontWeight: "800", letterSpacing: 0.8, backgroundColor: GOLD + "18", borderRadius: norm(6), paddingHorizontal: norm(8), paddingVertical: norm(3) },
  divider: { height: 1, backgroundColor: BORDER, width: "100%", marginVertical: norm(2) },
  descr:   { color: "#BBBBCC", fontSize: norm(12), textAlign: "center", lineHeight: norm(19) },
  hint:    { color: DIM, fontSize: norm(10), fontStyle: "italic", marginTop: norm(2) },
});

// ─────────────────────────────────────────────
// ConfirmPopUp — dialogo conferma / annulla
// Usato per: elimina personaggio (HeaderRPG)
// e qualsiasi azione distruttiva
// ─────────────────────────────────────────────

export interface ConfirmPopUpProps {
  visible: boolean;
  titolo: string;
  corpo: string;
  labelConferma?: string;
  labelAnnulla?: string;
  loading?: boolean;
  colorConferma?: string;
  onConferma: () => void;
  onAnnulla: () => void;
}

export function ConfirmPopUp({
  visible, titolo, corpo,
  labelConferma = "CONFERMA",
  labelAnnulla  = "ANNULLA",
  loading = false,
  colorConferma = ROSSO,
  onConferma, onAnnulla,
}: ConfirmPopUpProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onAnnulla}>
      <View style={cf.overlay}>
        <FinestraScorrevole>
        <View style={cf.box}>
          <View style={cf.warnCircle}><Text style={cf.warnIcon}>⚠️</Text></View>
          <Text style={cf.titolo}>{titolo}</Text>
          <Text style={cf.corpo}>{corpo}</Text>
          <View style={cf.btns}>
            <TouchableOpacity style={cf.btnAnnulla} onPress={onAnnulla} disabled={loading}>
              <Text style={cf.btnAnnullaTxt}>{labelAnnulla}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[cf.btnConferma, { borderColor: colorConferma }, loading && { opacity: 0.5 }]}
              onPress={onConferma}
              disabled={loading}
            >
              <Text style={[cf.btnConfermaTxt, { color: colorConferma }]}>
                {loading ? "..." : labelConferma}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        </FinestraScorrevole>
      </View>
    </Modal>
  );
}

const cf = StyleSheet.create({
  overlay:       { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", alignItems: "center", padding: norm(30) },
  box:           { backgroundColor: "#14141E", borderRadius: norm(16), padding: norm(24), width: "100%", maxWidth: norm(420), alignItems: "center", gap: norm(14), borderWidth: 1, borderColor: BORDER },
  warnCircle:    { width: norm(52), height: norm(52), borderRadius: norm(26), backgroundColor: "rgba(255,77,77,0.12)", alignItems: "center", justifyContent: "center" },
  warnIcon:      { fontSize: norm(26) },
  titolo:        { color: TEXT, fontSize: norm(15), fontWeight: "900", letterSpacing: 1, textAlign: "center" },
  corpo:         { color: "#AAAACC", fontSize: norm(12), textAlign: "center", lineHeight: norm(19) },
  btns:          { flexDirection: "row", gap: norm(10), width: "100%", marginTop: norm(4) },
  btnAnnulla:    { flex: 1, borderWidth: 1, borderColor: BORDER, borderRadius: norm(10), paddingVertical: norm(12), alignItems: "center" },
  btnAnnullaTxt: { color: DIM2, fontWeight: "800", fontSize: norm(12) },
  btnConferma:   { flex: 1, borderWidth: 1.5, borderRadius: norm(10), paddingVertical: norm(12), alignItems: "center" },
  btnConfermaTxt:{ fontWeight: "900", fontSize: norm(12), letterSpacing: 0.5 },
});

// ─────────────────────────────────────────────
// ItemPickerPopUp — lista scrollabile di item
// Usato per: slot equip e slot rapidi in Eroe.tsx
// ─────────────────────────────────────────────

export interface ItemPickerEntry {
  item: Item;
  invIdx?: number;
  /** Icona badge (es. "↑" per item migliore dello slot) */
  badge?: string;
  badgeColor?: string;
}

export interface ItemPickerPopUpProps {
  visible: boolean;
  titolo: string;
  sottotitolo?: string;
  items: ItemPickerEntry[];
  emptyMessage?: string;
  onSelect: (item: Item, invIdx?: number) => void;
  onClose: () => void;
}

export function ItemPickerPopUp({
  visible, titolo, sottotitolo,
  items, emptyMessage = "Nessun oggetto disponibile.",
  onSelect, onClose,
}: ItemPickerPopUpProps) {
  const orizzontale = useOrizzontale();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={pk.overlay}>
        <View style={[pk.modal, { maxHeight: orizzontale ? "100%" : "80%" }]}>
          <Text style={pk.titolo}>{titolo}</Text>
          {sottotitolo ? <Text style={pk.sotto}>{sottotitolo}</Text> : null}
          <ScrollView showsVerticalScrollIndicator={false} style={{ width: "100%" }}>
            {items.length === 0 ? (
              <Text style={pk.empty}>{emptyMessage}</Text>
            ) : (
              items.map(({ item, invIdx, badge, badgeColor }, i) => {
                const rc = RARITA_COLOR[item.rarita] ?? DIM2;
                return (
                  <TouchableOpacity
                    key={`${item.id}-${i}`}
                    style={[pk.row, { borderColor: rc }]}
                    onPress={() => onSelect(item, invIdx)}
                    activeOpacity={0.75}
                  >
                    <Text style={pk.emoji}>{item.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: norm(4) }}>
                        <Text style={[pk.nome, { color: rc }]} numberOfLines={1}>{item.nome}</Text>
                        {badge ? <Text style={[pk.badge, { color: badgeColor ?? VERDE }]}>{badge}</Text> : null}
                      </View>
                      <Text style={pk.bonus} numberOfLines={1}>{formatBonus(item)}</Text>
                    </View>
                    <Text style={[pk.rarita, { color: rc }]}>{item.rarita}</Text>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
          <TouchableOpacity style={pk.closeBtn} onPress={onClose}>
            <Text style={pk.closeTxt}>CHIUDI</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const pk = StyleSheet.create({
  overlay:  { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", alignItems: "center", padding: norm(20) },
  modal:    { backgroundColor: PANEL, borderRadius: norm(16), padding: norm(18), width: "100%", maxWidth: norm(520), borderWidth: 1, borderColor: BORDER, gap: norm(8) },
  titolo:   { color: GOLD, fontSize: norm(14), fontWeight: "900", letterSpacing: 1 },
  sotto:    { color: DIM2, fontSize: norm(10), marginTop: -norm(4) },
  empty:    { color: DIM2, textAlign: "center", padding: norm(20), fontSize: norm(12) },
  row:      { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: norm(8), padding: norm(10), marginBottom: norm(6), gap: norm(10) },
  emoji:    { fontSize: norm(22) },
  nome:     { fontWeight: "700", fontSize: norm(12) },
  badge:    { fontWeight: "900", fontSize: norm(13) },
  bonus:    { color: DIM2, fontSize: norm(10), marginTop: norm(1) },
  rarita:   { fontSize: norm(9), fontWeight: "800" },
  closeBtn: { backgroundColor: "#1A1A24", borderRadius: norm(10), paddingVertical: norm(12), alignItems: "center", borderWidth: 1, borderColor: BORDER, marginTop: norm(4) },
  closeTxt: { color: DIM2, fontWeight: "800", fontSize: norm(12), letterSpacing: 0.5 },
});

// ─────────────────────────────────────────────
// Stili principali
// ─────────────────────────────────────────────

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.90)",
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
    maxWidth: norm(420),
    maxHeight: "92%",
    gap: norm(8),
    alignItems: "center",
  },
  modalOrizzontale: { flexDirection: "row", maxWidth: norm(600), maxHeight: "100%", gap: norm(16), padding: norm(14) },
  testa:            { width: "100%", gap: norm(8), alignItems: "center" },
  testaOrizzontale: { width: norm(150) },
  corpo:            { width: "100%", flexShrink: 1, gap: norm(8), alignItems: "center", maxHeight: "100%" },
  avatarBox: {
    width: norm(72),
    height: norm(72),
    borderRadius: norm(12),
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  avatarEmoji: { fontSize: norm(36) },
  nome: {
    fontSize: norm(15),
    fontWeight: "900",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  sub: {
    color: DIM2,
    fontSize: norm(11),
    fontWeight: "600",
    textAlign: "center",
  },
  lvlBadge: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: norm(6),
    paddingHorizontal: norm(10),
    paddingVertical: norm(3),
  },
  lvlTxt: { color: DIM2, fontSize: norm(10), fontWeight: "700" },
  equippedHint: {
    color: DIM2,
    fontSize: norm(9),
    fontStyle: "italic",
    marginBottom: norm(4),
  },
  statsBox: {
    backgroundColor: "#000",
    borderRadius: norm(8),
    padding: norm(10),
    width: "100%",
    marginBottom: norm(6),
  },
  statsLabel: {
    color: DIM2,
    fontSize: norm(9),
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: norm(4),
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
    color: DIM2,
    fontSize: norm(11),
    fontWeight: "800",
    letterSpacing: 1,
  },
});