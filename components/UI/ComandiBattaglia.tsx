import React, { useState } from "react";
import { Image, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { iconaPng, type Icona } from "@/lib/game/icone";

const NITIDA = Platform.OS === "web" ? ({ imageRendering: "pixelated" } as object) : null;

export type Fase = "attacco" | "difesa";
export type TipoPozione = "hp" | "vig" | "mana";
// Una mossa dell'elenco abilità: razziale o magia
export type Mossa = { chiave: string; nome: string; nota: string; colore: string; spenta: boolean; usa: () => void };
type Props = {
  fase: Fase; fermo: boolean; auto: boolean; messaggio: string; domanda: string;
  note: { attacca: string; para: string; schiva: string }; pozioni: Record<TipoPozione, number>; mosse: Mossa[];
  attacca: () => void; cambiaAuto: () => void; difendi: (tipo: "parare" | "schivare") => void; bevi: (tipo: TipoPozione) => void; fuggi: () => void;
};

// Pulsante grande con icona, nome e una riga di dettaglio
function Pulsante({ icona, testo, nota, colore, spento, onPress, onLongPress }: { icona: Icona; testo: string; nota?: string; colore: string; spento: boolean; onPress: () => void; onLongPress?: () => void }) {
  return (
    <TouchableOpacity style={[s.pulsante, { borderColor: colore, backgroundColor: colore + "2E" }, spento && s.spento]} onPress={onPress} onLongPress={onLongPress} delayLongPress={600} disabled={spento} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={testo}>
      <Image source={{ uri: iconaPng(icona) }} style={[s.icona, NITIDA]} fadeDuration={0} />
      <View style={s.testi}>
        <Text style={s.testo} numberOfLines={1}>{testo}</Text>
        {!!nota && <Text style={s.nota} numberOfLines={1}>{nota}</Text>}
      </View>
    </TouchableOpacity>
  );
}

// Oggetto rapido: icona della pozione e quante ne restano
function Rapido({ tipo, quante, spento, onPress }: { tipo: TipoPozione; quante: number; spento: boolean; onPress: () => void }) {
  const nome = { hp: "HP", vig: "Vigore", mana: "Mana" }[tipo];
  return (
    <TouchableOpacity style={[s.rapido, spento && s.spento]} onPress={onPress} disabled={spento} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={`Pozione ${nome}, ne hai ${quante}`}>
      <Image source={{ uri: iconaPng(tipo) }} style={[s.iconaRapida, NITIDA]} fadeDuration={0} />
      <Text style={s.quante}>x{quante}</Text>
    </TouchableOpacity>
  );
}

// Comandi della battaglia: messaggio, attacco e abilità, parata e schivata, oggetti rapidi e fuga.
// Restano sempre tutti visibili; quelli che non servono in questo turno sono spenti
export function ComandiBattaglia({ fase, fermo, auto, messaggio, domanda, note, pozioni, mosse, attacca, cambiaAuto, difendi, bevi, fuggi }: Props) {
  const [aperte, setAperte] = useState(false); // elenco delle abilità aperto
  const noAttacco = fermo || fase !== "attacco", noDifesa = fermo || fase !== "difesa", elenco = aperte && !noAttacco;

  return (
    <>
      <View style={s.messaggio} accessibilityLiveRegion="polite">
        <Text style={s.messaggioTxt} numberOfLines={2}>{messaggio}</Text>
        <Text style={s.domanda} numberOfLines={1}>{fermo ? " " : domanda}</Text>
      </View>
      <View style={s.zona}>
        <View style={[s.righe, elenco && s.nascoste]} pointerEvents={elenco ? "none" : "auto"}>
          <View style={s.riga}>
            <Pulsante icona="attacca" testo={auto ? "Auto" : "Attacca"} nota={auto ? "Tieni premuto per fermare" : note.attacca} colore={auto ? "#E8C84A" : "#C8503F"} spento={noAttacco && !auto} onPress={auto ? cambiaAuto : attacca} onLongPress={cambiaAuto} />
            <Pulsante icona="abilita" testo="Abilità" nota={`${mosse.filter((m) => !m.spenta).length} pronte`} colore="#9B6BE0" spento={noAttacco} onPress={() => setAperte(true)} />
          </View>
          <View style={s.riga}>
            <Pulsante icona="para" testo="Para" nota={note.para} colore="#4A86C8" spento={noDifesa} onPress={() => difendi("parare")} />
            <Pulsante icona="schiva" testo="Schiva" nota={note.schiva} colore="#3FA36A" spento={noDifesa} onPress={() => difendi("schivare")} />
          </View>
          <View style={s.riga}>
            <View style={s.rapidi}>
              {(["hp", "vig", "mana"] as const).map((t) => <Rapido key={t} tipo={t} quante={pozioni[t]} spento={noAttacco || !pozioni[t]} onPress={() => bevi(t)} />)}
            </View>
            <Pulsante icona="fuga" testo="Fuggi" colore="#A89A7A" spento={fermo} onPress={fuggi} />
          </View>
        </View>
        {elenco && (
          <View style={s.elenco}>
            <ScrollView style={s.scorri} contentContainerStyle={s.mosse} showsVerticalScrollIndicator={false}>
              {mosse.map((m) => (
                <TouchableOpacity key={m.chiave} style={[s.mossa, { borderColor: m.colore, backgroundColor: m.colore + "2E" }, m.spenta && s.spento]} disabled={m.spenta} onPress={() => { setAperte(false); m.usa(); }} activeOpacity={0.7} accessibilityRole="button">
                  <Text style={s.testo} numberOfLines={1}>{m.nome}</Text>
                  <Text style={s.nota} numberOfLines={1}>{m.nota}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={s.indietro} onPress={() => setAperte(false)} accessibilityRole="button"><Text style={s.indietroTxt}>Indietro</Text></TouchableOpacity>
          </View>
        )}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  messaggio:    { minHeight: norm(64), justifyContent: "center", paddingHorizontal: norm(12), paddingVertical: norm(8), gap: norm(3), borderWidth: 2, borderColor: P.GOLD, borderRadius: norm(8), backgroundColor: "#14121C" },
  messaggioTxt: { color: P.TEXT, fontSize: norm(13), lineHeight: norm(18), fontWeight: "600" },
  domanda:      { color: P.GOLD_LT, fontSize: norm(12), fontWeight: "700" },
  zona:         { position: "relative" },
  righe:        { gap: norm(7) },
  nascoste:     { opacity: 0 },
  riga:         { flexDirection: "row", gap: norm(7) },
  pulsante:     { flex: 1, minHeight: norm(52), flexDirection: "row", alignItems: "center", gap: norm(8), paddingHorizontal: norm(10), borderWidth: 2, borderRadius: norm(8) },
  spento:       { opacity: 0.35 },
  icona:        { width: norm(32), height: norm(32) },
  testi:        { flex: 1 },
  testo:        { color: P.TEXT, fontSize: norm(14), fontWeight: "800" },
  nota:         { color: "#BDB6A8", fontSize: norm(10), marginTop: 1 },
  rapidi:       { flex: 1, flexDirection: "row", gap: norm(5) },
  rapido:       { flex: 1, minHeight: norm(52), alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#5A5148", borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.05)" },
  iconaRapida:  { width: norm(27), height: norm(27) },
  quante:       { color: P.TEXT, fontSize: norm(10), fontWeight: "800" },
  elenco:       { ...StyleSheet.absoluteFillObject, gap: norm(7) },
  scorri:       { flex: 1 },
  mosse:        { flexDirection: "row", flexWrap: "wrap", gap: norm(7) },
  mossa:        { flexBasis: "45%", flexGrow: 1, minHeight: norm(48), justifyContent: "center", paddingHorizontal: norm(10), borderWidth: 2, borderRadius: norm(8) },
  indietro:     { minHeight: norm(40), alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#5A5148", borderRadius: norm(8) },
  indietroTxt:  { color: P.TEXT, fontSize: norm(13), fontWeight: "700" },
});
