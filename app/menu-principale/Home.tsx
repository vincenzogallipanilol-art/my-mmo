import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Animated, AppState, Pressable, Text, View, StyleSheet } from 'react-native';
import { router, usePathname, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { impostaModoFoto, useModoFoto } from "@/src/modoFoto";
import { precarica } from "@/components/UI/Nuvole";
import { MAPPA_IMG } from "@/lib/data/alyseum";
import { CanvasWrapper, type Comandi, type Fotografie } from "@/components/Condivisi/CanvasWrapper";
import { useAltezzaBarra } from "@/components/Condivisi/HeaderRPG";
import { BarreVitali, UpBar } from "@/components/UI/UpBar";
import { AvvisiDrop, MAX_AVVISI, type Avviso } from "@/components/UI/AvvisiDrop";
import { Bussola } from "@/components/UI/Bussola";
import { Sociale } from "@/components/UI/Sociale";
import { Tracciatore } from "@/components/UI/Tracciatore";
import { ModoFoto, SceltaEmote, ZOOM_FOTO } from "@/components/UI/ModoFoto";
import { Stendardo } from "@/components/UI/Stendardo";
import { FinestraScoperta, type Esito } from "@/components/UI/FinestraScoperta";
import { Incontro, type FineIncontro } from "@/components/UI/Incontro";
import { SchermataCaricamento } from "@/components/UI/SchermataCaricamento";
import { useAuth } from "@/contexts/AuthContext";
import { useSistemaGioco } from "@/hooks/useSistemaGioco";
import { ATTIVITA } from "@/lib/data/attivita";
import { ITEMS, RARITA_COLOR, fetchItemsFromSupabase, getIconaItem } from "@/lib/data/items";
import { PASSI_PER_TIRO, tiraDrop, type Drop } from "@/lib/data/drop";
import { fetchMappaFromSupabase, getLuogoById } from "@/lib/data/Mappa";
import { aggiungiItem, calcolaPercVitale, calcolaStatTotali, checkLevelUp } from "@/components/Condivisi/Formulario";
import { fetchCaseFromSupabase } from "@/lib/data/Case";
import { fetchNpcsFromSupabase } from "@/lib/data/Npc";
import { QUESTS, fetchQuestsFromSupabase } from "@/lib/data/Quest";
import { adattaQuest } from "@/lib/data/accoglienza";
import { BORGO } from "@/lib/data/questRazza";
import { popoloDi } from "@/lib/data/popoli";
import { disegnoScia, segnoDi, stelleAccese } from "@/lib/data/zodiaco";
import { aggiornaProgressoLuogo } from "@/lib/logic/questLogic";
import { metaScelta, obiettivoAttuale } from "@/lib/logic/traccia";
import { FINITO, PASSI_DA_FARE, inTutorial, puntoTutorial } from "@/lib/logic/tutorial";
import { expConBonus } from "@/lib/logic/zodiaco";
import { SPECIE } from "@/lib/data/aspetto";
import { completaScoperta, luogoAlPunto, piazzaDelLuogo, preparaMondo } from "@/lib/game/mondo";
import { segnaNelDiario } from "@/lib/game/diario";
import { sorvegliato, traversata } from "@/lib/game/sotterraneo";
import { RARITA, chiaveAvvistato, giaFatta, luoghiInVista, type Scoperta } from "@/lib/game/scoperte";
import { riempi, tesoro } from "@/lib/data/bottino";
import { UNITA } from "@/lib/game/rilievo";
import { creaEsploratore, prendiTeletrasporto, type Insegna } from "@/lib/game/luoghi";
import type { Soggetto } from "@/lib/game/engine";
import type { Rotta } from "@/lib/game/rotta";

const ATTESA_SALVATAGGIO = 1500; // millisecondi: i drop si salvano a gruppi, non uno per uno
const ATTESA_POSIZIONE = 15000;  // millisecondi tra un salvataggio e l'altro della posizione, mentre si cammina
const TAPPE = 6;                 // passi del caricamento: cinque raccolte di dati e il primo disegno del mondo
const BUIO = 380, VIAGGIO = 1300; // millisecondi per oscurare lo schermo e di viaggio in carovana o in galleria
const MAX_STENDARDI = 3;         // stendardi in attesa: oltre si tengono i più recenti
const EXP_TRAVERSATA = 25, EXP_LIVELLO = 3; // exp per chi attraversa una galleria da una parte all'altra, una volta al giorno: base e per livello
const NIENTE: Drop = { exp: 0, argento: 0, oro: 0, oggetti: [] };

// Trasforma quello che è stato trovato in righe di avviso, una per tipo
function righeDrop(d: Drop): Omit<Avviso, "volta">[] {
  const righe: Omit<Avviso, "volta">[] = [];
  if (d.argento) righe.push({ chiave: "argento", valuta: "argento", nome: "Argento", quanti: d.argento, colore: "#C8C8C8" });
  if (d.oro) righe.push({ chiave: "oro", valuta: "oro", nome: "Oro", quanti: d.oro, colore: P.GOLD_LT });
  if (d.exp) righe.push({ chiave: "exp", emoji: "✨", nome: "EXP", quanti: d.exp, colore: "#B9A5FF" });
  for (const id of d.oggetti) {
    const i = ITEMS.find((q) => q.id === id);
    if (i) righe.push({ chiave: id, emoji: getIconaItem(i), nome: i.nome, quanti: 1, colore: RARITA_COLOR[i.rarita] ?? P.TEXT });
  }
  return righe;
}

// Schermata principale: mondo di gioco e stato dell'eroe
export default function Home() {
  const { personaggio, aggiornaStat } = useAuth();
  const aSchermo = usePathname() === "/menu-principale/Home";
  useSistemaGioco();
  const sottoBarra = useAltezzaBarra(); // la barra in alto sta sopra il mondo: le altre informazioni partono da qui

  const [itemsLoaded, setItemsLoaded] = useState(false);
  const [tappe, setTappe] = useState(0);                          // raccolte di dati già arrivate
  const [mondoPronto, setMondoPronto] = useState<string | null>(null); // personaggio per cui il mondo è già disegnato
  const [raccolto, setRaccolto] = useState(NIENTE); // già trovato, non ancora salvato
  const raccoltoRef = useRef(NIENTE);               // stesso valore, sempre aggiornato: evita di salvarlo due volte
  const passiRef = useRef(0);                       // passi fatti dall'ultimo tiro

  const doveRef = useRef<{ loc_attuale: string; posizione: { x: number; y: number } } | null>(null); // dove si trova l'eroe adesso
  const [luogoQui, setLuogoQui] = useState<string | null>(null); // luogo attuale, aggiornato prima del salvataggio
  const daSpostare = useRef(false);                 // true se la posizione è cambiata dopo l'ultimo salvataggio
  const candidatoRef = useRef<string | null>(null); // luogo appena raggiunto, da confermare: evita i rimbalzi sui confini

  const [avvisi, setAvvisi] = useState<Avviso[]>([]); // righe in alto a sinistra
  const rottaRef = useRef<Rotta | null>(null);        // dove si trova e dove guarda l'eroe, a ogni fotogramma: la legge la bussola

  const [stendardi, setStendardi] = useState<(Insegna & { n: number })[]>([]); // il primo è a schermo, gli altri aspettano
  const contaStendardi = useRef(0);
  const visitatiRef = useRef<string[]>([]);           // luoghi già visitati, aggiornati prima del salvataggio
  const daVisitare = useRef(false);                   // true se c'è un luogo nuovo da salvare
  const raggiunto = useRef<(luogo: string) => void>(() => {}); // avvisa le missioni quando si entra in un luogo
  const esploratore = useRef(creaEsploratore((insegna, meta) => {
    setStendardi((s) => [...s, { ...insegna, n: ++contaStendardi.current }].slice(-MAX_STENDARDI));
    if (meta) raggiunto.current(BORGO + meta.nome);
    if (!meta || visitatiRef.current.includes(meta.chiave)) return;
    visitatiRef.current = [...visitatiRef.current, meta.chiave];
    daVisitare.current = true;
  })).current;

  const [incontro, setIncontro] = useState<{ soggetto: Soggetto; foto: Fotografie } | null>(null); // faccia a faccia in corso
  const [scoperta, setScoperta] = useState<Scoperta | null>(null); // rovina, evento, carovana... aperta in questo momento
  const [viaggio, setViaggio] = useState<string | null>(null);     // testo mostrato durante uno spostamento
  const buio = useRef(new Animated.Value(0)).current;
  const comandiRef = useRef<Comandi | null>(null);    // azioni sul mondo: togliere un nemico, far arretrare l'eroe
  const scontroRef = useRef<{ nemico: Soggetto; uccisi: number } | null>(null); // battaglia aperta da un incontro

  // Carica oggetti, luoghi, missioni e personaggi del mondo all'apertura: servono per i drop e per i massimi di HP, vigore e mana
  useEffect(() => {
    (async () => {
      await Promise.all([
        fetchItemsFromSupabase(),
        fetchMappaFromSupabase(),
        fetchNpcsFromSupabase(),
        fetchCaseFromSupabase(),
        fetchQuestsFromSupabase(),
      ].map((raccolta) => raccolta.then(() => setTappe((n) => n + 1))));
      setItemsLoaded(true);
      precarica(MAPPA_IMG);
    })();
  }, []);

  const p = personaggio;

  // ── Obiettivo, segno, emote e foto ──
  const [passiTutorial, setPassiTutorial] = useState(0); // passi fatti nel primo esercizio
  const [guida, setGuida] = useState(true);              // freccia guida accesa
  const [emoteAperte, setEmoteAperte] = useState(false);
  const foto = useModoFoto();
  const [zoomFoto, setZoomFoto] = useState(ZOOM_FOTO);
  const popolo = p ? popoloDi(SPECIE[p.id_razza]) : undefined, segno = segnoDi(popolo?.segno);
  const quests = useMemo(() => adattaQuest(QUESTS, p?.id_razza ?? ""), [itemsLoaded, p?.id_razza]);
  const obiettivo = useMemo(() => (p && itemsLoaded ? obiettivoAttuale(p, quests, passiTutorial) : null),
    [itemsLoaded, quests, passiTutorial, p?.tutorial, p?.traccia, p?.quest_attive, p?.quest_completate, p?.quest_progresso, p?.npc_parlati, p?.inventario, p?.livello, p?.id]);
  // L'accessorio del segno lascia una scia mentre si cammina
  const conAccessorio = !!p?.aspetto?.accessorio && p.aspetto.accessorio !== "nessuno";
  const scia = useMemo(() => (segno && conAccessorio ? disegnoScia(segno) : null), [segno, conAccessorio]);

  // Segna le missioni che chiedevano di arrivare in un luogo
  raggiunto.current = (luogo) => {
    const fatto = p && aggiornaProgressoLuogo(p, luogo, quests);
    if (!fatto) return;
    aggiornaStat(fatto).catch((e) => console.error("Missione non aggiornata:", e));
    annuncia([{ chiave: "missione", emoji: "📜", nome: "Luogo raggiunto!", colore: P.GOLD_LT }]);
  };
  useEffect(() => { if (p?.loc_attuale && itemsLoaded) raggiunto.current(p.loc_attuale); }, [p?.loc_attuale, p?.quest_attive, itemsLoaded]);

  // Porta avanti il tutorial appena una tappa è completa; anche due insieme
  useEffect(() => {
    if (!p || !inTutorial(p)) return;
    const n = puntoTutorial(p, passiTutorial);
    if (n === p.tutorial) return;
    aggiornaStat({ tutorial: n }).catch((e) => console.error("Tutorial non salvato:", e));
    annuncia([{ chiave: "tutorial", emoji: "✅", nome: n === FINITO ? "Ora il mondo è tuo!" : "Passo completato", colore: "#7FCB86" }]);
  }, [p?.id, p?.tutorial, p?.npc_parlati, p?.quest_completate, p?.npc_uccisi, passiTutorial]);

  // Chi perde il primo combattimento del tutorial torna subito in forze e può riprovare
  useEffect(() => {
    if (!p || !aSchermo || !inTutorial(p) || (p.hp ?? 0) > 0) return;
    const { hp_max, vigore_max } = calcolaStatTotali(p);
    aggiornaStat({ hp: hp_max, vigore: vigore_max }).catch((e) => console.error("Vita non ripristinata:", e));
    annuncia([{ chiave: "tutorial", emoji: "❤️", nome: "Riprova!", colore: "#FF9C94" }]);
  }, [aSchermo, p?.hp, p?.tutorial]);

  // Salendo di livello annuncia le stelle che si accendono nella costellazione
  const stelleRef = useRef<{ id: string; accese: number } | null>(null);
  useEffect(() => {
    if (!p || !segno) return;
    const { accese } = stelleAccese(segno, p.livello), prima = stelleRef.current;
    stelleRef.current = { id: p.id, accese };
    if (prima?.id === p.id && accese > prima.accese) annuncia([{ chiave: "stella", emoji: "⭐", nome: `${segno.nome}: ${accese} stelle su ${segno.cielo.stelle.length}`, colore: P.GOLD_LT }]);
  }, [p?.id, p?.livello]);

  // Lasciando la schermata chiude foto ed emote
  useEffect(() => { if (!aSchermo) { impostaModoFoto(false); setEmoteAperte(false); } }, [aSchermo]);
  useEffect(() => () => impostaModoFoto(false), []);

  // Salva quello che è stato raccolto e dove si trova l'eroe, partendo dai valori più recenti del personaggio
  const salva = useRef(async () => {});
  salva.current = async () => {
    const r = raccoltoRef.current;
    if (!p || (r === NIENTE && !daSpostare.current)) return;
    const nuovoLuogo = daVisitare.current;
    const dove = { ...doveRef.current, ...(nuovoLuogo ? { luoghi_visitati: visitatiRef.current } : {}) };
    daSpostare.current = daVisitare.current = false;
    if (r === NIENTE) {
      await aggiornaStat(dove).catch((e) => { daSpostare.current = true; daVisitare.current ||= nuovoLuogo; console.error("Posizione non salvata:", e); });
      return;
    }
    raccoltoRef.current = NIENTE;
    setRaccolto(NIENTE);
    const stato = checkLevelUp({ ...p, exp: (p.exp ?? 0) + r.exp });
    if ((stato.livello ?? p.livello) > p.livello) annuncia([{ chiave: "livello", emoji: "🎉", nome: `Livello ${stato.livello}!`, colore: P.GOLD_LT }]);
    try {
      await aggiornaStat({
        ...stato,
        ...dove,
        argento: (p.argento ?? 0) + r.argento,
        oro: (p.oro ?? 0) + r.oro,
        ...(r.oggetti.length > 0 ? { inventario: r.oggetti.reduce(aggiungiItem, p.inventario ?? []) } : {}),
      });
    } catch (e) {
      daVisitare.current ||= nuovoLuogo;
      console.error("Drop non salvati:", e);
    }
  };

  // Salva a intervalli mentre c'è qualcosa da salvare
  const daSalvare = raccolto !== NIENTE;
  useEffect(() => {
    if (!daSalvare) return;
    const timer = setInterval(() => salva.current(), ATTESA_SALVATAGGIO);
    return () => clearInterval(timer);
  }, [daSalvare]);

  // Salva ogni tanto la posizione mentre si cammina
  useEffect(() => {
    const timer = setInterval(() => { if (daSpostare.current) salva.current(); }, ATTESA_POSIZIONE);
    return () => clearInterval(timer);
  }, []);

  // Salva subito quando si cambia schermata o si mette il gioco in secondo piano
  useEffect(() => {
    if (!aSchermo) salva.current();
    const ascolto = AppState.addEventListener("change", (stato) => { if (stato !== "active") salva.current(); });
    return () => ascolto.remove();
  }, [aSchermo]);

  // Tornando dalla battaglia: il nemico sconfitto sparisce, da quello rimasto in piedi ci si allontana
  useEffect(() => {
    const scontro = scontroRef.current;
    if (!aSchermo || !scontro) return;
    scontroRef.current = null;
    if ((p?.npc_uccisi ?? 0) > scontro.uccisi) comandiRef.current?.togli(scontro.nemico);
    else comandiRef.current?.allontana(scontro.nemico);
  }, [aSchermo]);

  // Chiude l'incontro e ne applica il risultato al mondo
  function chiudiIncontro(come: FineIncontro) {
    const soggetto = incontro?.soggetto;
    if (!soggetto || !p) return;
    if (come === "convinto") comandiRef.current?.togli(soggetto);
    if (come === "fuggito") comandiRef.current?.allontana(soggetto);
    if (come === "combatti" && "name" in soggetto) {
      scontroRef.current = { nemico: soggetto, uccisi: p.npc_uccisi ?? 0 };
      router.push(`/menu-principale/Battaglia?nome=${encodeURIComponent(soggetto.name)}&scontro=${Date.now()}`);
    }
    setIncontro(null);
  }

  const [partenzaForzata, setPartenzaForzata] = useState<{ x: number; y: number } | null>(null); // arrivo di un teletrasporto chiesto prima che il mondo fosse pronto

  // Prima di entrare rimette nel mondo ciò che questo personaggio ha già aperto, riparato e sgombrato
  useMemo(() => { if (p) preparaMondo(p.id); }, [p?.id]);

  // Punto da cui si riparte: l'ultimo salvato, o la piazza principale del luogo attuale
  const partenza = useMemo(() => {
    if (!p) return { x: 0, y: 0 };
    return p.posizione ? { x: p.posizione.x * UNITA, y: p.posizione.y * UNITA } : piazzaDelLuogo(p.loc_attuale);
  }, [p?.id]);

  // Cambiando personaggio dimentica dov'era quello di prima
  useEffect(() => {
    doveRef.current = null;
    daSpostare.current = daVisitare.current = false;
    visitatiRef.current = p?.luoghi_visitati ?? [];
    esploratore.azzera();
    setStendardi([]);
    setPartenzaForzata(null);
    setLuogoQui(null);
    setPassiTutorial(0);
  }, [p?.id]);

  // Tornando dalla mappa esegue il teletrasporto richiesto, solo verso un luogo già visitato
  useEffect(() => {
    const richiesta = aSchermo && p ? prendiTeletrasporto() : null, meta = richiesta?.meta;
    if (!richiesta || !meta || !visitatiRef.current.includes(meta.chiave)) return;
    // Il costo del viaggio si salva insieme al nuovo posto
    if (richiesta.costo) aggiungiRaccolto({ ...NIENTE, oro: -richiesta.costo });
    sposta({ x: meta.x * UNITA, y: meta.y * UNITA });
  }, [aSchermo, p?.id]);

  // Porta l'eroe in un punto del mondo, in caselle, e salva dove si trova
  function sposta(arrivo: { x: number; y: number }) {
    esploratore.azzera();
    setStendardi([]);
    candidatoRef.current = null;
    doveRef.current = { loc_attuale: luogoAlPunto(arrivo.x, arrivo.y) ?? doveRef.current?.loc_attuale ?? p!.loc_attuale, posizione: { x: arrivo.x / UNITA, y: arrivo.y / UNITA } };
    setLuogoQui(doveRef.current.loc_attuale);
    daSpostare.current = true;
    if (comandiRef.current) comandiRef.current.teletrasporta(arrivo);
    else setPartenzaForzata(arrivo);
    salva.current();
  }

  // Aggiunge monete, exp e oggetti a ciò che aspetta di essere salvato
  function aggiungiRaccolto(d: Drop) {
    const r = raccoltoRef.current;
    raccoltoRef.current = { exp: r.exp + d.exp, argento: r.argento + d.argento, oro: r.oro + d.oro, oggetti: [...r.oggetti, ...d.oggetti] };
    setRaccolto(raccoltoRef.current);
  }

  // Oscura lo schermo, sposta l'eroe e torna alla luce: per carovane e gallerie
  function viaggia(testo: string, spostamento: () => void) {
    setViaggio(testo);
    Animated.timing(buio, { toValue: 1, duration: BUIO, useNativeDriver: true }).start(() => {
      spostamento();
      Animated.sequence([Animated.delay(VIAGGIO), Animated.timing(buio, { toValue: 0, duration: BUIO, useNativeDriver: true })]).start(() => setViaggio(null));
    });
  }

  // Tocca una scoperta: casse e tesori danno subito ciò che contengono, le altre aprono la loro finestra
  function scopri(q: Scoperta) {
    if (!p || !aSchermo) return;
    if (q.tipo === "uscita") return tornaInSuperficie(q);
    if (q.attivita) return entraIn(q);
    if (q.tipo !== "cassa" && q.tipo !== "tesoro") return setScoperta(q);
    if (sorvegliato(q)) return annuncia([{ chiave: "guardiano", emoji: "💀", nome: "Il guardiano protegge il forziere", colore: "#FF9C94" }]);
    if (giaFatta(q)) return; // doppio tocco
    const trovato = q.tipo === "cassa" ? riempi("grande", p.livello ?? 1) : tesoro(p.livello ?? 1, q.indice), premi = { ...trovato, exp: expConBonus(trovato.exp, p.id_razza) };
    completaScoperta(q);
    aggiungiRaccolto(premi);
    annuncia([...(q.tipo === "tesoro" ? [{ chiave: "tesoro", emoji: "💠", nome: `Tesoro ${RARITA[q.indice].toLowerCase()}`, colore: RARITA_COLOR[RARITA[q.indice]] }] : []), ...righeDrop(premi)]);
  }

  // Entra in un edificio della città o si ferma a un punto di raccolta: apre la schermata di quell'attività
  function entraIn(q: Scoperta) {
    const params = q.attivita === "raccolta" ? { luogo: q.luogo, punto: q.id } : { citta: q.insediamento?.nome };
    router.push({ pathname: ATTIVITA[q.attivita!].schermata, params } as Href);
  }

  // Esce da una galleria; chi l'ha attraversata tutta guadagna esperienza
  function tornaInSuperficie(q: Scoperta) {
    const arrivo = q.uscita;
    if (!p || !arrivo) return;
    if (traversata(q)) {
      const premi = { ...NIENTE, exp: expConBonus(EXP_TRAVERSATA + (p.livello ?? 1) * EXP_LIVELLO, p.id_razza) };
      aggiungiRaccolto(premi);
      annuncia([{ chiave: "traversata", emoji: "⛏️", nome: "Galleria attraversata", colore: P.GOLD_LT }, ...righeDrop(premi)]);
    }
    viaggia("Torni alla luce", () => sposta(arrivo));
  }

  // Applica al personaggio e al mondo ciò che è successo in una scoperta
  function compi(q: Scoperta, e: Esito) {
    if (!p) return;
    if (e.fatta) completaScoperta(q);
    if (e.premi || e.costo) aggiungiRaccolto({ ...NIENTE, ...e.premi, argento: (e.premi?.argento ?? 0) - (e.costo ?? 0) });
    if (e.hp || e.vigore) {
      const { hp_max, vigore_max } = calcolaStatTotali(p);
      // Nelle scoperte si può restare feriti, mai morire
      aggiornaStat({ hp: Math.max(Math.min(p.hp ?? 0, 1), Math.min(hp_max, (p.hp ?? 0) + (e.hp ?? 0))), vigore: Math.max(0, Math.min(vigore_max, (p.vigore ?? 0) + (e.vigore ?? 0))) }).catch((err) => console.error("Scoperta non salvata:", err));
    }
    if (e.panorama) {
      const visti = luoghiInVista(q);
      segnaNelDiario(...visti.map(chiaveAvvistato));
      comandiRef.current?.panorama();
      annuncia([{ chiave: "panorama", emoji: "👁️", nome: visti.length === 1 ? "1 luogo avvistato" : `${visti.length} luoghi avvistati`, colore: "#D0B0FF" }, ...(e.premi ? righeDrop(e.premi) : [])]);
    }
    const { vai } = e;
    if (vai) viaggia(e.viaggio ?? "", () => sposta(vai));
    if (e.entra) viaggia(e.viaggio ?? "", () => comandiRef.current?.entra(q, p.livello ?? 1));
  }

  // Segue l'eroe sulla mappa: quando entra in un altro territorio cambiano luogo in alto e drop
  function segui({ x, y }: { x: number; y: number }) {
    if (!p || !aSchermo) return;
    esploratore.controlla(x, y);
    const qui = doveRef.current?.loc_attuale ?? p.loc_attuale, nuovo = luogoAlPunto(x, y) ?? qui;
    const cambiato = nuovo !== qui && candidatoRef.current === nuovo;
    candidatoRef.current = nuovo;
    const posizione = { x: Math.round((x / UNITA) * 1000) / 1000, y: Math.round((y / UNITA) * 1000) / 1000 }, prima = doveRef.current?.posizione ?? p.posizione;
    doveRef.current = { loc_attuale: cambiato ? nuovo : qui, posizione };
    if (cambiato || prima?.x !== posizione.x || prima?.y !== posizione.y) daSpostare.current = true;
    if (daVisitare.current) daSpostare.current = true;
    if (!cambiato && !daVisitare.current) return;
    if (cambiato) setLuogoQui(nuovo);
    salva.current();
  }

  // Conta i passi e ogni 5 tira i dadi dei drop; non vale mentre è aperta un'altra schermata
  function faiUnPasso() {
    if (!aSchermo || !p) return;
    if (p.tutorial === 0) setPassiTutorial((n) => Math.min(n + 1, PASSI_DA_FARE));
    passiRef.current += 1;
    if (passiRef.current < PASSI_PER_TIRO) return;
    passiRef.current = 0;

    const luogo = doveRef.current?.loc_attuale ?? p.loc_attuale;
    const trovato = tiraDrop(luogo, getLuogoById(luogo), p.livello ?? 1), drop = { ...trovato, exp: expConBonus(trovato.exp, p.id_razza) };
    const righe = righeDrop(drop);
    if (righe.length === 0) return;
    aggiungiRaccolto(drop);
    annuncia(righe);
  }

  // Aggiunge righe agli avvisi: se la stessa cosa è già a schermo somma la quantità, senza aggiungere una riga
  function annuncia(nuovi: Omit<Avviso, "volta">[]) {
    setAvvisi((prima) => nuovi.reduce<Avviso[]>((righe, n) => {
      const c = righe.find((a) => a.chiave === n.chiave);
      if (!c) return [...righe, { ...n, volta: 1 }];
      return righe.map((a) => (a === c ? { ...n, quanti: n.quanti && (c.quanti ?? 0) + n.quanti, volta: c.volta + 1 } : a));
    }, prima).slice(-MAX_AVVISI));
  }

  // Toglie una riga quando è svanita, se nel frattempo non è stata aggiornata
  function togliAvviso(chiave: string, volta: number) {
    setAvvisi((prima) => prima.filter((a) => a.chiave !== chiave || a.volta !== volta));
  }

  // Copre lo schermo finché il mondo non è disegnato, così non si vede mai il nero con le sole barre
  const caricamento = p && aSchermo ? (
    <SchermataCaricamento key={`caricamento-${p.id}`} progresso={mondoPronto === p.id ? 1 : tappe / TAPPE}
      testo={mondoPronto === p.id ? "Si parte!" : itemsLoaded ? "Il mondo prende forma…" : "Carico oggetti, luoghi e missioni…"} />
  ) : null;

  if (!p || !itemsLoaded) return <View style={s.container}>{caricamento}</View>;

  const statTotali = calcolaStatTotali(p);

  return (
    <View style={s.canvasContainer}>
      <CanvasWrapper key={p.id} onPasso={faiUnPasso} onPosizione={segui} rotta={rottaRef} partenza={partenzaForzata ?? partenza} specie={SPECIE[p.id_razza]} aspetto={p.aspetto}
        fermo={!!incontro || !!scoperta || !!viaggio || !aSchermo} onScoperta={scopri} esausto={(p.hp ?? 0) <= 0} invisibileFino={p.effetti?.invisibile_fino} comandi={comandiRef} obiettivo={obiettivo} guida={guida} scia={scia} posa={foto ? { zoom: zoomFoto } : null} onIncontro={(soggetto, foto) => aSchermo && setIncontro({ soggetto, foto })} onPronto={() => setMondoPronto(p.id)} />
      {caricamento}

      {/* Faccia a faccia con un NPC o un nemico */}
      {incontro && <Incontro soggetto={incontro.soggetto} foto={incontro.foto} personaggio={p} aggiorna={aggiornaStat} fine={chiudiIncontro} />}
      
      {/* Rovina, evento, carovana, galleria o ponte */}
      {scoperta && <FinestraScoperta key={scoperta.id} scoperta={scoperta} livello={p.livello ?? 1} stat={statTotali} argento={(p.argento ?? 0) + raccolto.argento} vigore={p.vigore ?? 0}
        compi={(e) => compi(scoperta, e)} chiudi={() => setScoperta(null)} />}
      {viaggio && <Animated.View style={[s.buio, { opacity: buio }]}><Text style={s.viaggioTxt}>{viaggio}</Text></Animated.View>}

      {/* Informazioni sotto la barra in alto: lasciano passare il tocco, così la leva si apre anche lì */}
      <View style={[s.informazioni, { top: sottoBarra }, foto && s.nascosto]} pointerEvents="none">
      {/* Nome del luogo in cui si entra */}
      {stendardi[0] && !incontro && mondoPronto === p.id && <Stendardo key={stendardi[0].n} insegna={stendardi[0]} fine={() => setStendardi((s) => s.slice(1))} />}

      <UpBar personaggio={{ ...p, argento: (p.argento ?? 0) + raccolto.argento, oro: (p.oro ?? 0) + raccolto.oro }} />
      </View>

      {/* In alto a sinistra: missione o meta, sotto le barre vitali in colonna e accanto quello che si trova */}
      <View style={[s.informazioni, { top: sottoBarra }, foto && s.nascosto]} pointerEvents="box-none">
        <View style={s.colonna} pointerEvents="box-none">
          {obiettivo && <Tracciatore obiettivo={obiettivo} rotta={rottaRef} guida={guida} cambiaGuida={() => setGuida(!guida)}
            salta={() => aggiornaStat({ tutorial: FINITO }).catch((e) => console.error("Tutorial non salvato:", e))}
            smetti={p.traccia?.luogo && !obiettivo.tutorial ? () => aggiornaStat({ traccia: null }).catch((e) => console.error("Traccia non salvata:", e)) : undefined} />}
          <View style={s.stato} pointerEvents="none">
            <BarreVitali personaggio={p} statTotali={statTotali} hpPerc={calcolaPercVitale(p.hp ?? 0, statTotali.hp_max)}
              vigPerc={calcolaPercVitale(p.vigore ?? 0, statTotali.vigore_max)} manaPerc={calcolaPercVitale(p.mana ?? 0, statTotali.mana_max)} />
            <AvvisiDrop avvisi={avvisi} togli={togliAvviso} />
          </View>
        </View>
      </View>

      {/* Parti che si toccano: bussola con legenda, chat e giocatori vicini */}
      <View style={[s.informazioni, { top: sottoBarra }, (incontro || foto) && s.nascosto]} pointerEvents="box-none">
        <Bussola rotta={rottaRef} meta={metaScelta(obiettivo)} quest={metaScelta(obiettivo) ? null : obiettivo?.meta ?? null} visitati={visitatiRef} />
        <Sociale pgId={p.id} idRazza={p.id_razza} rotta={rottaRef} attivo={aSchermo} />
        {/* Emote; la modalità foto si apre dall'icona del personaggio */}
        {emoteAperte && <SceltaEmote stile={s.sceltaEmote} scegli={(id) => { comandiRef.current?.emote(id); setEmoteAperte(false); }} />}
        <View style={s.tondi} pointerEvents="box-none">
          <Pressable style={s.tondo} onPress={() => setEmoteAperte(!emoteAperte)} accessibilityRole="button" accessibilityLabel={emoteAperte ? "Chiudi le emote" : "Apri le emote"}>
            {emoteAperte ? <Ionicons name="close" size={21} color={P.GOLD_LT} /> : <Text style={s.faccina}>🙂</Text>}
          </Pressable>
        </View>
      </View>
      {foto && <ModoFoto comandi={comandiRef} zoom={zoomFoto} cambiaZoom={setZoomFoto} chiudi={() => impostaModoFoto(false)}
        soggetto={{ nome: p.nome, livello: p.livello, specie: SPECIE[p.id_razza] ?? "umano", aspetto: p.aspetto ?? {}, luogo: getLuogoById(luogoQui ?? p.loc_attuale)?.nome ?? "" }} />}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0b0b0e" },
  canvasContainer: { flex: 1 },
  buio: { ...StyleSheet.absoluteFillObject, zIndex: 40, backgroundColor: "#000", alignItems: "center", justifyContent: "center", padding: 24 },
  viaggioTxt: { color: P.GOLD_LT, fontSize: norm(17), fontWeight: "700", textAlign: "center" },
  nascosto: { display: "none" },
  colonna: { position: "absolute", left: norm(8), top: norm(6), gap: norm(6), alignItems: "flex-start" },
  stato: { flexDirection: "row", alignItems: "flex-start", gap: norm(6) },
  tondi: { position: "absolute", right: norm(10), bottom: norm(8), gap: 8 },
  tondo: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(5,5,8,0.72)", borderWidth: 1, borderColor: "rgba(201,168,76,0.55)" },
  faccina: { fontSize: 21, lineHeight: 27 },
  sceltaEmote: { position: "absolute", right: 0, bottom: norm(8) + 52, maxWidth: "100%" },
  informazioni: { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 11 },
});
