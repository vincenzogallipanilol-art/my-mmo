import React from "react";
import { View } from "react-native";
import { IconaPixel } from "@/components/UI/IconaPixel";

export type VoceMenu = "Store" | "Quest" | "Home" | "Mappa" | "Eroe";

const COLORI = { o: "#16100A", w: "#F3E3BC", d: "#D3B988", b: "#8A5A30", h: "#B5793F", g: "#F6BE2C", l: "#FFF3A8", r: "#C8402F", s: "#C3CBD8", i: "#F4F7FB", t: "#7F8AA0", c: "#5E9A4A", a: "#4F93C9" };

// Disegni: borsa di monete, pergamena, casa, mappa ed elmo
const DISEGNI: Record<VoceMenu, string[]> = {
  Store: [
    "................", ".....oooooo.....", "....ohhhhhbo....", ".....ohhhbo.....", ".....oggggo.....", "....ohhhhbbo....", "...ohhhhhhbbo...", "..ohhhhhhhhbbo..",
    "..ohhhhgghhbbo..", ".ohhhhgllghhbbo.", ".ohhhhglgghhbbo.", ".ohhhhgggghhbbo.", ".ohhhhhgghhbbbo.", "..ohhhhhhhbbbo..", "...obbbbbbbbo...", "....oooooooo....",
  ],
  Quest: [
    "..oooooooooooo..", ".owwwwwwwwwwwwo.", ".oddddddddddddo.", "..oooooooooooo..", "...owwwwwwwwo...", "...owbbbbbbwo...", "...owwwwwwwwo...", "...owbbbbwwwo...",
    "...owwwwwwwwo...", "...owbbbwrrwo...", "...owwwwwrrwo...", "...owwwwwwwwo...", "..oooooooooooo..", ".owwwwwwwwwwwwo.", ".oddddddddddddo.", "..oooooooooooo..",
  ],
  Home: [
    "................", ".......oo.......", "......orro..oo..", ".....orrrrooto..", "....orrrrrroto..", "...orrrrrrrrto..", "..orrrrrrrrrro..", ".orrrrrrrrrrrro.",
    "oooooooooooooooo", "..owwwwwwwwwwo..", "..owggwwwbbbdo..", "..owggwwwbbbdo..", "..owwwwwwbbgdo..", "..owwwwwwbbbdo..", "..owwwwwwbbbdo..", "..oooooooooooo..",
  ],
  Mappa: [
    "................", ".oooooooooooooo.", ".owwwwddddwwwwo.", ".owccwddddwaawo.", ".occccdddaaaaao.", ".owccwddddaawwo.", ".owwwwddrdrwwwo.", ".owrwwdddrdwwwo.",
    ".owwrwddrdrwwwo.", ".owwwrddddwwcwo.", ".owwwwrdddwccco.", ".oaawwdrddwwcwo.", ".oaaawddddwwwwo.", ".owwwwddddwwwwo.", ".oooooooooooooo.", "................",
  ],
  Eroe: [
    "......orro......", ".....orrrro.....", "....oorrrroo....", "...ossorrosso...", "..osiisrrsssto..", "..osissrrsssto..", "..osssssssssto..", "..oggggggggggo..",
    "..osoooggoooto..", "..ossssggsssto..", "..ossosggsosto..", "..ossosggsosto..", "...osssggssto...", "....osssssto....", ".....oooooo.....", "................",
  ],
};

// Icona di una voce della barra di navigazione: a colori pieni se è la schermata aperta, più spenta altrimenti
export function IconaMenu({ voce, lato, attiva }: { voce: VoceMenu; lato: number; attiva: boolean }) {
  return <View style={{ opacity: attiva ? 1 : 0.6 }}><IconaPixel disegno={DISEGNI[voce]} colori={COLORI} lato={lato} /></View>;
}
