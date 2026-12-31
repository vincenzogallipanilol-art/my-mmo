import React from "react";
import { IconaPixel } from "@/components/UI/IconaPixel";

export type Valuta = "argento" | "oro" | "diamanti";

// Disegni a quadretti: contorno, luce, colore e ombra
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

// Icona di una valuta: moneta d'argento, moneta d'oro o diamante
export function IconaValuta({ valuta, lato }: { valuta: Valuta; lato: number }) {
  return <IconaPixel disegno={valuta === "diamanti" ? GEMMA : MONETA} colori={COLORI[valuta]} lato={lato} />;
}
