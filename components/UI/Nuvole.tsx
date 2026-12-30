import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  cancelAnimation, Easing, Extrapolation, interpolate, runOnJS, SharedValue,
  useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated";
import { Asset } from "expo-asset";

// ─────────────────────────────────────────────────────────────
// NUVOLE — passaggio tra due schermate attraverso le nuvole
// "su": si sale e le nuvole scorrono verso il basso
// "giu": si cade e le nuvole vengono incontro
// ─────────────────────────────────────────────────────────────

export type Verso = "su" | "giu";
type Viaggia = (verso: Verso, vai: () => void, immagine?: number) => void;

const DURATA_CHIUSURA = 950;
const DURATA_APERTURA = 1150;
const SOSTA_MINIMA = 220;    // tempo per montare la nuova schermata dietro le nuvole
const ATTESA_MASSIMA = 5000; // con rete lenta le nuvole si aprono comunque
const CIELO = "#E9EFF5";

const IMMAGINI = [
  require("../../attached_assets/nuvole/nuvola-1.webp"),
  require("../../attached_assets/nuvole/nuvola-2.webp"),
  require("../../attached_assets/nuvole/nuvola-3.webp"),
];

// Posizione (frazione dello schermo dal centro), grandezza, ritardo e disegno di ogni nuvola
type DatiNuvola = { x: number; y: number; g: number; r: number; img: number; specchio: boolean };
const NUVOLE: DatiNuvola[] = [
  { x: -0.08, y: -0.06, g: 1.15, r: 0.30, img: 0, specchio: false },
  { x: 0.30, y: 0.16, g: 1.05, r: 0.24, img: 1, specchio: true },
  { x: -0.34, y: 0.22, g: 1.10, r: 0.20, img: 2, specchio: false },
  { x: 0.34, y: -0.24, g: 1.10, r: 0.16, img: 2, specchio: true },
  { x: -0.36, y: -0.28, g: 1.05, r: 0.22, img: 1, specchio: false },
  { x: 0.04, y: 0.36, g: 1.15, r: 0.12, img: 0, specchio: true },
  { x: 0.06, y: -0.42, g: 1.10, r: 0.10, img: 0, specchio: false },
  { x: -0.50, y: -0.02, g: 1.00, r: 0.06, img: 1, specchio: true },
  { x: 0.52, y: 0.00, g: 1.00, r: 0.08, img: 0, specchio: false },
  { x: -0.44, y: 0.48, g: 1.10, r: 0.02, img: 2, specchio: true },
  { x: 0.46, y: 0.46, g: 1.10, r: 0.00, img: 1, specchio: false },
  { x: -0.46, y: -0.50, g: 1.05, r: 0.00, img: 0, specchio: true },
  { x: 0.48, y: -0.50, g: 1.05, r: 0.04, img: 2, specchio: false },
];

const Contesto = createContext<Viaggia>((_verso, vai) => vai());

// Dà la funzione che cambia schermata attraversando le nuvole
export function useNuvole(): Viaggia {
  return useContext(Contesto);
}

// Scarica in anticipo un'immagine, così è pronta quando le nuvole si aprono
export async function precarica(immagine: number): Promise<void> {
  try { await Image.prefetch(Asset.fromModule(immagine).uri); } catch { /* si caricherà quando la schermata si apre */ }
}

// Promessa che si risolve dopo un certo tempo
function attendi(ms: number): Promise<void> {
  return new Promise((ok) => setTimeout(ok, ms));
}

// Contiene il gioco e le nuvole che lo coprono durante il passaggio
export function Nuvole({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const ridotto = useReducedMotion();
  const [verso, setVerso] = useState<Verso | null>(null);
  const inViaggio = useRef(false);
  const montato = useRef(true);
  const arrivo = useRef<{ vai: () => void; pronta: Promise<void> } | null>(null);
  const p = useSharedValue(0);      // 0 cielo libero, 1 tutto coperto, 2 di nuovo libero
  const deriva = useSharedValue(0); // movimento lento mentre si aspetta la nuova schermata
  const cade = useSharedValue(false);

  // Prepara le nuvole all'avvio
  useEffect(() => {
    montato.current = true;
    IMMAGINI.forEach(precarica);
    return () => { montato.current = false; };
  }, []);

  // Fine del viaggio: toglie le nuvole e ridà i comandi al giocatore
  const finito = useCallback(() => {
    inViaggio.current = false;
    cancelAnimation(deriva);
    p.value = 0;
    setVerso(null);
  }, [p, deriva]);

  // Schermo coperto: cambia schermata, aspetta che sia pronta e apre le nuvole
  const coperto = useCallback(async () => {
    const a = arrivo.current;
    if (!a) return;
    a.vai();
    await Promise.all([attendi(SOSTA_MINIMA), Promise.race([a.pronta, attendi(ATTESA_MASSIMA)])]);
    if (!montato.current) return;
    p.value = withTiming(2, { duration: DURATA_APERTURA, easing: Easing.inOut(Easing.quad) }, (ok) => { if (ok) runOnJS(finito)(); });
  }, [p, finito]);

  // Avvia il passaggio; con le animazioni ridotte cambia subito schermata
  const viaggia = useCallback<Viaggia>((nuovo, vai, immagine) => {
    if (inViaggio.current) return;
    if (ridotto) { vai(); return; }
    inViaggio.current = true;
    arrivo.current = { vai, pronta: immagine ? precarica(immagine) : Promise.resolve() };
    cade.value = nuovo === "giu";
    setVerso(nuovo);
    deriva.value = 0;
    deriva.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
    p.value = 0;
    p.value = withTiming(1, { duration: DURATA_CHIUSURA, easing: Easing.inOut(Easing.quad) }, (ok) => { if (ok) runOnJS(coperto)(); });
  }, [ridotto, p, deriva, cade, coperto]);

  // La schermata si allontana salendo e si avvicina cadendo
  const stileScena = useAnimatedStyle(() => {
    if (p.value === 0) return { transform: [{ translateY: 0 }, { scale: 1 }] };
    if (cade.value) {
      const scala = p.value <= 1 ? interpolate(p.value, [0, 1], [1, 1.7]) : 1;
      return { transform: [{ translateY: 0 }, { scale: scala }] };
    }
    return {
      transform: [
        { translateY: p.value <= 1 ? interpolate(p.value, [0, 1], [0, height * 0.35]) : 0 },
        { scale: p.value <= 1 ? 1 : interpolate(p.value, [1, 2], [1.35, 1]) },
      ],
    };
  });

  // Velo che garantisce la copertura completa nel momento del cambio
  const stileVelo = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0.5, 0.95, 1.08, 1.5], [0, 1, 1, 0], Extrapolation.CLAMP),
  }));

  const lato = useMemo(() => Math.max(width, height) * 0.62 + Math.min(width, height) * 0.38, [width, height]);

  return (
    <Contesto.Provider value={viaggia}>
      <View style={[s.radice, verso && { backgroundColor: CIELO }]}>
        <Animated.View style={[s.scena, stileScena]}>{children}</Animated.View>
        {verso && (
          <View style={s.cielo} testID="nuvole">
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: CIELO }, stileVelo]} />
            {NUVOLE.map((n, i) => (
              <Nuvola key={i} dati={n} p={p} deriva={deriva} cade={verso === "giu"} w={width} h={height} lato={lato * n.g} />
            ))}
          </View>
        )}
      </View>
    </Contesto.Provider>
  );
}

type PropNuvola = { dati: DatiNuvola; p: SharedValue<number>; deriva: SharedValue<number>; cade: boolean; w: number; h: number; lato: number };

// Una nuvola: entra, copre il suo pezzo di schermo e poi si dirada
function Nuvola({ dati, p, deriva, cade, w, h, lato }: PropNuvola) {
  const stile = useAnimatedStyle(() => {
    const entra = interpolate(p.value, [dati.r, 1], [0, 1], Extrapolation.CLAMP);
    const esce = interpolate(p.value, [1, 2 - dati.r], [0, 1], Extrapolation.CLAMP);
    const x = dati.x * w;
    const y = dati.y * h;
    const onda = (deriva.value - 0.5) * 14 * (dati.specchio ? -1 : 1);
    const giro = dati.specchio ? -1 : 1;
    let dx: number, dy: number, scala: number;
    if (cade) {
      // Da lontano, vicino al centro, verso chi guarda e oltre i bordi
      const apre = 0.25 + 0.75 * entra + 1.9 * esce;
      dx = x * apre + Math.sign(dati.x) * w * 0.35 * esce;
      dy = y * apre + Math.sign(dati.y) * h * 0.35 * esce;
      scala = 0.3 + 0.7 * entra + 1.5 * esce;
    } else {
      // Dall'alto verso il basso, sempre più piccole sotto chi sale
      dx = x * (1 + 0.25 * (1 - entra) - 0.2 * esce);
      dy = y - (1 - entra) * h * 1.25 + esce * h * 1.05;
      scala = 1 + 0.6 * (1 - entra) - 0.4 * esce;
    }
    return {
      opacity: Math.min(1, entra * 3) * interpolate(esce, [0.25, 1], [1, 0], Extrapolation.CLAMP),
      transform: [{ translateX: dx + onda }, { translateY: dy }, { scaleX: scala * giro }, { scaleY: scala }],
    };
  });
  return (
    <Animated.View style={[s.nuvola, { width: lato, height: lato, left: (w - lato) / 2, top: (h - lato) / 2 }, stile]}>
      <Image source={IMMAGINI[dati.img]} style={s.immagine} resizeMode="stretch" fadeDuration={0} />
    </Animated.View>
  );
}

const s = StyleSheet.create({
  radice:   { flex: 1, overflow: "hidden" },
  scena:    { flex: 1 },
  cielo:    { ...StyleSheet.absoluteFillObject, overflow: "hidden", zIndex: 100, elevation: 100 },
  nuvola:   { position: "absolute" },
  immagine: { width: "100%", height: "100%" },
});
