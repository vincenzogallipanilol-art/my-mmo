import React, { useEffect, useRef, useState } from "react";
import { Animated, Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { STEMMI } from "@/lib/data/alyseum";
import { ICONE_LUOGHI } from "@/lib/data/iconeMappa";
import { LegendaBussola } from "@/components/UI/LegendaBussola";
import { altezza, METRI } from "@/lib/game/altezze";
import { sotterraneo } from "@/lib/game/sotterraneo";
import { creaMinimappa, latoVisto, LATI_VISTI } from "@/lib/game/minimappa";
import { gradiDi, luogoDaMostrare, scarto, segniVicini, territorioDavanti, versoMeta, type Rotta, type Segno } from "@/lib/game/rotta";

const CORNICE = norm(13);          // fascia con i punti cardinali
const MAPPA = norm(98);            // lato della minimappa
const RIGHE = norm(46);            // spazio delle tre righe di testo
const NOME_LUNGO = 19;             // lettere oltre cui il nome del luogo si rimpicciolisce per entrare nella riga
export const LARGHEZZA_BUSSOLA = MAPPA + CORNICE * 2;
export const ALTEZZA_BUSSOLA = LARGHEZZA_BUSSOLA + RIGHE;
const AGGIORNA = 200;              // millisecondi tra un controllo dei dintorni e l'altro
const NITIDEZZA = 2;               // punti della tela per ogni punto dello schermo

const NOMI = ["Nord", "Nord-Est", "Est", "Sud-Est", "Sud", "Sud-Ovest", "Ovest", "Nord-Ovest"];

type Dintorni = { metri: number; verso: string | null; punto: number; segni: Segno[]; luogo: Segno | null; meta: ReturnType<typeof versoMeta> | null; quest: ReturnType<typeof versoMeta> | null };

// Bussola quadrata: minimappa dei dintorni al centro, punti cardinali attorno, sotto le tre righe territorio, luogo vicino e passi; toccandola si apre la legenda.
// Con una meta scelta sulla mappa una freccia dorata indica da che parte andare
// Con una missione in corso una stella indica dove porta; i luoghi mai visitati hanno il punto interrogativo
export function Bussola({ rotta, meta, quest, visitati }: { rotta: React.MutableRefObject<Rotta | null>; meta: { x: number; y: number } | null; quest?: { x: number; y: number } | null; visitati?: React.MutableRefObject<string[]> }) {
  const questRef = useRef(quest);
  questRef.current = quest;
  const metaRef = useRef(meta);
  metaRef.current = meta;
  const tela = useRef<HTMLCanvasElement>(null);
  const giro = useRef(new Animated.Value(0)).current;
  const [dintorni, setDintorni] = useState<Dintorni | null>(null);
  const [legenda, setLegenda] = useState(false);
  const [ingrandimento, setIngrandimento] = useState(1); // posizione in LATI_VISTI: più è alta, più mondo si vede
  const lato = latoVisto(ingrandimento), ingrandimentoRef = useRef(ingrandimento);
  ingrandimentoRef.current = ingrandimento;

  // Segue l'eroe: ridisegna la minimappa, gira la freccia con dolcezza e ogni tanto ricontrolla cosa c'è attorno
  useEffect(() => {
    if (Platform.OS !== "web" || !tela.current) return;
    const disegna = creaMinimappa(tela.current);
    let fotogramma = 0, gradi: number | null = null, controllato = 0, precedente = "";
    // Lavoro di un fotogramma
    const segui = (ora: number) => {
      fotogramma = requestAnimationFrame(segui);
      const r = rotta.current;
      if (!r) return;
      disegna(r.x, r.y, latoVisto(ingrandimentoRef.current));
      const rivolto = gradiDi(r.dirX, r.dirY);
      const manca: number = gradi === null ? 0 : scarto(gradi, rivolto);
      if (gradi === null || Math.abs(manca) > 0.1) {
        gradi = gradi === null || Math.abs(manca) < 0.5 ? rivolto : (gradi + manca * 0.14 + 360) % 360;
        giro.setValue(gradi);
      }
      if (ora - controllato < AGGIORNA) return;
      controllato = ora;
      const segni = segniVicini(r, visitati?.current ?? []);
      const sotto = sotterraneo(); // in una galleria: la città più vicina all'altra uscita, e niente quota
      const nuovi = { metri: sotto ? 0 : Math.round((altezza(r.x, r.y) * METRI) / 10) * 10, verso: sotto ? sotto.verso : territorioDavanti(r.x, r.y, rivolto), punto: Math.round(rivolto / 45) % 8, segni, luogo: luogoDaMostrare(segni, rivolto), meta: sotto ? null : metaRef.current && versoMeta(r, metaRef.current), quest: questRef.current && !sotto ? versoMeta(r, questRef.current) : null };
      // Aggiorna icone e scritte solo se è cambiato qualcosa di visibile
      const impronta = JSON.stringify(nuovi, (_k, v) => (typeof v === "number" ? Math.round(v) : v));
      if (impronta === precedente) return;
      precedente = impronta;
      setDintorni(nuovi);
    };
    fotogramma = requestAnimationFrame(segui);
    return () => cancelAnimationFrame(fotogramma);
  }, []);

  const nemici = dintorni?.segni.filter((q) => q.tipo === "nemico" && Math.max(Math.abs(q.dx), Math.abs(q.dy)) < lato / 2).length ?? 0;
  const luogo = dintorni?.luogo, punto = dintorni?.punto ?? -1;
  const verso = !dintorni ? "" : dintorni.verso ? `Verso ${dintorni.verso}` : "Verso il mare aperto";
  const passi = !luogo ? "" : luogo.passi === 0 ? "Sei qui" : `${luogo.passi.toLocaleString("it-IT")} ${luogo.passi === 1 ? "passo" : "passi"}`;
  // La meta si vede dalla freccia sulla minimappa; a voce la leggono i lettori di schermo
  const guida = meta && dintorni?.meta;
  const voceMeta = !guida ? "" : guida.passi < 2 ? "Sei arrivato alla tua meta" : `La tua meta è a ${NOMI[Math.round(guida.gradi / 45) % 8]}, ${guida.passi} passi`;

  // Stile di un punto cardinale: acceso se è verso dove si cammina (i = 0 Nord, 2 Est, 4 Sud, 6 Ovest)
  const cardinale = (i: number) => [s.cardinale, Math.abs(scarto(i * 45, punto * 45)) <= 45 && punto >= 0 && s.acceso];

  return (
    <>
    {legenda && <LegendaBussola chiudi={() => setLegenda(false)} />}
    <Pressable style={s.bussola} onPress={() => setLegenda(true)} accessibilityRole="button" accessibilityLabel={[NOMI[punto], verso, luogo?.nome, passi, voceMeta, nemici ? `Nemici vicini: ${nemici}` : "", "Apri la legenda"].filter(Boolean).join(". ")}>
      <Text style={[s.cardinale, s.nord]}>▲ N</Text>
      <View style={s.aiuto}><Text style={s.aiutoTxt}>?</Text></View>
      <View style={s.centro}>
        <Text style={cardinale(6)}>O</Text>
        <View style={s.mappa}>
          {Platform.OS === "web" && <canvas ref={tela} width={MAPPA * NITIDEZZA} height={MAPPA * NITIDEZZA} style={{ width: "100%", height: "100%", opacity: 0.8 }} />}
          {/* Prima i luoghi lontani, così quelli vicini restano sopra */}
          {dintorni && [...dintorni.segni].reverse().map((q) => <SegnoMappa key={q.chiave} segno={q} k={MAPPA / lato} />)}
          {dintorni?.quest && <SegnoMappa segno={{ ...dintorni.quest, chiave: "quest", tipo: "quest" }} k={MAPPA / lato} />}
          {guida && <SegnoMeta {...guida} k={MAPPA / lato} />}
          <Animated.View style={[s.eroe, { transform: [{ rotate: giro.interpolate({ inputRange: [0, 360], outputRange: ["0deg", "360deg"] }) }] }]}>
            <Svg width="100%" height="100%" viewBox="0 0 12 12">
              <Path d="M6 0.8 L10.4 11 L6 8.6 L1.6 11 Z" fill="#FFFFFF" stroke="#120E05" strokeWidth={1.2} strokeLinejoin="round" />
            </Svg>
          </Animated.View>
          {!!dintorni?.metri && <Text style={s.quota}>{dintorni.metri.toLocaleString("it-IT")} m</Text>}
          {nemici > 0 && <Text style={s.nemiciTxt}>{nemici} {nemici === 1 ? "nemico" : "nemici"}</Text>}
        </View>
        <Text style={cardinale(2)}>E</Text>
      </View>
      <View style={s.sotto}>
        <Ingrandisci segno="−" nome="Mostra più mondo" spento={ingrandimento === LATI_VISTI.length - 1} premi={() => setIngrandimento((n) => Math.min(LATI_VISTI.length - 1, n + 1))} />
        <Text style={cardinale(4)}>S</Text>
        <Ingrandisci segno="+" nome="Ingrandisci" spento={ingrandimento === 0} premi={() => setIngrandimento((n) => Math.max(0, n - 1))} />
      </View>
      <View style={s.righe}>
        <Text style={[s.verso, verso.length > NOME_LUNGO && { fontSize: norm((11 * NOME_LUNGO) / verso.length) }]} numberOfLines={1}>{verso}</Text>
        {!!luogo?.nome && <Text style={[s.vicino, luogo.nome.length > NOME_LUNGO && { fontSize: norm((10 * NOME_LUNGO) / luogo.nome.length) }]} numberOfLines={1}>{luogo.nome}</Text>}
        {!!passi && <Text style={s.passi} numberOfLines={1}>{passi}</Text>}
      </View>
    </Pressable>
    </>
  );
}

// Pulsante che avvicina o allontana il radar; l'area da toccare è più grande del segno
function Ingrandisci({ segno, nome, spento, premi }: { segno: string; nome: string; spento: boolean; premi: () => void }) {
  return <Pressable style={[s.tasto, spento && { opacity: 0.35 }]} hitSlop={10} disabled={spento} onPress={(e) => { e.stopPropagation(); premi(); }} accessibilityRole="button" accessibilityLabel={nome}><Text style={s.tastoTxt}>{segno}</Text></Pressable>;
}

// Un luogo o un nemico sulla minimappa; i luoghi fuori dall'area restano sul bordo, più piccoli e sbiaditi
function SegnoMappa({ segno, k: K }: { segno: Segno; k: number }) {
  const mezzo = MAPPA / 2, x = segno.dx * K, y = segno.dy * K;
  if (segno.tipo === "nemico") return <View style={[s.nemico, { left: mezzo + x - norm(2), top: mezzo + y - norm(2) }]} />;
  const icona = ICONE_LUOGHI[segno.tipo], fuori = Math.max(Math.abs(x), Math.abs(y)) > mezzo - norm(segno.tipo === "quest" ? 7 : 0);
  const lato = norm(fuori && segno.tipo !== "quest" ? Math.min(10, icona.misura * 0.7) : icona.misura), stringi = fuori ? (mezzo - lato / 2) / Math.max(Math.abs(x), Math.abs(y)) : 1;
  const immagine = icona.immagine ?? (segno.tipo === "capitale" ? STEMMI[segno.nome!] : undefined);
  return (
    <View style={[s.segno, { width: lato, height: lato, left: mezzo + x * stringi - lato / 2, top: mezzo + y * stringi - lato / 2, opacity: fuori && segno.tipo !== "quest" ? 0.75 : 1 }]}>
      {immagine
        ? <Image source={immagine} style={s.immagine} resizeMode="contain" />
        : icona.tracciato ? <Svg width="100%" height="100%" viewBox="0 0 12 12"><Path d={icona.tracciato} fill={icona.colore} stroke="#120E05" strokeWidth={0.8} /></Svg>
        : <Ionicons name={icona.simbolo as any} size={lato} color={icona.colore} style={s.simbolo} />}
    </View>
  );
}

// La meta sulla minimappa: una bandierina se è nei dintorni, altrimenti una freccia sul bordo che indica da che parte andare
function SegnoMeta({ dx, dy, gradi, k: K }: { dx: number; dy: number; gradi: number; k: number }) {
  const mezzo = MAPPA / 2, x = dx * K, y = dy * K, lontano = Math.max(Math.abs(x), Math.abs(y)), lato = norm(18);
  const fuori = lontano > mezzo - lato / 2, stringi = fuori ? (mezzo - lato / 2) / lontano : 1;
  return (
    <View style={[s.segno, { width: lato, height: lato, left: mezzo + x * stringi - lato / 2, top: mezzo + y * stringi - lato / 2 }, fuori && { transform: [{ rotate: `${gradi}deg` }] }]}>
      {fuori
        ? <Svg width="100%" height="100%" viewBox="0 0 12 12"><Path d="M6 0.6 L11.3 11.2 L6 9 L0.7 11.2 Z" fill={P.GOLD_LT} stroke="#120E05" strokeWidth={0.9} strokeLinejoin="round" /></Svg>
        : <Ionicons name="flag" size={lato} color={P.GOLD_LT} style={s.simbolo} />}
    </View>
  );
}

const s = StyleSheet.create({
  bussola:   { position: "absolute", top: norm(6), right: norm(10), width: LARGHEZZA_BUSSOLA, height: ALTEZZA_BUSSOLA, zIndex: 11, alignItems: "center", borderRadius: norm(6), backgroundColor: "rgba(5,5,8,0.55)" },
  centro:    { flexDirection: "row", alignItems: "center" },
  cardinale: { width: CORNICE, height: CORNICE, textAlign: "center", color: "#BDB6A6", fontSize: norm(9), lineHeight: CORNICE, fontWeight: "800" },
  acceso:    { color: P.GOLD_LT, fontSize: norm(11) },
  nord:      { width: norm(40), color: P.GOLD_LT, fontSize: norm(11), fontWeight: "900" },
  aiuto:     { position: "absolute", top: norm(2), right: norm(2), width: norm(15), height: norm(15), borderRadius: norm(8), backgroundColor: P.GOLD, alignItems: "center", justifyContent: "center", zIndex: 2 },
  aiutoTxt:  { color: "#1A1206", fontSize: norm(10), lineHeight: norm(14), fontWeight: "900" },
  nemiciTxt: { position: "absolute", left: norm(3), bottom: norm(2), color: "#FF8A7A", fontSize: norm(9), lineHeight: norm(12), fontWeight: "800", textShadowColor: "#000", textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 } },
  quota:     { position: "absolute", right: norm(3), top: norm(1), color: "#FFF3D0", fontSize: norm(9), lineHeight: norm(12), fontWeight: "800", textShadowColor: "#000", textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 } },
  sotto:     { width: MAPPA, height: CORNICE, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tasto:     { width: norm(24), height: CORNICE - 1, borderRadius: norm(3), backgroundColor: "rgba(201,168,76,0.28)", alignItems: "center", justifyContent: "center" },
  tastoTxt:  { color: P.GOLD_LT, fontSize: norm(12), lineHeight: norm(12), fontWeight: "900" },
  mappa:     { width: MAPPA, height: MAPPA, overflow: "hidden", borderRadius: norm(3), outlineWidth: 1, outlineColor: "rgba(201,168,76,0.6)", outlineStyle: "solid" },
  segno:     { position: "absolute" },
  simbolo:   { textShadowColor: "#000", textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 } },
  immagine:  { width: "100%", height: "100%" },
  nemico:    { position: "absolute", width: norm(4), height: norm(4), borderRadius: norm(2), backgroundColor: "#FF4D4D" },
  eroe:      { position: "absolute", left: MAPPA / 2 - norm(5.5), top: MAPPA / 2 - norm(5.5), width: norm(11), height: norm(11) },
  righe:     { width: "94%", height: RIGHE, alignItems: "center" },
  verso:     { maxWidth: "100%", color: P.GOLD_LT, fontSize: norm(11), lineHeight: norm(14), fontWeight: "700" },
  vicino:    { maxWidth: "100%", color: P.TEXT, fontSize: norm(10), lineHeight: norm(13), fontWeight: "600" },
  passi:     { color: P.GOLD_LT, fontSize: norm(10), lineHeight: norm(13), fontWeight: "700" },
});
