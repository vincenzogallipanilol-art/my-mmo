// ─────────────────────────────────────────────────────────────────────────────
// theme.ts — unica fonte di verità per colori e stili condivisi
// Importare in tutte le schermate al posto delle costanti locali
// ─────────────────────────────────────────────────────────────────────────────

import { StyleSheet } from "react-native";

// Palette colori globale dell'app
export const C = {
  BG:     "#0A0A0A",               // sfondo principale di tutte le schermate
  PANEL:  "#111111",               // card e pannelli rialzati
  PANEL2: "#161616",               // pannello secondario (livello intermedio)
  GOLD:   "#D4AF37",               // colore oro — accent principale
  DIAM:   "#00BFFF",               // colore diamante — valuta premium
  BORDER: "rgba(212,175,55,0.25)", // bordo oro semitrasparente standard
  TEXT:   "#F5F5F5",               // testo principale su sfondi scuri
  DIM:    "#666666",               // testo disabilitato / secondario
  VERDE:  "#27AE60",               // successo, HP, bonus positivo
  ROSSO:  "#E74C3C",               // danno, errore, malus
  BLU:    "#3498DB",               // mana, info
  GIALLO: "#F1C40F",               // vigore, avviso
  VIOLA:  "#8E44AD",               // magia, elementi arcani
  PLAT:   "#C0C0C0",               // argento, oggetti comuni
} as const;

// Stile sottotab condiviso — usato da Eroe, Missioni, Store, Inventario
export const tabStyles = StyleSheet.create({
  // Contenitore della riga di pulsanti tab
  row: {
    flexDirection:    "row",
    backgroundColor:  C.PANEL,
    borderRadius:     10,
    marginHorizontal: 16,
    marginBottom:     12,
    padding:          4,
  },
  // Singolo pulsante tab inattivo
  btn: {
    flex:            1,
    paddingVertical: 8,
    alignItems:      "center",
    borderRadius:    8,
  },
  // Pulsante tab attivo
  btnActive: {
    backgroundColor: C.BG,
    borderWidth:     1,
    borderColor:     C.BORDER,
  },
  // Etichetta tab inattiva
  label: {
    fontSize:      12,
    color:         C.DIM,
    fontWeight:    "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  // Etichetta tab attiva
  labelActive: {
    color: C.GOLD,
  },
});

// Card standard riutilizzabile in Store, Quest, Inventario, Eroe
export const cardStyles = StyleSheet.create({
  // Contenitore card principale
  card: {
    backgroundColor: C.PANEL,
    borderRadius:    12,
    borderWidth:     1,
    borderColor:     C.BORDER,
    padding:         12,
    marginBottom:    8,
  },
  // Titolo card
  cardTitle: {
    color:      C.TEXT,
    fontSize:   14,
    fontWeight: "700",
  },
  // Sottotitolo card
  cardSub: {
    color:     C.DIM,
    fontSize:  12,
    marginTop: 2,
  },
});