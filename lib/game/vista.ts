// ─────────────────────────────────────────────────────────────
// VISTA — mostra il pezzo di mondo attorno all'eroe: prepara il suolo mentre si cammina,
// muove piante e particelle con il vento e mette tutto in ordine di profondità
// ─────────────────────────────────────────────────────────────

import { NPC, npcPng, type Figura } from "./abitanti";
import { altezza as altezzaMondo } from "./altezze";
import { CASELLA_PX, GRANA, immersione, ZONA, zona, type Oggetto } from "./mondo";
import { TERRA as TERRA_CREATURA } from "./creature";
import { CREATURA } from "./enemy";
import { acquatico } from "./fauna";
import { figura, type Tipo } from "./figure";
import { MAX_DISEGNATI, TELA_COMPAGNO, type Disegnabile } from "./compagni";
import { camino } from "./edifici";
import { colore, grana, macchie } from "./natura";
import { nemicoPng } from "./nemici";
import { creaFiguranti } from "./figuranti";
import { creaPittore, type Posto } from "./pittore";
import { statoPonti } from "./rilievo";
import { sotterraneo, statoSotto } from "./sotterraneo";
import { disegnaRiquadro, RIQUADRO } from "./terreno";

const CASELLE_VISIBILI = 11;  // caselle sul lato corto dello schermo con la vecchia visuale
const PIU_LONTANO = 1.05;     // la visuale nuova è più lontana del 5%
const ZONA_PX = ZONA * CASELLA_PX;
const TELA_EROE = 240, PIEDI_EROE = 214; // tela su cui viene disegnato l'eroe e altezza dei suoi piedi
const TEMPO_SUOLO = 5, TEMPO_AVVIO = 24; // millisecondi per fotogramma dedicati a preparare il suolo
const PARTICELLE = 34;
const PASSO_NUBI = 13 * CASELLA_PX, NUBI_DA = 8, NUBE_W = 340, NUBE_H = 150; // distanza tra i banchi di nebbia delle montagne, altezza (in caselle) da cui compaiono e misure
const POSTI_CREATURE = 14, CREATURA_W = 136, CREATURA_H = 125; // lo stesso per nemici e animali
const POSTI_VIVI = 14;                   // NPC con una routine animati insieme: gli altri, se ce ne sono, restano immagini ferme
const POSTI_NPC = 34, NPC_W = 84, NPC_H = 120; // NPC tenuti insieme sul foglio e misure di ognuno: quando finiscono si riusa il più vecchio

// Quanto ogni pianta si piega al vento e quanto frusciano le foglie, in pixel; ciò che manca sta fermo
const MOSSO: { [t in Tipo]?: [number, number] } = {
  torcia: [0, 1.1], albero: [5, 0.8], cespuglio: [2.2, 0.7], felce: [3, 0.5], erba: [5, 0], fiori: [3, 0], canne: [6, 0],
};
// Chi è alto e può nascondere l'eroe: quando lo copre diventa trasparente
const ALTI = new Set<Tipo>(["albero", "casa", "torre", "mura", "castello", "tempio", "bancarella", "rovina", "galleria", "carro", "rifugio", "monumento", "fucina", "banca", "gilda", "arena", "pilastro", "puntello"]);
const ATTORNO_PONTE = 40 * CASELLA_PX;     // suolo da ridisegnare quando un ponte viene riparato
const MARGINE = 300, MARGINE_SOTTO = 660;  // quanto sporgono le figure più grandi, in pixel disegnati
const SOPRA = 34;                          // di quanto viene avanti, nell'ordine di disegno, chi è sollevato da terra
const CALDERONE = 1;                       // variante della postazione in cui bolle una pozione
const FUMO = 5;                            // sbuffi per ogni comignolo
const SPOGLIO = 8; // variante dell'albero senza foglie: si piega poco e non fruscia

const DURATA_SCIA = 1.3, PASSO_SCIA = 11; // secondi di vita di ogni pezzo della scia e pixel percorsi tra uno e l'altro
const ALTEZZA_SEGNALE = 132;               // quanto sta in alto il segnale sopra la meta, in pixel disegnati

const DURATA_ONDA = 1.5, PASSO_ONDA = 34, ATTESA_ONDA = 1.3; // vita di un cerchio nell'acqua in secondi, pixel tra uno e l'altro, secondi tra due cerchi da fermo
const CERCHI = [8, 13, 18, 23, 28, 33, 38];                  // raggi dei cerchi nell'acqua, in pixel disegnati
const DURATA_GOCCIA = 0.45;                                  // secondi di volo degli schizzi

type Aria = { velo: number[]; particella: "foglia" | "secca" | "sabbia" | "neve" | "polline"; quante: number };
const BOSCO: Aria = { velo: [0.5, 0.64, 0.6], particella: "foglia", quante: 0.5 }, DESERTO: Aria = { velo: [0.86, 0.58, 0.4], particella: "sabbia", quante: 1 };
// Foschia in lontananza e ciò che il vento trasporta in ogni bioma
const ARIA: Aria[] = [
  { ...BOSCO, velo: [0.55, 0.7, 0.76], quante: 0 }, DESERTO, { velo: [0.8, 0.76, 0.66], particella: "sabbia", quante: 0.5 },
  { velo: [0.8, 0.74, 0.5], particella: "secca", quante: 0.6 }, BOSCO, { ...BOSCO, velo: [0.6, 0.72, 0.56] }, BOSCO, { velo: [0.42, 0.6, 0.52], particella: "polline", quante: 0.8 },
  BOSCO, { velo: [0.52, 0.64, 0.66], particella: "polline", quante: 0.5 }, { velo: [0.66, 0.68, 0.66], particella: "secca", quante: 0.4 },
  { velo: [0.86, 0.91, 0.95], particella: "neve", quante: 1 }, { velo: [0.44, 0.54, 0.46], particella: "polline", quante: 1 }, DESERTO,
];
const DISEGNI: { [n: string]: string[][] } = {
  foglia: [["", "#86c553", "#55a33f"], ["#55a33f", "#33803a", ""]],
  secca: [["", "#e2cb8c", "#c6a665"], ["#a5834b", "#c6a665", ""]],
  sabbia: [["#e29c62", "#f0c890", "#f0c890", "#e29c62"]],
  neve: [["#e6eff2", "#fbfdfd"], ["#fbfdfd", "#e6eff2"]],
  polline: [["#dfe8a0", "#c9d684"]],
  segnale: [
    ["", "#5A3A08", "#5A3A08", "#5A3A08", "#5A3A08", "#5A3A08", ""], ["#5A3A08", "#FFF1C9", "#FFE08A", "#FFE08A", "#F0B53C", "#F0B53C", "#5A3A08"],
    ["#5A3A08", "#FFE08A", "#FFE08A", "#F0B53C", "#F0B53C", "#C98A1E", "#5A3A08"], ["", "#5A3A08", "#FFE08A", "#F0B53C", "#C98A1E", "#5A3A08", ""],
    ["", "", "#5A3A08", "#F0B53C", "#5A3A08", "", ""], ["", "", "", "#5A3A08", "", "", ""],
  ],
  scintilla: [["#fff4b8", "#fcd060"], ["#f49a30", "#e06820"]],
  bolla: [["", "#94f0b0", ""], ["#48c880", "#e4ffe8", "#48c880"], ["", "#48c880", ""]],
  fumo: [["", "#c8c8c4", "#d8d8d2", ""], ["#b4b4b4", "#d0d0cc", "#e2e2dc", "#c8c8c4"], ["#a4a4a8", "#bcbcbc", "#d0d0cc", "#b4b4b4"], ["", "#a4a4a8", "#b4b4b4", ""]],
};

const SOTTOTERRA: Aria = { velo: [0.03, 0.03, 0.05], particella: "polline", quante: 0.35 };

type Eroe = { x: number; y: number };
// Altezza del terreno in un punto, in caselle; dentro le gallerie è tutto in piano
const altezza = (x: number, y: number) => (sotterraneo() ? 0 : altezzaMondo(x, y));
// Aggiunte al disegno: "zoom" avvicina la visuale, "segnale" è la meta da indicare (in unità del mondo), "scia" il disegno lasciato camminando, "alto" quanto l'eroe è sollevato da terra, "compagni" gli altri giocatori
export type Aggiunte = { alto?: number; zoom?: number; segnale?: Eroe | null; scia?: string[][] | null; compagni?: Disegnabile[] };
export type Vista = NonNullable<ReturnType<typeof creaVista>>;

// Resto sempre positivo, per far girare le particelle attorno alla visuale
function giro(n: number, lungo: number): number {
  return ((n % lungo) + lungo) % lungo;
}

const IN_PIU = 22 * CASELLA_PX; // al massimo quanto mondo in più si guarda quando il terreno scende davanti o sale dietro

// Quanto il terreno scende verso nord e sale verso sud rispetto all'eroe, in pixel disegnati: serve a disegnare tutto ciò che entra nello schermo
function dislivelli(X: number, Y: number, lato: number, alto: number, basso: number): [number, number] {
  const qui = altezza(X / CASELLA_PX, Y / CASELLA_PX);
  let giu = 0, su = 0;
  for (let i = -2; i <= 2; i++) for (let j = 0; j < 6; j++) {
    const x = (X + (i / 2) * lato) / CASELLA_PX;
    giu = Math.max(giu, qui - altezza(x, (Y - alto * (0.4 + j * 0.28)) / CASELLA_PX));
    su = Math.max(su, altezza(x, (Y + basso * (0.6 + j * 0.25)) / CASELLA_PX) - qui);
  }
  return [Math.min(IN_PIU, giu * CASELLA_PX * 1.85), Math.min(IN_PIU, su * CASELLA_PX * 1.2)];
}

// Collega la vista a un canvas; null se il dispositivo non ha la grafica necessaria
export function creaVista(canvas: HTMLCanvasElement) {
  const pittore = creaPittore(canvas, (x, y) => altezza(x / CASELLA_PX, y / CASELLA_PX) * CASELLA_PX);
  if (!pittore) return null;
  const p = pittore;

  // ── Figure pronte sul foglio ──
  const posti = new Map<string, { dove: Posto; ax: number; ay: number }>();

  // Dà il posto sul foglio di una figura, disegnandola la prima volta
  const prendi = (tipo: Tipo, variante: number) => {
    const k = tipo + variante;
    let q = posti.get(k);
    if (!q) {
      const f = figura(tipo, variante);
      q = { dove: p.spazio(f.w, f.h), ax: f.ax, ay: f.ay };
      p.copia(q.dove, f.px);
      posti.set(k, q);
    }
    return q;
  };
  // Figure delle zone attorno, disegnate una alla volta prima che entrino nella visuale
  let daPreparare: Oggetto[] = [], zonaPreparata = "";

  // Mette sul foglio un piccolo disegno: ogni suo punto è grande almeno due pixel, altrimenti sul telefono non si vede
  const piccolo = (righe: string[][], punto = 2): Posto => {
    const w = righe[0].length * punto, h = righe.length * punto, dove = p.spazio(w, h);
    p.copia(dove, Uint32Array.from({ length: w * h }, (_, i) => { const c = righe[Math.floor(Math.floor(i / w) / punto)][Math.floor((i % w) / punto)]; return c ? colore(c) : 0; }));
    return dove;
  };
  const particelle = new Map(Object.entries(DISEGNI).map(([n, righe]) => [n, piccolo(righe)]));

  // Banco di nebbia: macchie morbide a grana grossa, come il resto del mondo
  let nube: Posto | null = null;
  const prendiNube = (): Posto => {
    if (nube) return nube;
    const px = new Uint32Array(NUBE_W * NUBE_H), n = nube = p.spazio(NUBE_W, NUBE_H);
    for (let y = 0; y < NUBE_H; y++) for (let x = 0; x < NUBE_W; x++) {
      const a = Math.floor(x / 3) * 3, b = Math.floor(y / 3) * 3, d = 1 - Math.hypot((a - NUBE_W / 2) / (NUBE_W / 2), (b - NUBE_H / 2) / (NUBE_H / 2));
      const q = Math.max(0, Math.min(1, d * 1.7 - 0.25 + (macchie(a, b, 48, 401) - 0.5) * 1.1 + (macchie(a, b, 18, 402) - 0.5) * 0.4)) * Math.min(1, Math.max(0, d * 5)), v = Math.floor(q * 8) / 8 * 235;
      px[y * NUBE_W + x] = ((v << 24) | (v << 16) | (v * 0.98 << 8) | (v * 0.95)) >>> 0; // già moltiplicato per la trasparenza
    }
    p.copia(n, px);
    return n;
  };

  // Pezzi di scia ancora visibili, in pixel disegnati, e il loro disegno
  let scia: { x: number; y: number; nato: number; lato: number }[] = [], ultimoPezzo = { x: 0, y: 0 }, disegnoScia: { righe: string[][]; dove: Posto } | null = null;

  // Lascia un pezzo di scia ogni tanto mentre l'eroe cammina e toglie quelli svaniti
  const seguiScia = (righe: string[][] | null | undefined, X: number, Y: number, t: number) => {
    if (!righe) { scia = []; return; }
    if (disegnoScia?.righe !== righe) disegnoScia = { righe, dove: piccolo(righe, 3) };
    scia = scia.filter((q) => t - q.nato < DURATA_SCIA);
    const strada = Math.hypot(X - ultimoPezzo.x, Y - ultimoPezzo.y);
    if (strada < PASSO_SCIA) return;
    // Dopo un salto lontano, come un teletrasporto, ricomincia senza lasciare nulla
    if (strada < PASSO_SCIA * 8) scia.push({ x: X, y: Y, nato: t, lato: (scia.length * 0.618) % 1 });
    ultimoPezzo = { x: X, y: Y };
  };

  // Cerchi che si allargano nell'acqua e schizzi alzati dai passi, in pixel disegnati
  const cerchi = CERCHI.map((raggio) => {
    const w = raggio + 2, h = Math.ceil(raggio * 0.45) + 2, righe: string[][] = Array.from({ length: h }, () => Array(w).fill(""));
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * Math.PI * 2;
      if (Math.sin(a * 5 + raggio) > 0.72) continue; // il cerchio è un po' spezzato
      righe[Math.round((h - 1) / 2 + Math.sin(a) * (h / 2 - 1))][Math.round((w - 1) / 2 + Math.cos(a) * (raggio / 2))] = Math.sin(a) < 0 ? "#d8efe6" : "#8dc3c6";
    }
    return piccolo(righe);
  });
  const goccia = piccolo([["#ecf9f4"], ["#8dc3c6"]]);
  let onde: { x: number; y: number; nato: number; forza: number }[] = [], gocce: { x: number; y: number; vx: number; vy: number; su: number; nato: number }[] = [];
  let ultimaOnda = { x: 0, y: 0, t: 0 }, piede = 1, acqua = 0, oraAcqua = 0;

  // Segue l'eroe nell'acqua bassa: quanto è immerso, i cerchi che lascia e gli schizzi a ogni passo
  const seguiAcqua = (X: number, Y: number, t: number) => {
    const quanto = immersione(X / CASELLA_PX, Y / CASELLA_PX);
    acqua += (quanto - acqua) * (1 - Math.exp(-Math.max(0, Math.min(0.1, t - oraAcqua)) * 9));
    oraAcqua = t;
    onde = onde.filter((q) => t >= q.nato && t - q.nato < DURATA_ONDA);
    gocce = gocce.filter((q) => t >= q.nato && t - q.nato < DURATA_GOCCIA);
    const strada = Math.hypot(X - ultimaOnda.x, Y - ultimaOnda.y), fermo = strada < 3;
    if (quanto < 0.12 || (fermo ? t - ultimaOnda.t < ATTESA_ONDA : strada < PASSO_ONDA)) return;
    const dx = (X - ultimaOnda.x) / (strada || 1), dy = (Y - ultimaOnda.y) / (strada || 1);
    ultimaOnda = { x: X, y: Y, t };
    // I cerchi non salgono sulla riva né sui ponti
    const largo = CERCHI[CERCHI.length - 1] / CASELLA_PX, x = X / CASELLA_PX, y = Y / CASELLA_PX;
    const spazio = [[largo, 0], [-largo, 0], [0, largo * 0.45], [0, -largo * 0.45]].every(([a, b]) => immersione(x + a, y + b) > 0);
    onde.push({ x: X, y: Y, nato: t, forza: spazio ? (fermo ? 0.5 : 0.9) : 0 });
    if (fermo || strada > PASSO_ONDA * 4) return;
    piede = -piede;
    for (let i = 0; i < 5; i++) gocce.push({ x: X - dy * piede * 9 + dx * 8, y: Y + dx * piede * 4 + dy * 5, vx: dx * 45 + (Math.random() - 0.5) * 80, vy: dy * 25 + (Math.random() - 0.5) * 24, su: 55 + Math.random() * 65, nato: t });
  };

  // Nemici e NPC: l'immagine arriva poco dopo, con la sua ombra già sotto i piedi
  const nemici: { [tipo: string]: { dove: Posto; ax: number; ay: number } | undefined } = {}, chiesti = new Set<string>(), sparsi = new Set<string>(); // "sparsi": nemici senza un posto riservato
  // I posti degli NPC si riservano subito, così non mancano quando il foglio si riempie
  const postiNpc = Array.from({ length: POSTI_NPC }, () => ({ dove: p.spazio(NPC_W, NPC_H), tipo: "" }));
  const postiCreature = Array.from({ length: POSTI_CREATURE }, () => ({ dove: p.spazio(CREATURA_W, CREATURA_H), tipo: "" }));

  const figuranti = creaFiguranti(p, POSTI_VIVI);

  // Dà un posto sul foglio a un NPC o a una creatura, togliendo quello comparso da più tempo
  const riusaPosto = (posti: typeof postiNpc, tipo: string): Posto => {
    const posto = posti.shift()!;
    delete nemici[posto.tipo];
    chiesti.delete(posto.tipo);
    posti.push({ dove: posto.dove, tipo });
    return posto.dove;
  };

  // Prepara l'immagine di un nemico o di un NPC la prima volta che compare
  const chiediNemico = (tipo: string) => {
    if (chiesti.has(tipo)) return;
    chiesti.add(tipo);
    const foto = new window.Image();
    foto.onload = () => {
      const creatura = tipo.startsWith(CREATURA), terra = creatura ? TERRA_CREATURA + 1 : foto.height;
      const tela = document.createElement("canvas"), w = Math.max(56, foto.width) + 4, h = terra + 12;
      tela.width = w; tela.height = h;
      const ctx = tela.getContext("2d")!;
      ctx.fillStyle = "rgba(13,15,28,0.4)";
      if (!acquatico(tipo)) { ctx.beginPath(); ctx.ellipse(w / 2, h - 13, 25, 9, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.drawImage(foto, Math.round((w - foto.width) / 2), 1);
      const dove = tipo.startsWith(NPC) ? riusaPosto(postiNpc, tipo) : creatura ? riusaPosto(postiCreature, tipo) : p.spazio(w, h);
      if (!tipo.startsWith(NPC) && !creatura) sparsi.add(tipo);
      p.copia(dove, tela);
      nemici[tipo] = { dove, ax: Math.round(w / 2), ay: h - 10 };
    };
    foto.src = tipo.startsWith(NPC) ? npcPng(tipo) : nemicoPng(tipo);
  };

  const telaEroe = document.createElement("canvas");
  telaEroe.width = telaEroe.height = TELA_EROE;
  const ctxEroe = telaEroe.getContext("2d", { willReadFrequently: true })!, postoEroe = p.spazio(TELA_EROE, TELA_EROE);

  // Una tela sola per gli altri giocatori e un posto sul foglio per ognuno
  const telaCompagno = document.createElement("canvas");
  telaCompagno.width = TELA_COMPAGNO.w; telaCompagno.height = TELA_COMPAGNO.h;
  const ctxCompagno = telaCompagno.getContext("2d", { willReadFrequently: true })!;
  const postiCompagni = Array.from({ length: MAX_DISEGNATI }, () => ({ dove: p.spazio(TELA_COMPAGNO.w, TELA_COMPAGNO.h), id: "", turno: 0 }));
  let turno = 0;

  // Aggiorna i disegni degli altri giocatori: fino a tre a ogni fotogramma, se sono di più a turno
  const preparaCompagni = (elenco: Disegnabile[]) => {
    turno++;
    for (const q of postiCompagni) if (!elenco.some((c) => c.id === q.id)) q.id = "";
    const nuovi = elenco.filter((c) => !postiCompagni.some((q) => q.id === c.id));
    for (const c of nuovi) { const q = postiCompagni.find((s) => !s.id); if (q) { q.id = c.id; q.turno = 0; } }
    const daFare = postiCompagni.filter((q) => q.id).sort((a, b) => a.turno - b.turno).slice(0, 3);
    for (const q of daFare) {
      const c = elenco.find((s) => s.id === q.id)!;
      ctxCompagno.clearRect(0, 0, TELA_COMPAGNO.w, TELA_COMPAGNO.h);
      c.dipingi(ctxCompagno, TELA_COMPAGNO.w / 2, TELA_COMPAGNO.piedi, immersione(c.x * GRANA / CASELLA_PX, c.y * GRANA / CASELLA_PX));
      p.copia(q.dove, telaCompagno);
      q.turno = turno;
    }
  };

  p.fissa();
  // Passando da un regno all'altro cambiano tutti gli edifici: quando il foglio è pieno si toglie ciò che non serve più
  const liberaFoglio = () => {
    if (!p.libera()) return;
    posti.clear(); nube = null; disegnoScia = null; zonaPreparata = "";
    for (const tipo of sparsi) { delete nemici[tipo]; chiesti.delete(tipo); }
    sparsi.clear();
  };

  // ── Suolo preparato un po' alla volta ──
  let lavoro: { c: number; r: number; passi: Generator<void, Uint32Array> } | null = null, avviato = false;

  // Va avanti con i riquadri mancanti, dal più vicino all'eroe, finché c'è tempo
  const preparaSuolo = (mancanti: [number, number][], tempo: number) => {
    const fine = performance.now() + tempo;
    if (lavoro && !mancanti.some(([c, r]) => c === lavoro!.c && r === lavoro!.r)) lavoro = null;
    let i = 0;
    while (performance.now() < fine) {
      if (!lavoro) {
        while (i < mancanti.length && p.pronto(...mancanti[i])) i++;
        if (i >= mancanti.length) return;
        lavoro = { c: mancanti[i][0], r: mancanti[i][1], passi: disegnaRiquadro(...mancanti[i]) };
      }
      const s = lavoro.passi.next();
      if (s.done) { p.caricaRiquadro(lavoro.c + "," + lavoro.r, s.value); lavoro = null; }
    }
  };

  let velo = [0, 0, 0], ponti = statoPonti.versione, sotto = statoSotto.versione;

  // Disegna un fotogramma; eroe è il punto dei suoi piedi in unità del mondo, disegnaEroe lo dipinge sulla tela sapendo quanto è immerso; senza, l'eroe non compare
  function disegna(ora: number, eroe: Eroe, enemies: Figura[], disegnaEroe: ((ctx: CanvasRenderingContext2D, x: number, piedi: number, acqua: number) => void) | null, aggiunte: Aggiunte = {}) {
    const densita = window.devicePixelRatio || 1, w = Math.round(canvas.clientWidth * densita), h = Math.round(canvas.clientHeight * densita);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    liberaFoglio();
    const ideale = Math.min(w, h) / (CASELLE_VISIBILI * CASELLA_PX), intero = Math.max(1, Math.round(ideale));
    const zoom = (Math.abs(intero / ideale - 1) < 0.25 ? intero : ideale) / PIU_LONTANO * (aggiunte.zoom ?? 1), t = ora / 1000;
    const X = eroe.x * GRANA, Y = eroe.y * GRANA, v = p.vista(zoom, w, h), [scende, sale] = dislivelli(X, Y, v.lato, v.alto, v.basso);
    v.alto += scende; v.basso += sale;
    // Entrando o uscendo da una galleria cambia tutto: suolo, figure e luce
    if (sotto !== statoSotto.versione) {
      sotto = statoSotto.versione; lavoro = null; avviato = false; zonaPreparata = ""; velo = [0, 0, 0]; onde = []; gocce = []; scia = [];
      p.scorda(-Infinity, -Infinity, Infinity, Infinity);
    }
    // Un ponte appena riparato cambia il suolo attorno
    if (ponti !== statoPonti.versione) {
      ponti = statoPonti.versione; lavoro = null;
      const x = statoPonti.x * CASELLA_PX, y = statoPonti.y * CASELLA_PX;
      p.scorda(x - ATTORNO_PONTE, y - ATTORNO_PONTE, x + ATTORNO_PONTE, y + ATTORNO_PONTE);
    }

    // Riquadri visibili e, attorno, quelli da tenere pronti
    const visibili: [number, number][] = [], attorno: [number, number][] = [];
    const cq = Math.floor(X / RIQUADRO), rq = Math.floor(Y / RIQUADRO);
    for (let r = Math.floor((Y - v.alto) / RIQUADRO) - 1; r <= Math.floor((Y + v.basso) / RIQUADRO) + 1; r++) {
      // Più ci si avvicina, meno mondo entra in larghezza
      const lontano = Math.max(0, Math.min(1, (Y + v.basso - r * RIQUADRO) / (v.alto + v.basso))), lato = v.lato * (0.52 + 0.48 * lontano);
      const dentro = r >= Math.floor((Y - v.alto) / RIQUADRO) && r <= Math.floor((Y + v.basso) / RIQUADRO);
      const c0 = Math.floor((X - lato) / RIQUADRO), c1 = Math.floor((X + lato) / RIQUADRO);
      for (let c = c0 - 1; c <= c1 + 1; c++) (dentro && c >= c0 && c <= c1 ? visibili : attorno).push([c, r]);
    }
    const distanza = ([c, r]: [number, number]) => Math.hypot(c - cq, r - rq);
    const mancanti = visibili.filter((q) => !p.pronto(...q)).sort((a, b) => distanza(a) - distanza(b));
    if (!mancanti.length) avviato = true;
    preparaSuolo([...mancanti, ...attorno.filter((q) => !p.pronto(...q)).sort((a, b) => distanza(a) - distanza(b))], avviato ? TEMPO_SUOLO : TEMPO_AVVIO);
    const zc = Math.floor(X / ZONA_PX), zr = Math.floor(Y / ZONA_PX);
    if (avviato && zonaPreparata !== zc + "," + zr) {
      zonaPreparata = zc + "," + zr;
      daPreparare = [];
      for (let r = zr - 2; r <= zr + 2; r++) for (let c = zc - 2; c <= zc + 2; c++) daPreparare.push(...zona(c, r).oggetti);
      daPreparare = daPreparare.filter((o) => !posti.has(o.tipo + o.variante));
    }
    while (daPreparare.length) { const o = daPreparare.pop()!; if (!posti.has(o.tipo + o.variante)) { prendi(o.tipo, o.variante); break; } }

    // La foschia prende piano il colore del territorio
    const aria = sotterraneo() ? SOTTOTERRA : ARIA[zona(Math.floor(X / ZONA_PX), Math.floor(Y / ZONA_PX)).bioma];
    velo = velo.map((q, i) => (q ? q + (aria.velo[i] - q) * 0.01 : aria.velo[i]));

    p.inizia(X, Y, zoom, t % 6283, velo);
    p.disegnaSuolo(visibili);

    // Tutto ciò che sta in piedi, dal più lontano al più vicino
    seguiScia(aggiunte.scia, X, Y, t);
    const inPiedi: { y: number; o?: Oggetto; e?: Figura; q?: (typeof scia)[number]; meta?: Eroe; c?: Disegnabile }[] = disegnaEroe ? [{ y: Y + (aggiunte.alto ? SOPRA : 0) }] : []; // chi è salito su un sasso sta davanti al sasso
    if (disegnaEroe) for (const q of scia) inPiedi.push({ y: q.y - 1, q });
    // I cerchi stanno sul pelo dell'acqua, sotto a tutto ciò che è in piedi
    seguiAcqua(X, Y, t);
    if (disegnaEroe) for (const q of onde) {
      const k = (t - q.nato) / DURATA_ONDA, dove = cerchi[Math.min(cerchi.length - 1, Math.floor(k * cerchi.length))];
      if (q.forza) p.figura(dove, q.x, q.y, dove.w / 2, dove.h / 2, q.forza * (1 - k));
    }
    if (aggiunte.segnale) inPiedi.push({ y: Infinity, meta: aggiunte.segnale }); // sempre davanti a tutto
    const su = Y - v.alto - 20, giu = Y + v.basso + MARGINE_SOTTO;
    for (let r = Math.floor(su / ZONA_PX); r <= Math.floor(giu / ZONA_PX); r++) for (let c = Math.floor((X - v.lato - MARGINE) / ZONA_PX); c <= Math.floor((X + v.lato + MARGINE) / ZONA_PX); c++) {
      for (const o of zona(c, r).oggetti) if (o.y > su && o.y < giu && Math.abs(o.x - X) < v.lato + MARGINE) inPiedi.push({ y: o.y, o });
    }
    figuranti.riparti();
    for (const e of enemies) if (!e.vivo?.dentro) inPiedi.push({ y: (e.y + e.height / 2) * GRANA, e });
    const compagni = aggiunte.compagni ?? [];
    preparaCompagni(compagni);
    for (const c of compagni) inPiedi.push({ y: c.y * GRANA, c });
    inPiedi.sort((a, b) => a.y - b.y);

    for (const { y, o, e, q, meta, c } of inPiedi) {
      if (q && disegnoScia) {
        // La scia si allarga ai lati, sale un poco e svanisce
        const k = (t - q.nato) / DURATA_SCIA, { dove } = disegnoScia;
        p.figura(dove, q.x + (q.lato - 0.5) * (26 + k * 16) + Math.sin(t * 3 + q.lato * 9) * 2, y, dove.w / 2, dove.h, 0.95 * (1 - k * k), 0, 0, q.lato > 0.5, 3 + k * (10 + q.lato * 22));
      } else if (c) {
        const posto = postiCompagni.find((s) => s.id === c.id);
        if (posto?.turno) p.figura(posto.dove, c.x * GRANA, y, TELA_COMPAGNO.w / 2, TELA_COMPAGNO.piedi);
      } else if (meta) {
        const dove = particelle.get("segnale")!;
        p.figura(dove, meta.x * GRANA, meta.y * GRANA, dove.w / 2, dove.h, 1, 0, 0, false, ALTEZZA_SEGNALE + Math.sin(t * 3.4) * 7);
      } else if (o) {
        const { dove, ax, ay } = prendi(o.tipo, o.variante), m = MOSSO[o.tipo], spoglio = o.tipo === "albero" && o.variante === SPOGLIO;
        let vento = 0;
        if (m) {
          // Raffiche che attraversano il mondo, più un dondolio diverso per ogni pianta
          const raffica = Math.sin(t * 0.9 - o.x * 0.0035 - o.y * 0.0015) * 0.5 + 0.5;
          vento = m[0] * (raffica * raffica * 0.8 + Math.sin(t * (1.7 + (o.x % 7) * 0.12) + o.x) * 0.25) * (spoglio ? 0.4 : 1);
        }
        const copre = ALTI.has(o.tipo) && y > Y && y - ay < Y - 30 && Math.abs(o.x - X) < dove.w * 0.45;
        p.figura(dove, o.x, y, ax, ay, copre ? 0.45 : 1, vento, m && !spoglio ? m[1] : 0);
        // La pozione del calderone ribolle
        if (o.tipo === "postazione" && o.variante === CALDERONE) for (let i = 0; i < 4; i++) {
          const q = (t * 0.5 + i / 4) % 1, bolla = particelle.get("bolla")!;
          p.figura(bolla, o.x + Math.sin(i * 2.3 + Math.floor(t * 0.5 + i / 4)) * 13, y, bolla.w / 2, bolla.h, 1 - q, 0, 0, false, 40 + q * 22);
        }
        // Fumo dei comignoli: sbuffi che salgono e svaniscono nel vento
        const fuori = o.tipo === "casa" && o.x % 3 ? camino(o.variante) : null, sbuffo = particelle.get("fumo")!;
        if (fuori) for (let i = 0; i < FUMO; i++) {
          const q = (t * 0.22 + i / FUMO + (o.x % 11) / 11) % 1;
          p.figura(sbuffo, o.x + fuori.x + q * q * 34 + Math.sin(t + i * 2) * 3, y, sbuffo.w / 2, sbuffo.h, (copre ? 0.3 : 0.7) * (1 - q), 0, 0, false, fuori.y + q * 74);
        }
      } else if (e) {
        // Chi ha una routine si vede camminare e lavorare
        const vivo = e.vivo && y > su && y < giu && Math.abs(e.x * GRANA - X) < v.lato + MARGINE ? figuranti.prendi(e, Date.now()) : null;
        if (vivo) {
          p.figura(vivo.dove, e.x * GRANA, y, vivo.ax, vivo.ay);
          // Scintille a ogni colpo di martello
          if (vivo.colpo !== null) for (let i = 0; i < 7; i++) {
            const s = vivo.colpo, dove = particelle.get("scintilla")!, l = Math.sign(Math.sin(e.vivo!.ang)) || 1, a = i * 2.4;
            p.figura(dove, e.x * GRANA + l * 44 + Math.cos(a) * 62 * s, y, dove.w / 2, dove.h, 1 - s / 0.4, 0, 0, false, 42 + (40 + 60 * Math.abs(Math.sin(a))) * s - 260 * s * s);
          }
          continue;
        }
        const n = nemici[e.type];
        if (!n) { chiediNemico(e.type); continue; }
        p.figura(n.dove, e.x * GRANA, y, n.ax, n.ay, 1, e.strada ? Math.sin(e.strada / 5) * 2.5 : Math.sin(t * 1.4 + e.tana.x) * 0.8, 0, e.sinistra);
      } else if (disegnaEroe) {
        ctxEroe.clearRect(0, 0, TELA_EROE, TELA_EROE);
        disegnaEroe(ctxEroe, TELA_EROE / 2, PIEDI_EROE, acqua);
        p.copia(postoEroe, telaEroe);
        p.figura(postoEroe, X, Y, TELA_EROE / 2, PIEDI_EROE);
        for (const g of gocce) {
          const s = t - g.nato;
          p.figura(goccia, g.x + g.vx * s, g.y + g.vy * s, goccia.w / 2, goccia.h, 0.9 * (1 - s / DURATA_GOCCIA), 0, 0, false, Math.max(0, g.su * s - 240 * s * s));
        }
      }
    }

    // Nebbia che scivola lenta tra le vette
    for (let r = Math.floor((Y - v.alto) / PASSO_NUBI); r <= (Y + v.basso) / PASSO_NUBI + 1; r++) for (let c = Math.floor((X - v.lato) / PASSO_NUBI) - 1; c <= (X + v.lato) / PASSO_NUBI + 1; c++) {
      const s = grana(c, r, 403), x = (c + s) * PASSO_NUBI + Math.sin(t * 0.07 + s * 40) * 170, y = (r + grana(c, r, 404)) * PASSO_NUBI, h = altezza(x / CASELLA_PX, y / CASELLA_PX);
      if (s > 0.62 || h < NUBI_DA) continue;
      // Si apre attorno all'eroe, così non lo nasconde
      const vicino = Math.min(1, Math.max(0, Math.hypot(x - X, (y - Y) * 1.3) / 330 - 0.35)), n = prendiNube();
      p.figura(n, x, y, n.w / 2, n.h, Math.min(1, (h - NUBI_DA) / 4) * (0.68 + 0.2 * Math.sin(t * 0.23 + s * 30)) * vicino, 0, 0, s > 0.3, 36);
    }

    // Foglie, sabbia o neve portate dal vento
    const largo = v.lato * 2 + 80, alto = v.alto + v.basso + 80, dove = particelle.get(aria.particella)!, neve = aria.particella === "neve", lenta = aria.particella === "polline";
    for (let i = 0; i < PARTICELLE * aria.quante * (neve ? 3 : 1); i++) {
      const a = (i * 0.618034) % 1, b = (i * 0.754878) % 1, corsa = (lenta ? 12 : neve ? 35 : aria.particella === "sabbia" ? 210 : 70) * (0.7 + a * 0.6);
      const x = X + giro(a * largo * 7 + t * corsa - X, largo) - largo / 2, y = Y - v.alto - 40 + giro(b * alto * 5 + Math.sin(t * 0.5 + i) * 20 - Y, alto);
      const altezza = neve ? giro(b * 900 - t * 45, 240) : 12 + a * 70 + Math.sin(t * 1.9 + i * 2) * (lenta ? 6 : 14);
      p.figura(dove, x + Math.sin(t * 1.3 + i) * 8, y, dove.w / 2, dove.h, neve ? 0.9 : 0.55 + 0.35 * Math.sin(t + i), 0, 0, false, altezza);
    }
    p.finisci();
  }

  return { disegna };
}
