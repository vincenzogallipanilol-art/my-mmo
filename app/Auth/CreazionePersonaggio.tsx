import React, { useState, useEffect, useMemo } from "react";
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, ActivityIndicator, Alert, Platform, useWindowDimensions,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RAZZE, Razza, fetchRazzeFromSupabase } from "@/lib/data/razze";
import { fetchAbilitaFromSupabase, getAbilitaNome } from "@/lib/data/abilita";
import {
  Aspetto, Categoria, ChiaveAspetto, Opzione, SPECIE, aspettoIniziale, cambiaAspetto, opzioniAspetto,
} from "@/lib/data/aspetto";
import { nuovoPersonaggioBase } from "@/lib/personaggi";
import { useAuth } from "@/contexts/AuthContext";
import { RitrattoPersonaggio } from "@/components/UI/RitrattoPersonaggio";
import { P } from "@/src/theme";

type Scheda = "razza" | Categoria | "nome";

const SCHEDE: { id: Scheda; nome: string }[] = [
  { id: "razza", nome: "Razza" }, { id: "corpo", nome: "Corpo" }, { id: "volto", nome: "Volto" },
  { id: "capelli", nome: "Capelli" }, { id: "abito", nome: "Abito" }, { id: "segno", nome: "Segno" }, { id: "nome", nome: "Nome" },
];

const LARGHEZZA_MAX = 480;
const TENUE = "#9A9183"; // testo secondario leggibile sul nero

// Mostra un messaggio di errore; sul web Alert di React Native non fa nulla
function avvisa(testo: string) {
  if (Platform.OS === "web") window.alert(testo);
  else Alert.alert("Errore", testo);
}

// Rende leggibile un bonus scritto come "DANNO_FISICO|+|15"
function leggiBonus(formula: string): string {
  const [stat, segno, valore] = formula.split("|");
  if (!valore) return formula;
  return `${stat.replace(/_/g, " ").toLowerCase()} ${segno}${valore}`;
}

// Riquadro verticale di una razza nella griglia
function CartaRazza({ razza, aspetto, scelta, onPress }: { razza: Razza; aspetto: Aspetto; scelta: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[s.carta, scelta && s.cartaScelta]} onPress={onPress} activeOpacity={0.8}
      accessibilityRole="button" accessibilityState={{ selected: scelta }}
    >
      <RitrattoPersonaggio specie={SPECIE[razza.id]} aspetto={aspetto} altezza={68} nome={razza.nome} />
      <Text style={[s.cartaNome, scelta && { color: P.GOLD_LT }]} numberOfLines={1}>{razza.nome}</Text>
    </TouchableOpacity>
  );
}

// Descrizione, statistiche e abilità della razza scelta
function InfoRazza({ razza }: { razza: Razza }) {
  const stat: [string, number][] = [["FOR", razza.for], ["INT", razza.int], ["VEL", razza.vel], ["COS", razza.cos], ["LUK", razza.luk]];
  const riserve: [string, number][] = [["HP", razza.hp], ["VIG", razza.vigore], ["MANA", razza.mana]];
  return (
    <View style={s.info}>
      <Text style={s.descrizione}>{razza.descrizione}</Text>
      {razza.completa ? (
        <>
          <View style={s.righeStat}>
            {[...stat, ...riserve].map(([nome, valore]) => (
              <View key={nome} style={s.stat}>
                <Text style={s.statValore}>{valore}</Text>
                <Text style={s.statNome}>{nome}</Text>
              </View>
            ))}
          </View>
          <Text style={s.abilita}>{razza.abilita.filter(Boolean).map(getAbilitaNome).join("  ·  ")}</Text>
          {razza.bonus ? <Text style={s.bonus}>▲ {leggiBonus(razza.bonus)}</Text> : null}
          {razza.malus ? <Text style={s.malus}>▼ {leggiBonus(razza.malus)}</Text> : null}
        </>
      ) : (
        <Text style={s.abilita}>Statistiche in arrivo: questa razza non si può ancora giocare.</Text>
      )}
    </View>
  );
}

// Riga di personalizzazione: frecce per scorrere le voci e campioni per i colori
function RigaOpzione({ opzione, valore, onCambia }: { opzione: Opzione; valore?: string; onCambia: (id: string) => void }) {
  const { voci, nome } = opzione;
  const i = Math.max(0, voci.findIndex((v) => v.id === valore));

  // Passa alla voce precedente o successiva, ricominciando da capo
  const scorri = (passo: number) => onCambia(voci[(i + passo + voci.length) % voci.length].id);

  return (
    <View style={s.riga}>
      <View style={s.rigaTesta}>
        <Text style={s.rigaNome}>{nome}</Text>
        <View style={s.selettore}>
          <TouchableOpacity style={s.freccia} onPress={() => scorri(-1)} accessibilityLabel={`${nome}: precedente`}>
            <Text style={s.frecciaTesto}>‹</Text>
          </TouchableOpacity>
          <Text style={s.rigaValore} numberOfLines={1}>{voci[i].nome}</Text>
          <TouchableOpacity style={s.freccia} onPress={() => scorri(1)} accessibilityLabel={`${nome}: successivo`}>
            <Text style={s.frecciaTesto}>›</Text>
          </TouchableOpacity>
        </View>
      </View>
      {voci[0].colore ? (
        <View style={s.campioni}>
          {voci.map((v, n) => (
            <TouchableOpacity key={v.id} style={[s.campione, n === i && s.campioneScelto]} onPress={() => onCambia(v.id)} accessibilityLabel={`${nome}: ${v.nome}`}>
              <View style={[s.campioneColore, { backgroundColor: v.colore }]} />
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
}

// Menu di creazione: razza, aspetto e nome, con il ritratto sempre visibile
export default function CreazionePersonaggio() {
  const { slot } = useLocalSearchParams<{ slot?: string }>();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { creaPersonaggio, utente } = useAuth();

  const [scheda, setScheda] = useState<Scheda>("razza");
  const [razze, setRazze] = useState<Razza[]>([]);
  const [caricate, setCaricate] = useState(false);
  const [idRazza, setIdRazza] = useState("Razza_01");
  // L'aspetto è ricordato per ogni razza, così cambiando razza non si perdono le scelte
  const [aspetti, setAspetti] = useState<Record<string, Aspetto>>(() =>
    Object.fromEntries(Object.entries(SPECIE).map(([id, specie]) => [id, aspettoIniziale(specie)])));
  const [nome, setNome] = useState("");
  const [salvando, setSalvando] = useState(false);

  // Carica razze e abilità, poi ordina le razze come nel menu
  const carica = async () => {
    setCaricate(false);
    await Promise.all([fetchRazzeFromSupabase(), fetchAbilitaFromSupabase()]);
    setRazze(Object.keys(SPECIE).flatMap((id) => RAZZE.find((r) => r.id === id) ?? []));
    setCaricate(true);
  };
  useEffect(() => { carica(); }, []);

  const razza = razze.find((r) => r.id === idRazza) ?? razze[0];
  const specie = SPECIE[razza?.id ?? idRazza];
  const aspetto = aspetti[razza?.id ?? idRazza];
  const opzioni = useMemo(() => opzioniAspetto(specie, aspetto), [specie, aspetto]);

  const nomeValido = /^[A-Za-zÀ-ÿ0-9 ]{2,20}$/.test(nome.trim());
  const indice = SCHEDE.findIndex((x) => x.id === scheda);
  const ultima = scheda === "nome";
  const bloccato = !razza?.completa || salvando || (ultima && !nomeValido);

  // Applica una scelta all'aspetto della razza attuale
  const cambia = (chiave: ChiaveAspetto, valore: string) =>
    setAspetti((prima) => ({ ...prima, [razza.id]: cambiaAspetto(specie, prima[razza.id], chiave, valore) }));

  // Torna alla scheda precedente oppure alla scelta dello slot
  const indietro = () => {
    if (indice > 0) setScheda(SCHEDE[indice - 1].id);
    else if (router.canGoBack()) router.back();
    else router.replace("/Auth/SelezionePersonaggio");
  };

  // Salva il personaggio con razza, aspetto e nome, poi entra nel gioco
  const crea = async () => {
    if (!utente || !razza?.completa || !nomeValido) return;
    setSalvando(true);
    try {
      await creaPersonaggio(nuovoPersonaggioBase(utente.uid, nome.trim(), razza, aspetto));
      router.replace("/menu-principale/Home");
    } catch (e: unknown) {
      avvisa(e instanceof Error ? e.message : "Errore creazione personaggio.");
    } finally {
      setSalvando(false);
    }
  };

  if (!razza) {
    return (
      <View style={[s.schermo, s.centro]}>
        {caricate ? (
          <>
            <Text style={s.descrizione}>Impossibile caricare le razze.</Text>
            <TouchableOpacity style={[s.avanti, { paddingHorizontal: 32, marginTop: 16 }]} onPress={carica}>
              <Text style={s.avantiTesto}>RIPROVA</Text>
            </TouchableOpacity>
          </>
        ) : <ActivityIndicator size="large" color={P.GOLD} />}
      </View>
    );
  }

  const altezzaRitratto = Math.max(170, Math.min(360, height * 0.36));

  return (
    <View style={[s.schermo, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 10 }]}>
      <View style={s.colonna}>
        {/* Titolo */}
        <View style={s.testata}>
          <TouchableOpacity onPress={indietro} style={s.indietro} accessibilityLabel="Indietro">
            <Text style={s.frecciaTesto}>‹</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={s.titolo}>{razza.nome}</Text>
            <Text style={s.sottotitolo}>{[razza.regione, razza.segno, razza.elemento].filter(Boolean).join("  ·  ")}</Text>
          </View>
          <Text style={s.slot}>{slot ? `Slot ${slot}` : ""}</Text>
        </View>

        {/* Ritratto grande */}
        <LinearGradient colors={["#1B1510", "#0C0A0C", P.BG]} style={s.cornice}>
          <View style={s.pedana} />
          <RitrattoPersonaggio specie={specie} aspetto={aspetto} altezza={altezzaRitratto} nome={razza.nome} />
        </LinearGradient>

        {/* Schede */}
        <View style={s.schede}>
          {SCHEDE.map((x) => (
            <TouchableOpacity key={x.id} style={[s.scheda, scheda === x.id && s.schedaAttiva]} onPress={() => setScheda(x.id)} accessibilityRole="tab" accessibilityState={{ selected: scheda === x.id }}>
              <Text style={[s.schedaTesto, scheda === x.id && { color: P.GOLD_LT }]} numberOfLines={1}>{x.nome}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Contenuto della scheda */}
        <ScrollView key={scheda} style={{ flex: 1 }} contentContainerStyle={s.contenuto} keyboardShouldPersistTaps="handled">
          {scheda === "razza" ? (
            <>
              <View style={s.griglia}>
                {razze.map((r) => (
                  <CartaRazza key={r.id} razza={r} aspetto={aspetti[r.id]} scelta={r.id === razza.id} onPress={() => setIdRazza(r.id)} />
                ))}
              </View>
              <InfoRazza razza={razza} />
            </>
          ) : scheda === "nome" ? (
            <>
              <TextInput
                style={s.campo}
                placeholder="Il tuo nome nell'avventura"
                placeholderTextColor={TENUE}
                value={nome}
                onChangeText={(t) => setNome(t.replace(/[^A-Za-zÀ-ÿ0-9 ]/g, "").slice(0, 20))}
                maxLength={20}
              />
              <Text style={s.aiuto}>{nome.length}/20, da 2 caratteri: lettere, numeri e spazi</Text>
            </>
          ) : opzioni.filter((o) => o.categoria === scheda).map((o) => (
            <RigaOpzione key={o.chiave} opzione={o} valore={aspetto[o.chiave]} onCambia={(v) => cambia(o.chiave, v)} />
          ))}
        </ScrollView>

        {/* Avanti o crea */}
        <TouchableOpacity
          style={[s.avanti, bloccato && { opacity: 0.4 }]} disabled={bloccato}
          onPress={ultima ? crea : () => setScheda(SCHEDE[indice + 1].id)}
        >
          {salvando ? <ActivityIndicator color={P.BG} /> : <Text style={s.avantiTesto}>{ultima ? "INIZIA L'AVVENTURA" : "AVANTI"}</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  schermo:         { flex: 1, backgroundColor: P.BG, alignItems: "center" },
  centro:          { justifyContent: "center" },
  colonna:         { flex: 1, width: "100%", maxWidth: LARGHEZZA_MAX, paddingHorizontal: 14 },
  testata:         { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  indietro:        { width: 48, height: 44, justifyContent: "center" },
  slot:            { width: 48, color: TENUE, fontSize: 12, textAlign: "right" },
  titolo:          { color: P.GOLD_LT, fontSize: 24, fontWeight: "300", letterSpacing: 4, textTransform: "uppercase" },
  sottotitolo:     { color: TENUE, fontSize: 12, marginTop: 2 },
  cornice:         { alignItems: "center", justifyContent: "flex-end", borderWidth: 1, borderColor: P.GOLD, borderRadius: 4, paddingBottom: 4, overflow: "hidden" },
  pedana:          { position: "absolute", bottom: 2, width: 190, height: 26, borderRadius: 95, backgroundColor: "rgba(201,168,76,0.14)" },
  schede:          { flexDirection: "row", marginTop: 8, borderBottomWidth: 1, borderBottomColor: P.BORDER },
  scheda:          { flexGrow: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  schedaAttiva:    { borderBottomColor: P.GOLD },
  schedaTesto:     { color: TENUE, fontSize: 12, fontWeight: "600" },
  contenuto:       { paddingVertical: 12, gap: 14 },
  griglia:         { flexDirection: "row", flexWrap: "wrap" },
  carta:           { width: "16.666%", alignItems: "center", paddingVertical: 4, borderWidth: 1, borderColor: "transparent", borderRadius: 4 },
  cartaScelta:     { borderColor: P.GOLD, backgroundColor: "rgba(201,168,76,0.08)" },
  cartaNome:       { color: P.TEXT, fontSize: 11, marginTop: 2 },
  info:            { gap: 8 },
  descrizione:     { color: P.TEXT, fontSize: 14, lineHeight: 20 },
  righeStat:       { flexDirection: "row", justifyContent: "space-between" },
  stat:            { alignItems: "center", minWidth: 34 },
  statValore:      { color: P.GOLD_LT, fontSize: 17, fontWeight: "700" },
  statNome:        { color: TENUE, fontSize: 11 },
  abilita:         { color: P.TEXT, fontSize: 13 },
  bonus:           { color: "#5DBB7B", fontSize: 13 },
  malus:           { color: "#E2705F", fontSize: 13 },
  riga:            { gap: 8 },
  rigaTesta:       { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  rigaNome:        { color: P.TEXT, fontSize: 14, flexShrink: 1 },
  selettore:       { flexDirection: "row", alignItems: "center" },
  freccia:         { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  frecciaTesto:    { color: P.GOLD, fontSize: 30, lineHeight: 34 },
  rigaValore:      { color: P.GOLD_LT, fontSize: 14, width: 124, textAlign: "center" },
  campioni:        { flexDirection: "row", gap: 6 },
  campione:        { width: 44, height: 44, padding: 5, borderWidth: 1, borderColor: "transparent", borderRadius: 4 },
  campioneScelto:  { borderColor: P.GOLD_LT },
  campioneColore:  { flex: 1, borderRadius: 2 },
  campo:           { backgroundColor: P.PANEL, borderWidth: 1, borderColor: P.GOLD, borderRadius: 4, color: P.TEXT, fontSize: 18, padding: 14 },
  aiuto:           { color: TENUE, fontSize: 12 },
  avanti:          { backgroundColor: P.GOLD, borderRadius: 4, minHeight: 50, alignItems: "center", justifyContent: "center", marginTop: 8 },
  avantiTesto:     { color: P.BG, fontSize: 15, fontWeight: "800", letterSpacing: 1 },
});
