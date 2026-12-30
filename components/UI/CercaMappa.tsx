import React, { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { STEMMI, type LuogoSpeciale, type Regione } from "@/lib/data/alyseum";
import type { Luogo } from "@/lib/data/Mappa";
import { FASCE, nellaFascia, semplifica, type Fascia } from "@/lib/logic/viaggio";

export type Meta = { regione: Regione; luogo?: LuogoSpeciale }; // regione, o luogo speciale al suo interno
type Props = { mete: Meta[]; luoghi: Luogo[]; livello: number; fascia: Fascia; cambiaFascia: (f: Fascia) => void; visitato: (m: Meta) => boolean; scegli: (m: Meta) => void; chiudi: () => void };

// Trova i dati di gioco di una meta
export function datiMeta(m: Meta, luoghi: Luogo[]): Luogo | undefined {
  return luoghi.find((l) => l.id === (m.luogo?.id ?? m.regione.id));
}

// Ricerca di regioni e luoghi per nome, popolo o segno, con il filtro del livello consigliato
export function CercaMappa({ mete, luoghi, livello, fascia, cambiaFascia, visitato, scegli, chiudi }: Props) {
  const [testo, setTesto] = useState("");
  const cercato = semplifica(testo);
  const trovate = mete.filter((m) => nellaFascia(datiMeta(m, luoghi), fascia, livello)
    && semplifica([m.luogo?.nome ?? `${m.regione.nome} ${m.regione.popolo} ${m.regione.segno ?? ""}`].join(" ")).includes(cercato));
  return (
    <View style={s.pannello}>
      <View style={s.riga}>
        <Ionicons name="search" size={18} color="#B8B0A2" />
        <TextInput style={s.campo} value={testo} onChangeText={setTesto} placeholder="Regione, popolo o segno" placeholderTextColor="#9A9186" accessibilityLabel="Cerca una regione" autoCorrect={false} onSubmitEditing={() => trovate[0] && scegli(trovate[0])} />
        <Pressable style={s.chiudi} onPress={chiudi} accessibilityLabel="Chiudi la ricerca"><Ionicons name="close" size={22} color={P.TEXT} /></Pressable>
      </View>
      <Text style={s.etichetta}>Livello consigliato</Text>
      <View style={s.fasce}>
        {FASCE.map((f) => (
          <Pressable key={f.id} style={[s.fascia, f.id === fascia.id && s.fasciaScelta]} onPress={() => cambiaFascia(f)} accessibilityRole="button" accessibilityState={{ selected: f.id === fascia.id }}>
            <Text style={[s.fasciaTxt, f.id === fascia.id && { color: "#1A1206" }]}>{f.nome}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView style={s.elenco} keyboardShouldPersistTaps="handled">
        {trovate.length === 0 && <Text style={s.vuoto}>Nessun luogo trovato.</Text>}
        {trovate.map((m) => {
          const dati = datiMeta(m, luoghi);
          return (
            <Pressable key={m.luogo?.id ?? m.regione.nome} style={s.voce} onPress={() => scegli(m)}>
              {m.luogo ? <View style={s.icona}><View style={s.rombo} /></View> : <Image source={STEMMI[m.regione.nome]} style={s.icona} resizeMode="contain" />}
              <View style={{ flex: 1 }}>
                <Text style={s.nome}>{m.luogo?.nome ?? m.regione.nome}</Text>
                <Text style={s.sotto}>{m.luogo ? `${dati?.tipo ?? "Luogo speciale"}, ${m.regione.nome}` : m.regione.popolo}{visitato(m) ? ", visitato" : ""}</Text>
              </View>
              {dati && <Text style={[s.livello, Number(dati.livello.split("-")[0]) > livello && { color: P.ROSSO_LT }]}>Liv. {dati.livello}</Text>}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  pannello:  { position: "absolute", top: 8, left: 8, right: 8, maxWidth: 420, maxHeight: "70%", backgroundColor: "rgba(10,10,14,0.96)", borderRadius: 10, borderWidth: 1, borderColor: P.GOLD, padding: 10, gap: 8, zIndex: 20 },
  riga:      { flexDirection: "row", alignItems: "center", gap: 8 },
  campo:     { flex: 1, minWidth: 0, height: 44, color: "#FFFFFF", fontSize: 16, paddingHorizontal: 10, backgroundColor: "#000", borderRadius: 6, borderWidth: 1, borderColor: "rgba(201,168,76,0.5)" },
  chiudi:    { width: 40, height: 44, alignItems: "center", justifyContent: "center" },
  etichetta: { color: "#B8B0A2", fontSize: 12 },
  fasce:     { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  fascia:    { minHeight: 34, paddingHorizontal: 11, justifyContent: "center", borderRadius: 17, borderWidth: 1, borderColor: "rgba(201,168,76,0.5)" },
  fasciaScelta: { backgroundColor: P.GOLD_LT, borderColor: P.GOLD_LT },
  fasciaTxt: { color: P.TEXT, fontSize: 13, fontWeight: "600" },
  elenco:    { flexGrow: 0, flexShrink: 1 },
  voce:      { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.07)" },
  icona:     { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  rombo:     { width: 10, height: 10, backgroundColor: P.ROSSO_LT, borderWidth: 1.5, borderColor: "#1A1205", transform: [{ rotate: "45deg" }] },
  nome:      { color: P.TEXT, fontSize: 15, fontWeight: "600" },
  sotto:     { color: "#A79E90", fontSize: 12 },
  livello:   { color: "#8FE3A8", fontSize: 13, fontWeight: "700" },
  vuoto:     { color: "#B8B0A2", fontSize: 14, textAlign: "center", padding: 16 },
});
