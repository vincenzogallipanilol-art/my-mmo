import React, { useRef, useEffect } from 'react';
import { Platform, View, StyleSheet, PanResponder, Animated } from 'react-native';
import { P } from "@/src/theme";
import { useOrizzontale } from "@/src/schermo";
import { posizioneController } from "@/src/preferenze";
import { GameEngine, TILE_SIZE, WORLD_WIDTH, WORLD_HEIGHT } from '../../lib/game/engine';
import { GRANA } from '../../lib/game/mondo';
import { creaEroe, type Eroe } from '../../lib/game/eroe';
import type { Aspetto, Specie } from '../../lib/data/aspetto';
import { figura, type Figura, type Tipo } from '../../lib/game/natura';
import { nemicoPng } from '../../lib/game/nemici';
import { disegnaRiquadro, RIQUADRO } from '../../lib/game/terreno';

const { GOLD, BG } = P;

const CORSA_LEVA = 30;          // quanto si sposta al massimo il pomello dal centro
const ZONA_MORTA = 6;           // sotto questa distanza la leva è considerata ferma
const PASSO_MS = 1000 / 60;     // durata di un aggiornamento: stessa velocità su ogni schermo
const CASELLE_VISIBILI = 11;    // caselle mostrate sul lato corto dello schermo
const MONDO_W = WORLD_WIDTH * GRANA, MONDO_H = WORLD_HEIGHT * GRANA; // mondo misurato in pixel disegnati
const COLONNE = Math.ceil(MONDO_W / RIQUADRO), RIGHE = Math.ceil(MONDO_H / RIQUADRO);

type Props = { onPasso: () => void; specie?: Specie; aspetto?: Aspetto };

// Tiene la visuale dentro i bordi del mondo; se il mondo è più piccolo dello schermo lo centra
function limitaVisuale(centro: number, visibile: number, mondo: number): number {
  if (visibile >= mondo) return (mondo - visibile) / 2;
  return Math.max(0, Math.min(mondo - visibile, centro - visibile / 2));
}

// Trasforma i pixel disegnati dal codice in un'immagine pronta per il canvas
function inTela(px: Uint32Array, w: number, h: number): HTMLCanvasElement {
  const tela = document.createElement('canvas');
  tela.width = w; tela.height = h;
  const dati = new ImageData(w, h);
  new Uint32Array(dati.data.buffer).set(px);
  tela.getContext('2d')?.putImageData(dati, 0, 0);
  return tela;
}

// Suolo e figure già disegnati: restano in memoria anche cambiando schermata
const riquadri = new Map<number, HTMLCanvasElement>();
const figure = new Map<string, { f: Figura; tela: HTMLCanvasElement }>();

// Restituisce un riquadro di suolo, disegnandolo la prima volta
function riquadro(c: number, r: number): HTMLCanvasElement {
  const n = r * COLONNE + c;
  let tela = riquadri.get(n);
  if (!tela) { tela = inTela(disegnaRiquadro(c, r), RIQUADRO, RIQUADRO); riquadri.set(n, tela); }
  return tela;
}

// Restituisce la figura di un elemento del mondo, disegnandola la prima volta
function figuraPronta(tipo: Tipo, variante: number): { f: Figura; tela: HTMLCanvasElement } {
  const chiave = tipo + variante;
  let pronta = figure.get(chiave);
  if (!pronta) { const f = figura(tipo, variante); pronta = { f, tela: inTela(f.px, f.w, f.h) }; figure.set(chiave, pronta); }
  return pronta;
}

// Mondo di gioco con la leva di movimento, messa dove ha scelto il giocatore nel menu;
// senza scelta sta al centro in verticale e a sinistra in orizzontale
export function CanvasWrapper({ onPasso, specie, aspetto }: Props) {
  const orizzontale = useOrizzontale();
  const scelta = posizioneController.usa();
  const posizione = scelta !== "auto" ? scelta : orizzontale ? "sinistra" : "centro";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const levaRef = useRef({ x: 0, y: 0 });
  const baseRef = useRef<View>(null);
  const centroRef = useRef({ x: 0, y: 0 });
  const toccataRef = useRef(false);
  const eroeRef = useRef<Eroe | null>(null);

  // Tiene l'ultima versione di onPasso, così il mondo non riparte da capo a ogni passo
  const onPassoRef = useRef(onPasso);
  onPassoRef.current = onPasso;

  // Posizione del pomello rispetto al centro della leva
  const knobAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  // Porta il pomello verso il dito e ricava direzione e velocità
  const muoviLeva = useRef((x: number, y: number) => {
    const dx = x - centroRef.current.x, dy = y - centroRef.current.y;
    const distanza = Math.hypot(dx, dy);
    const k = distanza > CORSA_LEVA ? CORSA_LEVA / distanza : 1;
    knobAnim.setValue({ x: dx * k, y: dy * k });
    levaRef.current = distanza < ZONA_MORTA ? { x: 0, y: 0 } : { x: (dx * k) / CORSA_LEVA, y: (dy * k) / CORSA_LEVA };
  }).current;

  // Ferma l'eroe e riporta il pomello al centro
  const rilasciaLeva = useRef(() => {
    levaRef.current = { x: 0, y: 0 };
    Animated.spring(knobAnim, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
  }).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      // Al tocco misura dov'è la leva sullo schermo, che cambia ruotando il telefono
      onPanResponderGrant: (_e, gesture) => {
        centroRef.current = { x: gesture.x0, y: gesture.y0 };
        baseRef.current?.measureInWindow((x, y, larghezza, altezza) => {
          centroRef.current = { x: x + larghezza / 2, y: y + altezza / 2 };
          // Se il dito si è già alzato non muove più nulla
          if (toccataRef.current) muoviLeva(gesture.moveX || gesture.x0, gesture.moveY || gesture.y0);
        });
        toccataRef.current = true;
      },
      onPanResponderMove: (_e, gesture) => muoviLeva(gesture.moveX, gesture.moveY),
      onPanResponderRelease: () => { toccataRef.current = false; rilasciaLeva(); },
      onPanResponderTerminate: () => { toccataRef.current = false; rilasciaLeva(); },
    })
  ).current;

  // Prepara il personaggio animato con razza e aspetto scelti dal giocatore
  const forma = JSON.stringify(aspetto ?? {});
  useEffect(() => {
    eroeRef.current = Platform.OS === 'web' && specie ? creaEroe(specie, JSON.parse(forma)) : null;
  }, [specie, forma]);

  // Avvia il mondo una volta sola: tastiera, movimento e disegno
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const engine = new GameEngine();
    let fotogramma = 0, precedente = 0, arretrato = 0, percorso = 0;
    let primaX = engine.player.x, primaY = engine.player.y; // posizione prima dell'ultimo aggiornamento

    // Segna il tasto come premuto
    const handleKeyDown = (e: KeyboardEvent) => { keysRef.current[e.key.toLowerCase()] = true; };
    // Segna il tasto come rilasciato
    const handleKeyUp = (e: KeyboardEvent) => { keysRef.current[e.key.toLowerCase()] = false; };
    // Lascia tutti i tasti quando si cambia finestra, così l'eroe non continua da solo
    const lasciaTasti = () => { keysRef.current = {}; };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', lasciaTasti);

    // Fa avanzare il mondo di un passo e conta la strada percorsa
    const aggiorna = () => {
      const { x, y } = engine.player;
      engine.update(keysRef.current, levaRef.current);
      primaX = x; primaY = y;
      percorso += Math.hypot(engine.player.x - x, engine.player.y - y);
      if (percorso > TILE_SIZE * 2) {
        percorso = 0;
        onPassoRef.current();
      }
    };

    // Prepara le immagini dei nemici
    const nemici: { [tipo: string]: HTMLImageElement } = {};
    engine.enemies.forEach(({ type }) => {
      if (nemici[type]) return;
      nemici[type] = new window.Image();
      nemici[type].src = nemicoPng(type);
    });
    // Ultima posizione, passo e direzione di ogni nemico, per animarlo mentre cammina
    const passi = engine.enemies.map((e) => ({ x: e.x, y: e.y, strada: 0, sinistra: false }));

    // Disegna un personaggio con l'ombra e i piedi a terra, girato verso la direzione di marcia
    const disegnaPersona = (ctx: CanvasRenderingContext2D, immagine: HTMLImageElement | null, x: number, piedi: number, strada: number, sinistra: boolean, tinta: string) => {
      ctx.fillStyle = tinta;
      ctx.beginPath();
      ctx.ellipse(x, piedi - 3, 25, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!immagine?.complete || !immagine.width) return;
      ctx.save();
      ctx.translate(x, piedi - Math.round(Math.abs(Math.sin(strada / 9)) * 5));
      if (sinistra) ctx.scale(-1, 1);
      ctx.drawImage(immagine, -Math.round(immagine.width / 2), -immagine.height);
      ctx.restore();
    };

    // Disegna la parte di mondo attorno all'eroe
    const disegna = (canvas: HTMLCanvasElement, ora: number) => {
      const ctx = canvas.getContext('2d');
      const densita = window.devicePixelRatio || 1;
      const w = Math.round(canvas.clientWidth * densita), h = Math.round(canvas.clientHeight * densita);
      if (!ctx || !w || !h) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }

      // Ingrandimento intero quando è vicino a quello ideale: i pixel restano tutti uguali
      const ideale = Math.min(w, h) / (CASELLE_VISIBILI * TILE_SIZE * GRANA), intero = Math.max(1, Math.round(ideale));
      const zoom = Math.abs(intero / ideale - 1) < 0.25 ? intero : ideale;
      const vistaW = w / zoom, vistaH = h / zoom;
      // Posizione intermedia tra due aggiornamenti: scorre liscia su schermi di ogni frequenza
      const quota = arretrato / PASSO_MS, px = primaX + (engine.player.x - primaX) * quota, py = primaY + (engine.player.y - primaY) * quota;
      const eroeX = Math.round(px * GRANA * zoom) / zoom, eroeY = Math.round((py + engine.player.height / 2) * GRANA * zoom) / zoom;
      const camX = limitaVisuale(px * GRANA, vistaW, MONDO_W);
      const camY = limitaVisuale(py * GRANA, vistaH, MONDO_H);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, w, h);
      ctx.setTransform(zoom, 0, 0, zoom, Math.round(-camX * zoom), Math.round(-camY * zoom));
      ctx.imageSmoothingEnabled = zoom !== intero;

      // Suolo
      const c0 = Math.max(0, Math.floor(camX / RIQUADRO)), c1 = Math.min(COLONNE, Math.ceil((camX + vistaW) / RIQUADRO));
      const r0 = Math.max(0, Math.floor(camY / RIQUADRO)), r1 = Math.min(RIGHE, Math.ceil((camY + vistaH) / RIQUADRO));
      for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) ctx.drawImage(riquadro(c, r), c * RIQUADRO, r * RIQUADRO);
      // Prepara in anticipo un riquadro a fotogramma, così camminando non si vedono scatti
      if (riquadri.size < COLONNE * RIGHE) for (let n = 0; n < COLONNE * RIGHE; n++) if (!riquadri.has(n)) { riquadro(n % COLONNE, Math.floor(n / COLONNE)); break; }

      // Personaggi in ordine di profondità
      const persone = engine.enemies.map((e, i) => {
        const p = passi[i], strada = Math.hypot(e.x - p.x, e.y - p.y);
        if (Math.abs(e.x - p.x) > 0.1) p.sinistra = e.x < p.x;
        p.strada = strada > 0 ? p.strada + strada : 0;
        p.x = e.x; p.y = e.y;
        const y = Math.round((e.y + e.height / 2) * GRANA);
        return { y, disegna: () => disegnaPersona(ctx, nemici[e.type], Math.round(e.x * GRANA), y, p.strada, p.sinistra, 'rgba(13,15,28,0.4)') };
      });
      persone.push({ y: eroeY, disegna: () => eroeRef.current?.disegna(ctx, eroeX, eroeY, { vx: engine.player.vx, vy: engine.player.vy, dirX: engine.player.dirX, dirY: engine.player.dirY, tempoMs: ora }) });
      persone.sort((a, b) => a.y - b.y);

      // Piante, rocce e personaggi dal più lontano al più vicino
      let prossima = 0;
      for (const o of engine.oggetti) {
        while (prossima < persone.length && persone[prossima].y <= o.y) persone[prossima++].disegna();
        if (o.x + 100 < camX || o.x - 100 > camX + vistaW || o.y + 20 < camY || o.y - 190 > camY + vistaH) continue;
        const { f, tela } = figuraPronta(o.tipo, o.variante);
        // Un albero che copre l'eroe diventa trasparente
        const copre = o.tipo === 'albero' && o.y > eroeY && o.y - f.ay < eroeY - 10 && Math.abs(o.x - eroeX) < f.w / 2;
        ctx.globalAlpha = copre ? 0.45 : 1;
        ctx.drawImage(tela, o.x - f.ax, o.y - f.ay);
        ctx.globalAlpha = 1;
      }
      while (prossima < persone.length) persone[prossima++].disegna();
    };

    // Ciclo di gioco: recupera il tempo passato e ridisegna
    const render = (ora: number) => {
      arretrato = Math.min(arretrato + (precedente ? ora - precedente : 0), 100);
      precedente = ora;
      while (arretrato >= PASSO_MS) { aggiorna(); arretrato -= PASSO_MS; }
      if (canvasRef.current) disegna(canvasRef.current, ora);
      fotogramma = requestAnimationFrame(render);
    };
    fotogramma = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(fotogramma);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', lasciaTasti);
    };
  }, []);

  return (
    <View style={styles.mondo}>
      <canvas id="gameCanvas" ref={canvasRef} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} />

      {/* Leva di movimento in tutte le direzioni */}
      <View
        ref={baseRef}
        style={[styles.joystickContainer, orizzontale && styles.joystickOrizzontale, styles[posizione], Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none' } as object) : null]}
        {...panResponder.panHandlers}
      >
        <View style={styles.joystickBase}>
          <Animated.View style={[styles.joystickKnob, { transform: knobAnim.getTranslateTransform() }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mondo: { flex: 1, position: 'relative', width: '100%', height: '100%', overflow: 'hidden' },
  joystickContainer: {
    position: 'absolute',
    bottom: 50,
    alignSelf: 'center',
    zIndex: 100,
  },
  joystickOrizzontale: { bottom: 14 },
  sinistra: { alignSelf: 'auto', left: 16 },
  centro: { alignSelf: 'center' },
  destra: { alignSelf: 'auto', right: 16 },
  joystickBase: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderWidth: 2,
    borderColor: GOLD,
    justifyContent: 'center',
    alignItems: 'center',
  },
  joystickKnob: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: GOLD,
  },
});
