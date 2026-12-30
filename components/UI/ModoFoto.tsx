import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { useOrizzontale } from "@/src/schermo";
import type { Comandi } from "@/components/Condivisi/CanvasWrapper";
import { componiFoto, type Soggetto } from "@/lib/game/foto";
import { EMOTE } from "@/lib/game/guida";

const ZOOM = [0.85, 1, 1.3, 1.7, 2.2];   // avvicinamenti disponibili
export const ZOOM_FOTO = ZOOM[2];        // quello di partenza
const GIRO = 45;                         // gradi di ogni tocco sui pulsanti per girarsi

// Elenco delle emote: serve sia sopra il mondo sia nella modalità foto
export function SceltaEmote({ scegli, stile }: { scegli: (id: string) => void; stile?: object }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[s.emote, stile]} contentContainerStyle={s.emoteIn}>
      {EMOTE.map((e) => (
        <Pressable key={e.id} style={s.unaEmote} onPress={() => scegli(e.id)} accessibilityRole="button" accessibilityLabel={e.nome}>
          <Text style={s.emoji}>{e.emoji}</Text><Text style={s.emoteTxt}>{e.nome}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

// Pulsante tondo con un'icona
function Tondo({ icona, nome, onPress, spento = false }: { icona: React.ComponentProps<typeof Ionicons>["name"]; nome: string; onPress: () => void; spento?: boolean }) {
  return (
    <Pressable style={[s.tondo, spento && { opacity: 0.4 }]} onPress={onPress} disabled={spento} accessibilityRole="button" accessibilityLabel={nome}>
      <Ionicons name={icona} size={22} color={P.TEXT} />
    </Pressable>
  );
}

type Props = { soggetto: Soggetto; comandi: React.MutableRefObject<Comandi | null>; zoom: number; cambiaZoom: (z: number) => void; chiudi: () => void };

// Modalità foto: si sceglie inquadratura, verso ed emote, si scatta e si salva o condivide l'immagine
export function ModoFoto({ soggetto, comandi, zoom, cambiaZoom, chiudi }: Props) {
  const orizzontale = useOrizzontale();
  const [ritratto, setRitratto] = useState(false);
  const [foto, setFoto] = useState<string | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [lavora, setLavora] = useState(false);
  const ultimo = useRef(0);

  // Trascinando in orizzontale il personaggio si gira
  const trascina = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { ultimo.current = 0; },
    onPanResponderMove: (_e, g) => { comandi.current?.gira(g.dx - ultimo.current); ultimo.current = g.dx; },
  })).current;

  // Compone l'immagine: il ritratto subito, il mondo dopo lo scatto
  async function scatta(diRitratto: boolean) {
    setLavora(true); setErrore(null);
    try { setFoto(await componiFoto(soggetto, diRitratto ? null : (await comandi.current?.scatta()) ?? null)); }
    catch (e) { console.error("Foto non riuscita:", e); setErrore("Foto non riuscita, riprova."); }
    setLavora(false);
  }

  // Aprendo la scheda Ritratto l'immagine è già pronta
  useEffect(() => { setFoto(null); if (ritratto) scatta(true); }, [ritratto]);

  // Trasforma l'immagine in un file con il nome dell'eroe
  async function inFile(): Promise<File> {
    const nome = soggetto.nome.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "eroe";
    return new File([await (await fetch(foto!)).blob()], `alyseum-${nome}.jpg`, { type: "image/jpeg" });
  }

  // Scarica l'immagine sul dispositivo
  async function salva() {
    const file = await inFile(), url = URL.createObjectURL(file), a = document.createElement("a");
    a.href = url; a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  // Apre la condivisione del telefono
  async function condividi() {
    try { await navigator.share({ files: [await inFile()] }); }
    catch (e) { if ((e as Error).name !== "AbortError") setErrore("Condivisione non riuscita: salva la foto e condividila da lì."); }
  }

  const puoCondividere = Platform.OS === "web" && !!globalThis.navigator?.canShare?.({ files: [new File([""], "a.jpg", { type: "image/jpeg" })] });
  const passo = ZOOM.indexOf(zoom);
  return (
    <View style={s.tutto}>
      {!foto && !ritratto && <View style={[StyleSheet.absoluteFill, Platform.OS === "web" ? ({ touchAction: "none" } as object) : null]} {...trascina.panHandlers} />}
      {(foto || ritratto) && (
        <View style={s.anteprima}>
          {foto ? <Image source={{ uri: foto }} style={s.foto} resizeMode="contain" accessibilityLabel="Anteprima della foto" /> : <ActivityIndicator color={P.GOLD} />}
        </View>
      )}

      <View style={s.sopra}>
        <View style={s.schede}>
          {[false, true].map((r) => (
            <Pressable key={String(r)} style={[s.scheda, ritratto === r && s.schedaAttiva]} onPress={() => setRitratto(r)} accessibilityRole="tab" accessibilityState={{ selected: ritratto === r }}>
              <Text style={[s.schedaTxt, ritratto === r && { color: "#1A1206" }]}>{r ? "Ritratto" : "Mondo"}</Text>
            </Pressable>
          ))}
        </View>
        <Tondo icona="close" nome="Chiudi la modalità foto" onPress={chiudi} />
      </View>

      {errore && <Text style={s.errore}>{errore}</Text>}
      {foto ? (
        <View style={s.sotto}>
          <View style={s.riga}>
            {!ritratto && <Pressable style={s.azione} onPress={() => setFoto(null)} accessibilityRole="button"><Text style={s.azioneTxt}>Rifai</Text></Pressable>}
            <Pressable style={[s.azione, s.piena]} onPress={salva} accessibilityRole="button"><Text style={[s.azioneTxt, { color: "#1A1206" }]}>Salva</Text></Pressable>
            {puoCondividere && <Pressable style={s.azione} onPress={condividi} accessibilityRole="button"><Text style={s.azioneTxt}>Condividi</Text></Pressable>}
          </View>
        </View>
      ) : !ritratto && (
        <View style={[s.sotto, orizzontale && s.sottoLargo]}>
          <SceltaEmote scegli={(id) => comandi.current?.emote(id)} />
          <View style={s.riga}>
            <Tondo icona="remove" nome="Allontana" onPress={() => cambiaZoom(ZOOM[passo - 1])} spento={passo <= 0} />
            <Tondo icona="arrow-undo" nome="Gira a sinistra" onPress={() => comandi.current?.gira(-GIRO)} />
            <Pressable style={s.scatta} onPress={() => scatta(false)} disabled={lavora} accessibilityRole="button" accessibilityLabel="Scatta la foto"><Ionicons name="camera" size={28} color="#1A1206" /></Pressable>
            <Tondo icona="arrow-redo" nome="Gira a destra" onPress={() => comandi.current?.gira(GIRO)} />
            <Tondo icona="add" nome="Avvicina" onPress={() => cambiaZoom(ZOOM[passo + 1])} spento={passo >= ZOOM.length - 1} />
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  tutto:       { ...StyleSheet.absoluteFillObject, zIndex: 60 },
  anteprima:   { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(6,6,12,0.94)", alignItems: "center", justifyContent: "center", paddingTop: 66, paddingBottom: 82, paddingHorizontal: 12 },
  foto:        { width: "100%", height: "100%" },
  sopra:       { position: "absolute", top: 12, left: 12, right: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  schede:      { flexDirection: "row", borderRadius: 22, backgroundColor: "rgba(5,5,8,0.78)", borderWidth: 1, borderColor: P.GOLD, overflow: "hidden" },
  scheda:      { minHeight: 42, paddingHorizontal: 18, alignItems: "center", justifyContent: "center" },
  schedaAttiva:{ backgroundColor: P.GOLD },
  schedaTxt:   { color: P.GOLD_LT, fontSize: 14, fontWeight: "700" },
  sotto:       { position: "absolute", left: 0, right: 0, bottom: 14, gap: 12, alignItems: "center" },
  sottoLargo:  { flexDirection: "row", justifyContent: "center" },
  riga:        { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  tondo:       { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(5,5,8,0.78)", borderWidth: 1, borderColor: "rgba(201,168,76,0.6)" },
  scatta:      { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", backgroundColor: P.GOLD, borderWidth: 3, borderColor: "#FFF1C9" },
  azione:      { minHeight: 46, paddingHorizontal: 20, borderRadius: 23, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: P.GOLD, backgroundColor: "rgba(5,5,8,0.8)" },
  piena:       { backgroundColor: P.GOLD },
  azioneTxt:   { color: P.GOLD_LT, fontSize: 15, fontWeight: "700" },
  errore:      { position: "absolute", left: 20, right: 20, bottom: 90, textAlign: "center", color: "#FFB3A8", fontSize: 14 },
  emote:       { flexGrow: 0, maxWidth: "100%" },
  emoteIn:     { gap: 6, paddingHorizontal: 10 },
  unaEmote:    { width: 54, height: 54, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(5,5,8,0.78)", borderWidth: 1, borderColor: "rgba(201,168,76,0.45)" },
  emoji:       { fontSize: 21, lineHeight: 27 },
  emoteTxt:    { color: P.TEXT, fontSize: 11 },
});
