import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { FinestraScorrevole } from "@/components/UI/Adattivi";
import { minLivello, type Luogo } from "@/lib/data/Mappa";
import type { Viaggio } from "@/lib/logic/viaggio";

type PropsRequisiti = { luogo?: Luogo; viaggio: Viaggio; livello: number; argento: number; visitato: boolean };

// Requisiti e condizioni per raggiungere un luogo: verde se vanno bene, rosso o ambra altrimenti
export function Requisiti({ luogo, viaggio, livello, argento, visitato }: PropsRequisiti) {
  const consigliato = luogo ? minLivello(luogo) : null;
  return (
    <View style={s.requisiti}>
      {consigliato !== null && <Requisito ok={livello >= consigliato} testo={`Livello consigliato ${luogo!.livello}, il tuo è ${livello}`} />}
      <Requisito ok={visitato} testo={visitato ? "Già visitato" : "Mai visitato: la prima volta ci si arriva a piedi"} />
      {visitato && <Requisito ok={argento >= viaggio.costo} testo={`Costo ${viaggio.costo} argento, ne hai ${argento.toLocaleString("it-IT")}`} />}
      <View style={s.requisito}>
        <Ionicons name="time-outline" size={17} color={P.GOLD_LT} />
        <Text style={s.testo}>{visitato ? `Arrivo immediato, a piedi circa ${viaggio.minutiAPiedi} min` : `A piedi circa ${viaggio.minutiAPiedi} min`}</Text>
      </View>
    </View>
  );
}

// Una condizione con il suo segno
function Requisito({ ok, testo }: { ok: boolean; testo: string }) {
  return (
    <View style={s.requisito}>
      <Ionicons name={ok ? "checkmark-circle" : "alert-circle"} size={17} color={ok ? "#6FD48F" : "#FFB35C"} />
      <Text style={s.testo}>{testo}</Text>
    </View>
  );
}

// Finestra che chiede conferma prima di partire, con costo e tempo
export function ConfermaViaggio({ nome, conferma, annulla, ...requisiti }: PropsRequisiti & { nome: string; conferma: () => void; annulla: () => void }) {
  const manca = requisiti.argento < requisiti.viaggio.costo;
  const pericoloso = requisiti.luogo && !requisiti.luogo.safe_zone;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={annulla}>
      <View style={s.velo}>
        <FinestraScorrevole>
          <View style={s.finestra}>
            <Text style={s.titolo}>Viaggio verso {nome}</Text>
            <Requisiti {...requisiti} />
            {pericoloso && <Text style={s.pericolo}>È una zona pericolosa.</Text>}
            <View style={s.pulsanti}>
              <Pressable style={s.annulla} onPress={annulla}><Text style={s.annullaTxt}>Annulla</Text></Pressable>
              <Pressable style={[s.parti, manca && { opacity: 0.45 }]} onPress={conferma} disabled={manca}><Text style={s.partiTxt}>{manca ? "Argento insufficiente" : `Parti, ${requisiti.viaggio.costo} argento`}</Text></Pressable>
            </View>
          </View>
        </FinestraScorrevole>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  requisiti: { gap: 6 },
  requisito: { flexDirection: "row", alignItems: "center", gap: 8 },
  testo:     { flex: 1, color: P.TEXT, fontSize: 14, lineHeight: 19 },
  velo:      { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "center", padding: 20 },
  finestra:  { width: "100%", maxWidth: 380, backgroundColor: P.PANEL, borderWidth: 1, borderColor: P.GOLD, borderRadius: 10, padding: 20, gap: 14 },
  titolo:    { color: P.GOLD_LT, fontSize: 20, fontWeight: "700" },
  pericolo:  { color: P.ROSSO_LT, fontSize: 14, fontWeight: "600" },
  pulsanti:  { flexDirection: "row", gap: 10 },
  annulla:   { flex: 1, minHeight: 46, alignItems: "center", justifyContent: "center", borderRadius: 6, borderWidth: 1, borderColor: "rgba(255,255,255,0.35)" },
  annullaTxt:{ color: P.TEXT, fontSize: 15 },
  parti:     { flex: 1.6, minHeight: 46, alignItems: "center", justifyContent: "center", borderRadius: 6, backgroundColor: P.GOLD },
  partiTxt:  { color: "#1A1206", fontSize: 15, fontWeight: "700" },
});
