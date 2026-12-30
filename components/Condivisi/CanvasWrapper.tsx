import React, { useRef, useEffect } from 'react';
import { Platform, View, StyleSheet, PanResponder, Animated } from 'react-native';
import { P } from "@/src/theme";
import { useOrizzontale } from "@/src/schermo";
import { GameEngine, TILE_SIZE, MAP_COLS, MAP_ROWS, WORLD_WIDTH, WORLD_HEIGHT } from '../../lib/game/engine';

const { GOLD, BG } = P;

const CORSA_LEVA = 30;          // quanto si sposta al massimo il pomello dal centro
const ZONA_MORTA = 6;           // sotto questa distanza la leva è considerata ferma
const PASSO_MS = 1000 / 60;     // durata di un aggiornamento: stessa velocità su ogni schermo
const CASELLE_VISIBILI = 11;    // caselle mostrate sul lato corto dello schermo
const ALTEZZA_EROE = 62;        // altezza dell'eroe nel mondo di gioco

type Props = { onPasso: () => void; ritratto?: string | null };

// Tiene la visuale dentro i bordi del mondo; se il mondo è più piccolo dello schermo lo centra
function limitaVisuale(centro: number, visibile: number, mondo: number): number {
  if (visibile >= mondo) return (mondo - visibile) / 2;
  return Math.max(0, Math.min(mondo - visibile, centro - visibile / 2));
}

// Mondo di gioco con la leva di movimento: al centro in verticale, sotto il pollice sinistro in orizzontale
export function CanvasWrapper({ onPasso, ritratto }: Props) {
  const orizzontale = useOrizzontale();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const levaRef = useRef({ x: 0, y: 0 });
  const baseRef = useRef<View>(null);
  const centroRef = useRef({ x: 0, y: 0 });
  const toccataRef = useRef(false);
  const eroeRef = useRef<HTMLImageElement | null>(null);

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

  // Prepara l'immagine del personaggio creato dal giocatore
  useEffect(() => {
    eroeRef.current = null;
    if (Platform.OS !== 'web' || !ritratto) return;
    const immagine = new window.Image();
    immagine.onload = () => { eroeRef.current = immagine; };
    immagine.src = ritratto;
    return () => { immagine.onload = null; };
  }, [ritratto]);

  // Avvia il mondo una volta sola: tastiera, movimento e disegno
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const engine = new GameEngine();
    let fotogramma = 0, precedente = 0, arretrato = 0, percorso = 0, camminata = 0, versoSinistra = false;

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
      const dx = engine.player.x - x, strada = Math.hypot(dx, engine.player.y - y);
      camminata = strada > 0 ? camminata + strada : 0;
      if (Math.abs(dx) > 0.1) versoSinistra = dx < 0;
      percorso += strada;
      if (percorso > TILE_SIZE * 2) {
        percorso = 0;
        onPassoRef.current();
      }
    };

    // Disegna l'eroe con i piedi sulla sua posizione, girato verso la direzione di marcia
    const disegnaEroe = (ctx: CanvasRenderingContext2D) => {
      const { x, y, height } = engine.player, piedi = y + height / 2;
      ctx.fillStyle = 'rgba(230,161,92,0.35)';
      ctx.beginPath();
      ctx.ellipse(x, piedi - 2, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      const immagine = eroeRef.current;
      if (!immagine) {
        ctx.fillStyle = '#fff';
        ctx.fillText('👤', x, y + 8);
        return;
      }
      const larghezza = (ALTEZZA_EROE * immagine.width) / immagine.height;
      ctx.save();
      ctx.translate(x, piedi - Math.abs(Math.sin(camminata / 9)) * 3);
      if (versoSinistra) ctx.scale(-1, 1);
      ctx.drawImage(immagine, -larghezza / 2, -ALTEZZA_EROE, larghezza, ALTEZZA_EROE);
      ctx.restore();
    };

    // Disegna la parte di mondo attorno all'eroe
    const disegna = (canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext('2d');
      const densita = window.devicePixelRatio || 1;
      const w = Math.round(canvas.clientWidth * densita), h = Math.round(canvas.clientHeight * densita);
      if (!ctx || !w || !h) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }

      const zoom = Math.min(w, h) / (CASELLE_VISIBILI * TILE_SIZE);
      const vistaW = w / zoom, vistaH = h / zoom;
      const camX = limitaVisuale(engine.player.x, vistaW, WORLD_WIDTH);
      const camY = limitaVisuale(engine.player.y, vistaH, WORLD_HEIGHT);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, w, h);
      ctx.setTransform(zoom, 0, 0, zoom, Math.round(-camX * zoom), Math.round(-camY * zoom));
      ctx.imageSmoothingEnabled = false;

      ctx.fillStyle = '#2d5a27';
      const r1 = Math.min(MAP_ROWS, Math.ceil((camY + vistaH) / TILE_SIZE)), c1 = Math.min(MAP_COLS, Math.ceil((camX + vistaW) / TILE_SIZE));
      for (let r = Math.max(0, Math.floor(camY / TILE_SIZE)); r < r1; r++) {
        for (let c = Math.max(0, Math.floor(camX / TILE_SIZE)); c < c1; c++) {
          if (engine.map[r][c] === 1) ctx.fillRect(c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
      }

      ctx.font = '24px Arial';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      engine.enemies.forEach(e => ctx.fillText('👾', e.x, e.y + 8));
      disegnaEroe(ctx);
    };

    // Ciclo di gioco: recupera il tempo passato e ridisegna
    const render = (ora: number) => {
      arretrato = Math.min(arretrato + (precedente ? ora - precedente : 0), 100);
      precedente = ora;
      while (arretrato >= PASSO_MS) { aggiorna(); arretrato -= PASSO_MS; }
      if (canvasRef.current) disegna(canvasRef.current);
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
        style={[styles.joystickContainer, orizzontale && styles.joystickOrizzontale, Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none' } as object) : null]}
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
  joystickOrizzontale: { alignSelf: 'auto', left: 16, bottom: 14 },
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
