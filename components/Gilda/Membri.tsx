import React, { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SPECIE } from "@/lib/data/aspetto";
import { GRADI, gradoDi, type Gilda } from "@/lib/data/gilde";
import { popoloDi } from "@/lib/data/popoli";
import { accoda, ascoltaChatGilda, leggiChatGilda, leggiMembri, scriviChatGilda, type Membri as Elenco, type MessaggioGilda } from "@/lib/gildaOnline";
import type { Personaggio } from "@/lib/personaggi";
import { MAX_TESTO } from "@/lib/sociale";
import { Griglia } from "@/components/UI/Adattivi";
import { Bottone, M, Pannello } from "@/components/UI/Pannelli";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { tinta } from "./Comuni";

// Elenco dei membri veri, dal più stimato; il pallino verde indica chi sta giocando
function ElencoMembri({ gilda, personaggio }: { gilda: Gilda; personaggio: Personaggio }) {
  const [elenco, setElenco] = useState<Elenco | null>(null), [errore, setErrore] = useState(false), [giro, setGiro] = useState(0);
  // Legge i membri all'apertura e quando si riprova
  useEffect(() => {
    let vivo = true;
    setErrore(false);
    leggiMembri(personaggio.id).then((e) => { if (vivo) setElenco(e); }).catch(() => { if (vivo) setErrore(true); });
    return () => { vivo = false; };
  }, [personaggio.id, giro]);
  return (
    <Pannello titolo="Membri" destra={elenco ? `${elenco.totale}` : ""} colore={tinta(gilda)}>
      {errore ? <><Text style={s.nota}>Elenco non disponibile.</Text><Bottone testo="Riprova" onPress={() => setGiro((n) => n + 1)} /></>
        : !elenco ? <Text style={s.nota}>Cerco i tuoi compagni…</Text> : (
        <ScrollView style={s.elenco} nestedScrollEnabled>
          {elenco.membri.map((m) => (
            <View key={m.id} style={s.membro}>
              <View style={[s.pallino, m.online && { backgroundColor: M.VERDE }]} accessibilityLabel={m.online ? "Sta giocando" : "Non sta giocando"} />
              <View style={s.cresce}>
                <Text style={[s.nome, m.id === personaggio.id && { color: "#8FD0FF" }]} numberOfLines={1}>{popoloDi(SPECIE[m.id_razza])?.simbolo} {m.nome}</Text>
                <Text style={s.nota}>{[m.nome_razza, `Liv. ${m.livello}`].filter(Boolean).join(", ")}</Text>
              </View>
              <View style={s.destra}>
                <Text style={s.grado}>{GRADI[gradoDi(m)].nome}</Text>
                <Text style={s.nota}>{m.rep} rep.</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </Pannello>
  );
}

// Chat riservata ai membri della gilda
function ChatGilda({ gilda, personaggio }: { gilda: Gilda; personaggio: Personaggio }) {
  const [messaggi, setMessaggi] = useState<MessaggioGilda[]>([]), [testo, setTesto] = useState(""), [errore, setErrore] = useState<string | null>(null), [inviando, setInviando] = useState(false);
  const lista = useRef<ScrollView>(null);

  // Legge gli ultimi messaggi e resta in ascolto; a ogni collegamento rilegge, così non ne manca nessuno
  useEffect(() => {
    let vivo = true;
    // Unisce i messaggi letti a quelli già arrivati
    const rileggi = () => leggiChatGilda(gilda.id).then((letti) => { if (vivo) setMessaggi((prima) => prima.reduce(accoda, letti)); }).catch(() => { if (vivo) setErrore("Chat non disponibile adesso."); });
    rileggi();
    const smetti = ascoltaChatGilda(gilda.id, (m) => setMessaggi((prima) => accoda(prima, m)), rileggi);
    return () => { vivo = false; smetti(); };
  }, [gilda.id]);

  // Manda il messaggio; se non riesce il testo resta scritto
  async function invia() {
    const t = testo.trim();
    if (!t || inviando) return;
    setInviando(true); setErrore(null);
    try { await scriviChatGilda(personaggio.id, t); setTesto(""); }
    catch (e) { setErrore(e instanceof Error && e.message.startsWith("Troppo veloce") ? e.message : "Messaggio non inviato, riprova."); }
    finally { setInviando(false); }
  }

  return (
    <Pannello titolo="Chat di gilda" colore={tinta(gilda)}>
      <ScrollView ref={lista} style={s.elenco} nestedScrollEnabled onContentSizeChange={() => lista.current?.scrollToEnd({ animated: false })}>
        {messaggi.length === 0 && !errore && <Text style={s.nota}>Nessun messaggio. Scrivi tu il primo.</Text>}
        {messaggi.map((m) => (
          <View key={m.id} style={s.messaggio}>
            <Text style={s.nota}><Text style={[s.autore, m.pg_id === personaggio.id && { color: "#8FD0FF" }]}>{m.nome}</Text>  Liv. {m.livello}  {new Date(m.creato_il).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</Text>
            <Text style={s.testo}>{m.testo}</Text>
          </View>
        ))}
      </ScrollView>
      {errore && <Text style={s.errore}>{errore}</Text>}
      <View style={s.scrivi}>
        <TextInput style={s.campo} value={testo} onChangeText={setTesto} maxLength={MAX_TESTO} placeholder="Scrivi alla gilda" placeholderTextColor="#9A9186" onSubmitEditing={invia} blurOnSubmit={false} accessibilityLabel="Messaggio alla gilda" />
        <Pressable style={[s.invia, (!testo.trim() || inviando) && { opacity: 0.45 }]} onPress={invia} disabled={!testo.trim() || inviando} accessibilityRole="button" accessibilityLabel="Invia"><Ionicons name="send" size={20} color="#1A1206" /></Pressable>
      </View>
    </Pannello>
  );
}

// Membri e chat, affiancati in orizzontale
export function Membri(props: { gilda: Gilda; personaggio: Personaggio }) {
  return <Griglia><ChatGilda {...props} /><ElencoMembri {...props} /></Griglia>;
}

const s = StyleSheet.create({
  elenco:    { maxHeight: norm(260) },
  membro:    { flexDirection: "row", alignItems: "center", gap: norm(8), paddingVertical: norm(7), borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)" },
  pallino:   { width: norm(9), height: norm(9), borderRadius: norm(5), backgroundColor: M.SPENTO },
  cresce:    { flex: 1 },
  destra:    { alignItems: "flex-end" },
  nome:      { color: P.TEXT, fontSize: norm(14), fontWeight: "800" },
  grado:     { color: P.GOLD_LT, fontSize: norm(12.5), fontWeight: "700" },
  nota:      { color: M.NOTA, fontSize: norm(12), lineHeight: norm(17) },
  autore:    { color: P.GOLD_LT, fontWeight: "700" },
  messaggio: { paddingVertical: norm(4) },
  testo:     { color: P.TEXT, fontSize: norm(14), lineHeight: norm(19) },
  errore:    { color: "#F87171", fontSize: norm(12.5) },
  scrivi:    { flexDirection: "row", gap: norm(8) },
  campo:     { flex: 1, minWidth: 0, height: 44, borderRadius: norm(8), borderWidth: 2, borderColor: M.SPENTO, color: "#FFFFFF", fontSize: 16, paddingHorizontal: 12, backgroundColor: "#000" },
  invia:     { width: 48, height: 44, borderRadius: norm(8), backgroundColor: P.GOLD, alignItems: "center", justifyContent: "center" },
});
