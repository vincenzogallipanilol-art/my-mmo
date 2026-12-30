import React, { useRef, useEffect } from 'react';
import { Platform, View, StyleSheet, PanResponder, Animated } from 'react-native';
import { P } from "@/src/theme";
import { useOrizzontale } from "@/src/schermo";
import { posizioneController } from "@/src/preferenze";
import type { Aspetto, Specie } from '../../lib/data/aspetto';
import { creaEroe } from '../../lib/game/eroe';
import { GameEngine, TILE_SIZE } from '../../lib/game/engine';
import { creaVista, type Vista } from '../../lib/game/vista';
import type { Rotta } from '../../lib/game/rotta';

const { GOLD } = P;

const CORSA_LEVA = 30;          // quanto si sposta al massimo il pomello dal centro
const ZONA_MORTA = 6;           // sotto questa distanza la leva è considerata ferma
const PASSO_MS = 1000 / 60;     // durata di un aggiornamento: stessa velocità su ogni schermo
const AVVISO_POSIZIONE = 500;   // ogni quanti millisecondi si comunica dove si trova l'eroe

type Punto = { x: number; y: number }; // in caselle del mondo
type Props = { onPasso: () => void; onPosizione: (p: Punto) => void; partenza: Punto; rotta: React.MutableRefObject<Rotta | null>; specie?: Specie; aspetto?: Aspetto };

// Mondo di gioco con la leva di movimento, messa dove ha scelto il giocatore nel menu;
// senza scelta sta al centro in verticale e a sinistra in orizzontale
export function CanvasWrapper({ onPasso, onPosizione, partenza, rotta, specie, aspetto }: Props) {
  const orizzontale = useOrizzontale();
  const scelta = posizioneController.usa();
  const posizione = scelta !== "auto" ? scelta : orizzontale ? "sinistra" : "centro";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const levaRef = useRef({ x: 0, y: 0 });
  const baseRef = useRef<View>(null);
  const centroRef = useRef({ x: 0, y: 0 });
  const toccataRef = useRef(false);
  const eroeRef = useRef<ReturnType<typeof creaEroe> | null>(null);

  // Tiene l'ultima versione delle funzioni, così il mondo non riparte da capo a ogni passo
  const onPassoRef = useRef(onPasso);
  onPassoRef.current = onPasso;
  const onPosizioneRef = useRef(onPosizione);
  onPosizioneRef.current = onPosizione;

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

  // Prepara la figura animata del personaggio creato dal giocatore
  useEffect(() => {
    eroeRef.current = Platform.OS === 'web' && specie ? creaEroe(specie, aspetto ?? {}) : null;
  }, [specie, JSON.stringify(aspetto)]);

  // Avvia il mondo una volta sola: tastiera, movimento e disegno
  useEffect(() => {
    const canvas = canvasRef.current;
    if (Platform.OS !== 'web' || !canvas) return;
    const engine = new GameEngine(partenza), eroe = engine.player;
    let vista: Vista | null = creaVista(canvas);
    let fotogramma = 0, precedente = 0, arretrato = 0, percorso = 0, avvisato = 0;
    let prima = { x: eroe.x, y: eroe.y };

    // Segna il tasto come premuto
    const handleKeyDown = (e: KeyboardEvent) => { keysRef.current[e.key.toLowerCase()] = true; };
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
      engine.update(keysRef.current, levaRef.current);
      percorso += Math.hypot(eroe.x - prima.x, eroe.y - prima.y);
      if (percorso > TILE_SIZE * 2) {
        percorso = 0;
        onPassoRef.current();
      }
    };

    // Comunica ogni tanto dove si trova l'eroe
    const avvisa = (ora: number) => {
      if (ora - avvisato < AVVISO_POSIZIONE) return;
      avvisato = ora;
      onPosizioneRef.current({ x: eroe.x / TILE_SIZE, y: eroe.y / TILE_SIZE });
    };

    // Ciclo di gioco: recupera il tempo passato e ridisegna, con l'eroe a metà strada tra due aggiornamenti
    const render = (ora: number) => {
      arretrato = Math.min(arretrato + (precedente ? ora - precedente : 0), 100);
      precedente = ora;
      while (arretrato >= PASSO_MS) { aggiorna(); arretrato -= PASSO_MS; }
      avvisa(ora);
      rotta.current = { x: eroe.x / TILE_SIZE, y: eroe.y / TILE_SIZE, dirX: eroe.dirX, dirY: eroe.dirY, nemici: engine.enemies };
      const k = arretrato / PASSO_MS, stato = { vx: eroe.vx, vy: eroe.vy, dirX: eroe.dirX, dirY: eroe.dirY, tempoMs: ora };
      const qui = { x: prima.x + (eroe.x - prima.x) * k, y: prima.y + (eroe.y - prima.y) * k + eroe.height / 2 };
      vista?.disegna(ora, qui, engine.enemies, (ctx, x, piedi) => eroeRef.current?.disegna(ctx, x, piedi, stato));
      fotogramma = requestAnimationFrame(render);
    };
    fotogramma = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(fotogramma);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', lasciaTasti);
      canvas.removeEventListener('webglcontextlost', graficaPersa);
      canvas.removeEventListener('webglcontextrestored', graficaTornata);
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
