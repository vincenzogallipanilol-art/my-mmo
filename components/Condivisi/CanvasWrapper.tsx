import React, { useRef, useEffect, useState } from 'react';
import { Platform, Pressable, Text, View, StyleSheet, PanResponder, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { P } from "@/src/theme";
import type { Aspetto, Specie } from '../../lib/data/aspetto';
import { compagniVisibili } from '../../lib/game/compagni';
import { creaEroe } from '../../lib/game/eroe';
import { GameEngine, TILE_SIZE, type Soggetto } from '../../lib/game/engine';
import { creaVista, type Vista } from '../../lib/game/vista';
import type { Rotta } from '../../lib/game/rotta';
import { EMOTE, disegnaFreccia, disegnaFumetto, mossaEmote } from '../../lib/game/guida';
import { creaGuida, postoNpc } from '../../lib/game/posti';
import type { Obiettivo } from '../../lib/logic/traccia';
import { GRANA } from '../../lib/game/mondo';
import { ascoltaDa, avviaSuoni } from '../../lib/game/suoni';
import type { Scoperta } from '../../lib/game/scoperte';
import { ATTIVITA } from '../../lib/data/attivita';
import { lasciaSotterraneo, sotterraneo } from '../../lib/game/sotterraneo';

const { GOLD } = P;

const LATO_LEVA = 100;          // larghezza della base della leva
const LATO_PULSANTE = 54;       // larghezza del pulsante per interagire
const CORSA_LEVA = 30;          // quanto si sposta al massimo il pomello dal centro
const ZONA_MORTA = 6;           // sotto questa distanza la leva è considerata ferma
const PASSO_MS = 1000 / 60;     // durata di un aggiornamento: stessa velocità su ogni schermo
const AVVISO_POSIZIONE = 500;   // ogni quanti millisecondi si comunica dove si trova l'eroe
const ARRIVATO = 3;             // caselle dalla meta entro cui la freccia sparisce
const LEVA_SCATTO = 1.75;       // quanto si deve tirare la leva, rispetto alla corsa, per scattare
const LATO_SALTO = 48;          // larghezza del pulsante del salto
const DURATA_PANORAMA = 7000, ZOOM_PANORAMA = 0.74; // quanto dura e quanto si allarga lo sguardo dai cerchi di pietre
const RIDUCI_FOTO = 0.6;        // misura della fotografia del mondo usata come sfondo degli incontri

// Simbolo e verbo del pulsante per ogni scoperta
const GESTI: Record<Scoperta['tipo'], [React.ComponentProps<typeof Ionicons>['name'], string]> = {
  rovina: ['search', 'Esplora'], cassa: ['lock-open', 'Apri'], tesoro: ['hand-left', 'Raccogli'], viandante: ['chatbubble-ellipses', 'Parla con'], evento: ['sparkles', 'Avvicinati a'], panorama: ['eye', 'Entra nel'],
  cartello: ['navigate', 'Leggi il'], carovana: ['bus', 'Sali sulla'], galleria: ['enter', 'Entra nella'], ponte: ['hammer', 'Ripara il'], rifugio: ['bed', 'Entra nel'], uscita: ['sunny', 'Torna in superficie:'], attivita: ['enter', 'Entra:'],
};

// Dà simbolo e verbo del pulsante: fucina, banca, arena e le altre attività hanno ognuna i propri
function gestoDi(q: Scoperta): (typeof GESTI)[Scoperta['tipo']] {
  return q.attivita ? [ATTIVITA[q.attivita].gesto, ATTIVITA[q.attivita].verbo] : GESTI[q.tipo];
}

type Punto = { x: number; y: number }; // in caselle del mondo
// Azioni che le altre schermate possono chiedere al mondo
export type Comandi = { togli: (s: Soggetto) => void; allontana: (s: Soggetto) => void; teletrasporta: (p: Punto) => void; entra: (galleria: Scoperta, livello: number) => void;
  emote: (id: string) => void; gira: (gradi: number) => void; panorama: () => void; scatta: () => Promise<string> };
// Modalità foto: la visuale si avvicina e il mondo smette di muoversi, tranne l'eroe
export type Posa = { zoom: number };
// Fotografie del mondo al momento dell'incontro: con e senza i due personaggi
export type Fotografie = { piena: string; vuota: string };
type Props = { onPasso: () => void; onPosizione: (p: Punto) => void; partenza: Punto; rotta: React.MutableRefObject<Rotta | null>; specie?: Specie; aspetto?: Aspetto; fermo?: boolean; esausto?: boolean; invisibileFino?: number; comandi?: React.MutableRefObject<Comandi | null>; obiettivo?: Obiettivo | null; guida?: boolean; scia?: string[][] | null; posa?: Posa | null; onIncontro?: (s: Soggetto, foto: Fotografie) => void; onScoperta?: (s: Scoperta) => void; onPronto?: () => void };

// Disegna sotto i piedi la barra del fiato, solo quando non è piena
function disegnaFiato(ctx: CanvasRenderingContext2D, x: number, piedi: number, quanto: number) {
  if (quanto >= 1) return;
  ctx.fillStyle = 'rgba(8,8,14,0.7)';
  ctx.fillRect(x - 24, piedi + 13, 48, 7);
  ctx.fillStyle = quanto < 0.25 ? '#E0655A' : '#8FD06A';
  ctx.fillRect(x - 22, piedi + 15, Math.round(44 * quanto), 3);
}

// Mondo di gioco con la leva di movimento: è una sola, compare dove si tocca e sparisce quando si alza il dito.
// Accanto alla leva compare il pulsante per interagire con chi è vicino; "fermo" blocca il mondo durante un incontro;
// "obiettivo" è ciò che la freccia indica, se "guida" è accesa; "scia" il disegno lasciato camminando; "posa" la modalità foto;
// "onScoperta" avvisa quando si tocca una cassa, una rovina, una carovana; tirando la leva oltre il bordo si scatta, col secondo dito si salta;
// "esausto" dice che l'eroe è senza HP: i nemici lo lasciano stare; "invisibileFino" fino a quando non lo vedono per una pozione
export function CanvasWrapper({ onPasso, onPosizione, partenza, rotta, specie, aspetto, fermo = false, esausto = false, invisibileFino = 0, comandi, obiettivo = null, guida = true, scia = null, posa = null, onIncontro, onScoperta, onPronto }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const levaRef = useRef({ x: 0, y: 0 });
  const scattoLevaRef = useRef(false);                         // leva tirata oltre il bordo
  const [corre, setCorre] = useState(false);                   // stesso valore, per colorare la leva
  const saltaRef = useRef(false);                              // salto chiesto: parte al prossimo aggiornamento
  const panoramaRef = useRef(0);                               // momento in cui è cominciato lo sguardo dall'alto
  const [buio, setBuio] = useState(false);                     // dentro una galleria la luce arriva solo attorno all'eroe
  const campoRef = useRef<View>(null);                          // zona del mondo che si può toccare
  const [campo, setCampo] = useState({ larghezza: 0, altezza: 0 });
  const [leva, setLeva] = useState<{ x: number; y: number; attiva: boolean } | null>(null); // dov'è, o dov'era, la leva nel mondo
  const centroRef = useRef({ x: 0, y: 0 });
  const ditoRef = useRef<string | number | null>(null);         // dito che comanda la leva: gli altri non contano
  const eroeRef = useRef<ReturnType<typeof creaEroe> | null>(null);

  // Tiene l'ultima versione delle funzioni, così il mondo non riparte da capo a ogni passo
  const onPassoRef = useRef(onPasso);
  onPassoRef.current = onPasso;
  const onPosizioneRef = useRef(onPosizione);
  onPosizioneRef.current = onPosizione;

  const [vicino, setVicino] = useState<Soggetto | null>(null); // con chi si può interagire adesso
  const vicinoRef = useRef<Soggetto | null>(null);
  const [inCasa, setInCasa] = useState(false);                 // chi è vicino sta dentro casa: si bussa
  const inCasaRef = useRef(false);
  const scattaRef = useRef<Soggetto | null>(null);             // incontro richiesto: al prossimo disegno si fotografa il mondo
  const [scoperta, setScoperta] = useState<Scoperta | null>(null); // cosa si può toccare, se non c'è nessuno con cui parlare
  const scopertaRef = useRef<Scoperta | null>(null);
  const fermoRef = useRef(fermo);
  fermoRef.current = fermo;
  const esaustoRef = useRef(esausto);
  esaustoRef.current = esausto;
  const invisibileRef = useRef(invisibileFino);
  invisibileRef.current = invisibileFino;
  const onIncontroRef = useRef(onIncontro);
  onIncontroRef.current = onIncontro;

  const mondoRef = useRef({ obiettivo, guida, scia, posa });    // ciò che si disegna in più, sempre aggiornato
  mondoRef.current = { obiettivo, guida, scia, posa };
  const emoteRef = useRef<{ id: string; da: number } | null>(null);
  const scattoRef = useRef<((foto: string) => void) | null>(null); // foto richiesta: si scatta al prossimo disegno

  // Posizione del pomello rispetto al centro della leva
  const knobAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  // Porta il pomello verso il dito e ricava direzione e velocità
  const muoviLeva = useRef((x: number, y: number) => {
    const dx = x - centroRef.current.x, dy = y - centroRef.current.y;
    const distanza = Math.hypot(dx, dy);
    const k = distanza > CORSA_LEVA ? CORSA_LEVA / distanza : 1;
    knobAnim.setValue({ x: dx * k, y: dy * k });
    const scatta = distanza > CORSA_LEVA * LEVA_SCATTO;
    if (scatta !== scattoLevaRef.current) { scattoLevaRef.current = scatta; setCorre(scatta); }
    levaRef.current = distanza < ZONA_MORTA ? { x: 0, y: 0 } : { x: (dx * k) / CORSA_LEVA, y: (dy * k) / CORSA_LEVA };
  }).current;

  // Ferma l'eroe e fa sparire la leva
  const rilasciaLeva = useRef(() => {
    scattoLevaRef.current = false;
    setCorre(false);
    levaRef.current = { x: 0, y: 0 };
    ditoRef.current = null;
    knobAnim.setValue({ x: 0, y: 0 });
    setLeva((l) => l && { ...l, attiva: false });
  }).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      // Al tocco la leva nasce sotto il dito; la misura serve perché il mondo non parte sempre dall'angolo dello schermo
      onPanResponderGrant: (e) => {
        const { identifier, pageX, pageY } = e.nativeEvent.changedTouches[0] ?? e.nativeEvent;
        ditoRef.current = identifier;
        centroRef.current = { x: pageX, y: pageY };
        campoRef.current?.measureInWindow((x, y) => {
          // Se il dito si è già alzato la leva non compare
          if (ditoRef.current === identifier) setLeva({ x: pageX - x, y: pageY - y, attiva: true });
        });
      },
      // Un secondo dito appoggiato mentre si cammina fa saltare
      onPanResponderStart: (e) => {
        if (ditoRef.current !== null && e.nativeEvent.changedTouches.some((t) => t.identifier !== ditoRef.current)) saltaRef.current = true;
      },
      // Segue solo il dito che ha aperto la leva
      onPanResponderMove: (e) => {
        const dito = e.nativeEvent.touches.find((t) => t.identifier === ditoRef.current);
        if (dito) muoviLeva(dito.pageX, dito.pageY);
      },
      // Si ferma quando si alza quel dito, anche se ne resta appoggiato un altro
      onPanResponderEnd: (e) => {
        if (e.nativeEvent.changedTouches.some((t) => t.identifier === ditoRef.current)) rilasciaLeva();
      },
      onPanResponderRelease: () => rilasciaLeva(),
      onPanResponderTerminate: () => rilasciaLeva(),
    })
  ).current;

  // Prepara la figura animata del personaggio creato dal giocatore
  useEffect(() => {
    eroeRef.current = Platform.OS === 'web' && specie ? creaEroe(specie, aspetto ?? {}) : null;
  }, [specie, JSON.stringify(aspetto)]);

  // Avvia il mondo una volta sola: tastiera, movimento e disegno
  useEffect(() => {
    const canvas = canvasRef.current;
    if (Platform.OS !== 'web' || !canvas) { onPronto?.(); return; }
    lasciaSotterraneo(); // si ricomincia sempre in superficie
    let disegnato = false; // diventa vero al primo fotogramma: da lì il mondo si può mostrare
    const engine = new GameEngine(partenza), eroe = engine.player;
    let vista: Vista | null = creaVista(canvas);
    let fotogramma = 0, precedente = 0, arretrato = 0, percorso = 0, avvisato = 0;
    let prima = { x: eroe.x, y: eroe.y };
    const zittisci = avviaSuoni(); // musica e ambiente delle città

    // Segna il tasto come premuto, tranne mentre si scrive in un campo di testo
    const handleKeyDown = (e: KeyboardEvent) => { if (!/^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement)?.tagName)) keysRef.current[e.key.toLowerCase()] = true; };
    // Segna il tasto come rilasciato
    const handleKeyUp = (e: KeyboardEvent) => { keysRef.current[e.key.toLowerCase()] = false; };
    // Lascia tutti i tasti quando si cambia finestra, così l'eroe non continua da solo
    const lasciaTasti = () => { keysRef.current = {}; };
    // Il telefono può togliere la grafica al gioco in secondo piano: qui si ferma il disegno...
    const graficaPersa = (e: Event) => { e.preventDefault(); vista = null; };
    // ...e qui riparte da dove si era
    const graficaTornata = () => { vista = creaVista(canvas); };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', lasciaTasti);
    canvas.addEventListener('webglcontextlost', graficaPersa);
    canvas.addEventListener('webglcontextrestored', graficaTornata);

    // Fa avanzare il mondo di un passo e conta la strada percorsa
    const aggiorna = () => {
      prima = { x: eroe.x, y: eroe.y };
      if (saltaRef.current) { saltaRef.current = false; eroe.salta(); }
      engine.update(keysRef.current, levaRef.current, scattoLevaRef.current);
      percorso += Math.hypot(eroe.x - prima.x, eroe.y - prima.y);
      if (percorso > TILE_SIZE * 2) {
        percorso = 0;
        onPassoRef.current();
      }
    };

    // Comunica ogni tanto dove si trova l'eroe; dentro una galleria vale la bocca da cui è entrato
    const avvisa = (ora: number) => {
      if (ora - avvisato < AVVISO_POSIZIONE) return;
      avvisato = ora;
      const sotto = sotterraneo(), dove = sotto ? sotto.bocche[sotto.da] : { x: eroe.x / TILE_SIZE, y: eroe.y / TILE_SIZE };
      ascoltaDa(dove.x, dove.y);
      onPosizioneRef.current(dove);
    };

    // Copia il mondo disegnato in un'immagine, più piccola o a grandezza piena
    const fotografa = (riduci: number = RIDUCI_FOTO): string => {
      const foto = document.createElement('canvas');
      foto.width = Math.max(1, Math.round(canvas.width * riduci));
      foto.height = Math.max(1, Math.round(canvas.height * riduci));
      foto.getContext('2d')?.drawImage(canvas, 0, 0, foto.width, foto.height);
      return foto.toDataURL('image/jpeg', 0.85);
    };

    const segui = creaGuida();
    // Trova la meta dell'obiettivo: il nemico più vicino con quel nome, la persona da raggiungere dov'è adesso, o il punto indicato
    const trovaMeta = (o: Obiettivo | null): Punto | null => {
      const vicini = o?.nemico ? engine.enemies.filter((e) => e.name.toLowerCase() === o.nemico!.toLowerCase()) : [];
      const [q] = vicini.sort((a, b) => Math.hypot(a.x - eroe.x, a.y - eroe.y) - Math.hypot(b.x - eroe.x, b.y - eroe.y));
      return q ? { x: q.x / TILE_SIZE, y: q.y / TILE_SIZE } : (o?.npc ? postoNpc(o.npc) : null) ?? o?.meta ?? null;
    };

    // Segnala quando cambia chi, o cosa, è a portata
    const cercaVicino = () => {
      const s = engine.vicino(), q = s ? null : engine.scopertaVicina();
      if (q !== scopertaRef.current) { scopertaRef.current = q; setScoperta(q); }
      const dentro = !!s && 'vivo' in s && !!s.vivo?.dentro;
      if (dentro !== inCasaRef.current) { inCasaRef.current = dentro; setInCasa(dentro); }
      if (s === vicinoRef.current) return;
      vicinoRef.current = s;
      setVicino(s);
    };

    if (comandi) comandi.current = { togli: (s) => engine.togli(s), allontana: (s) => engine.allontana(s), teletrasporta: (p) => { engine.esci(); setBuio(false); engine.porta(p); prima = { x: eroe.x, y: eroe.y }; avvisato = 0; },
      entra: (galleria, livello) => { engine.entra(galleria, livello); setBuio(true); prima = { x: eroe.x, y: eroe.y }; avvisato = 0; },
      emote: (id) => { emoteRef.current = { id, da: performance.now() }; },
      panorama: () => { panoramaRef.current = performance.now(); },
      gira: (gradi) => { const a = Math.atan2(eroe.dirY, eroe.dirX) - (gradi * Math.PI) / 180; eroe.dirX = Math.cos(a); eroe.dirY = Math.sin(a); },
      scatta: () => new Promise((fatto) => { scattoRef.current = fatto; }) };

    // Ciclo di gioco: recupera il tempo passato e ridisegna, con l'eroe a metà strada tra due aggiornamenti
    const render = (ora: number) => {
      fotogramma = requestAnimationFrame(render);
      // Durante un incontro il mondo resta fermo
      if (fermoRef.current) { precedente = ora; arretrato = 0; prima = { x: eroe.x, y: eroe.y }; return; }
      arretrato = Math.min(arretrato + (precedente ? ora - precedente : 0), 100);
      precedente = ora;
      const { obiettivo, guida, scia, posa } = mondoRef.current;
      engine.chiama(obiettivo?.sfida ?? null);
      // In posa per una foto il mondo resta fermo e nessuno attacca
      if (posa) { arretrato = 0; eroe.vx = eroe.vy = 0; prima = { x: eroe.x, y: eroe.y }; engine.daiTregua(); }
      while (arretrato >= PASSO_MS) { aggiorna(); arretrato -= PASSO_MS; }
      avvisa(ora);
      rotta.current = { x: eroe.x / TILE_SIZE, y: eroe.y / TILE_SIZE, dirX: eroe.dirX, dirY: eroe.dirY, nemici: engine.enemies, meta: trovaMeta(obiettivo) };
      const k = arretrato / PASSO_MS, stato = { vx: eroe.vx, vy: eroe.vy, dirX: eroe.dirX, dirY: eroe.dirY, tempoMs: ora, alto: eroe.z * GRANA };
      const qui = { x: prima.x + (eroe.x - prima.x) * k, y: prima.y + (eroe.y - prima.y) * k + eroe.height / 2 };
      const figure = [...engine.abitanti, ...engine.enemies];

      const io = { x: eroe.x / TILE_SIZE, y: eroe.y / TILE_SIZE }, sotto = sotterraneo(), meta = !guida || posa ? null : sotto ? sotto.uscite[1 - sotto.da] : rotta.current.meta ?? null; // sotto terra la freccia porta all'altra uscita
      const lontano = !!meta && Math.hypot(meta.x - io.x, meta.y - io.y) > ARRIVATO;
      const strada = meta && lontano ? segui(io, meta) : null;

      // L'emote finisce da sola o appena si cammina
      const e = emoteRef.current, tipo = e && EMOTE.find((q) => q.id === e.id), ms = e ? ora - e.da : 0;
      if (e && (!tipo || ms > tipo.durata || Math.hypot(eroe.vx, eroe.vy) > 0.3)) emoteRef.current = null;
      const inEmote = emoteRef.current && tipo ? tipo : null, mossa = inEmote ? mossaEmote(inEmote.id, Math.max(0, ms)) : null;
      if (mossa) Object.assign(stato, { dirX: mossa.dirX ?? stato.dirX, dirY: mossa.dirY ?? stato.dirY, vx: mossa.passo });
      // Dipinge l'eroe con freccia e fumetto
      const dipingi = (ctx: CanvasRenderingContext2D, x: number, piedi: number, acqua: number) => {
        if (strada) disegnaFreccia(ctx, x, piedi, strada.x - io.x, strada.y - io.y, ora);
        ctx.globalAlpha = Date.now() < invisibileRef.current ? 0.4 : 1; // invisibile: si vede appena
        eroeRef.current?.disegna(ctx, x + (mossa?.dx ?? 0), piedi + (mossa?.dy ?? 0), { ...stato, acqua });
        ctx.globalAlpha = 1;
        if (inEmote) disegnaFumetto(ctx, x, piedi, inEmote, Math.max(0, ms));
        if (!posa) disegnaFiato(ctx, x, piedi, eroe.stamina / eroe.maxStamina);
      };
      // Dal cerchio di pietre lo sguardo si allarga, resta e poi torna
      const visto = panoramaRef.current ? (ora - panoramaRef.current) / DURATA_PANORAMA : 1, largo = visto >= 0 && visto < 1 ? Math.min(1, visto * 5, (1 - visto) * 5) : 0;
      const panorama = 1 + (ZOOM_PANORAMA - 1) * largo * largo * (3 - 2 * largo);
      const compagni = compagniVisibili(ora, io, eroe.height / 2); // gli altri giocatori
      vista?.disegna(ora, qui, figure, dipingi, { compagni, zoom: posa?.zoom ?? panorama, alto: eroe.z, scia, segnale: meta && { x: meta.x * TILE_SIZE, y: meta.y * TILE_SIZE + eroe.height / 2 } });
      if (scattoRef.current) { scattoRef.current(fotografa(1)); scattoRef.current = null; }
      if (posa) return;
      if (!disegnato) { disegnato = true; onPronto?.(); }
      cercaVicino();
      if (esaustoRef.current || Date.now() < invisibileRef.current) engine.daiTregua(60);
      // Un nemico che raggiunge l'eroe fa partire l'incontro da solo
      const assalitore = scattaRef.current ? null : engine.assalitore();
      if (assalitore) { rilasciaLeva(); scattaRef.current = assalitore; }
      const soggetto = scattaRef.current;
      if (!soggetto) return;
      scattaRef.current = null;
      engine.daiTregua();
      eroe.vx = eroe.vy = 0;
      const piena = fotografa();
      vista?.disegna(ora, qui, figure.filter((f) => f !== soggetto), null, { compagni });
      const vuota = fotografa();
      vista?.disegna(ora, qui, figure, (ctx, x, piedi, acqua) => eroeRef.current?.disegna(ctx, x, piedi, { ...stato, acqua }), { compagni });
      onIncontroRef.current?.(soggetto, { piena, vuota });
    };
    fotogramma = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(fotogramma);
      zittisci();
      if (comandi) comandi.current = null;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', lasciaTasti);
      canvas.removeEventListener('webglcontextlost', graficaPersa);
      canvas.removeEventListener('webglcontextrestored', graficaTornata);
    };
  }, []);

  const nemico = !!vicino && !('scheda' in vicino);
  // Il pulsante sta in alto a destra della leva; prima del primo tocco conta il centro in basso. Non esce dallo schermo né copre la bussola
  const centro = leva ?? { x: campo.larghezza / 2, y: campo.altezza - 100 };
  const postoPulsante = {
    left: Math.max(56, Math.min(centro.x + 42, campo.larghezza - LATO_PULSANTE - 56)),
    top: Math.max(campo.altezza * 0.55, Math.min(centro.y - 84, campo.altezza - LATO_PULSANTE - 16)),
  };
  const nome = vicino ? ('scheda' in vicino ? vicino.scheda.nome : vicino.name) : scoperta?.nome ?? '';

  return (
    <View style={styles.mondo}>
      <canvas id="gameCanvas" ref={canvasRef} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} />

      {buio && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundImage: 'radial-gradient(circle at 50% 56%, rgba(4,4,10,0) 18%, rgba(4,4,10,0.45) 48%, rgba(4,4,10,0.86) 92%)' } as object]} />}

      {/* Zona da toccare: grande quanto il mondo, la leva compare sotto il dito */}
      <View
        ref={campoRef}
        onLayout={({ nativeEvent: { layout } }) => setCampo({ larghezza: layout.width, altezza: layout.height })}
        style={[StyleSheet.absoluteFill, Platform.OS === "web" ? ({ touchAction: "none", userSelect: "none" } as object) : null]}
        {...panResponder.panHandlers}
      >
        {leva?.attiva && (
          <View style={[styles.joystickBase, { left: leva.x - LATO_LEVA / 2, top: leva.y - LATO_LEVA / 2 }, corre && styles.levaScatto]} pointerEvents="none">
            <Animated.View style={[styles.joystickKnob, { transform: knobAnim.getTranslateTransform() }]} />
          </View>
        )}
      </View>

      {/* Salto: si preme appena il dito tocca, anche mentre l'altro guida la leva */}
      {!fermo && !posa && (
        <View style={styles.salto} accessibilityRole="button" accessibilityLabel="Salta" {...({ onPointerDown: () => { saltaRef.current = true; } } as object)}>
          <Ionicons name="chevron-up" size={26} color={GOLD} />
        </View>
      )}

      {/* Pulsante per le scoperte: stesso posto di quello per parlare */}
      {scoperta && !vicino && !fermo && !posa && (
        <Pressable
          onPress={() => { rilasciaLeva(); onScoperta?.(scoperta); }}
          accessibilityRole="button"
          accessibilityLabel={`${gestoDi(scoperta)[1]} ${nome}`}
          style={({ pressed }) => [styles.interagisci, postoPulsante, pressed && { opacity: 0.75 }]}
        >
          <Ionicons name={gestoDi(scoperta)[0]} size={26} color="#1A1206" />
          <Text style={styles.interagisciNome} numberOfLines={1}>{nome}</Text>
        </Pressable>
      )}

      {/* Pulsante per interagire, in alto a destra della leva: compare solo vicino a qualcuno */}
      {vicino && !fermo && !posa && (
        <Pressable
          onPress={() => { rilasciaLeva(); scattaRef.current = vicino; }}
          accessibilityRole="button"
          accessibilityLabel={nemico ? `Affronta ${nome}` : inCasa ? `Bussa da ${nome}` : `Parla con ${nome}`}
          style={({ pressed }) => [styles.interagisci, postoPulsante, nemico && styles.interagisciNemico, pressed && { opacity: 0.75 }]}
        >
          <Ionicons name={nemico ? 'alert' : inCasa ? 'home' : 'chatbubble-ellipses'} size={26} color={nemico ? '#FFFFFF' : '#1A1206'} />
          <Text style={styles.interagisciNome} numberOfLines={1}>{nome}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  mondo: { flex: 1, position: 'relative', width: '100%', height: '100%', overflow: 'hidden' },
  joystickBase: {
    position: 'absolute',
    width: LATO_LEVA,
    height: LATO_LEVA,
    borderRadius: LATO_LEVA / 2,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderWidth: 2,
    borderColor: GOLD,
    justifyContent: 'center',
    alignItems: 'center',
  },
  levaScatto: { borderColor: '#FFF1C9', backgroundColor: 'rgba(140,60,10,0.55)' },
  salto: {
    position: 'absolute',
    right: 10,
    bottom: 64,
    width: LATO_SALTO,
    height: LATO_SALTO,
    borderRadius: LATO_SALTO / 2,
    zIndex: 90,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(5,5,8,0.72)',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.55)',
  },
  interagisci: {
    position: 'absolute',
    zIndex: 100,
    width: LATO_PULSANTE,
    height: LATO_PULSANTE,
    borderRadius: LATO_PULSANTE / 2,
    backgroundColor: GOLD,
    borderWidth: 2,
    borderColor: '#FFF1C9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  interagisciNemico: { backgroundColor: '#A32A2A', borderColor: '#FFB3A8' },
  interagisciNome: {
    position: 'absolute',
    bottom: 56,
    left: -50,
    width: 150,
    maxWidth: 150,
    textAlign: 'center',
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textShadowColor: '#000000',
    textShadowRadius: 4,
    textShadowOffset: { width: 0, height: 1 },
  },
  joystickKnob: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: GOLD,
  },
});
