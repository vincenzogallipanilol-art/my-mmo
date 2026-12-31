import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image, LayoutChangeEvent, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Extrapolation, interpolate, runOnJS, SharedValue, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { P } from "@/src/theme";
import { useOrizzontale } from "@/src/schermo";
import { useNuvole } from "@/components/UI/Nuvole";
import { useAuth } from "@/contexts/AuthContext";
import { PulsanteTraccia } from "@/components/UI/PulsanteTraccia";
import { postoBorgo, puntoCalpestabile } from "@/lib/game/posti";
import { piazzaDelLuogo } from "@/lib/game/mondo";
import { UNITA } from "@/lib/game/rilievo";
import { chiediTeletrasporto, esiste, luoghiVisitati, type Meta } from "@/lib/game/luoghi";
import { ConfermaViaggio } from "@/components/UI/ConfermaViaggio";
import { calcolaViaggio, doveSiTrova } from "@/lib/logic/viaggio";
import { getLuogoById } from "@/lib/data/Mappa";
import { MAPPA_IMG, STEMMI, luoghiVisibili, regioneAlPunto, regionePerNome } from "@/lib/data/alyseum";
import { SediDelLuogo } from "@/components/UI/SediDelLuogo";
import { Insediamento, Sottomappa as Dati, sottomappaDi, Tribu } from "@/lib/data/sottomappe";

const ZOOM_ARRIVO = 1.25; // zoom a cui si ferma la caduta tra le nuvole

// Schermata sottomappa: apre la regione richiesta, o torna alla mappa se non è ancora disegnata
export default function Sottomappa() {
  const { regione } = useLocalSearchParams<{ regione?: string }>();
  const dati = sottomappaDi(regione);
  if (!regione || !dati) return <Redirect href="/menu-principale/Mappa" />;
  return <Esplora key={regione} regione={regione} dati={dati} />;
}

// Regione esplorabile vista dall'alto, con villaggi, borghi e tribù
function Esplora({ regione, dati }: { regione: string; dati: Dati }) {
  const orizzontale = useOrizzontale();
  const viaggia = useNuvole();
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [scelto, setScelto] = useState<Insediamento | null>(null);
  const [punto, setPunto] = useState<{ x: number; y: number; regione: string } | null>(null); // punto toccato lontano dai luoghi

  // Misure a zoom 1: l'immagine quadrata riempie tutta l'area
  const lato = Math.max(area.w, area.h);
  const k = lato / dati.lato;

  // Più luoghi ci sono, più bisogna avvicinarsi prima di leggerne i nomi
  const luoghi = useMemo(() => dati.insediamenti.filter((i) => esiste(i.nome)), [dati]);
  const daVillaggi = Math.min(5, Math.max(1.4, 1.4 * Math.sqrt(luoghi.length / 26)));
  const daCitta = Math.max(1.4, daVillaggi * 0.55);
  const zoomMax = Math.min(8, Math.max(5, daVillaggi * 2));

  // Luoghi già visitati dal personaggio: solo lì ci si può teletrasportare
  const { personaggioAttivo } = useAuth();
  const visitati = useMemo(() => luoghiVisitati(personaggioAttivo?.luoghi_visitati), [personaggioAttivo?.luoghi_visitati]);

  // Trova il luogo visitato che corrisponde a un insediamento
  function visitato(i: Insediamento): Meta | undefined {
    return visitati.find((m) => m.nome === i.nome && Math.hypot(m.x - i.x, m.y - i.y) < 3);
  }

  // Centro dei luoghi della regione, punto di partenza della vista
  const centro = useMemo(() => {
    if (!dati.tribu) return { x: dati.x + dati.lato / 2, y: dati.y + dati.lato / 2 };
    const xs = dati.insediamenti.map((i) => i.x), ys = dati.insediamenti.map((i) => i.y);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  }, [dati]);

  // Dove si trova il giocatore, se cade nel riquadro di questa regione
  const qui = doveSiTrova(personaggioAttivo);
  const nelRiquadro = !!qui && qui.x >= dati.x && qui.y >= dati.y && qui.x <= dati.x + dati.lato && qui.y <= dati.y + dati.lato;
  const partenzaVista = qui && regioneAlPunto(qui.x, qui.y)?.nome === regione ? qui : centro; // la vista si apre sul giocatore, se è in questa regione

  const arrivato = useRef(false);
  const zoom = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const zoom0 = useSharedValue(1);
  const tx0 = useSharedValue(0);
  const ty0 = useSharedValue(0);

  // Riquadro inquadrato, a scatti: si disegnano solo i segni che ci cadono dentro
  const [vista, setVista] = useState({ z: 1, x: 0, y: 0 });
  useAnimatedReaction(
    () => { const z = Math.round(zoom.value * 5) / 5; return { z, x: Math.round(tx.value / zoom.value * z / 120) * 120, y: Math.round(ty.value / zoom.value * z / 120) * 120 }; },
    (ora, prima) => { if (!prima || ora.z !== prima.z || ora.x !== prima.x || ora.y !== prima.y) runOnJS(setVista)(ora); },
  );

  // Dice se un insediamento va disegnato: dentro la vista e abbastanza vicino da distinguerlo
  function siVede(i: Insediamento): boolean {
    if (scelto === i) return true;
    if (luoghi.length > 60 && i.tipo !== "Capitale" && vista.z < (i.tipo === "Città" ? daCitta : daVillaggi) - 0.4) return false;
    const x = (i.x - dati.x) * k * vista.z + vista.x, y = (i.y - dati.y) * k * vista.z + vista.y;
    return x > -200 && y > -200 && x < area.w + 200 && y < area.h + 200;
  }

  // Appena l'area è misurata, o cambia ruotando, rimette la vista sul punto scelto, sul giocatore o sul centro
  useEffect(() => {
    if (!area.w) return;
    vaiA(scelto ?? punto ?? partenzaVista, zoom.value, false);
    // Solo all'arrivo: continua a scendere mentre le nuvole si aprono
    if (!arrivato.current) { arrivato.current = true; vaiA(partenzaVista, ZOOM_ARRIVO, true, 1500); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area.w, area.h]);

  // Tiene uno spostamento dentro i bordi dell'immagine
  function limita(v: number, vista: number, contenuto: number) {
    "worklet";
    return Math.min(0, Math.max(vista - contenuto, v));
  }

  // Porta un punto della regione al centro dello schermo
  function vaiA(punto: { x: number; y: number }, z: number, animata = true, durata = 350) {
    const d = { duration: animata ? durata : 0 };
    zoom.value = withTiming(z, d);
    tx.value = withTiming(limita(area.w / 2 - (punto.x - dati.x) * k * z, area.w, lato * z), d);
    ty.value = withTiming(limita(area.h / 2 - (punto.y - dati.y) * k * z, area.h, lato * z), d);
  }

  // Seleziona l'insediamento più vicino al tocco; lontano da tutti segna il punto, e sul mare chiude la scheda
  function tocca(x: number, y: number, raggio: number) {
    let vicino: Insediamento | null = null, minimo = raggio;
    for (const i of luoghi) {
      const d = Math.hypot(i.x - x, i.y - y);
      if (d < minimo) { minimo = d; vicino = i; }
    }
    setScelto(vicino);
    const terra = vicino ? null : regioneAlPunto(x, y);
    if (terra) {
      const a = puntoCalpestabile({ x: x * UNITA, y: y * UNITA }), p = { x: a.x / UNITA, y: a.y / UNITA, regione: terra.nome };
      setPunto(p);
      vaiA(p, zoom.value);
    } else setPunto(null);
    if (vicino) vaiA(vicino, Math.max(zoom.value, 2, daVillaggi + 0.4));
  }

  // Cambia lo zoom tenendo fermo il punto indicato
  function applicaZoom(z: number, fx: number, fy: number, zPrima: number, xPrima: number, yPrima: number) {
    "worklet";
    const nuovo = Math.min(zoomMax, Math.max(1, z));
    const f = nuovo / zPrima;
    zoom.value = nuovo;
    tx.value = limita(fx - (fx - xPrima) * f, area.w, lato * nuovo);
    ty.value = limita(fy - (fy - yPrima) * f, area.h, lato * nuovo);
  }

  // Trascinamento con un dito
  const trascina = Gesture.Pan()
    .maxPointers(1)
    .onStart(() => { tx0.value = tx.value; ty0.value = ty.value; })
    .onUpdate((e) => {
      tx.value = limita(tx0.value + e.translationX, area.w, lato * zoom.value);
      ty.value = limita(ty0.value + e.translationY, area.h, lato * zoom.value);
    });

  // Zoom con due dita
  const pizzica = Gesture.Pinch()
    .onStart(() => { zoom0.value = zoom.value; tx0.value = tx.value; ty0.value = ty.value; })
    .onUpdate((e) => applicaZoom(zoom0.value * e.scale, e.focalX, e.focalY, zoom0.value, tx0.value, ty0.value));

  // Tocco singolo: converte il punto dello schermo in coordinate della mappa
  const tocco = Gesture.Tap().maxDistance(8).onEnd((e) => {
    const kz = k * zoom.value;
    runOnJS(tocca)((e.x - tx.value) / kz + dati.x, (e.y - ty.value) / kz + dati.y, 26 / kz);
  });

  // Pulsanti + e −: zoom sul centro dello schermo
  function zoomPulsante(f: number) {
    applicaZoom(zoom.value * f, area.w / 2, area.h / 2, zoom.value, tx.value, ty.value);
  }

  // Risale tra le nuvole fino alla mappa del mondo
  function risali() {
    viaggia("su", () => router.replace("/menu-principale/Mappa"), MAPPA_IMG);
  }

  const [partenza, setPartenza] = useState<Meta | null>(null); // viaggio da confermare

  // Dopo la conferma paga il viaggio, cade tra le nuvole e ricompare nel luogo scelto
  function teletrasporta(m: Meta) {
    setPartenza(null);
    viaggia("giu", () => { chiediTeletrasporto(m, calcolaViaggio(qui ?? m, m).costo); router.replace("/menu-principale/Home"); });
  }

  const stileMappa = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: zoom.value }],
  }));

  const bandiera = personaggioAttivo?.traccia?.luogo; // meta impostata
  const stileSpillo = useAnimatedStyle(() => ({ transform: [{ translateY: 11 * (1 / zoom.value - 1) }, { scale: 1 / zoom.value }] })); // la punta resta sul punto
  const meta = scelto && visitato(scelto);
  const posto = scelto && postoBorgo(scelto.nome, piazzaDelLuogo(regionePerNome(regione)?.id ?? "")); // dove sta nel mondo, per la freccia guida
  const arrivo = partenza && getLuogoById(luoghiVisibili().find((l) => l.nome === partenza.nome)?.id ?? regionePerNome(partenza.regione)?.id ?? "");
  const tribu = scelto && dati.tribu?.find((t) => t.nome === scelto.tribu);

  return (
    <View
      style={s.area}
      onLayout={(e: LayoutChangeEvent) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      <GestureDetector gesture={Gesture.Simultaneous(trascina, pizzica, tocco)}>
        <View style={s.presa} testID="sottomappa-area">
          {area.w > 0 && (
            <Animated.View style={[{ width: lato, height: lato, transformOrigin: "0 0" } as any, stileMappa]}>
              <Image source={dati.immagine} style={{ width: lato, height: lato }} resizeMode="stretch" />
              {dati.tribu?.map((t) => <NomeTribu key={t.nome} tribu={t} x={(t.x - dati.x) * k} y={(t.y - dati.y) * k} zoom={zoom} />)}
              {luoghi.filter(siVede).map((i) => (
                <Segno key={`${i.nome} ${i.x}`} luogo={i} da={i.tipo === "Città" ? daCitta : daVillaggi} visitato={!!visitato(i)} x={(i.x - dati.x) * k} y={(i.y - dati.y) * k} zoom={zoom} attivo={scelto === i} />
              ))}
              {nelRiquadro && <Giocatore x={(qui.x - dati.x) * k} y={(qui.y - dati.y) * k} zoom={zoom} />}
              {/* Punto appena toccato e meta impostata */}
              {punto && <Animated.View pointerEvents="none" style={[s.spillo, { left: (punto.x - dati.x) * k - 13, top: (punto.y - dati.y) * k - 24 }, stileSpillo]}><Ionicons name="location" size={26} color={P.TEXT} style={s.ombra} /></Animated.View>}
              {bandiera && <Animated.View pointerEvents="none" style={[s.spillo, { left: (bandiera.x - dati.x) * k - 13, top: (bandiera.y - dati.y) * k - 24 }, stileSpillo]}><Ionicons name="flag" size={24} color={P.GOLD_LT} style={s.ombra} /></Animated.View>}
            </Animated.View>
          )}
        </View>
      </GestureDetector>

      {/* Comandi sopra la mappa */}
      <Pressable style={[s.tondo, s.indietro]} onPress={risali} accessibilityLabel="Torna alla mappa del mondo">
        <Ionicons name="arrow-back" size={22} color={P.TEXT} />
      </Pressable>
      <View style={s.titolo} pointerEvents="none">
        <Image source={STEMMI[regione]} style={s.stemma} resizeMode="contain" />
        <Text style={s.titoloTxt}>{regione}</Text>
      </View>
      <View style={[s.comandi, (scelto || punto) && !orizzontale && s.comandiAlti]}>
        <Pressable style={s.tondo} onPress={() => zoomPulsante(1.6)} accessibilityLabel="Ingrandisci">
          <Ionicons name="add" size={24} color={P.TEXT} />
        </Pressable>
        <Pressable style={s.tondo} onPress={() => zoomPulsante(1 / 1.6)} accessibilityLabel="Rimpicciolisci">
          <Ionicons name="remove" size={24} color={P.TEXT} />
        </Pressable>
      </View>

      {/* Scheda del punto toccato */}
      {punto && !scelto && (
        <View style={[s.scheda, orizzontale && s.schedaLato]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.nome}>Punto scelto</Text>
            <Text style={s.tipo}>{punto.regione}</Text>
            <PulsanteTraccia nome={`Punto in ${punto.regione}`} x={punto.x} y={punto.y} />
          </View>
          <Pressable style={s.chiudi} onPress={() => setPunto(null)} accessibilityLabel="Chiudi la scheda">
            <Ionicons name="close" size={22} color={P.TEXT} />
          </Pressable>
        </View>
      )}

      {/* Scheda dell'insediamento scelto */}
      {scelto && (
        <View style={[s.scheda, orizzontale && s.schedaLato]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.nome}>{scelto.nome}</Text>
            <Text style={s.tipo}>{scelto.tipo}, {scelto.tribu ? `tribù ${scelto.tribu}` : regione}</Text>
            {tribu && <Text style={s.descr}>{tribu.descrizione}</Text>}
            <SediDelLuogo nome={scelto.nome} x={scelto.x} y={scelto.y} />
            {meta
              ? <Pressable style={({ pressed }) => [s.teletrasporto, pressed && { opacity: 0.8 }]} onPress={() => setPartenza(meta)} accessibilityRole="button">
                  <Ionicons name="sparkles" size={18} color="#1A1205" />
                  <Text style={s.teletrasportoTxt}>Teletrasportati qui</Text>
                </Pressable>
              : <Text style={s.descr}>Mai visitato: raggiungilo a piedi per poterti teletrasportare qui.</Text>}
            {posto && <PulsanteTraccia nome={scelto.nome} x={posto.x / UNITA} y={posto.y / UNITA} />}
          </View>
          <Pressable style={s.chiudi} onPress={() => setScelto(null)} accessibilityLabel="Chiudi la scheda">
            <Ionicons name="close" size={22} color={P.TEXT} />
          </Pressable>
        </View>
      )}
      {partenza && <ConfermaViaggio nome={partenza.nome} luogo={arrivo ?? undefined} viaggio={calcolaViaggio(qui ?? partenza, partenza)} livello={personaggioAttivo?.livello ?? 1} oro={personaggioAttivo?.oro ?? 0} visitato conferma={() => teletrasporta(partenza)} annulla={() => setPartenza(null)} />}
    </View>
  );
}

// Puntino blu del giocatore: resta della stessa grandezza a ogni zoom
function Giocatore({ x, y, zoom }: { x: number; y: number; zoom: SharedValue<number> }) {
  const stile = useAnimatedStyle(() => ({ transform: [{ scale: 1 / zoom.value }] }));
  return (
    <Animated.View pointerEvents="none" testID="giocatore" accessibilityLabel="La tua posizione" style={[s.giocatore, { left: x - 16, top: y - 16 }, stile]}>
      <View style={s.giocatorePunto} />
    </Animated.View>
  );
}

// Nome di una tribù: si legge da lontano e svanisce avvicinandosi ai villaggi
function NomeTribu({ tribu, x, y, zoom }: { tribu: Tribu; x: number; y: number; zoom: SharedValue<number> }) {
  const stile = useAnimatedStyle(() => ({
    opacity: interpolate(zoom.value, [1.3, 1.7], [1, 0], Extrapolation.CLAMP),
    transform: [{ scale: 1 / zoom.value }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[s.tribu, { left: x - 50, top: y - 16 }, stile]}>
      <Text style={s.tribuTxt}>{tribu.nome}</Text>
    </Animated.View>
  );
}

// Segno e nome di un insediamento: le città si leggono sempre, gli altri avvicinandosi
function Segno({ luogo, x, y, zoom, attivo, da, visitato }: { luogo: Insediamento; x: number; y: number; zoom: SharedValue<number>; attivo: boolean; da: number; visitato: boolean }) {
  const capitale = luogo.tipo === "Capitale";
  const stile = useAnimatedStyle(() => ({ transform: [{ scale: 1 / zoom.value }] }));
  const stileNome = useAnimatedStyle(() => ({
    opacity: capitale || attivo ? 1 : interpolate(zoom.value, [da, da + 0.4], [0, 1], Extrapolation.CLAMP),
  }));
  return (
    <Animated.View pointerEvents="none" style={[s.segno, { left: x - 60, top: y - 10 }, stile]}>
      <View style={s.puntoArea}>
        {capitale
          ? <Ionicons name="star" size={18} color={attivo ? P.TEXT : P.GOLD_LT} style={s.stella} />
          : <View style={[s.punto, luogo.tipo === "Città" && s.puntoCitta, !visitato && s.puntoIgnoto, attivo && { backgroundColor: P.TEXT }]} />}
      </View>
      <Animated.View style={[s.targa, attivo && { backgroundColor: P.GOLD_LT }, stileNome]}>
        <Text style={[s.targaTxt, attivo && { color: "#1A1205" }]} numberOfLines={1}>{luogo.nome}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  giocatore:      { position: "absolute", width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(30,136,255,0.32)" },
  giocatorePunto: { width: 16, height: 16, borderRadius: 8, backgroundColor: "#1E88FF", borderWidth: 2.5, borderColor: "#FFFFFF" },
  spillo: { position: "absolute", width: 26, height: 26, alignItems: "center", justifyContent: "flex-end" },
  ombra: { textShadowColor: "#000", textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  area:        { flex: 1, overflow: "hidden", backgroundColor: "#16304A" },
  presa:       { flex: 1, overflow: "hidden", ...(Platform.OS === "web" ? ({ touchAction: "none", cursor: "grab", userSelect: "none" } as any) : {}) },
  tondo:       { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(5,5,8,0.82)", alignItems: "center", justifyContent: "center" },
  indietro:    { position: "absolute", top: 12, left: 12 },
  titolo:      { position: "absolute", top: 12, left: 64, height: 44, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 8, paddingRight: 16, borderRadius: 22, backgroundColor: "rgba(5,5,8,0.82)" },
  stemma:      { width: 32, height: 32 },
  titoloTxt:   { color: P.GOLD_LT, fontSize: 17, fontWeight: "700" },
  comandi:     { position: "absolute", right: 12, bottom: 12, gap: 8 },
  comandiAlti: { bottom: 196 },
  tribu:       { position: "absolute", width: 100, height: 32, alignItems: "center", justifyContent: "center" },
  tribuTxt:    { color: P.TEXT, fontSize: 12, lineHeight: 14, fontWeight: "700", textAlign: "center", textShadowColor: "#000", textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 } },
  segno:       { position: "absolute", width: 120, height: 20, alignItems: "center" },
  puntoArea:   { width: 20, height: 20, alignItems: "center", justifyContent: "center" },
  punto:       { width: 9, height: 9, borderRadius: 5, backgroundColor: P.GOLD_LT, borderWidth: 1.5, borderColor: "#1A1205" },
  puntoCitta:  { width: 13, height: 13, borderRadius: 7 },
  puntoIgnoto: { backgroundColor: "#1A1205", borderColor: P.GOLD_LT },
  teletrasporto: { minHeight: 48, marginTop: 8, borderRadius: 8, backgroundColor: P.GOLD_LT, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  teletrasportoTxt: { color: "#1A1205", fontSize: 15, fontWeight: "700" },
  stella:      { textShadowColor: "#000", textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  targa:       { position: "absolute", top: 20, backgroundColor: "rgba(5,5,8,0.78)", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  targaTxt:    { color: P.TEXT, fontSize: 11, fontWeight: "600" },
  scheda:      { position: "absolute", left: 0, right: 0, bottom: 0, minHeight: 124, flexDirection: "row", paddingLeft: 16, paddingRight: 8, paddingTop: 12, paddingBottom: 16, backgroundColor: P.PANEL, borderTopWidth: 1, borderTopColor: P.GOLD },
  schedaLato:  { left: 12, right: "auto", bottom: 12, width: 300, minHeight: 0, borderWidth: 1, borderColor: P.GOLD, borderRadius: 12 },
  nome:        { color: P.GOLD_LT, fontSize: 20, fontWeight: "700" },
  tipo:        { color: P.TEXT, fontSize: 13 },
  descr:       { color: "#9A9186", fontSize: 13, lineHeight: 19, marginTop: 4 },
  chiudi:      { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});
