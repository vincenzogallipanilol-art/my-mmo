import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import type { Personaggio } from "@/lib/personaggi";
import type { NpcRecord } from "@/lib/data/Npc";
import { getIconaItem, ricavoVendita, type Item } from "@/lib/data/items";
import { acquista, cedi, merceDi, prezzoArgento, vendibiliA } from "@/lib/logic/scambio";

type Props = { npc: NpcRecord; personaggio: Personaggio; aggiorna: (u: Partial<Personaggio>) => Promise<void>; dice: (battuta: string) => void };

// Una riga dello scambio: oggetto, prezzo e pulsante
function Riga({ item, nota, azione, spento, onPress }: { item: Item; nota: string; azione: string; spento: boolean; onPress: () => void }) {
  return (
    <View style={s.riga}>
      <Text style={s.icona}>{getIconaItem(item)}</Text>
      <View style={{ flex: 1 }}>
        <Text style={s.nome} numberOfLines={2}>{item.nome}</Text>
        <Text style={s.nota}>{nota}</Text>
      </View>
      <TouchableOpacity style={[s.pulsante, spento && { opacity: 0.45 }]} disabled={spento} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${azione} ${item.nome}`}>
        <Text style={s.azione}>{azione}</Text>
      </TouchableOpacity>
    </View>
  );
}

// Compravendita con un NPC: ciò che vende e ciò che è disposto a comprare dallo zaino del giocatore
export function Scambio({ npc, personaggio, aggiorna, dice }: Props) {
  const merce = merceDi(npc), miei = vendibiliA(npc, personaggio);
  const [inCorso, setInCorso] = useState(false); // true mentre si salva: evita i doppi tocchi

  // Salva l'affare e fa rispondere l'NPC
  async function concludi(modifiche: Partial<Personaggio> | null, battuta: string) {
    if (!modifiche || inCorso) return;
    setInCorso(true);
    try {
      await aggiorna(modifiche);
      dice(battuta);
    } catch (e) {
      console.error("Scambio non salvato:", e);
      dice("Qualcosa è andato storto. Riprova tra un momento.");
    }
    setInCorso(false);
  }

  return (
    <View style={s.tutto}>
      <Text style={s.nota}>Hai {personaggio.argento ?? 0} Ag</Text>
      {merce.length > 0 && <Text style={s.titolo}>Vende</Text>}
      {merce.map((item) => {
        const prezzo = prezzoArgento(item);
        return <Riga key={item.id} item={item} nota={`${prezzo} Ag${item.livello_min > 1 ? ` · livello ${item.livello_min}` : ""}`} azione="Compra" spento={inCorso || (personaggio.argento ?? 0) < prezzo} onPress={() => concludi(acquista(personaggio, item), `${item.nome}: ottima scelta.`)} />;
      })}
      {!!npc.compra?.length && <Text style={s.titolo}>Compra da te</Text>}
      {!!npc.compra?.length && !miei.length && <Text style={s.nota}>Nello zaino non hai niente che gli interessi.</Text>}
      {miei.map(({ item, quantita }) => {
        const ricavo = ricavoVendita(item).testo;
        return <Riga key={item.id} item={item} nota={`Ne hai ${quantita} · ${ricavo}`} azione="Vendi" spento={inCorso} onPress={() => concludi(cedi(personaggio, item), `Affare fatto: ${ricavo} per te.`)} />;
      })}
    </View>
  );
}

const s = StyleSheet.create({
  tutto:    { gap: norm(8) },
  titolo:   { color: P.GOLD_LT, fontSize: norm(13), fontWeight: "700" },
  riga:     { flexDirection: "row", alignItems: "center", gap: norm(10), padding: norm(8), borderRadius: norm(10), backgroundColor: "rgba(255,255,255,0.05)" },
  icona:    { fontSize: norm(20) },
  nome:     { color: P.TEXT, fontSize: norm(13), fontWeight: "700" },
  nota:     { color: "#A9A4B8", fontSize: norm(12) },
  pulsante: { minHeight: 44, minWidth: 76, paddingHorizontal: norm(12), alignItems: "center", justifyContent: "center", borderRadius: norm(10), borderWidth: 1, borderColor: P.GOLD_LT },
  azione:   { color: P.GOLD_LT, fontSize: norm(13), fontWeight: "700" },
});
