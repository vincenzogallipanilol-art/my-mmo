import React, { useEffect, useMemo, useState } from "react";
import { Image, LayoutChangeEvent, Platform, Pressable, ScrollView, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { P } from "@/src/theme";
import { useOrizzontale } from "@/src/schermo";
import { precarica, useNuvole } from "@/components/UI/Nuvole";
import { sottomappaDi } from "@/lib/data/sottomappe";
import { useAuth } from "@/contexts/AuthContext";
import { fetchMappaFromSupabase, Luogo } from "@/lib/data/Mappa";
import { chiediTeletrasporto, luoghiVisitati, type Meta } from "@/lib/game/luoghi";
import { ALYSEUM, COLORE_BIOMA, MAPPA_IMG, STEMMI, LuogoSpeciale, Regione, luoghiVisibili, regioneAlPunto, regionePerNome } from "@/lib/data/alyseum";

const ZOOM_MAX = 5;
const LARGHEZZA_ELENCO = 96; // elenco dei luoghi, a destra in orizzontale

// Ciò che è selezionato: una regione, ed eventualmente un luogo speciale o un insediamento già visitato al suo interno
type Scelta = { regione: Regione; luogo?: LuogoSpeciale; meta?: Meta };

// Schermata mappa: Alyseum esplorabile, con la scheda della regione toccata
export default function Mappa() {
  const orizzontale = useOrizzontale();
  const { personaggio } = useAuth();
  const viaggia = useNuvole();
  const [luoghi, setLuoghi] = useState<Luogo[]>([]);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [scelta, setScelta] = useState<Scelta | null>(null);
  const [legenda, setLegenda] = useState(false); // elenco dei colori dei biomi

  // Misure della mappa a zoom 1: riempie l'altezza dell'area visibile
  const base = useMemo(() => {
    const k = Math.max(area.w / ALYSEUM.larghezza, area.h / ALYSEUM.altezza);
    return { k, w: ALYSEUM.larghezza * k, h: ALYSEUM.altezza * k };
  }, [area]);

  const zoom = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const coperta = useSharedValue(0);  // altezza della mappa coperta dalla scheda aperta
  const copertaX = useSharedValue(0); // larghezza coperta, quando la scheda è di lato
  const zoom0 = useSharedValue(1);
  const tx0 = useSharedValue(0);
  const ty0 = useSharedValue(0);

  const speciali = useMemo(() => luoghiVisibili(), []);
  const visitati = useMemo(() => luoghiVisitati(personaggio?.luoghi_visitati), [personaggio?.luoghi_visitati]);
  const idQui = personaggio?.loc_attuale;
  // Punto esatto del personaggio; se non ha ancora camminato nel mondo, il centro del suo luogo
  const qui: { x: number; y: number } | null = personaggio?.posizione ?? ALYSEUM.regioni.find((r) => r.id === idQui) ?? ALYSEUM.luoghi.find((l) => l.id === idQui) ?? null;

  // Spazio della scheda: in basso in verticale, a destra in orizzontale
  const altezzaScheda = Math.min(area.h * 0.55, 340);
  const larghezzaScheda = Math.min((area.w + LARGHEZZA_ELENCO) * 0.5, 380);

  // Registra quanta mappa resta nascosta sotto la scheda
  function copri(aperta: boolean) {
    coperta.value = aperta && !orizzontale ? Math.max(0, altezzaScheda - 84) : 0;
    copertaX.value = aperta && orizzontale ? Math.max(0, larghezzaScheda - LARGHEZZA_ELENCO) : 0;
  }

  // Carica i dati dei luoghi da Supabase
  useEffect(() => { fetchMappaFromSupabase().then((l) => setLuoghi([...l])); }, []);

  // Scarica in anticipo la sottomappa della regione aperta nella scheda
  useEffect(() => {
    const sotto = sottomappaDi(scelta?.regione.nome);
    if (sotto) precarica(sotto.immagine);
  }, [scelta?.regione.nome]);

  // Appena l'area è misurata, o cambia ruotando, centra la mappa su ciò che è scelto o sulla regione del personaggio
  useEffect(() => {
    if (!area.w) return;
    copri(!!scelta);
    vaiA(scelta?.luogo ?? scelta?.meta ?? scelta?.regione ?? qui ?? ALYSEUM.regioni[0], scelta ? zoom.value : 1, false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area.w, area.h, qui?.x, qui?.y, orizzontale]);

  // Tiene uno spostamento dentro i bordi della mappa
  function limita(v: number, vista: number, contenuto: number) {
    "worklet";
    return Math.min(0, Math.max(vista - contenuto, v));
  }

  // Porta un punto della mappa al centro dello schermo
  function vaiA(r: { x: number; y: number }, z: number, animata = true, durata = 350) {
    const vista = area.h - coperta.value;
    const vistaX = area.w - copertaX.value;
    const x = limita(vistaX / 2 - r.x * base.k * z, vistaX, base.w * z);
    const y = limita(vista / 2 - r.y * base.k * z, vista, base.h * z);
    const d = { duration: animata ? durata : 0 };
    zoom.value = withTiming(z, d);
    tx.value = withTiming(x, d);
    ty.value = withTiming(y, d);
  }

  // Apre la scheda e porta il punto scelto nella parte di mappa che resta visibile
  function apri(nuova: Scelta) {
    setScelta(nuova);
    copri(true);
    vaiA(nuova.luogo ?? nuova.meta ?? nuova.regione, zoom.value);
  }

  // Chiude la scheda e rimette la mappa dentro i suoi bordi
  function chiudi() {
    setScelta(null);
    copri(false);
    tx.value = withTiming(limita(tx.value, area.w, base.w * zoom.value));
    ty.value = withTiming(limita(ty.value, area.h, base.h * zoom.value));
  }

  // Seleziona un luogo nella sua regione
  function scegliLuogo(l: LuogoSpeciale) {
    apri({ regione: regionePerNome(l.regione)!, luogo: l, meta: visitati.find((m) => m.nome === l.nome) });
  }

  // Seleziona un insediamento già visitato
  function scegliMeta(m: Meta) {
    const speciale = speciali.find((l) => l.nome === m.nome);
    if (speciale) scegliLuogo(speciale); else apri({ regione: regionePerNome(m.regione)!, meta: m });
  }

  // Cade tra le nuvole e ricompare nel luogo scelto
  function teletrasporta(m: Meta) {
    viaggia("giu", () => { chiediTeletrasporto(m); router.replace("/menu-principale/Home"); });
  }

  // Seleziona il luogo o la regione toccata; sul mare chiude la scheda
  function tocca(x: number, y: number, raggio: number) {
    const vicino = speciali.find((l) => Math.hypot(l.x - x, l.y - y) < raggio);
    if (vicino) { scegliLuogo(vicino); return; }
    // Tra i luoghi visitati vince il più vicino al dito
    const [meta] = visitati.map((m) => ({ m, d: Math.hypot(m.x - x, m.y - y) })).filter((q) => q.d < raggio).sort((a, b) => a.d - b.d);
    if (meta) { scegliMeta(meta.m); return; }
    const regione = regioneAlPunto(x, y);
    if (regione) apri({ regione }); else chiudi();
  }

  // Doppio tocco: cade tra le nuvole dentro la regione; se la sottomappa non c'è ancora, ingrandisce la zona
  function entra(x: number, y: number) {
    const regione = regioneAlPunto(x, y);
    if (!regione) return;
    const sotto = sottomappaDi(regione.nome);
    if (!sotto) {
      apri({ regione });
      vaiA(regione, Math.max(zoom.value, 2.5));
      return;
    }
    const zPrima = zoom.value;
    chiudi();
    vaiA(regione, Math.max(zPrima, 3), true, 950);
    viaggia("giu", () => {
      router.push({ pathname: "/menu-principale/Sottomappa", params: { regione: regione.nome } });
      vaiA(regione, zPrima, false);
    }, sotto.immagine);
  }

  // Scende tra le nuvole fino alla Home
  function scendi() {
    viaggia("giu", () => router.replace("/menu-principale/Home"));
  }

  // Cambia lo zoom tenendo fermo il punto indicato
  function applicaZoom(z: number, fx: number, fy: number, zPrima: number, xPrima: number, yPrima: number) {
    "worklet";
    const nuovo = Math.min(ZOOM_MAX, Math.max(1, z));
    const f = nuovo / zPrima;
    zoom.value = nuovo;
    tx.value = limita(fx - (fx - xPrima) * f, area.w - copertaX.value, base.w * nuovo);
    ty.value = limita(fy - (fy - yPrima) * f, area.h - coperta.value, base.h * nuovo);
  }

  // Trascinamento con un dito
  const trascina = Gesture.Pan()
    .maxPointers(1)
    .onStart(() => { tx0.value = tx.value; ty0.value = ty.value; })
    .onUpdate((e) => {
      tx.value = limita(tx0.value + e.translationX, area.w - copertaX.value, base.w * zoom.value);
      ty.value = limita(ty0.value + e.translationY, area.h - coperta.value, base.h * zoom.value);
    });

  // Zoom con due dita
  const pizzica = Gesture.Pinch()
    .onStart(() => { zoom0.value = zoom.value; tx0.value = tx.value; ty0.value = ty.value; })
    .onUpdate((e) => applicaZoom(zoom0.value * e.scale, e.focalX, e.focalY, zoom0.value, tx0.value, ty0.value));

  // Tocco singolo: converte il punto dello schermo in coordinate della mappa
  const tocco = Gesture.Tap().maxDistance(8).onEnd((e) => {
    const k = base.k * zoom.value;
    runOnJS(tocca)((e.x - tx.value) / k, (e.y - ty.value) / k, 18 / k);
  });

  // Due tocchi consecutivi: entrano nella regione. Quello singolo aspetta di sapere se ne arriva un secondo
  const doppio = Gesture.Tap().numberOfTaps(2).maxDelay(280).maxDistance(24).onEnd((e) => {
    const k = base.k * zoom.value;
    runOnJS(entra)((e.x - tx.value) / k, (e.y - ty.value) / k);
  });

  // Pulsanti + e −: zoom sul centro dello schermo
  function zoomPulsante(f: number) {
    applicaZoom(zoom.value * f, area.w / 2, area.h / 2, zoom.value, tx.value, ty.value);
  }

  const stileMappa = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: zoom.value }],
  }));

  // I segni sulla mappa restano della stessa grandezza a ogni zoom
  const stileSegno = useAnimatedStyle(() => ({ transform: [{ scale: 1 / zoom.value }] }));
  const stileQui = useAnimatedStyle(() => ({ transform: [{ translateY: 18 * (1 / zoom.value - 1) }, { scale: 1 / zoom.value }] }));

  return (
    <View style={[s.container, orizzontale && { flexDirection: "row" }]}>
      <View
        style={s.area}
        onLayout={(e: LayoutChangeEvent) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      >
        <GestureDetector gesture={Gesture.Simultaneous(trascina, pizzica, Gesture.Exclusive(doppio, tocco))}>
          <View style={s.presa} testID="mappa-area">
            {area.w > 0 && (
              <Animated.View style={[{ width: base.w, height: base.h, transformOrigin: "0 0" } as any, stileMappa]}>
                <Image source={MAPPA_IMG} style={{ width: base.w, height: base.h }} resizeMode="stretch" />
                {/* Contorno della regione scelta e di quella del personaggio */}
                <Svg
                  style={StyleSheet.absoluteFill}
                  width={base.w}
                  height={base.h}
                  viewBox={`0 0 ${ALYSEUM.larghezza} ${ALYSEUM.altezza}`}
                  pointerEvents="none"
                >
                  {scelta && <Path d={scelta.regione.contorno} fill="rgba(255,240,190,0.22)" stroke={P.GOLD_LT} strokeWidth={2.5} fillRule="evenodd" />}
                </Svg>
                {/* Dungeon, montagne e foreste */}
                {speciali.map((l) => (
                  <Animated.View key={l.id} pointerEvents="none" style={[s.punto, { left: l.x * base.k - 7, top: l.y * base.k - 7 }, stileSegno]}>
                    <View style={[s.rombo, scelta?.luogo?.id === l.id && { backgroundColor: P.TEXT }]} />
                  </Animated.View>
                ))}
                {/* Luoghi già visitati: ci si può teletrasportare */}
                {visitati.map((m) => (
                  <Animated.View key={m.chiave} pointerEvents="none" style={[s.punto, { left: m.x * base.k - 7, top: m.y * base.k - 7 }, stileSegno]}>
                    <View style={[s.visitato, scelta?.meta?.chiave === m.chiave && s.visitatoScelto]} />
                  </Animated.View>
                ))}
                {/* Segnaposto del personaggio */}
                {qui && (
                  <Animated.View pointerEvents="none" style={[s.qui, { left: qui.x * base.k - 32, top: qui.y * base.k - 46 }, stileQui]}>
                    <Text style={s.quiTxt}>Sei qui</Text>
                    <Ionicons name="caret-down" size={12} color={P.GOLD_LT} style={{ marginTop: -5 }} />
                  </Animated.View>
                )}
              </Animated.View>
            )}
          </View>
        </GestureDetector>

        {/* Comandi sopra la mappa */}
        <Pressable style={[s.tondo, s.indietro]} onPress={scendi} accessibilityLabel="Torna alla Home">
          <Ionicons name="arrow-back" size={22} color={P.TEXT} />
        </Pressable>
        <Pressable style={[s.tondo, s.apriLegenda]} onPress={() => setLegenda(!legenda)} accessibilityLabel={legenda ? "Chiudi la legenda dei biomi" : "Apri la legenda dei biomi"}>
          <Ionicons name={legenda ? "close" : "layers-outline"} size={22} color={P.TEXT} />
        </Pressable>
        {legenda && <Legenda />}
        <View style={[s.comandi, scelta && (orizzontale ? { right: Math.max(12, larghezzaScheda - LARGHEZZA_ELENCO + 12) } : { bottom: Math.max(12, altezzaScheda - 72) })]}>
          <Pressable style={s.tondo} onPress={() => zoomPulsante(1.6)} accessibilityLabel="Ingrandisci">
            <Ionicons name="add" size={24} color={P.TEXT} />
          </Pressable>
          <Pressable style={s.tondo} onPress={() => zoomPulsante(1 / 1.6)} accessibilityLabel="Rimpicciolisci">
            <Ionicons name="remove" size={24} color={P.TEXT} />
          </Pressable>
          {qui && (
            <Pressable style={s.tondo} onPress={() => vaiA(qui, zoom.value)} accessibilityLabel="Vai alla tua posizione">
              <Ionicons name="locate" size={20} color={P.TEXT} />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        horizontal={!orizzontale} showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}
        style={[s.elenco, orizzontale && { width: LARGHEZZA_ELENCO }]} contentContainerStyle={s.elencoIn}
      >
        {ALYSEUM.regioni.map((r) => (
          <Pressable key={r.nome} style={s.voce} onPress={() => apri({ regione: r })}>
            <Image source={STEMMI[r.nome]} style={s.voceStemma} resizeMode="contain" />
            <Text style={s.voceTxt} numberOfLines={1}>{r.nome}</Text>
          </Pressable>
        ))}
        {speciali.map((l) => (
          <Pressable key={l.id} style={s.voce} onPress={() => scegliLuogo(l)}>
            <View style={s.voceIcona}><View style={s.rombo} /></View>
            <Text style={s.voceTxt} numberOfLines={1}>{l.nome}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {scelta && <Scheda scelta={scelta} luogo={luoghi.find((l) => l.id === (scelta.luogo?.id ?? scelta.regione.id))} misure={orizzontale ? { ...s.schedaLato, width: larghezzaScheda } : { height: altezzaScheda }} chiudi={chiudi}
        visitati={visitati.filter((m) => m.regione === scelta.regione.nome)} scegliMeta={scegliMeta} teletrasporta={teletrasporta} />}
    </View>
  );
}

// Pulsante che porta l'eroe nel luogo scelto
function Teletrasporto({ vai }: { vai: () => void }) {
  return (
    <Pressable style={({ pressed }) => [s.teletrasporto, pressed && { opacity: 0.8 }]} onPress={vai} accessibilityRole="button">
      <Ionicons name="sparkles" size={18} color="#1A1205" />
      <Text style={s.teletrasportoTxt}>Teletrasportati qui</Text>
    </Pressable>
  );
}

// Un bioma con il suo colore sulla mappa
function Bioma({ nome }: { nome: string }) {
  return (
    <View style={s.bioma}>
      <View style={[s.biomaColore, { backgroundColor: COLORE_BIOMA[nome] ?? P.PANEL }]} />
      <Text style={s.biomaTxt}>{nome}</Text>
    </View>
  );
}

// Legenda: tutti i biomi con il loro colore
function Legenda() {
  return (
    <View style={s.legenda} pointerEvents="none">
      {Object.keys(COLORE_BIOMA).map((b) => <Bioma key={b} nome={b} />)}
    </View>
  );
}

// Una riga "etichetta: valore" della scheda; non compare se il valore manca
function Riga({ nome, valore }: { nome: string; valore?: string | null }) {
  if (!valore || valore === "N/A") return null;
  return (
    <View style={s.riga}>
      <Text style={s.rigaNome}>{nome}</Text>
      <Text style={s.rigaVal}>{valore}</Text>
    </View>
  );
}

// Scheda della regione o del luogo scelto: popolo, segno, dati di gioco e insediamenti
function Scheda({ scelta, luogo, misure, chiudi, visitati, scegliMeta, teletrasporta }: {
  scelta: Scelta; luogo?: Luogo; misure: ViewStyle; chiudi: () => void; visitati: Meta[]; scegliMeta: (m: Meta) => void; teletrasporta: (m: Meta) => void;
}) {
  const { regione, luogo: speciale, meta } = scelta;
  if (meta && !speciale) return (
    <View style={[s.scheda, misure]}>
      <View style={s.testa}>
        <Image source={STEMMI[regione.nome]} style={s.stemma} resizeMode="contain" />
        <View style={{ flex: 1 }}>
          <Text style={s.nome}>{meta.nome}</Text>
          <Text style={s.tipo}>{meta.tipo}, {regione.nome}</Text>
        </View>
        <Pressable style={s.chiudi} onPress={chiudi} accessibilityLabel="Chiudi la scheda">
          <Ionicons name="close" size={22} color={P.TEXT} />
        </Pressable>
      </View>
      <View style={s.corpo}><Teletrasporto vai={() => teletrasporta(meta)} /></View>
    </View>
  );
  const descrizione = luogo?.descrizione || regione.descrizione;
  return (
    <View style={[s.scheda, misure]}>
      <View style={s.testa}>
        <Image source={STEMMI[regione.nome]} style={s.stemma} resizeMode="contain" />
        <View style={{ flex: 1 }}>
          <Text style={s.nome}>{speciale?.nome ?? regione.nome}</Text>
          {luogo && (
            <Text style={[s.stato, { color: luogo.safe_zone ? P.VERDE_LT : P.ROSSO_LT }]}>
              {luogo.safe_zone ? "Zona sicura" : "Zona pericolosa"}, livello {luogo.livello}
            </Text>
          )}
        </View>
        <Pressable style={s.chiudi} onPress={chiudi} accessibilityLabel="Chiudi la scheda">
          <Ionicons name="close" size={22} color={P.TEXT} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={s.corpo}>
        {speciale && (meta
          ? <Teletrasporto vai={() => teletrasporta(meta)} />
          : <Text style={s.tipo}>Mai visitato: raggiungilo a piedi per poterti teletrasportare qui.</Text>)}
        {!!descrizione && <Text style={s.descr}>{descrizione}</Text>}
        {speciale && <Riga nome="Tipo" valore={luogo?.tipo} />}
        {speciale && <Riga nome="Regione" valore={regione.nome} />}
        {!speciale && <Riga nome="Popolo" valore={regione.popolo} />}
        {!speciale && <Riga nome="Segno" valore={regione.segno ?? "Nessuna fede"} />}
        <Riga nome="Fazione" valore={luogo?.fazione} />
        <Riga nome="Elementi" valore={luogo?.elementi.join(", ")} />
        <Riga nome="Meteo" valore={luogo?.meteo} />
        {!speciale && (
          <View style={s.riga}>
            <Text style={s.rigaNome}>Territorio</Text>
            <View style={s.biomi}>{regione.biomi.map((b) => <Bioma key={b} nome={b} />)}</View>
          </View>
        )}
        {!speciale && <Riga nome="Capitale" valore={regione.capitale} />}
        {!speciale && (
          <View style={s.riga}>
            <Text style={s.rigaNome}>Luoghi visitati</Text>
            <View style={s.biomi}>
              {visitati.length === 0 && <Text style={s.rigaVal}>Ancora nessuno</Text>}
              {visitati.map((m) => (
                <Pressable key={m.chiave} style={s.meta} onPress={() => scegliMeta(m)} accessibilityRole="button">
                  <View style={s.visitato} />
                  <Text style={s.metaTxt} numberOfLines={1}>{m.nome}</Text>
                  <Ionicons name="chevron-forward" size={16} color={P.GOLD_LT} />
                </Pressable>
              ))}
            </View>
          </View>
        )}
        {!speciale && regione.nome === "Iron-Bastion" && ALYSEUM.tribu.map((t) => (
          <Riga key={t.nome} nome={t.nome} valore={t.luoghi.join(", ")} />
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container:  { flex: 1, backgroundColor: P.BG },
  area:       { flex: 1, overflow: "hidden", backgroundColor: "#51718F" },
  presa:      { flex: 1, overflow: "hidden", ...(Platform.OS === "web" ? ({ touchAction: "none", cursor: "grab", userSelect: "none" } as any) : {}) },
  tondo:      { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(5,5,8,0.82)", alignItems: "center", justifyContent: "center" },
  indietro:   { position: "absolute", top: 12, left: 12 },
  apriLegenda: { position: "absolute", top: 12, left: 64 },
  legenda:    { position: "absolute", top: 64, left: 12, backgroundColor: "rgba(5,5,8,0.82)", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, gap: 4 },
  bioma:      { flexDirection: "row", alignItems: "center", gap: 8 },
  biomaColore: { width: 14, height: 14, borderRadius: 3, borderWidth: 1, borderColor: "rgba(255,255,255,0.35)" },
  biomaTxt:   { color: P.TEXT, fontSize: 13, lineHeight: 19 },
  biomi:      { flex: 1, gap: 2 },
  comandi:    { position: "absolute", right: 12, bottom: 12, gap: 8 },
  qui:        { position: "absolute", width: 64, alignItems: "center" },
  quiTxt:     { color: "#1A1205", backgroundColor: P.GOLD_LT, fontSize: 11, fontWeight: "700", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 4, overflow: "hidden" },
  punto:      { position: "absolute", width: 14, height: 14, alignItems: "center", justifyContent: "center" },
  rombo:      { width: 10, height: 10, backgroundColor: P.ROSSO_LT, borderWidth: 1.5, borderColor: "#1A1205", transform: [{ rotate: "45deg" }] },
  visitato:   { width: 10, height: 10, borderRadius: 5, backgroundColor: P.GOLD_LT, borderWidth: 1.5, borderColor: "#1A1205" },
  visitatoScelto: { width: 14, height: 14, borderRadius: 7, backgroundColor: P.TEXT },
  tipo:       { color: "#BDB6A6", fontSize: 13, lineHeight: 19 },
  meta:       { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8 },
  metaTxt:    { flex: 1, color: P.TEXT, fontSize: 14 },
  teletrasporto: { minHeight: 48, borderRadius: 8, backgroundColor: P.GOLD_LT, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  teletrasportoTxt: { color: "#1A1205", fontSize: 15, fontWeight: "700" },
  elenco:     { flexGrow: 0, backgroundColor: P.PANEL },
  elencoIn:   { paddingHorizontal: 8, paddingVertical: 8, gap: 4 },
  voce:       { width: 84, alignItems: "center", gap: 4, paddingVertical: 4 },
  voceStemma: { width: 44, height: 44 },
  voceIcona:  { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  voceTxt:    { color: P.TEXT, fontSize: 11 },
  scheda:     { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: P.PANEL, borderTopWidth: 1, borderTopColor: P.GOLD },
  schedaLato: { left: "auto", top: 0, borderTopWidth: 0, borderLeftWidth: 1, borderLeftColor: P.GOLD },
  testa:      { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  stemma:     { width: 56, height: 56 },
  nome:       { color: P.GOLD_LT, fontSize: 22, fontWeight: "700" },
  stato:      { fontSize: 13, marginTop: 2 },
  chiudi:     { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  corpo:      { paddingHorizontal: 16, paddingBottom: 20, gap: 8 },
  descr:      { color: P.TEXT, fontSize: 14, lineHeight: 20, marginBottom: 4 },
  riga:       { flexDirection: "row", gap: 12 },
  rigaNome:   { width: 112, color: "#9A9186", fontSize: 13, lineHeight: 19 },
  rigaVal:    { flex: 1, color: P.TEXT, fontSize: 13, lineHeight: 19 },
});
