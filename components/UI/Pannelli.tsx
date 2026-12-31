import React from "react";
import { Image, Platform, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import type { Item } from "@/lib/data/items";
import { getIconaItem, RARITA_COLOR } from "@/lib/data/items";
import { iconaPng, type Icona } from "@/lib/game/icone";
import { oggettoPng } from "@/lib/game/iconeOggetti";
import { tipoPozione } from "@/lib/logic/pozioni";
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";

// Colori dei menu, gli stessi della battaglia
export const M = {
  FONDO:   "#0C0B12", // sfondo delle schermate
  RIQUADRO: "#14121C", // pannelli e finestre
  SPENTO:  "#5A5148", // bordo di ciò che è vuoto o secondario
  NOTA:    "#BDB6A8", // testo secondario, leggibile sul fondo scuro
  ROSSO:   "#E0604E", // vita, forza, vendita
  BLU:     "#6CA6E8", // mana, intelligenza
  VERDE:   "#5FC083", // vigore, bonus, conferma
  VIOLA:   "#B48CF0", // magia
  GIALLO:  "#E8C84A", // fortuna, avvisi
} as const;

const NITIDA = Platform.OS === "web" ? ({ imageRendering: "pixelated" } as object) : null;

// Icona in pixel art presa dai disegni della battaglia
export function Disegno({ icona, lato }: { icona: Icona; lato: number }) {
  return <Immagine png={iconaPng(icona)} lato={lato} />;
}

// Riquadro con bordo spesso, titolo in alto e, se serve, qualcosa a destra del titolo
export function Pannello({ titolo, destra, colore = P.GOLD, stile, children }: { titolo?: string; destra?: React.ReactNode; colore?: string; stile?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  return (
    <View style={[s.pannello, { borderColor: colore }, stile]}>
      {!!titolo && (
        <View style={s.testa}>
          <Text style={s.titolo} accessibilityRole="header">{titolo}</Text>
          {typeof destra === "string" ? <Text style={s.destra}>{destra}</Text> : destra}
        </View>
      )}
      {children}
    </View>
  );
}

// Barra orizzontale con nome e valore, per vita, mana, vigore ed esperienza
export function Barra({ nome, val, max, colore }: { nome: string; val: number; max: number; colore: string }) {
  const parte = max > 0 ? Math.round(Math.max(0, Math.min(1, val / max)) * 100) : 0;
  return (
    <View style={s.barra} accessible accessibilityLabel={`${nome}: ${Math.round(val)} su ${max}`}>
      <View style={s.barraTesta}>
        <Text style={[s.barraNome, { color: colore }]}>{nome}</Text>
        <Text style={s.barraVal}>{Math.round(val)}/{max}</Text>
      </View>
      <View style={s.canale}><View style={{ height: "100%", width: `${parte}%`, backgroundColor: colore }} /></View>
    </View>
  );
}

// Pulsante con bordo e fondo del colore scelto
export function Bottone({ testo, colore = P.GOLD, spento = false, stile, onPress }: { testo: string; colore?: string; spento?: boolean; stile?: StyleProp<ViewStyle>; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [s.bottone, { borderColor: colore, backgroundColor: colore + "2E" }, spento && s.spento, pressed && s.premuto, stile]} onPress={onPress} disabled={spento} accessibilityRole="button" accessibilityState={{ disabled: spento }}>
      <Text style={s.bottoneTxt}>{testo}</Text>
    </Pressable>
  );
}

// Pulsante piccolo per filtri e ordinamenti; "attivo" lo accende
export function Scelta({ testo, attivo, descrizione, onPress }: { testo: string; attivo: boolean; descrizione?: string; onPress: () => void }) {
  return (
    <Pressable style={[s.scelta, attivo && s.sceltaAttiva]} onPress={onPress} hitSlop={4} accessibilityRole="button" accessibilityLabel={descrizione ?? testo} accessibilityState={{ selected: attivo }}>
      <Text style={[s.sceltaTxt, attivo && { color: P.GOLD_LT }]}>{testo}</Text>
    </Pressable>
  );
}

// Schede in cima a una schermata, con icona e nome
export function Schede<T extends string>({ voci, attiva, cambia }: { voci: { id: T; nome: string; icona: React.ReactNode }[]; attiva: T; cambia: (id: T) => void }) {
  const orizzontale = useOrizzontale();
  return (
    <View style={s.schede} accessibilityRole="tablist">
      {voci.map((v) => (
        <Pressable key={v.id} style={[s.scheda, orizzontale && s.schedaOrizzontale, attiva === v.id && s.schedaAttiva]} onPress={() => cambia(v.id)} accessibilityRole="tab" accessibilityState={{ selected: attiva === v.id }}>
          <View style={attiva !== v.id && s.iconaSpenta}>{v.icona}</View>
          <Text style={[s.schedaTxt, attiva === v.id && { color: P.GOLD_LT }]} numberOfLines={1}>{v.nome}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// Immagine in pixel art già pronta, ingrandita senza sfocarla
export function Immagine({ png, lato }: { png: string; lato: number }) {
  return <Image source={{ uri: png }} style={[{ width: lato, height: lato }, NITIDA]} fadeDuration={0} />;
}

// Casella quadrata di un oggetto, con il bordo della sua rarità; dove manca il disegno resta l'emoji
export function IconaOggetto({ item, lato }: { item: Item; lato: number }) {
  const colore = RARITA_COLOR[item.rarita] ?? M.SPENTO, pozione = tipoPozione(item), png = pozione ? null : oggettoPng(item);
  return (
    <View style={[s.oggetto, { width: lato, height: lato, borderColor: colore, backgroundColor: colore + "2E" }]}>
      {pozione ? <Disegno icona={pozione} lato={Math.round(lato * 0.72)} /> : png ? <Immagine png={png} lato={Math.round(lato * 0.78)} /> : <Text style={{ fontSize: Math.round(lato * 0.5), lineHeight: Math.round(lato * 0.66) }}>{getIconaItem(item)}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  pannello:   { padding: norm(12), gap: norm(10), borderWidth: 2, borderRadius: norm(8), backgroundColor: M.RIQUADRO },
  testa:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: norm(8) },
  titolo:     { flexShrink: 1, color: P.GOLD_LT, fontSize: norm(14), fontWeight: "800" },
  destra:     { color: M.NOTA, fontSize: norm(11.5), fontWeight: "600" },
  barra:      { gap: norm(3) },
  barraTesta: { flexDirection: "row", justifyContent: "space-between" },
  barraNome:  { fontSize: norm(12), fontWeight: "800" },
  barraVal:   { color: P.TEXT, fontSize: norm(12), fontWeight: "700" },
  canale:     { height: norm(9), borderWidth: 1, borderColor: M.SPENTO, borderRadius: norm(3), backgroundColor: "#000", overflow: "hidden" },
  bottone:    { minHeight: 44, flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: norm(12), borderWidth: 2, borderRadius: norm(8) },
  bottoneTxt: { color: P.TEXT, fontSize: norm(13.5), fontWeight: "800", textAlign: "center" },
  spento:     { opacity: 0.4 },
  premuto:    { opacity: 0.7 },
  scelta:     { minHeight: norm(34), justifyContent: "center", paddingHorizontal: norm(8), borderWidth: 2, borderColor: M.SPENTO, borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.05)" },
  sceltaAttiva: { borderColor: P.GOLD, backgroundColor: P.GOLD + "2E" },
  sceltaTxt:  { color: P.TEXT, fontSize: norm(12), fontWeight: "700", textAlign: "center" },
  schede:     { flexDirection: "row", gap: norm(6), paddingHorizontal: norm(10), paddingVertical: norm(8), backgroundColor: M.FONDO, borderBottomWidth: 2, borderBottomColor: P.GOLD },
  scheda:     { flex: 1, alignItems: "center", justifyContent: "center", gap: norm(2), paddingVertical: norm(5), borderWidth: 2, borderColor: "transparent", borderRadius: norm(8) },
  schedaOrizzontale: { flexDirection: "row", gap: norm(7), paddingVertical: norm(2) },
  schedaAttiva: { borderColor: P.GOLD, backgroundColor: P.GOLD + "2E" },
  schedaTxt:  { color: M.NOTA, fontSize: norm(12), fontWeight: "700" },
  iconaSpenta: { opacity: 0.6 },
  oggetto:    { alignItems: "center", justifyContent: "center", borderWidth: 2, borderRadius: norm(8) },
});
