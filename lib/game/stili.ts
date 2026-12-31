// ─────────────────────────────────────────────────────────────
// STILI — l'identità di ogni città-regno: materiali, colori, tetti, lampioni, piazze e simbolo del segno.
// Un numero per stile: è lo stesso usato dai disegni degli edifici, dal suolo e dai suoni
// ─────────────────────────────────────────────────────────────

import { COLORE_REGIONE, regioneAlPunto } from "../data/alyseum";
import { TAVOLOZZA, toni, type Rampa } from "./natura";
import { BIOMI, UNITA, sfuma, type Insediamento } from "./rilievo";

export type Parete = "graticcio" | "pietra" | "assi" | "argilla" | "ferro" | "liscia" | "dipinta" | "lamiera" | "canne" | "intonaco";
// Come finiscono in alto case, castelli e templi
export type Tetto = "falda" | "terrazza" | "merli" | "guglia" | "tenda" | "roccia" | "nido" | "capanna" | "pagoda" | "lama" | "lamiera" | "gradoni" | "zolla" | "chiglia" | "lastra";
export type Lampione = "lanterna" | "braciere" | "cristallo" | "torcia" | "ottone" | "runa" | "gabbia" | "carta" | "canna" | "serpe" | "tubo" | "campana" | "fiore" | "stella" | "anima";
export type Stile = {
  nome: string; parete: Parete; tetto: Tetto; manto: "tegole" | "paglia" | "piastre" | "scaglie"; muro: Rampa; travi: Rampa; tinte: [Rampa, Rampa]; pietra: Rampa;
  vetro: Rampa; lampione: Lampione; stoffa: Rampa; recinto: "merli" | "palizzata"; metallo: Rampa; segno?: string;
  neve?: boolean; camino?: boolean; palo?: number; stretta?: number; alza?: number;  // palo: altezza dei pali; stretta e alza: proporzioni delle case
  piazza?: [string, string]; via?: string; merce: [string, string];                 // lastre e cornice della piazza, colore delle vie, merce dei banchi
};

const { legno, roccia, rocciaBruna, secca } = TAVOLOZZA;
export const VETRO = toni("5a3a24 a8642c e0983c f6cc6a fdeca6 fffbe0"), FERRO = toni("14141c 2a2c36 444854 646a76 8c929c bcc2c8"), ORO = toni("4a2a1a 80502a b8842f dcae48 f0d070 fff0b0");
const ARGENTO = toni("2c3444 505c70 7c8a9c a8b4c0 d0dae0 f6fafa"), RAME = toni("2e1614 5a2a1e 8c482a b8693c dc9660 f6c898"), OSSO = toni("3c342e 6c6252 9c907a c4b89c e0d8c0 f8f4e4");
const VERDE_LUCE = toni("0c2a1e 14503a 1f8a5c 48c880 94f0b0 e4ffe8"), AZZURRO_LUCE = toni("10283c 1c5474 2c90ac 5cc8d8 a4ecee f0ffff"), VIOLA_LUCE = toni("20103c 482078 7c3cbc b06ce8 d8a8fc f8ecff");
const FRUTTA = "5a1a1a 8a2a24 c0402c e0683c f49a5c ffd0a0", GRANO = "4a3a12 7a6220 b0902c d8b844 f0d870 fff4b8", ERBE = "1a3a1e 2c5a28 4a8234 70a844 9ccc64 d0f0a0", METALLO = "14141c 2a2c36 444854 646a76 8c929c bcc2c8", PESCE = "1c3440 34586a 5c8898 8cb4bc bcd8d8 f0faf6", PERLE = "5c4c5c 8c7884 b8a4a8 dccccc f0e6e2 ffffff", BOCCETTE = "20103c 482078 7c3cbc b06ce8 d8a8fc f8ecff";

// Scala di sei toni attorno a un colore: serve a stoffe e insegne del colore della regione
export function sfumature(hex: string): Rampa {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const passo = (k: number) => rgb.map((v) => Math.round(k < 0 ? v * (1 + k) + 12 * -k : v + (255 - v) * k).toString(16).padStart(2, "0")).join("");
  return toni([-0.72, -0.45, -0.18, 0.06, 0.28, 0.58].map(passo).join(" "));
}

const MATTONE = toni("3a1820 5e2626 84382c a85038 c86e48 e49a68"), ARDESIA = toni("1c2438 2c3a54 40546e 587088 7890a2 a0b6be"), SABBIA = toni("5a2c22 8a4a30 b87244 d49a5c e6bc7c f6dca4");
const MARMO = toni("5c6478 8a94a4 b4bcc4 d2d8d6 e8ebe2 fafaf2"), BRUNITO = toni("1c1a24 2e2a36 443e48 5c545a 766c6c 968a84"), ASSI = toni("2a1a16 4a3022 6c4a30 8c6540 ac8656 caa876");
// Terre Selvagge: abiti di tutti i giorni, uguali per ogni clima
const COMUNE = { vetro: VETRO, lampione: "lanterna" as const, stoffa: sfumature(COLORE_REGIONE["Terre Selvagge"]), recinto: "merli" as const, metallo: FERRO, merce: [FRUTTA, GRANO] as [string, string] };

export const STILI: Stile[] = [
  { ...COMUNE, nome: "Regni temperati", parete: "graticcio", tetto: "falda", manto: "tegole", muro: toni("5a4638 8a7258 b39c78 cdb98f e0d0a8 f0e6c8"), travi: legno, tinte: [MATTONE, ARDESIA], pietra: roccia, camino: true },
  // Orchi, Toro, Terra: bunker di ferro e pietra scura
  { nome: "Iron-Bastion", parete: "ferro", tetto: "merli", manto: "piastre", muro: BRUNITO, travi: toni("120e14 231a1e 38282a 503a36 6c5048 8c6c5c"), tinte: [toni("241216 421c1e 642824 86382c a85038 c8724e"), toni("1a1a20 2a2a32 3c3c44 52525a 6a6a70 8a8a8c")], pietra: BRUNITO,
    vetro: toni("3a0e0c 8a2414 d0481c f0842c fcc458 fff0b0"), lampione: "braciere", stoffa: sfumature(COLORE_REGIONE["Iron-Bastion"]), recinto: "merli", metallo: FERRO, segno: "Toro", piazza: ["16141c 26232c 38343e 4c464e 625a5e 887c78", "120e14 2c2024 4a3230 6c463a 8c6048 b48a68"], via: "#4a4448", merce: [METALLO, FRUTTA] },
  // Elfi, Bilancia, Aria: marmo chiaro, tutto verso l'alto
  { nome: "Luminalis", parete: "liscia", tetto: "guglia", manto: "tegole", muro: MARMO, travi: ORO, tinte: [toni("14323c 1e4c54 2c6c6c 428c80 68ac94 9cccac"), toni("2c2450 443a74 625698 8478b4 a89ecc d0c8e4")], pietra: MARMO,
    vetro: AZZURRO_LUCE, lampione: "cristallo", stoffa: sfumature(COLORE_REGIONE.Luminalis), recinto: "merli", metallo: ORO, segno: "Bilancia", stretta: 0.84, alza: 34, piazza: ["56607a 8490a4 a8b4c0 c4d0d4 dae4e2 f4faf4", "4a3a24 8a7040 b89c5c d8c484 ece0b0 fffae0"], via: "#c4ccc8", merce: [ERBE, PERLE] },
  { ...COMUNE, nome: "Deserto selvaggio", parete: "argilla", tetto: "terrazza", manto: "tegole", muro: SABBIA, travi: legno, tinte: [toni("5a2c22 8a4a30 b06a40 cc8e54 e0b070 f2d498"), toni("4a2a28 74443a 9c6850 bc8c6c d4ae8c ecd2b0")], pietra: SABBIA },
  { ...COMUNE, nome: "Terre fredde", parete: "pietra", tetto: "falda", manto: "tegole", muro: roccia, travi: legno, tinte: [toni("2a1c20 443030 5e4640 7a6054 987e6c b8a08a"), ARDESIA], pietra: roccia, neve: true, camino: true },
  { ...COMUNE, nome: "Savane e paludi", parete: "assi", tetto: "falda", manto: "paglia", muro: ASSI, travi: legno, tinte: [secca, toni("2c2a1c 4a4628 6c6638 8e864a b0a660 d0c884")], pietra: rocciaBruna, recinto: "palizzata", camino: true },
  // Umani, Leone, Fuoco: pietra dorata, tegole rosse e oro
  { nome: "Mythalia", parete: "pietra", tetto: "falda", manto: "tegole", muro: toni("5a3a24 8e683a bc9150 dcb870 efd498 fff2cc"), travi: toni("3a1616 5e2420 86382a a85a38 c8804c e8b070"), tinte: [toni("3a1018 641a20 96282a be3c30 dc6444 f49a68"), toni("4a2a14 7a4a1c ac7424 d49c34 ecc45c fce898")], pietra: toni("5a3a24 8e683a bc9150 dcb870 efd498 fff2cc"),
    vetro: VETRO, lampione: "torcia", stoffa: toni("3a0c14 6a1420 9c2028 c43434 e06450 f8a080"), recinto: "merli", metallo: ORO, segno: "Leone", camino: true, piazza: ["5a4030 86664a a8845c c4a274 dcc090 f4e2b8", "42121a 701e22 a03430 c45444 dc8060 f4b48c"], via: "#b08a58", merce: [FRUTTA, GRANO] },
  // Fennir, Ariete, Fuoco: tende e sabbia
  { nome: "Helion-Oasis", parete: "argilla", tetto: "tenda", manto: "tegole", muro: SABBIA, travi: legno, tinte: [toni("4a1a14 7c2c1a b04820 d86c2c f09c4c ffd08c"), toni("0e3240 16545c 20807c 40a898 78ccb4 c0ecd4")], pietra: SABBIA,
    vetro: VETRO, lampione: "ottone", stoffa: sfumature(COLORE_REGIONE["Helion-Oasis"]), recinto: "merli", metallo: RAME, segno: "Ariete", piazza: ["7a3c28 a86440 cc8c58 e0ac74 ecc894 fae4bc", "0e3240 1c5c60 2c8480 4ca898 84ccb4 c8ecd8"], via: "#d49a64", merce: [GRANO, FRUTTA] },
  // Nani, Vergine, Terra: facciate scavate nella roccia
  { nome: "Karak-Zul", parete: "pietra", tetto: "roccia", manto: "piastre", muro: toni("241c20 3c3030 5a4a44 7c685c 9c8674 c0aa94"), travi: RAME, tinte: [toni("2a2027 443634 5e4c46 7a6558 98806c baa288"), toni("22222c 383a44 50545c 6c7074 8a8e8c b0b2a8")], pietra: toni("241c20 3c3030 5a4a44 7c685c 9c8674 c0aa94"),
    vetro: toni("4a1408 a03410 e06818 f89c34 fccc64 fff4c0"), lampione: "runa", stoffa: sfumature(COLORE_REGIONE["Karak-Zul"]), recinto: "merli", metallo: RAME, segno: "Vergine", piazza: ["201a20 3a3030 544640 6e5c50 8a7462 b0987e", "2e1614 5a2a1e 8c482a b8693c dc9660 f6c898"], via: "#6c5a4c", merce: [METALLO, GRANO] },
  // Aarakocra, Gemelli, Aria: nidi sospesi sui pali
  { nome: "Aethelgard", parete: "canne", tetto: "nido", manto: "scaglie", muro: toni("33241c 5a4028 80603a a5834b c6a665 e2cb8c"), travi: legno, tinte: [toni("0c2c3c 14505c 1e7880 3ca4a0 78ccbc c4f0dc"), toni("3a2440 5c3c64 846090 ac88b4 d0b4d4 f4e4f4")], pietra: toni("4c5868 76848e 9caaae c0ccc8 dce4da f6faf0"),
    vetro: VETRO, lampione: "gabbia", stoffa: sfumature(COLORE_REGIONE.Aethelgard), recinto: "palizzata", metallo: ARGENTO, segno: "Gemelli", palo: 56, stretta: 0.86, piazza: ["3c5058 64808a 8aa6aa aec6c4 cee0d8 f0faf0", "3a2a1c 6a4c2c 98744a c09c68 dcc090 f6e6bc"], via: "#a4a48c", merce: [GRANO, PERLE] },
  // Batraci, Pesci, Acqua: capanne di canne su palafitte
  { nome: "Riva June", parete: "canne", tetto: "capanna", manto: "paglia", muro: toni("2a2a1c 4a4a28 70703a 989450 bcb66c dcd894"), travi: legno, tinte: [toni("33301c 5a5428 847a3a aca04e ccc06c e8e096"), toni("16382c 245a40 368058 5ca474 90c898 ccecc4")], pietra: toni("283c3c 40605c 5e8880 84aca0 acccbc dcf0e0"),
    vetro: VETRO, lampione: "canna", stoffa: sfumature(COLORE_REGIONE["Riva June"]), recinto: "palizzata", metallo: toni("1c3c3a 2c645c 449080 70b8a0 a8dcc0 e8fcec"), segno: "Pesci", palo: 24, piazza: ["2e241c 543e2a 7a5c3c a07e54 c0a070 e0c89c", "183430 2c5c50 488470 70ac90 a4ccac dcf0d0"], via: "#98805c", merce: [PESCE, PERLE] },
  // Simsui, Cancro, Acqua: pagode dipinte sui canali
  { nome: "Sirusei", parete: "dipinta", tetto: "pagoda", manto: "tegole", muro: toni("64708a 98a4b4 c4ccd0 e0e4e0 f2f2ea ffffff"), travi: toni("3a0e1c 681828 98283a c84850 e47c74 f8b8a4"), tinte: [toni("12283c 1c4660 2c6a88 4c94ac 84bccc c4e4e8"), toni("3a1430 602450 8c4074 b46898 d49cbc f4d4e0")], pietra: toni("3c5468 647c90 90a6b4 b8c8d0 d8e2e4 f6fafa"),
    vetro: toni("5a2434 a04848 e0806c f8b48c fcdcb8 fffaf0"), lampione: "carta", stoffa: sfumature(COLORE_REGIONE.Sirusei), recinto: "merli", metallo: ARGENTO, segno: "Cancro", piazza: ["40566c 68829a 94aabc bccad4 dae2e6 f8fcfc", "3a1430 6c2c4c a05070 c87c90 e4acb0 f8dcd4"], via: "#a4b0b8", merce: [PESCE, FRUTTA] },
  // Yuan-ti, Scorpione, Acqua: lame di ossidiana e luce verde
  { nome: "Obsidian-Bay", parete: "liscia", tetto: "lama", manto: "scaglie", muro: toni("0e0a16 1c1628 2e243e 443658 60507a 9484b0"), travi: toni("0e0a16 241a34 40305a 645084 9078b4 ccb4e8"), tinte: [toni("140c20 281838 442856 663e7a 9060a4 c498d8"), toni("0c1c1e 14302e 1e4a40 306a54 509474 90cca0")], pietra: toni("0e0a16 1c1628 2e243e 443658 60507a 9484b0"),
    vetro: VERDE_LUCE, lampione: "serpe", stoffa: sfumature(COLORE_REGIONE["Obsidian-Bay"]), recinto: "merli", metallo: VERDE_LUCE, segno: "Scorpione", stretta: 0.92, alza: 12, piazza: ["0c0a14 181424 282038 3a3050 524470 8070a0", "0c2a1e 14442e 1f6444 2f8a5c 5cb884 a8ecc0"], via: "#4a4060", merce: [BOCCETTE, ERBE] },
  // Goblinidi, Acquario, Aria: officine di lamiera, tubi e ingranaggi
  { nome: "Xylos-Vam", parete: "lamiera", tetto: "lamiera", manto: "piastre", muro: toni("241c1c 443028 6c4832 946840 b88c58 dcb884"), travi: FERRO, tinte: [toni("2c1810 54301c 84502c b0743c d49c5c f0c890"), toni("16281c 28442c 40643c 608450 88a86c bcd09c")], pietra: toni("1c2220 323c38 4c5852 6a766c 8c968a b4bcac"),
    vetro: toni("2a3a0c 5a7a14 94b820 c4e040 e8f888 fcffdc"), lampione: "tubo", stoffa: sfumature(COLORE_REGIONE["Xylos-Vam"]), recinto: "palizzata", metallo: RAME, segno: "Acquario", camino: true, piazza: ["1c2020 343c3a 505a54 6e786e 90988a bcc4b0", "2e1614 5a2a1e 8c482a b8693c dc9660 f6c898"], via: "#6c6858", merce: [METALLO, BOCCETTE] },
  // Egitauri, Capricorno, Terra: mura bianche inclinate, fasce rosse e bandierine
  { nome: "Zenith-Atra", parete: "intonaco", tetto: "gradoni", manto: "tegole", muro: toni("6c6c80 9c9ca8 c4c2c4 dedad4 f0ece0 fffcf0"), travi: toni("2e1210 541e18 802e22 a84832 cc7450 ecb088"), tinte: [toni("3a1010 641c18 8e2c22 b44834 d47c58 f0b890"), toni("4a2a14 7a4a1c ac7424 d49c34 ecc45c fce898")], pietra: toni("4c5060 747884 9ca0a4 bec0bc dad8cc f4f0e0"),
    vetro: VETRO, lampione: "campana", stoffa: sfumature(COLORE_REGIONE["Zenith-Atra"]), recinto: "merli", metallo: ORO, segno: "Capricorno", piazza: ["484c60 707688 949aa4 b4b8bc d0d0c8 f0ece0", "3a1010 6c2018 9c3c28 c4684c e0a07c f8d8b8"], via: "#a09c98", merce: [GRANO, PERLE] },
  // Ipopul, Sagittario, Fuoco: case sotto la zolla, prati e fiori
  { nome: "Elowen-Vale", parete: "assi", tetto: "zolla", manto: "paglia", muro: toni("3a2018 643a26 8e5a36 b47c4c d4a26c f0cc98"), travi: toni("38101c 641c2c 90303e b84c50 d87c70 f4b8a0"), tinte: [toni("16301c 28502a 40743a 649a48 94c060 cce08c"), toni("2c3418 4c5824 748034 a0a84c c8cc74 ececa8")], pietra: rocciaBruna,
    vetro: VETRO, lampione: "fiore", stoffa: sfumature(COLORE_REGIONE["Elowen-Vale"]), recinto: "palizzata", metallo: ORO, segno: "Sagittario", piazza: ["34301c 58502e 7c7044 a09460 c0b684 e4dcb0", "38101c 681c30 983848 c06064 dc9488 f8ccb4"], via: "#94804c", merce: [GRANO, ERBE] },
  // Quasi Morti: baracche sotto barche rovesciate, l'ultimo porto
  { nome: "Astrum-Nadir", parete: "assi", tetto: "chiglia", manto: "tegole", muro: toni("20222c 363a46 50565e 6c7276 8c908c b4b4a8"), travi: toni("1a1a22 30303a 4a4a52 68686c 8c8a88 b8b4a8"), tinte: [toni("141c34 202e50 324670 4c6490 7488ac a8b8d0"), toni("2c2024 483438 664c4c 866864 a88a80 d0b4a4")], pietra: toni("20242e 383e4a 535a64 72787e 949896 bcbcb0"),
    vetro: VETRO, lampione: "stella", stoffa: sfumature(COLORE_REGIONE["Astrum-Nadir"]), recinto: "palizzata", metallo: ARGENTO, piazza: ["1c202c 343a48 4e5662 6c747c 8c9290 b8bab0", "1a1e34 2c3456 465078 68749c 94a0c0 ccd4e8"], via: "#6c6c68", merce: [PESCE, METALLO] },
  // Anime, Ofiuco: lastre pallide e fiammelle azzurre
  { nome: "Eclissia", parete: "liscia", tetto: "lastra", manto: "scaglie", muro: toni("1c1c28 34344a 565670 7e7e96 acacbe e0e0ea"), travi: toni("08080e 14141e 24243a 38384c 585870 8c8ca4"), tinte: [toni("08080e 12121c 20202e 323244 4c4c62 787890"), toni("1c1c28 34344a 565670 7e7e96 acacbe e0e0ea")], pietra: toni("0c0c14 1a1a28 2c2c40 44445c 646480 9898b0"),
    vetro: AZZURRO_LUCE, lampione: "anima", stoffa: toni("08080e 14141e 26263a 3c3c56 646484 a8a8c4"), recinto: "merli", metallo: OSSO, segno: "Ofiuco", stretta: 0.9, alza: 10, piazza: ["08080e 141420 222234 34344a 505068 80809c", "1c5474 2c7490 4c9cb0 80c4cc b8e8e8 f0ffff"], via: "#585870", merce: [BOCCETTE, PERLE] },
  // Nox-Calyx: la sorella notturna di Obsidian-Bay, viola e illuminata da calici
  { nome: "Nox-Calyx", parete: "liscia", tetto: "lama", manto: "scaglie", muro: toni("180e28 2c1a46 482c6c 6a4694 9470bc ccb0e4"), travi: ARGENTO, tinte: [toni("1a0a30 34145a 542488 7c40b4 a870d8 dcb4f8"), toni("30102c 581c4c 86306c b04c88 d480ac f4c4d8")], pietra: toni("180e28 2c1a46 482c6c 6a4694 9470bc ccb0e4"),
    vetro: VIOLA_LUCE, lampione: "serpe", stoffa: sfumature(COLORE_REGIONE["Nox-Calyx"]), recinto: "merli", metallo: VIOLA_LUCE, segno: "Scorpione", stretta: 0.88, alza: 22, piazza: ["140c24 261a40 3c2a5e 563e80 7a5ea8 b498d8", "30102c 5c1c50 8c3474 b85894 dc90b8 f8d0e0"], via: "#584878", merce: [BOCCETTE, PERLE] },
];

const PER_REGIONE = new Map(STILI.map((s, i) => [s.nome, i]));
const STILE_BIOMA = [0, 3, 4, 5, 0, 5, 0, 5, 0, 4, 4, 4, 5, 3]; // chi non ha un popolo costruisce secondo il clima
const trovati = new Map<Insediamento, number>();

// Dà lo stile di un insediamento: prima il popolo della regione, poi il territorio
export function stileDi(e: Insediamento): number {
  let s = trovati.get(e);
  if (s === undefined) {
    s = PER_REGIONE.get(regioneAlPunto(e.x / UNITA, e.y / UNITA)?.nome ?? "");
    if (s === undefined) { const pesi = new Float32Array(BIOMI); sfuma(e.x, e.y, pesi); s = STILE_BIOMA[pesi.indexOf(Math.max(...pesi))]; }
    trovati.set(e, s);
  }
  return s;
}

// ── Simboli dei segni: 11 righe per 11 punti, usati su stendardi, statue e castelli ──
const SIMBOLI: { [segno: string]: string } = {
  Ariete: ".##.....##.|#..#...#..#|#...#.#...#|.#...#...#.|.....#.....|.....#.....|.....#.....|.....#.....|.....#.....|.....#.....|.....#.....",
  Toro: "#.........#|##.......##|.##.....##.|...#####...|..##...##..|.##.....##.|.#.......#.|.#.......#.|.##.....##.|..##...##..|...#####...",
  Gemelli: "##.......##|.#########.|...#...#...|...#...#...|...#...#...|...#...#...|...#...#...|...#...#...|...#...#...|.#########.|##.......##",
  Cancro: "...######..|.##......##|#..##......|#.#..#.....|#..##......|...........|......##..#|.....#..#.#|......##..#|##......##.|..######...",
  Leone: "....###....|...#...#...|..#.....#..|..#.....#..|...#...#...|.##...#....|#..#..#....|#..#..#....|.##...#...#|......#..#.|.......##..",
  Vergine: "#.##.##....|##.##.#....|#..#..#.##.|#..#..##..#|#..#..#...#|#..#..#..#.|#..#..#.#..|#..#..##...|#..#..#....|#..#.#.#..#|......#..##",
  Bilancia: "...#####...|..#.....#..|.#.......#.|.#.......#.|..#.....#..|...#...#...|####...####|...........|...........|###########|...........",
  Scorpione: "#.##.##....|##.##.#....|#..#..#....|#..#..#....|#..#..#....|#..#..#....|#..#..#....|#..#..#...#|#..#..#..##|#..#..##.#.|.......##..",
  Sagittario: "......#####|........###|.......#.##|......#...#|#....#....#|.#..#......|..##.......|..##.......|.#..#......|#....#.....|...........",
  Capricorno: "#.....#....|##...#.#...|.#..#...#..|.#..#...#..|..#.#...#..|..##....#..|...#....##.|........#.#|........#.#|......#..#.|.......#...",
  Acquario: "...........|.#...#...#.|###.###.###|#.###.###.#|#..#...#...|...........|.#...#...#.|###.###.###|#.###.###.#|#..#...#...|...........",
  Pesci: "##.......##|.##.....##.|..#.....#..|..##...##..|...#...#...|###########|...#...#...|..##...##..|..#.....#..|.##.....##.|##.......##",
  Ofiuco: "#.........#|#.........#|#..##.....#|#.#..#...#.|.#....#.#..|#......#...|#.........#|.#.......#.|.##.....##.|..##...##..|....###....",
  "": ".....#.....|.....#.....|....###....|....###....|.#########.|...#####...|...#####...|..###.###..|..#.....#..|.#.......#.|...........",
};

// Dice se un punto (0-10) fa parte del simbolo di uno stile
export function nelSimbolo(s: Stile, x: number, y: number): boolean {
  return SIMBOLI[s.segno ?? ""].split("|")[y]?.[x] === "#";
}
