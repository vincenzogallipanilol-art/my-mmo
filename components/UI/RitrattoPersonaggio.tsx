import React, { useEffect, useMemo, useState } from "react";
import { AccessibilityInfo, Image, Platform, View } from "react-native";
import { altezzaTesta, ritrattoPng, PROPORZIONE } from "@/lib/game/ritratto";
import type { Aspetto, Specie } from "@/lib/data/aspetto";

type Props = { specie: Specie; aspetto: Aspetto; altezza: number; nome: string; animato?: boolean; volto?: boolean };

// Sul web i pixel li ingrandisce il browser senza sfocare; sul telefono si usa un'immagine già ingrandita
const SCALA = Platform.OS === "web" ? 1 : 6;
const VENTI = [0, 1, -1];        // disegni usati per il movimento
const SEQUENZA = [0, 1, 0, 2];   // ordine in cui si alternano
const DURATA = 280;              // millisecondi per ogni disegno
const ZOOM = 2.2;                // ingrandimento sul volto

// Fa scorrere i fotogrammi; resta fermo se il dispositivo chiede meno animazioni
function useFotogramma(attivo: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!attivo) return;
    let timer: ReturnType<typeof setInterval> | undefined, chiuso = false;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((ridotto) => {
      if (!ridotto && !chiuso) timer = setInterval(() => setN((x) => (x + 1) % SEQUENZA.length), DURATA);
    });
    return () => { chiuso = true; clearInterval(timer); };
  }, [attivo]);
  return attivo ? SEQUENZA[n] : 0;
}

// Mostra il ritratto in pixel art; può muovere capelli e code e ingrandire il volto
export function RitrattoPersonaggio({ specie, aspetto, altezza, nome, animato = false, volto = false }: Props) {
  const visibile = useFotogramma(animato);
  const immagini = useMemo(() => (animato ? VENTI : [0]).map((v) => ritrattoPng(specie, aspetto, SCALA, v)), [specie, aspetto, animato]);
  const alta = volto ? altezza * ZOOM : altezza, larga = alta * PROPORZIONE;
  const su = volto ? Math.min(0, altezza * 0.54 - altezzaTesta(specie, aspetto) * alta) : 0;
  return (
    <View style={{ height: altezza, width: larga, overflow: "hidden" }} accessible accessibilityRole="image" accessibilityLabel={`Ritratto: ${nome}`}>
      {immagini.map((uri, i) => (
        <Image
          key={i}
          source={{ uri }}
          resizeMode="contain"
          fadeDuration={0}
          style={[{ position: "absolute", top: su, height: alta, width: larga, opacity: i === visibile ? 1 : 0 }, Platform.OS === "web" ? ({ imageRendering: "pixelated" } as object) : null]}
        />
      ))}
    </View>
  );
}
