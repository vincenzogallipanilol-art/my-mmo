import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { cambiaAspetto, opzioniAspetto, type Aspetto, type Specie } from "@/lib/data/aspetto";
import { Cursore } from "@/components/UI/Cursore";
import { P } from "@/src/theme";

type Props = { specie: Specie; aspetto: Aspetto; onCambia: (a: Aspetto) => void };

// Tutte le opzioni di aspetto di una razza, divise in gruppi; il sesso si sceglie nella scheda
export function SceltaAspetto({ specie, aspetto, onCambia }: Props) {
  const opzioni = opzioniAspetto(specie, aspetto).filter((o) => o.chiave !== "sesso");
  // Applica una scelta all'aspetto
  const cambia = (chiave: string, v: string | number) => onCambia(cambiaAspetto(specie, aspetto, chiave, v));
  return (
    <View style={s.elenco}>
      {[...new Set(opzioni.map((o) => o.gruppo))].map((g) => (
        <View key={g} style={s.gruppo}>
          <Text style={s.titolo}>{g}</Text>
          {opzioni.filter((o) => o.gruppo === g).map((o) => {
            const nome = `${g}, ${o.nome}`;
            if (!o.voci) return (
              <View key={o.chiave}>
                <Text style={s.nome}>{o.nome}</Text>
                <Cursore nome={nome} valore={Number(aspetto[o.chiave] ?? 50)} estremi={o.estremi!} onCambia={(v) => cambia(o.chiave, v)} />
              </View>
            );
            return (
              <View key={o.chiave} style={s.riga}>
                <Text style={s.nome}>{o.nome}</Text>
                <View style={s.voci}>
                  {o.voci.map((v) => {
                    const scelta = v.id === aspetto[o.chiave];
                    return (
                      <TouchableOpacity
                        key={v.id} onPress={() => cambia(o.chiave, v.id)} accessibilityRole="button" accessibilityLabel={`${nome}: ${v.nome}`} accessibilityState={{ selected: scelta }}
                        style={[v.colore ? [s.colore, { backgroundColor: v.colore }] : s.voce, scelta && s.scelta]}
                      >
                        {v.colore ? null : <Text style={[s.testo, scelta && { color: P.GOLD_LT }]}>{v.nome}</Text>}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  elenco: { gap: 16 },
  gruppo: { gap: 10 },
  titolo: { color: P.GOLD, fontSize: 13, fontWeight: "700", borderBottomWidth: 1, borderBottomColor: P.BORDER, paddingBottom: 4 },
  riga:   { gap: 6 },
  nome:   { color: "#B5AC9C", fontSize: 13 },
  voci:   { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  voce:   { minHeight: 32, paddingHorizontal: 10, justifyContent: "center", borderRadius: 6, borderWidth: 1, borderColor: "#3A332A" },
  colore: { width: 32, height: 32, borderRadius: 6, borderWidth: 2, borderColor: "#1B1816" },
  scelta: { borderColor: P.GOLD_LT },
  testo:  { color: P.TEXT, fontSize: 13 },
});
