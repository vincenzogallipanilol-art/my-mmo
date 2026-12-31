import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { P } from "@/src/theme";

// ─────────────────────────────────────────────────────────────
// MODULI — pulsanti, campi e stili usati in tutto il pannello admin
// ─────────────────────────────────────────────────────────────

export const TENUE = "#B5AC9C";
export type Voce = { id: string; nome: string };

// Pulsante del pannello
export function Pulsante({ testo, onPress, pieno = false, spento = false }: { testo: string; onPress: () => void; pieno?: boolean; spento?: boolean }) {
  return (
    <TouchableOpacity style={[s.pulsante, pieno && s.pieno, spento && { opacity: 0.45 }]} onPress={onPress} disabled={spento} accessibilityRole="button">
      <Text style={[s.pulsanteTesto, pieno && { color: P.BG }]}>{testo}</Text>
    </TouchableOpacity>
  );
}

// Campo di testo con etichetta; con "righe" diventa un riquadro, con "voci" suggerisce mentre si scrive
export function Campo({ nome, valore, onCambia, onEsci, righe, voci, numerico }: { nome: string; valore: string; onCambia: (v: string) => void; onEsci?: () => void; righe?: number; voci?: string[]; numerico?: boolean }) {
  const elenco = voci ? `voci-${nome}` : undefined;
  return (
    <label style={css.etichetta}>
      {nome}
      {righe ? <textarea aria-label={nome} style={css.campo} rows={righe} value={valore} onChange={(e) => onCambia(e.target.value)} />
        : <input aria-label={nome} style={css.campo} value={valore} list={elenco} inputMode={numerico ? "numeric" : undefined} autoComplete="off" onBlur={onEsci} onChange={(e) => onCambia(numerico ? e.target.value.replace(/\D/g, "") : e.target.value)} />}
      {voci && <datalist id={elenco}>{voci.map((v) => <option key={v} value={v} />)}</datalist>}
    </label>
  );
}

// Menu a tendina con etichetta; mostra anche un valore che non è nell'elenco, per non perderlo
export function Tendina({ nome, valore, voci, vuoto, onCambia }: { nome: string; valore: string; voci: Voce[]; vuoto?: string; onCambia: (v: string) => void }) {
  return (
    <label style={css.etichetta}>
      {nome}
      <select aria-label={nome} style={css.campo} value={valore} onChange={(e) => onCambia(e.target.value)}>
        {vuoto !== undefined && <option value="">{vuoto}</option>}
        {valore && !voci.some((v) => v.id === valore) && <option value={valore}>{valore}</option>}
        {voci.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
      </select>
    </label>
  );
}

// Sezione che si apre e si chiude
export function Sezione({ titolo, aperta = false, children }: { titolo: string; aperta?: boolean; children: React.ReactNode }) {
  const [vista, setVista] = useState(aperta);
  return (
    <View style={s.sezione}>
      <TouchableOpacity onPress={() => setVista(!vista)} style={s.sezioneTesta} accessibilityRole="button" accessibilityState={{ expanded: vista }}>
        <Text style={s.sezioneTitolo}>{titolo}</Text>
        <Text style={s.sezioneTitolo}>{vista ? "−" : "+"}</Text>
      </TouchableOpacity>
      {vista && children}
    </View>
  );
}

// Stili dei campi HTML, che non passano da StyleSheet
export const css: Record<string, React.CSSProperties> = {
  campi:     { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 150px), 1fr))", gap: 12 },
  etichetta: { display: "flex", flexDirection: "column", gap: 4, minWidth: 0, color: TENUE, fontSize: 13, fontFamily: "system-ui, sans-serif" },
  campo:     { boxSizing: "border-box", width: "100%", minHeight: 40, padding: "8px 10px", borderRadius: 6, border: "1px solid #4A4236", background: "#141217", color: P.TEXT, fontSize: 16, fontFamily: "inherit", colorScheme: "dark", resize: "vertical" },
  spunta:    { display: "flex", alignItems: "center", gap: 8, minHeight: 40, color: P.TEXT, fontSize: 15, fontFamily: "system-ui, sans-serif", cursor: "pointer" },
};

export const s = StyleSheet.create({
  schermo:       { flex: 1, backgroundColor: P.BG },
  centro:        { alignItems: "center", justifyContent: "center", gap: 16, padding: 24 },
  titolo:        { color: P.GOLD_LT, fontSize: 18, fontWeight: "700", flexShrink: 1 },
  testo:         { color: P.TEXT, fontSize: 14 },
  nota:          { color: TENUE, fontSize: 13 },
  errore:        { color: "#F08A7E", fontSize: 14 },
  esito:         { paddingHorizontal: 16, paddingVertical: 8, fontSize: 14 },
  barra:         { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: P.BORDER, backgroundColor: P.PANEL },
  corpo:         { flex: 1, flexDirection: "row", minHeight: 0 },
  colonna:       { flex: 1, padding: 16, gap: 10 },
  lato:          { flexGrow: 0, flexShrink: 0, flexBasis: 300, borderRightWidth: 1, borderRightColor: P.BORDER },
  contenuto:     { padding: 16, gap: 20, paddingBottom: 60 },
  affiancati:    { flexDirection: "row", gap: 28, maxWidth: 1200 },
  gruppo:        { gap: 14 },
  cornice:       { alignItems: "center", paddingVertical: 10, borderRadius: 8, backgroundColor: "#141217" },
  pulsante:      { minHeight: 40, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", borderRadius: 6, borderWidth: 1, borderColor: P.GOLD },
  pieno:         { backgroundColor: P.GOLD },
  pulsanteTesto: { color: P.GOLD_LT, fontSize: 14, fontWeight: "700" },
  voce:          { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 6, gap: 2 },
  voceAperta:    { backgroundColor: "rgba(201,168,76,0.14)" },
  voceNome:      { color: P.TEXT, fontSize: 15, fontWeight: "600" },
  servizi:       { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  servizio:      { minHeight: 34, paddingHorizontal: 12, justifyContent: "center", borderRadius: 17, borderWidth: 1, borderColor: "#4A4236" },
  servizioAttivo: { borderColor: P.GOLD_LT, backgroundColor: "rgba(201,168,76,0.14)" },
  schede:        { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 10, backgroundColor: P.PANEL },
  riga:          { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap: 8 },
  sezione:       { gap: 12, borderTopWidth: 1, borderTopColor: P.BORDER },
  sezioneTesta:  { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 44 },
  sezioneTitolo: { color: P.GOLD_LT, fontSize: 15, fontWeight: "700" },
});
