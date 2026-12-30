import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Image, Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";
import type { Personaggio } from "@/lib/personaggi";
import { SPECIE } from "@/lib/data/aspetto";
import { getCreaturaByNome } from "@/lib/data/Creature";
import { getLuogoById } from "@/lib/data/Mappa";
import type { NpcRecord } from "@/lib/data/Npc";
import { OBIETTIVO_ICONA, QUESTS } from "@/lib/data/Quest";
import { adattaQuest } from "@/lib/data/accoglienza";
import type { Soggetto } from "@/lib/game/engine";
import { CREATURA } from "@/lib/game/enemy";
import { giocatoreDiProfilo, soggettoDiFronte, type PrimoPiano } from "@/lib/game/primoPiano";
import { accettaDaNpc, chiudiQuest, iniziaDialogo, probabilitaPersuasione, questDellNpc, type QuestNpc } from "@/lib/logic/incontri";
import { getProgressoTesto } from "@/lib/logic/questLogic";
import { DANNO_FUGA_FALLITA, calcolaStatTotali, fugaRiuscita } from "@/components/Condivisi/Formulario";
import type { Fotografie } from "@/components/Condivisi/CanvasWrapper";

const DURATA = 620;            // millisecondi dell'avvicinamento
const ZOOM = 2.1;              // ingrandimento finale del mondo alle spalle
const ROSSO = "#E0655A", VERDE = "#7FCB86";
const NITIDA = Platform.OS === "web" ? ({ imageRendering: "pixelated" } as object) : null;
const FERMA = Platform.OS === "web" ? ({ overflow: "clip" } as object) : null; // la scena non deve scorrere quando un pulsante riceve il fuoco

// Come finisce un incontro
export type FineIncontro = "saluto" | "combatti" | "fuggito" | "convinto";
type Props = { soggetto: Soggetto; foto: Fotografie; personaggio: Personaggio; aggiorna: (u: Partial<Personaggio>) => Promise<void>; fine: (f: FineIncontro) => void };

// Frasi dei nemici all'inizio dell'incontro e dopo ogni tentativo
const FRASI: Record<string, { inizio: string; convinto: string; offeso: string }> = {
  bandit: { inizio: "Fermo lì. Questa strada è mia: o la borsa, o la vita.", convinto: "…Va bene, va bene. Non ti ho mai visto. Sparisci.", offeso: "Belle parole. Peccato che non riempiano la pancia." },
  bestia: { inizio: "Ti fissa, pronto a scattare.", convinto: "Ti annusa, si calma e si allontana.", offeso: "Non si fida: mostra i denti." },
  "creatura:Coboldo": { inizio: "Mio! Tutto mio! Tu via, grosso!", convinto: "Uff… Coboldo va. Ma tiene il sacco!", offeso: "Bla bla bla. Coboldo morde." },
  draugr: { inizio: "Chi… osa… svegliare i morti?", convinto: "Il giuramento… è compiuto. Torno alla terra.", offeso: "Le parole dei vivi… sono cenere." },
};

// Pulsante di scelta, con una riga di spiegazione facoltativa
function Scelta({ testo, nota, colore = P.GOLD_LT, spento = false, onPress }: { testo: string; nota?: string; colore?: string; spento?: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={[s.scelta, { borderColor: colore }, spento && s.spenta]} onPress={onPress} disabled={spento} activeOpacity={0.75} accessibilityRole="button">
      <Text style={[s.sceltaTxt, { color: colore }]}>{testo}</Text>
      {!!nota && <Text style={s.sceltaNota}>{nota}</Text>}
    </TouchableOpacity>
  );
}

// Dialogo con un NPC: saluto, racconti sul luogo e missioni
function DialogoNpc({ npc, personaggio, aggiorna, fine }: { npc: NpcRecord } & Pick<Props, "personaggio" | "aggiorna" | "fine">) {
  const [battuta, setBattuta] = useState(npc.dialogo || "Salute a te, viandante.");
  const [aperta, setAperta] = useState<string | null>(null); // missione di cui si legge il racconto
  const [inCorso, setInCorso] = useState(false);             // true mentre si salva: evita i doppi tocchi
  const luogo = getLuogoById(npc.luogo_id);
  const quests = adattaQuest(QUESTS, personaggio.id_razza); // la prima missione dipende da dove si nasce
  const missioni = questDellNpc(personaggio, npc, quests);

  // Appena si parla con lui, sblocca le sue missioni
  useEffect(() => {
    const u = iniziaDialogo(personaggio, npc, quests);
    if (u) aggiorna(u).catch((e) => console.error("Dialogo non salvato:", e));
  }, []);

  // Accetta la missione, o la chiude e riscuote il premio
  async function procedi(m: QuestNpc) {
    if (inCorso) return;
    setInCorso(true);
    try {
      await aggiorna(m.stato === "nuova" ? accettaDaNpc(personaggio, npc, m.quest, quests) : chiudiQuest(personaggio, m));
      setBattuta(m.stato === "nuova" ? "Conto su di te. Torna quando hai finito." : "Ottimo lavoro. Ecco quello che ti spetta.");
      setAperta(null);
    } catch (e) {
      console.error("Missione non salvata:", e);
      setBattuta("Qualcosa è andato storto. Riprova tra un momento.");
    }
    setInCorso(false);
  }

  return (
    <>
      <Text style={s.battuta}>«{battuta}»</Text>
      {missioni.map((m) => {
        const q = m.quest, vista = aperta === q.id, azione = { nuova: "Accetta", pronta: "Riscuoti il premio", da_consegnare: "Consegna e riscuoti", in_corso: "" }[m.stato];
        const premi = [q.premio_exp && `✨ ${q.premio_exp} EXP`, q.premio_oro && `🪙 ${q.premio_oro}`, q.premio_diamanti && `💎 ${q.premio_diamanti}`].filter(Boolean).join("   ");
        return (
          <View key={q.id} style={s.missione}>
            <TouchableOpacity onPress={() => setAperta(vista ? null : q.id)} activeOpacity={0.75} accessibilityRole="button" accessibilityState={{ expanded: vista }}>
              <View style={s.riga}>
                <Text style={s.missioneTitolo}>{OBIETTIVO_ICONA[q.obiettivo_tipo]} {q.titolo}</Text>
                <Text style={[s.missioneStato, m.stato !== "in_corso" && { color: m.stato === "nuova" ? P.GOLD_LT : VERDE }]}>{m.stato === "nuova" ? "Nuova" : m.stato === "in_corso" ? "In corso" : "Pronta"}</Text>
              </View>
              <Text style={s.missioneTesto}>{vista ? q.lore || q.descrizione : m.stato === "nuova" ? q.descrizione : getProgressoTesto(personaggio, q)}</Text>
            </TouchableOpacity>
            {vista && !!premi && <Text style={s.premi}>{premi}</Text>}
            {!!azione && (vista || m.stato !== "nuova") && <Scelta testo={azione} colore={m.stato === "nuova" ? P.GOLD_LT : VERDE} spento={inCorso} onPress={() => procedi(m)} />}
          </View>
        );
      })}
      <View style={s.scelte}>
        {!!luogo?.descrizione && <Scelta testo={`Parlami di ${luogo.nome}`} onPress={() => setBattuta(luogo.descrizione!)} />}
        <Scelta testo="Arrivederci" colore={P.TEXT} onPress={() => fine("saluto")} />
      </View>
    </>
  );
}

// Incontro con un nemico: non si chiude senza scegliere se combattere, scappare o persuaderlo
function SceltaNemico({ soggetto, personaggio, aggiorna, fine }: Omit<Props, "foto">) {
  const nome = "name" in soggetto ? soggetto.name : "", frasi = FRASI[soggetto.type] ?? (soggetto.type.startsWith(CREATURA) ? FRASI.bestia : FRASI.bandit), parla = frasi !== FRASI.bestia;
  const nemico = getCreaturaByNome(nome), stat = calcolaStatTotali(personaggio);
  const [battuta, setBattuta] = useState(frasi.inizio);
  const [esito, setEsito] = useState<{ testo: string; buono: boolean; fine?: FineIncontro } | null>(null);
  const [provate, setProvate] = useState({ fuga: false, parole: false }); // ogni via d'uscita si tenta una volta sola
  const probabilita = probabilitaPersuasione(stat.int, stat.luk, nemico);

  // Prova a scappare: se non riesce si perdono HP e quella via è chiusa
  function scappa() {
    if (provate.fuga) return;
    setProvate((v) => ({ ...v, fuga: true }));
    if (fugaRiuscita(stat.luk, nemico.luk)) return setEsito({ testo: "Sei riuscito a scappare!", buono: true, fine: "fuggito" });
    aggiorna({ hp: Math.max(1, (personaggio.hp ?? 1) - DANNO_FUGA_FALLITA) }).catch((e) => console.error("Fuga non salvata:", e));
    setEsito({ testo: `Ti ha sbarrato la strada: -${DANNO_FUGA_FALLITA} HP`, buono: false });
  }

  // Prova a convincerlo: se riesce se ne va, altrimenti quella via è chiusa
  function persuadi() {
    if (provate.parole) return;
    setProvate((v) => ({ ...v, parole: true }));
    const riesce = Math.random() * 100 < probabilita;
    setBattuta(riesce ? frasi.convinto : frasi.offeso);
    setEsito(riesce ? { testo: "Lo hai convinto ad andarsene.", buono: true, fine: "convinto" } : { testo: "Non si è lasciato convincere.", buono: false });
  }

  return (
    <>
      <Text style={s.battuta}>{parla ? `«${battuta}»` : battuta}</Text>
      {esito && <Text style={[s.esito, { color: esito.buono ? VERDE : ROSSO }]}>{esito.testo}</Text>}
      {esito?.fine ? (
        <View style={s.scelte}><Scelta testo="Continua" onPress={() => fine(esito.fine!)} /></View>
      ) : (
        <>
          <Text style={s.domanda}>Vuoi combattere, scappare o persuaderlo?</Text>
          <View style={s.scelte}>
            <Scelta testo="Combatti" colore={ROSSO} onPress={() => fine("combatti")} />
            <Scelta testo="Scappa" nota={provate.fuga ? "Già tentato" : undefined} spento={provate.fuga} onPress={scappa} />
            <Scelta testo="Persuadi" nota={provate.parole ? "Già tentato" : `${probabilita}%`} spento={provate.parole} onPress={persuadi} />
          </View>
        </>
      )}
    </>
  );
}

// Una figura in primo piano: "testa" è l'altezza voluta della testa sullo schermo, "x" e "y" dove cade la cima
function Figura({ figura, scala, x, y, stile }: { figura: PrimoPiano; scala: number; x: number; y: number; stile?: object }) {
  return (
    <Animated.View style={[{ position: "absolute", left: x - figura.centro * scala, top: y - figura.cima * scala }, stile]}>
      <Image source={{ uri: figura.png }} fadeDuration={0} resizeMode="stretch" style={[{ width: figura.w * scala, height: figura.h * scala }, NITIDA]} />
    </Animated.View>
  );
}

// Incontro faccia a faccia: la visuale si avvicina, il giocatore a sinistra quasi di profilo e l'altro a destra a mezzo busto
export function Incontro({ soggetto, foto, personaggio, aggiorna, fine }: Props) {
  const orizzontale = useOrizzontale();
  const [misura, setMisura] = useState({ w: 0, h: 0 });
  const avvicina = useRef(new Animated.Value(0)).current;
  const chiuso = useRef(false);
  const npc = "scheda" in soggetto ? soggetto.scheda : null;
  const giocatore = useMemo(() => giocatoreDiProfilo(SPECIE[personaggio.id_razza] ?? "umano", personaggio.aspetto ?? {}), []);
  const altro = useMemo(() => soggettoDiFronte(soggetto), []);

  // Fa scivolare la visuale appena la scena ha le sue misure
  useEffect(() => {
    if (misura.w) Animated.timing(avvicina, { toValue: 1, duration: DURATA, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
  }, [misura.w > 0]);

  // Torna alla visuale normale e poi comunica come è finita; vale solo il primo tocco
  function concludi(f: FineIncontro) {
    if (chiuso.current) return;
    chiuso.current = true;
    if (f === "combatti") return fine(f);
    Animated.timing(avvicina, { toValue: 0, duration: DURATA * 0.6, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start(() => fine(f));
  }

  const { w, h } = misura;
  // Valore che accompagna l'avvicinamento, da "a" a "b"
  const tra = (a: number, b: number, da = 0) => avvicina.interpolate({ inputRange: [da, 1], outputRange: [a, b], extrapolate: "clamp" });
  const scalaAltro = orizzontale ? h / 88 : Math.min(h / 92, w / 54), scalaTu = orizzontale ? h / 74 : Math.min(h / 78, w / 46);

  return (
    <Modal visible transparent animationType="none" onRequestClose={() => npc && concludi("saluto")}>
      <View style={[s.scena, FERMA]} onLayout={(e) => setMisura({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: tra(0, -w * 0.12) }, { scale: tra(1, ZOOM) }] }]}>
          <Image source={{ uri: foto.vuota }} style={s.sfondo} resizeMode="cover" fadeDuration={0} />
          <Animated.Image source={{ uri: foto.piena }} style={[s.sfondo, { opacity: avvicina.interpolate({ inputRange: [0, 0.35, 0.75], outputRange: [1, 1, 0], extrapolate: "clamp" }) }]} resizeMode="cover" fadeDuration={0} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, s.velo, { opacity: avvicina }]} />

        {w > 0 && (
          <>
            <Figura figura={altro} scala={scalaAltro} x={w * (orizzontale ? 0.68 : 0.66)} y={h * (orizzontale ? 0.05 : 0.12)} stile={{ opacity: tra(0, 1, 0.3), transform: [{ translateX: tra(w * 0.5, 0, 0.2) }] }} />
            <Figura figura={giocatore} scala={scalaTu} x={w * (orizzontale ? 0.2 : 0.04)} y={h * (orizzontale ? 0.1 : 0.22)} stile={{ opacity: tra(0, 1, 0.3), transform: [{ translateX: tra(-w * 0.5, 0, 0.2) }] }} />
          </>
        )}

        <Animated.View style={[s.pannello, orizzontale ? s.pannelloOrizzontale : { maxHeight: h * 0.46 || undefined }, orizzontale && { maxHeight: h * 0.5 || undefined }, !npc && { borderColor: ROSSO }, { opacity: tra(0, 1, 0.6), transform: [{ translateY: tra(60, 0, 0.5) }] }]}>
          <View style={s.riga}>
            <Text style={[s.nome, !npc && { color: ROSSO }]} numberOfLines={1}>{npc ? npc.nome : "name" in soggetto ? soggetto.name : ""}</Text>
            <Text style={s.ruolo} numberOfLines={1}>{npc ? npc.titolo || npc.ruolo : "Nemico"}</Text>
            {npc && (
              <TouchableOpacity style={s.chiudi} onPress={() => concludi("saluto")} accessibilityRole="button" accessibilityLabel="Chiudi il dialogo" hitSlop={8}>
                <Text style={s.chiudiTxt}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
          <ScrollView style={s.scorri} contentContainerStyle={s.contenuto} showsVerticalScrollIndicator={false}>
            {npc ? <DialogoNpc npc={npc} personaggio={personaggio} aggiorna={aggiorna} fine={concludi} /> : <SceltaNemico soggetto={soggetto} personaggio={personaggio} aggiorna={aggiorna} fine={concludi} />}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scena:      { flex: 1, overflow: "hidden", backgroundColor: "#0b0b0e" },
  sfondo:     { position: "absolute", width: "100%", height: "100%" },
  velo:       { backgroundColor: "rgba(8,7,14,0.45)" },
  pannello:   { position: "absolute", left: norm(10), right: norm(10), bottom: norm(12), padding: norm(14), borderRadius: norm(14), borderWidth: 1, borderColor: P.GOLD, backgroundColor: "rgba(12,11,18,0.94)" },
  pannelloOrizzontale: { bottom: norm(8), padding: norm(10), paddingTop: norm(7) },
  riga:       { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: norm(10) },
  nome:       { flexShrink: 1, color: P.GOLD_LT, fontSize: norm(17), fontWeight: "800" },
  chiudi:     { width: 32, height: 28, alignItems: "center", justifyContent: "center", alignSelf: "center" },
  chiudiTxt:  { color: P.TEXT, fontSize: norm(16), fontWeight: "700" },
  ruolo:      { flexShrink: 1, marginLeft: "auto", color: "#A9A4B8", fontSize: norm(12) },
  scorri:     { flexGrow: 0, flexShrink: 1, marginTop: norm(8) },
  contenuto:  { gap: norm(10) },
  battuta:    { color: P.TEXT, fontSize: norm(14), lineHeight: norm(20), fontStyle: "italic" },
  domanda:    { color: P.TEXT, fontSize: norm(14), fontWeight: "700" },
  esito:      { fontSize: norm(13), fontWeight: "700" },
  scelte:     { flexDirection: "row", flexWrap: "wrap", gap: norm(8) },
  scelta:     { flexGrow: 1, minHeight: 44, paddingHorizontal: norm(12), paddingVertical: norm(8), borderRadius: norm(10), borderWidth: 1, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.05)" },
  spenta:     { opacity: 0.45 },
  sceltaTxt:  { fontSize: norm(13), fontWeight: "700" },
  sceltaNota: { color: "#A9A4B8", fontSize: norm(11), marginTop: 2 },
  missione:   { gap: norm(8), padding: norm(10), borderRadius: norm(10), backgroundColor: "rgba(255,255,255,0.05)" },
  missioneTitolo: { flexShrink: 1, color: P.TEXT, fontSize: norm(13), fontWeight: "700" },
  missioneStato:  { color: "#A9A4B8", fontSize: norm(11), fontWeight: "700" },
  missioneTesto:  { color: "#C9C4D4", fontSize: norm(12), lineHeight: norm(17), marginTop: norm(4) },
  premi:      { color: P.GOLD_LT, fontSize: norm(12) },
});
