import React, { useEffect, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";
import { creaPreferenza } from "@/src/preferenze";
import { MAX_TESTO, accodaMessaggio, ascoltaChat, leggiChat, scriviChat, type Messaggio, type Presenze, type Vicino } from "@/lib/sociale";
import { avviaOnline } from "@/lib/online";
import { CLASSI } from "@/lib/data/classi";
import { getLuogoById } from "@/lib/data/Mappa";
import { TERRE_SELVAGGE } from "@/lib/data/alyseum";
import { UNITA } from "@/lib/game/rilievo";
import { popoloDi } from "@/lib/data/popoli";
import { SPECIE } from "@/lib/data/aspetto";
import { CASELLE_AFFINITA, complementari, segnaCompagno } from "@/lib/logic/zodiaco";
import { gradiDi, type Rotta } from "@/lib/game/rotta";

const SCHERMO_BASSO = 700; // sotto questa altezza messaggi e pulsanti si spostano a destra delle barre vitali, per non coprirle
const ANTEPRIMA = 3;        // ultimi messaggi sempre visibili sopra il mondo; uno in meno in orizzontale, dove c'è poca altezza
const VERSI = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ovest", "ovest", "nord-ovest"];
type Scheda = "chat" | "vicini";

// Il giocatore può nascondere i messaggi sopra il mondo; la scelta resta salvata sul telefono
const anteprimaChat = creaPreferenza("my-mmo-anteprima-chat", ["visibile", "nascosta"] as const, "visibile");

// Pulsante tondo con la sola icona; "conta" è il numero verde di chi è online
function Tondo({ icona, nome, premi, conta }: { icona: React.ComponentProps<typeof Ionicons>["name"]; nome: string; premi: () => void; conta?: number }) {
  return (
    <Pressable style={({ pressed }) => [s.tondo, pressed && { opacity: 0.7 }]} onPress={premi} accessibilityRole="button" accessibilityLabel={nome}>
      <Ionicons name={icona} size={norm(18)} color={P.GOLD_LT} />
      {conta !== undefined && <View style={s.conta}><Text style={s.contaTxt}>{conta > 99 ? "99+" : conta}</Text></View>}
    </Pressable>
  );
}

// Chat e giocatori vicini: ultimi messaggi in basso a sinistra e pannello completo; "attivo" è falso quando si guarda un'altra schermata
export function Sociale({ pgId, idRazza, rotta, attivo }: { pgId: string; idRazza: string; rotta: React.MutableRefObject<Rotta | null>; attivo: boolean }) {
  const [messaggi, setMessaggi] = useState<Messaggio[]>([]);
  const [presenze, setPresenze] = useState<Presenze | null>(null);
  const [scheda, setScheda] = useState<Scheda | null>(null);

  // Tiene aggiornata la chat; a ogni collegamento rilegge gli ultimi messaggi, così non ne manca nessuno
  useEffect(() => {
    let vivo = true;
    // Unisce i messaggi letti a quelli già arrivati
    const rileggi = () => leggiChat().then((letti) => { if (vivo) setMessaggi((prima) => prima.reduce(accodaMessaggio, letti)); }).catch(() => {});
    rileggi();
    const smetti = ascoltaChat((m) => setMessaggi((prima) => accodaMessaggio(prima, m)), rileggi);
    return () => { vivo = false; smetti(); };
  }, []);

  // Cambiando personaggio l'affinità riparte da zero; durante le battaglie resta quella di prima
  useEffect(() => () => segnaCompagno(false), [pgId]);

  // Tiene in contatto con gli altri giocatori, anche mentre si guarda un'altra schermata: così il conto di chi è online resta giusto
  useEffect(() => avviaOnline(pgId, rotta, setPresenze), [pgId]);

  // Un segno complementare accanto dà il bonus di affinità; durante le battaglie resta quello di prima
  useEffect(() => {
    if (attivo && presenze) segnaCompagno(presenze.vicini.some((v) => complementari(idRazza, v.id_razza) && v.distanza * UNITA < CASELLE_AFFINITA));
  }, [attivo, presenze, idRazza]);

  const vicini = presenze?.vicini ?? [], orizzontale = useOrizzontale(), { width, height } = useWindowDimensions(), visibile = anteprimaChat.usa() === "visibile";
  return (
    <>
      <View style={[s.angolo, height < SCHERMO_BASSO && { marginLeft: norm(30) }]} pointerEvents="box-none">
        {visibile && <View style={[s.anteprima, { maxWidth: width / 3 }]} pointerEvents="none">
          {messaggi.slice(orizzontale ? -ANTEPRIMA + 1 : -ANTEPRIMA).map((m) => (
            <View key={m.id} style={s.fumetto}>
              <Text style={[s.anteprimaTxt, s.autore]} numberOfLines={1}>{m.nome}:</Text>
              <Text style={s.anteprimaTxt} numberOfLines={3}>{m.testo}</Text>
            </View>
          ))}
        </View>}
        <View style={s.pulsanti} pointerEvents="box-none">
          <Tondo icona="chatbubbles" nome="Apri la chat" premi={() => setScheda("chat")} />
          <Tondo icona="people" nome={`Giocatori online: ${presenze?.online ?? 0}, vicini: ${vicini.length}`} conta={presenze?.online} premi={() => setScheda("vicini")} />
          <Tondo icona={visibile ? "eye-off" : "eye"} nome={visibile ? "Nascondi i messaggi della chat" : "Mostra i messaggi della chat"} premi={() => anteprimaChat.scrivi(visibile ? "nascosta" : "visibile")} />
        </View>
      </View>
      {scheda && <Pannello scheda={scheda} cambia={setScheda} chiudi={() => setScheda(null)} pgId={pgId} idRazza={idRazza} messaggi={messaggi} presenze={presenze} rotta={rotta} />}
    </>
  );
}

type PropsPannello = { scheda: Scheda; cambia: (s: Scheda) => void; chiudi: () => void; pgId: string; idRazza: string; messaggi: Messaggio[]; presenze: Presenze | null; rotta: React.MutableRefObject<Rotta | null> };

// Pannello con le due schede; sta in alto, così la tastiera del telefono non copre il campo di testo
function Pannello({ scheda, cambia, chiudi, pgId, idRazza, messaggi, presenze, rotta }: PropsPannello) {
  const orizzontale = useOrizzontale();
  return (
    <Modal visible transparent animationType="fade" onRequestClose={chiudi}>
      <Pressable style={s.velo} onPress={chiudi} accessibilityLabel="Chiudi il pannello" />
      <View style={[s.pannello, orizzontale && s.pannelloOrizzontale]}>
        <View style={s.testa}>
          {(["chat", "vicini"] as Scheda[]).map((k) => (
            <Pressable key={k} style={[s.linguetta, scheda === k && s.linguettaAttiva]} onPress={() => cambia(k)} accessibilityRole="tab" accessibilityState={{ selected: scheda === k }}>
              <Text style={[s.linguettaTxt, scheda === k && { color: P.GOLD_LT }]}>{k === "chat" ? "Chat del mondo" : "Giocatori vicini"}</Text>
            </Pressable>
          ))}
          <Pressable style={s.chiudi} onPress={chiudi} accessibilityLabel="Chiudi"><Ionicons name="close" size={22} color={P.TEXT} /></Pressable>
        </View>
        {scheda === "chat" ? <Chat pgId={pgId} messaggi={messaggi} /> : <Vicini presenze={presenze} rotta={rotta} idRazza={idRazza} />}
      </View>
    </Modal>
  );
}

// Nome del luogo da cui è stato scritto un messaggio
function nomeLuogo(id: string | null): string {
  return !id ? "" : id === TERRE_SELVAGGE ? "Terre Selvagge" : getLuogoById(id)?.nome ?? "";
}

// Messaggi e campo per scrivere
function Chat({ pgId, messaggi }: { pgId: string; messaggi: Messaggio[] }) {
  const [testo, setTesto] = useState("");
  const [errore, setErrore] = useState<string | null>(null);
  const [inviando, setInviando] = useState(false);
  const elenco = useRef<ScrollView>(null);

  // Manda il messaggio; se non riesce il testo resta scritto
  async function invia() {
    const t = testo.trim();
    if (!t || inviando) return;
    setInviando(true); setErrore(null);
    try { await scriviChat(pgId, t); setTesto(""); }
    catch (e) { setErrore(e instanceof Error && e.message.startsWith("Troppo veloce") ? e.message : "Messaggio non inviato, riprova."); }
    finally { setInviando(false); }
  }

  return (
    <>
      <ScrollView ref={elenco} style={s.elenco} contentContainerStyle={s.elencoIn} onContentSizeChange={() => elenco.current?.scrollToEnd({ animated: false })}>
        {messaggi.length === 0 && <Text style={s.vuoto}>Nessun messaggio. Scrivi tu il primo.</Text>}
        {messaggi.map((m) => (
          <View key={m.id} style={s.messaggio}>
            <Text style={s.intestazione}>
              <Text style={[s.autore, m.pg_id === pgId && { color: "#8FD0FF" }]}>{m.nome}</Text>  Liv. {m.livello}  {nomeLuogo(m.luogo)}  {new Date(m.creato_il).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}
            </Text>
            <Text style={s.testo}>{m.testo}</Text>
          </View>
        ))}
      </ScrollView>
      {errore && <Text style={s.errore}>{errore}</Text>}
      <View style={s.scrivi}>
        <TextInput style={s.campo} value={testo} onChangeText={setTesto} maxLength={MAX_TESTO} placeholder="Scrivi a tutti" placeholderTextColor="#9A9186" onSubmitEditing={invia} blurOnSubmit={false} accessibilityLabel="Messaggio" />
        <Pressable style={[s.invia, (!testo.trim() || inviando) && { opacity: 0.45 }]} onPress={invia} disabled={!testo.trim() || inviando} accessibilityLabel="Invia"><Ionicons name="send" size={20} color="#1A1206" /></Pressable>
      </View>
    </>
  );
}

// Distanza e verso di un giocatore rispetto all'eroe, per esempio "120 passi a nord"
function doveSta(v: Vicino, r: Rotta | null): string {
  if (!r) return "";
  const dx = v.x * UNITA - r.x, dy = v.y * UNITA - r.y, passi = Math.round(Math.hypot(dx, dy) / 2);
  return passi < 3 ? "Accanto a te" : `${passi.toLocaleString("it-IT")} passi a ${VERSI[Math.round(gradiDi(dx, dy) / 45) % 8]}`;
}

// Elenco di chi sta giocando nella stessa regione o poco lontano
function Vicini({ presenze, rotta, idRazza }: { idRazza: string; presenze: Presenze | null; rotta: React.MutableRefObject<Rotta | null> }) {
  if (!presenze) return <Text style={s.vuoto}>Cerco altri giocatori…</Text>;
  return (
    <ScrollView style={s.elenco} contentContainerStyle={s.elencoIn}>
      <Text style={s.intestazione}>{presenze.online === 1 ? "1 giocatore online" : `${presenze.online} giocatori online`} nel mondo</Text>
      {presenze.vicini.length === 0 && <Text style={s.vuoto}>Nessun giocatore vicino a te adesso.</Text>}
      {presenze.vicini.map((v) => (
        <View key={v.id} style={s.vicino}>
          <View style={{ flex: 1 }}>
            <Text style={s.autore}>{popoloDi(SPECIE[v.id_razza])?.simbolo} {v.nome}</Text>
            {complementari(idRazza, v.id_razza) && <Text style={s.affine}>Segno complementare: vicini guadagnate più EXP</Text>}
            <Text style={s.intestazione}>{[v.nome_razza, CLASSI.find((c) => c.id === v.archetipo)?.nome, `Liv. ${v.livello}`].filter(Boolean).join(", ")}</Text>
          </View>
          <Text style={s.dove}>{doveSta(v, rotta.current)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  angolo:       { position: "absolute", left: norm(8), bottom: norm(8), width: "64%", maxWidth: 340, gap: norm(5), alignItems: "flex-start" },
  anteprima:    { gap: 2, alignItems: "flex-start" },
  anteprimaTxt: { color: "#FFFFFF", fontSize: norm(11), lineHeight: norm(14) },
  fumetto:      { maxWidth: "100%", backgroundColor: "rgba(5,5,8,0.6)", borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 },
  autore:       { color: P.GOLD_LT, fontWeight: "700" },
  pulsanti:     { flexDirection: "row", gap: norm(6) },
  tondo:        { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(5,5,8,0.72)", borderWidth: 1, borderColor: "rgba(201,168,76,0.55)" },
  conta:        { position: "absolute", top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: "center", justifyContent: "center", backgroundColor: "#2E7D3A", borderWidth: 1, borderColor: "#0B0B0E" },
  contaTxt:     { color: "#FFFFFF", fontSize: 11, lineHeight: 14, fontWeight: "700" },
  velo:         { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.55)" },
  pannello:     { marginTop: 12, marginHorizontal: 12, height: "56%", backgroundColor: P.PANEL, borderWidth: 1, borderColor: P.GOLD, borderRadius: 10, overflow: "hidden" },
  pannelloOrizzontale: { height: "92%", width: "60%", maxWidth: 560, alignSelf: "center" },
  testa:        { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "rgba(201,168,76,0.3)" },
  linguetta:    { flex: 1, minHeight: 46, alignItems: "center", justifyContent: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  linguettaAttiva: { borderBottomColor: P.GOLD },
  linguettaTxt: { color: "#B8B0A2", fontSize: 14, fontWeight: "700" },
  chiudi:       { width: 46, alignItems: "center", justifyContent: "center" },
  elenco:       { flex: 1 },
  elencoIn:     { padding: 14, gap: 10 },
  messaggio:    { gap: 1 },
  intestazione: { color: "#A79E90", fontSize: 12 },
  testo:        { color: P.TEXT, fontSize: 15, lineHeight: 20 },
  vuoto:        { color: "#B8B0A2", fontSize: 14, textAlign: "center", padding: 20 },
  errore:       { color: "#F87171", fontSize: 13, paddingHorizontal: 14, paddingBottom: 6 },
  scrivi:       { flexDirection: "row", gap: 8, padding: 10, borderTopWidth: 1, borderTopColor: "rgba(201,168,76,0.3)" },
  campo:        { flex: 1, minWidth: 0, height: 44, borderRadius: 6, borderWidth: 1, borderColor: "rgba(201,168,76,0.5)", color: "#FFFFFF", fontSize: 16, paddingHorizontal: 12, backgroundColor: "#000" },
  invia:        { width: 48, height: 44, borderRadius: 6, backgroundColor: P.GOLD, alignItems: "center", justifyContent: "center" },
  vicino:       { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)" },
  affine:       { color: "#7FCB86", fontSize: 12, fontWeight: "700" },
  dove:         { color: P.TEXT, fontSize: 13, maxWidth: "45%", textAlign: "right" },
});
