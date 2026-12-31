import React from "react";
import Svg, { Path } from "react-native-svg";

export type Valuta = "argento" | "oro" | "diamanti";

// Disegni a quadretti, come il mondo di gioco: ogni lettera è un colore della tavolozza, il punto è vuoto
const MONETA = [
  "...oooooo...",
  "..ollllllo..",
  ".ollmmmmmdo.",
  "ollmmddmmmdo",
  "olmmdmmlmmdo",
  "olmmdmmlmmdo",
  "olmmdmmlmmdo",
  "olmmdmmlmmdo",
  "olmmmllmmddo",
  ".odmmmmmddo.",
  "..oddddddo..",
  "...oooooo...",
];
const GEMMA = [
  "............",
  "..oooooooo..",
  ".olllmmmddo.",
  "ollllmmmmddo",
  "oooooooooooo",
  "olllmmmmdddo",
  ".ollmmmmddo.",
  "..olmmmmdo..",
  "...olmmdo...",
  "....olmo....",
  ".....oo.....",
  "............",
];
const COLORI: Record<Valuta, Record<string, string>> = {
  argento:  { o: "#3A4250", l: "#FFFFFF", m: "#C3CBD8", d: "#8590A3" },
  oro:      { o: "#5A3506", l: "#FFF3A8", m: "#F6BE2C", d: "#C67F12" },
  diamanti: { o: "#0C4260", l: "#E6FCFF", m: "#62DCFA", d: "#2596D1" },
};

// Unisce i quadretti dello stesso colore in un solo tracciato
function tracciato(disegno: string[], colore: string): string {
  return disegno.flatMap((riga, y) => [...riga].map((c, x) => (c === colore ? `M${x} ${y}h1v1h-1z` : ""))).join("");
}

// Icona di una valuta: moneta d'argento, moneta d'oro o diamante
export function IconaValuta({ valuta, lato }: { valuta: Valuta; lato: number }) {
  const disegno = valuta === "diamanti" ? GEMMA : MONETA;
  return (
    <Svg width={lato} height={lato} viewBox="0 0 12 12">
      {Object.entries(COLORI[valuta]).map(([k, colore]) => <Path key={k} d={tracciato(disegno, k)} fill={colore} {...({ shapeRendering: "crispEdges" } as object)} />)}
    </Svg>
  );
}
