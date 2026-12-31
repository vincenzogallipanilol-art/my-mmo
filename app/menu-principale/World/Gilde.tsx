import React, { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { GRADI, getGildaById, gradoDi } from "@/lib/data/gilde";
import type { Personaggio } from "@/lib/personaggi";
import { InfoPopUp } from "@/components/Condivisi/Pop-Up";
import { Bottega } from "@/components/Gilda/Bottega";
import { tinta, type Avviso } from "@/components/Gilda/Comuni";
import { Elenco } from "@/components/Gilda/Elenco";
import { Incarichi } from "@/components/Gilda/Incarichi";
import { Ingresso } from "@/components/Gilda/Ingresso";
import { Membri } from "@/components/Gilda/Membri";
import { Sede } from "@/components/Gilda/Sede";
import { Intestazione } from "@/components/UI/Adattivi";
import { M, Schede } from "@/components/UI/Pannelli";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";

type Scheda = "sede" | "incarichi" | "bottega" | "membri" | "altre";
const VOCI: { id: Scheda; nome: string; emoji: string }[] = [
  { id: "sede", nome: "Sede", emoji: "🏰" }, { id: "incarichi", nome: "Incarichi", emoji: "📋" }, { id: "bottega", nome: "Bottega", emoji: "🛒" },
  { id: "membri", nome: "Membri", emoji: "👥" }, { id: "altre", nome: "Altre", emoji: "📖" },
];

// Sede delle gilde: chi non è iscritto può entrare in quella della città, i membri trovano grado, incarichi, bottega e compagni
export default function Gilde() {
  const { personaggio, aggiornaStat } = useAuth();
  const { citta } = useLocalSearchParams<{ citta?: string }>();
  const [scheda, setScheda] = useState<Scheda>("sede");
  const [avviso, setAvviso] = useState<Avviso | null>(null);

  // Salva le modifiche e avvisa se la connessione manca
  const salva = useCallback(async (modifiche: Partial<Personaggio>) => {
    try { await aggiornaStat(modifiche); return true; } catch (e) {
      console.error("Gilda non salvata:", e);
      setAvviso({ emoji: "📡", titolo: "Connessione assente", testo: "Non è stato salvato nulla: riprova tra poco." });
      return false;
    }
  }, [aggiornaStat]);

  if (!personaggio) return null;
  const gilda = getGildaById(personaggio.gilda_id), comuni = { personaggio, citta, salva, avvisa: setAvviso };

  return (
    <View style={s.pagina}>
      <Intestazione style={s.testa}>
        <Text style={[s.titolo, gilda && { color: tinta(gilda) }]} accessibilityRole="header">{gilda ? `${gilda.emoji} ${gilda.nome}` : "🏰 Sede delle gilde"}</Text>
        <Text style={s.sotto}>{[gilda ? GRADI[gradoDi(personaggio.gilda_dati)].nome : "", citta].filter(Boolean).join(", ")}</Text>
      </Intestazione>
      {gilda && <Schede voci={VOCI.map((v) => ({ ...v, icona: <Text style={s.icona}>{v.emoji}</Text> }))} attiva={scheda} cambia={setScheda} />}
      <ScrollView key={gilda ? scheda : "ingresso"} contentContainerStyle={s.lista} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {!gilda ? <Ingresso {...comuni} />
          : scheda === "sede" ? <Sede gilda={gilda} {...comuni} />
          : scheda === "incarichi" ? <Incarichi gilda={gilda} {...comuni} />
          : scheda === "bottega" ? <Bottega gilda={gilda} {...comuni} />
          : scheda === "membri" ? <Membri gilda={gilda} personaggio={personaggio} />
          : <Elenco personaggio={personaggio} tranne={[gilda.id]} />}
      </ScrollView>
      <InfoPopUp visible={!!avviso} titolo={avviso?.titolo ?? ""} descrizione={avviso?.testo ?? ""} emoji={avviso?.emoji} onClose={() => setAvviso(null)} />
    </View>
  );
}

const s = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: M.FONDO },
  testa:  { paddingHorizontal: norm(14), paddingTop: norm(8), paddingBottom: norm(8) },
  titolo: { color: P.GOLD_LT, fontSize: norm(18), fontWeight: "900" },
  sotto:  { color: M.NOTA, fontSize: norm(12.5), marginTop: norm(2) },
  icona:  { fontSize: norm(17) },
  lista:  { padding: norm(12), paddingBottom: norm(40), gap: norm(12) },
});
