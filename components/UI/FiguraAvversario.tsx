import React, { useEffect, useState } from "react";
import { Image, Platform, View } from "react-native";
import type { CreaturaBattaglia } from "@/lib/data/Creature";
import { avversario, type InCampo } from "@/lib/game/primoPiano";

const NITIDA = Platform.OS === "web" ? ({ imageRendering: "pixelated" } as object) : null;
const pronte = new Map<string, InCampo>(); // ogni avversario si disegna una volta sola

// Disegno intero di un mostro o della copia di un giocatore, dentro un riquadro "largo" per "alto" con i piedi in basso
export function FiguraAvversario({ creatura, alto, largo = alto }: { creatura: Pick<CreaturaBattaglia, "nome" | "copia">; alto: number; largo?: number }) {
  const chiave = creatura.copia ? JSON.stringify(creatura.copia) : creatura.nome, [, setDisegnata] = useState("");

  // Disegna poco dopo l'apertura, una figura alla volta, per non bloccare la schermata
  useEffect(() => {
    if (pronte.has(chiave)) return;
    const timer = setTimeout(() => {
      try { pronte.set(chiave, avversario(creatura)); setDisegnata(chiave); } catch (e) { console.error("Figura non disegnata:", e); }
    }, 0);
    return () => clearTimeout(timer);
  }, [chiave]);

  const f = pronte.get(chiave);
  if (!f) return <View style={{ width: largo, height: alto }} />;
  const scala = Math.min(alto / (f.terra - f.cima + 6), largo / f.w);
  return (
    <View style={{ width: largo, height: alto, overflow: "hidden" }} accessible accessibilityRole="image" accessibilityLabel={creatura.nome}>
      <Image source={{ uri: f.png }} fadeDuration={0} resizeMode="stretch" style={[{ position: "absolute", width: f.w * scala, height: f.h * scala, left: (largo - f.w * scala) / 2, top: alto - (f.terra + 4) * scala }, NITIDA]} />
    </View>
  );
}
