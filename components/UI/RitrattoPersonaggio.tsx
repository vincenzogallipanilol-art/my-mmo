import React, { useMemo } from "react";
import { Image, Platform } from "react-native";
import { ritrattoPng, PROPORZIONE } from "@/lib/game/ritratto";
import type { Aspetto, Specie } from "@/lib/data/aspetto";

// Sul web i pixel li ingrandisce il browser senza sfocare; sul telefono si usa un'immagine già ingrandita
const SCALA = Platform.OS === "web" ? 1 : 6;

// Mostra il ritratto in pixel art del personaggio all'altezza richiesta
export function RitrattoPersonaggio({ specie, aspetto, altezza, nome }: { specie: Specie; aspetto: Aspetto; altezza: number; nome: string }) {
  const uri = useMemo(() => ritrattoPng(specie, aspetto, SCALA), [specie, aspetto]);
  return (
    <Image
      source={{ uri }}
      accessibilityLabel={`Ritratto: ${nome}`}
      resizeMode="contain"
      fadeDuration={0}
      style={[{ height: altezza, width: altezza * PROPORZIONE }, Platform.OS === "web" ? ({ imageRendering: "pixelated" } as object) : null]}
    />
  );
}
