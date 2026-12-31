import React from "react";
import type { FormaMerce, Merce } from "@/lib/data/merci";
import { mescolaHex } from "@/lib/game/pixel";
import { IconaPixel } from "@/components/UI/IconaPixel";

// Disegni a quadretti delle merci: o contorno, l luce, m colore, d ombra
const FORME: Record<FormaMerce, string[]> = {
  tegola:      ["............", "oooooooooooo", "olmdolmdolmo", "olmdolmdolmo", "ooooooooooo.", ".oolmdolmdoo", ".oolmdolmdoo", "oooooooooooo", "olmdolmdolmo", "olmdolmdolmo", "oooooooooooo", "............"],
  lingotto:    ["............", "............", "....oooooo..", "...olllllmo.", "..olllllmddo", ".ooooooooddo", "ollllllmoddo", "olmmmmmmodo.", "ommmmmmdoo..", "oooooooooo..", "............", "............"],
  cristallo:   [".....oo.....", "....ollo....", "...ollmdo...", "...olmmdo...", ".ooolmmdooo.", "olmoolmdolmo", "olmdolmdolmo", "olmdolmdolmo", "olmdolmdolmo", ".omdommdomo.", "..oooooooo..", "............"],
  piuma:       ["........ooo.", "......oollmo", ".....olllmmo", "....olllomdo", "...olllomddo", "..olllomdoo.", "..ollomddo..", "..olomddo...", "..oomooo....", "..oo........", ".oo.........", "oo.........."],
  vaso:        ["............", "...oooooo...", "...oddddo...", "....oooo....", "..oollmmoo..", ".olllmmmmdo.", ".ollmmmmddo.", ".ollmmmmddo.", ".olmmmmdddo.", "..ommmmddo..", "...oooooo...", "............"],
  perla:       ["............", "....oooo....", "..oollmmoo..", ".olllmmmmdo.", ".ollmmmmmdo.", "ollmmmmmmddo", "olmmmmmmdddo", ".ommmmmdddo.", ".odmmmddddo.", "..ooddddoo..", "....oooo....", "............"],
  fiore:       ["....oooo....", "...ollmmo...", ".ooolmmoooo.", "ollmoddolmmo", "olmmdlldmmdo", "ommmdlldmddo", ".ooooddoooo.", "...olmmdo...", "...ommddo...", "....oooo....", ".....oo.....", ".....oo....."],
  ingranaggio: [".....oo.....", ".oo.olmo.oo.", "olmoolmoolmo", ".ommmmmmmdo.", "..ommoommo..", "oolmo..omdoo", "oolmo..omdoo", "..ommoommd..", ".olmmmmmddo.", "olmoommoodmo", ".oo.omdo.oo.", ".....oo....."],
  sacco:       ["............", "...oo..oo...", "...oloomo...", "....oooo....", "...ollmmo...", "..ollmmmdo..", ".ollmmmmmdo.", ".olmmmmmddo.", "olmmmmmmdddo", "olmmmmmddddo", ".oooooooooo.", "............"],
  campana:     [".....oo.....", "....oooo....", "...ollmmo...", "..ollmmmdo..", "..ollmmmdo..", "..ollmmmdo..", "..olmmmddo..", ".ollmmmmddo.", "ollmmmmmdddo", "oooooooooooo", "....oddo....", ".....oo....."],
  pelle:       ["oo........oo", "olo.oooo.omo", ".olollmmomo.", "..ollmmmmo..", "..olmmmmdo..", "..olmmmmdo..", "..olmmmmdo..", "..olmmmddo..", ".oommmmddoo.", "olmmoddommdo", "ooo..oo..ooo", ".....oo....."],
};

// Icona di una merce della Borsa, con le sfumature ricavate dal suo colore
export function IconaMerce({ merce, lato }: { merce: Merce; lato: number }) {
  const c = merce.colore;
  return <IconaPixel disegno={FORME[merce.forma]} colori={{ o: mescolaHex(c, "#0A0810", 0.78), l: mescolaHex(c, "#FFFFFF", 0.45), m: c, d: mescolaHex(c, "#0A0810", 0.35) }} lato={lato} />;
}
