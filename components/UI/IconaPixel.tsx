import React from "react";
import Svg, { Path } from "react-native-svg";

// Unisce i quadretti dello stesso colore in un solo tracciato
function tracciato(disegno: string[], colore: string): string {
  return disegno.flatMap((riga, y) => [...riga].map((c, x) => (c === colore ? `M${x} ${y}h1v1h-1z` : ""))).join("");
}

// Icona a quadretti, come il mondo di gioco: nel disegno ogni lettera è un colore della tavolozza, il punto è vuoto
export function IconaPixel({ disegno, colori, lato }: { disegno: string[]; colori: Record<string, string>; lato: number }) {
  return (
    <Svg width={lato} height={lato} viewBox={`0 0 ${disegno[0].length} ${disegno.length}`}>
      {Object.entries(colori).map(([k, colore]) => <Path key={k} d={tracciato(disegno, k)} fill={colore} {...({ shapeRendering: "crispEdges" } as object)} />)}
    </Svg>
  );
}
