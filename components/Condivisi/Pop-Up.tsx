// ─────────────────────────────────────────────────────────────
// POP-UP — finestre condivise: scheda di un oggetto, informazioni, funzione in arrivo, conferma e scelta di un oggetto
// ─────────────────────────────────────────────────────────────

import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ITEMS, RARITA_COLOR, ricavoVendita } from "@/lib/data/items";
import type { Item, EquipSlots } from "@/lib/data/items";
import type { Personaggio } from "@/lib/personaggi";
import { formatBonus } from "@/components/Condivisi/Formulario";
import { FinestraScorrevole } from "@/components/UI/Adattivi";
import { IconaValuta } from "@/components/UI/IconaValuta";
import { Bottone, IconaOggetto, M } from "@/components/UI/Pannelli";
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";

/** Un pulsante della scheda oggetto; senza colore è oro */
export interface PopUpAzione {
  label: string;
  colore?: string;
  onPress: () => void;
}

/** Riga in più nelle informazioni */
export interface PopUpInfoExtra {
  label: string;
  valore: string;
}

interface PopUpProps {
  visible: boolean;
  item: Item | null;             // senza oggetto la finestra non si mostra
  azioni?: PopUpAzione[];
  onClose: () => void;
  extraInfo?: PopUpInfoExtra[];
  personaggio?: Personaggio;     // con slotKey mostra il confronto con ciò che si indossa
  slotKey?: keyof EquipSlots;
}

type ChiaveStat =
  | "bonus_for" | "bonus_int" | "bonus_vel" | "bonus_cos" | "bonus_luk"
  | "bonus_hp"  | "bonus_man" | "bonus_vig"
  | "cura_hp"   | "recupero_mana" | "recupero_vigore";

const STAT: { key: ChiaveStat; label: string }[] = [
  { key: "bonus_for", label: "Forza" }, { key: "bonus_int", label: "Intelligenza" }, { key: "bonus_vel", label: "Velocità" },
  { key: "bonus_cos", label: "Costituzione" }, { key: "bonus_luk", label: "Fortuna" },
  { key: "bonus_hp", label: "Vita" }, { key: "bonus_man", label: "Mana" }, { key: "bonus_vig", label: "Vigore" },
  { key: "cura_hp", label: "Cura vita" }, { key: "recupero_mana", label: "Cura mana" }, { key: "recupero_vigore", label: "Cura vigore" },
];

// Scrive un numero con il segno; una lineetta se è zero
function conSegno(n: number): string {
  return n === 0 ? "–" : n > 0 ? `+${n}` : String(n);
}

// Velo scuro con una finestra al centro; con "tocca" si chiude toccando ovunque
function Finestra({ visible, onClose, tocca = false, children }: { visible: boolean; onClose: () => void; tocca?: boolean; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {tocca ? <Pressable style={s.velo} onPress={onClose} accessibilityLabel="Chiudi">{children}</Pressable> : <View style={s.velo}>{children}</View>}
    </Modal>
  );
}

// Riga delle statistiche: valore dell'oggetto e, se c'è un confronto, valore indossato e differenza
function RigaStat({ label, val, indossato }: { label: string; val: number; indossato: number | null }) {
  if (!val && !indossato) return null;
  const diff = val - (indossato ?? 0);
  return (
    <View style={s.rigaStat}>
      <Text style={[s.testo, s.cresce]}>{label}</Text>
      <Text style={s.numero}>{conSegno(val)}</Text>
      {indossato !== null && (
        <>
          <Text style={[s.numero, { color: M.NOTA }]}>{conSegno(indossato)}</Text>
          <Text style={[s.numero, { color: diff > 0 ? M.VERDE : diff < 0 ? M.ROSSO : M.NOTA }]}>{diff ? `${conSegno(diff)} ${diff > 0 ? "↑" : "↓"}` : "="}</Text>
        </>
      )}
    </View>
  );
}

// Scheda di un oggetto: statistiche, confronto con quello indossato, effetto, valore e pulsanti
export default function PopUp({ visible, item, azioni = [], onClose, extraInfo, personaggio, slotKey }: PopUpProps) {
  const orizzontale = useOrizzontale();
  if (!item) return null;
  const colore = RARITA_COLOR[item.rarita] ?? P.GOLD, ricavo = ricavoVendita(item);
  const idIndossato = personaggio && slotKey ? personaggio.equip[slotKey] : null;
  const indossato = idIndossato ? ITEMS.find((i) => i.id === idIndossato) ?? null : null;
  const conStat = STAT.some(({ key }) => item[key] || indossato?.[key]);
  return (
    <Finestra visible={visible} onClose={onClose}>
      <View style={[s.finestra, { borderColor: colore }, orizzontale && s.finestraLarga]}>
        <View style={[s.testa, orizzontale && s.testaOrizzontale]}>
          <IconaOggetto item={item} lato={norm(orizzontale ? 76 : 60)} />
          <View style={orizzontale ? s.centrata : s.cresce}>
            <Text style={[s.nome, orizzontale && s.alCentro]}>{item.nome}</Text>
            <Text style={[s.nota, orizzontale && s.alCentro]}><Text style={{ color: colore, fontWeight: "700" }}>{item.rarita}</Text>  {item.categoria.charAt(0) + item.categoria.slice(1).toLowerCase()}</Text>
            {item.livello_min > 1 && <Text style={[s.nota, orizzontale && s.alCentro]}>Richiede il livello {item.livello_min}</Text>}
          </View>
        </View>

        <View style={[s.corpo, orizzontale && s.cresce]}>
          <ScrollView style={s.scorri} contentContainerStyle={{ gap: norm(8) }} showsVerticalScrollIndicator={false}>
            {conStat && (
              <View style={s.blocco}>
                {indossato && (
                  <>
                    <Text style={s.nota}>Confronto con: {indossato.nome}</Text>
                    <View style={s.rigaStat}>
                      <Text style={[s.nota, s.cresce]}> </Text>
                      <Text style={[s.nota, s.colonna]}>Questo</Text>
                      <Text style={[s.nota, s.colonna]}>Indossi</Text>
                      <Text style={[s.nota, s.colonna]}>Cambia</Text>
                    </View>
                  </>
                )}
                {STAT.map(({ key, label }) => <RigaStat key={key} label={label} val={item[key] ?? 0} indossato={indossato ? indossato[key] ?? 0 : null} />)}
              </View>
            )}
            {!!item.effetto && <View style={s.blocco}><Text style={s.testo}>{item.effetto}</Text></View>}
            <View style={[s.blocco, s.rigaValore]}>
              <Text style={[s.testo, s.cresce]}>Vendendolo ricevi</Text>
              <Text style={s.numero}>{ricavo.oro || ricavo.argento}</Text>
              <IconaValuta valuta={ricavo.oro ? "oro" : "argento"} lato={norm(16)} />
            </View>
            {extraInfo?.map((info) => (
              <View style={[s.blocco, s.rigaValore]} key={info.label}>
                <Text style={[s.nota, s.cresce]}>{info.label}</Text>
                <Text style={s.testo}>{info.valore}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={s.bottoni}>
            {azioni.map((a) => <Bottone key={a.label} testo={a.label} colore={a.colore} stile={s.meta} onPress={a.onPress} />)}
          </View>
          <Bottone testo="Chiudi" colore={M.SPENTO} stile={s.intero} onPress={onClose} />
        </View>
      </View>
    </Finestra>
  );
}

export interface InfoPopUpProps {
  visible: boolean;
  titolo: string;
  descrizione: string;
  emoji?: string;   // disegno in alto
  item?: Item;      // in alternativa, l'oggetto di cui si parla
  tipo?: string;    // per esempio "Offensiva"
  livello?: number; // livello richiesto
  onClose: () => void;
}

// Informazione breve: titolo e testo, si chiude toccando
export function InfoPopUp({ visible, titolo, descrizione, emoji, item, tipo, livello, onClose }: InfoPopUpProps) {
  const dettagli = [tipo, livello !== undefined ? `Livello ${livello}` : ""].filter(Boolean).join(", ");
  return (
    <Finestra visible={visible} onClose={onClose} tocca>
      <View style={[s.finestra, s.avviso]}>
        {item ? <IconaOggetto item={item} lato={norm(56)} /> : emoji ? <Text style={s.emoji}>{emoji}</Text> : null}
        <Text style={s.titolo}>{titolo}</Text>
        {!!dettagli && <Text style={s.dettagli}>{dettagli}</Text>}
        <Text style={[s.testo, s.alCentro]}>{descrizione}</Text>
        <Text style={s.nota}>Tocca per chiudere</Text>
      </View>
    </Finestra>
  );
}

export interface ComingSoonPopUpProps {
  visible: boolean;
  onClose: () => void;
  emoji?: string;
  titolo?: string;
  messaggio?: string;
}

// Avviso per una funzione non ancora pronta
export function ComingSoonPopUp({ visible, onClose, emoji = "⏳", titolo = "In arrivo", messaggio = "Questa funzione arriverà in un prossimo aggiornamento." }: ComingSoonPopUpProps) {
  return <InfoPopUp visible={visible} titolo={titolo} descrizione={messaggio} emoji={emoji} onClose={onClose} />;
}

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

// Domanda con conferma e annulla, per le azioni che non si possono disfare
export function ConfirmPopUp({ visible, titolo, corpo, labelConferma = "Conferma", labelAnnulla = "Annulla", loading = false, colorConferma = M.ROSSO, onConferma, onAnnulla }: ConfirmPopUpProps) {
  return (
    <Finestra visible={visible} onClose={onAnnulla}>
      <FinestraScorrevole>
        <View style={[s.finestra, s.avviso, { borderColor: colorConferma }]}>
          <Text style={s.titolo}>{titolo}</Text>
          <Text style={[s.testo, s.alCentro]}>{corpo}</Text>
          <View style={s.bottoni}>
            <Bottone testo={labelAnnulla} colore={M.SPENTO} spento={loading} stile={s.meta} onPress={onAnnulla} />
            <Bottone testo={loading ? "Un momento" : labelConferma} colore={colorConferma} spento={loading} stile={s.meta} onPress={onConferma} />
          </View>
        </View>
      </FinestraScorrevole>
    </Finestra>
  );
}

export interface ItemPickerEntry {
  item: Item;
  invIdx?: number;
  badge?: string;      // per esempio "↑" se è migliore di quello indossato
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

// Elenco da cui scegliere un oggetto
export function ItemPickerPopUp({ visible, titolo, sottotitolo, items, emptyMessage = "Nessun oggetto disponibile.", onSelect, onClose }: ItemPickerPopUpProps) {
  return (
    <Finestra visible={visible} onClose={onClose}>
      <View style={s.finestra}>
        <Text style={s.titolo}>{titolo}</Text>
        {sottotitolo ? <Text style={[s.nota, s.alCentro]}>{sottotitolo}</Text> : null}
        <ScrollView style={s.scorri} contentContainerStyle={{ gap: norm(6) }} showsVerticalScrollIndicator={false}>
          {items.length === 0 && <Text style={[s.testo, s.alCentro, { paddingVertical: norm(18) }]}>{emptyMessage}</Text>}
          {items.map(({ item, invIdx, badge, badgeColor }, i) => (
            <Pressable key={`${item.id}-${i}`} style={({ pressed }) => [s.voce, pressed && { borderColor: P.GOLD }]} onPress={() => onSelect(item, invIdx)} accessibilityRole="button" accessibilityLabel={`${item.nome}, ${item.rarita}${badge ? ", migliore di quello indossato" : ""}`}>
              <IconaOggetto item={item} lato={norm(42)} />
              <View style={s.cresce}>
                <Text style={s.nomeVoce} numberOfLines={1}>{item.nome}</Text>
                <Text style={[s.nota, { color: RARITA_COLOR[item.rarita] ?? M.NOTA, fontWeight: "700" }]}>{item.rarita}</Text>
                <Text style={s.bonus} numberOfLines={1}>{formatBonus(item)}</Text>
              </View>
              {badge ? <Text style={[s.badge, { color: badgeColor ?? M.VERDE }]}>{badge}</Text> : null}
            </Pressable>
          ))}
        </ScrollView>
        <Bottone testo="Chiudi" colore={M.SPENTO} stile={s.intero} onPress={onClose} />
      </View>
    </Finestra>
  );
}

const s = StyleSheet.create({
  velo:       { flex: 1, justifyContent: "center", alignItems: "center", padding: norm(16), backgroundColor: "rgba(8,7,14,0.85)" },
  finestra:   { width: "100%", maxWidth: norm(400), maxHeight: "100%", padding: norm(16), gap: norm(10), borderWidth: 2, borderColor: P.GOLD, borderRadius: norm(10), backgroundColor: M.RIQUADRO },
  finestraLarga: { flexDirection: "row", maxWidth: norm(600), gap: norm(16) },
  avviso:     { alignItems: "center", maxWidth: norm(360) },
  testa:      { flexDirection: "row", alignItems: "center", gap: norm(12) },
  testaOrizzontale: { width: norm(150), flexDirection: "column", justifyContent: "center" },
  centrata:   { width: "100%", gap: norm(2) },
  cresce:     { flex: 1 },
  corpo:      { flexShrink: 1, gap: norm(10) },
  scorri:     { width: "100%", flexGrow: 0, flexShrink: 1 },
  nome:       { color: P.TEXT, fontSize: norm(17), fontWeight: "900" },
  titolo:     { color: P.GOLD_LT, fontSize: norm(17), fontWeight: "900", textAlign: "center" },
  testo:      { color: P.TEXT, fontSize: norm(13.5), lineHeight: norm(19) },
  nota:       { color: M.NOTA, fontSize: norm(12) },
  dettagli:   { color: P.GOLD_LT, fontSize: norm(12.5), fontWeight: "700" },
  alCentro:   { textAlign: "center" },
  emoji:      { fontSize: norm(36) },
  blocco:     { paddingHorizontal: norm(10), paddingVertical: norm(8), borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.06)" },
  rigaStat:   { flexDirection: "row", alignItems: "center", minHeight: norm(25) },
  colonna:    { minWidth: norm(56), textAlign: "right" },
  numero:     { minWidth: norm(56), color: P.TEXT, fontSize: norm(13.5), fontWeight: "800", textAlign: "right" },
  rigaValore: { flexDirection: "row", alignItems: "center", gap: norm(5) },
  bottoni:    { flexDirection: "row", flexWrap: "wrap", gap: norm(8), width: "100%" },
  meta:       { flexBasis: "42%" },
  intero:     { flexGrow: 0, width: "100%" },
  voce:       { flexDirection: "row", alignItems: "center", gap: norm(10), padding: norm(8), borderWidth: 2, borderColor: "#38332E", borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.04)" },
  nomeVoce:   { color: P.TEXT, fontSize: norm(14), fontWeight: "800" },
  bonus:      { color: M.VERDE, fontSize: norm(12), fontWeight: "700" },
  badge:      { fontSize: norm(20), fontWeight: "900" },
});
