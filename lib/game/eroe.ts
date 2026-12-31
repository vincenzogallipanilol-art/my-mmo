// ─────────────────────────────────────────────────────────────
// EROE — tiene vivo il personaggio nel mondo: passo, direzione, freno e animazione da fermo
// Ogni disegno si fa una volta sola e resta in memoria, così il movimento è fluido anche sul telefono
// ─────────────────────────────────────────────────────────────

import type { Aspetto, Specie } from "../data/aspetto";
import { SCALA, TELA_H, TELA_W, TERRA, type Modello, type Posa, creaModello, disegnaCorpo } from "./corpo";
import { GRANA } from "./mondo";

const TAU = Math.PI * 2;
const DIREZIONI = 16;            // orientamenti del corpo disegnati in un giro completo
const FASI = 16;                 // disegni di una falcata completa
const PASSI_FERMO = 48;          // disegni dell'animazione da fermo
const DURATA_FERMO = 100;        // millisecondi di ogni disegno da fermo
const LIVELLI = 4;               // gradi tra fermo e piena velocità
const VELOCITA_PIENA = 2.47;     // unità per aggiornamento a cui il passo è completo
const IMMERSO = 24;              // quanto affonda al massimo nell'acqua bassa, in pixel
const MEMORIA = 640;             // disegni tenuti pronti al massimo
const MEMORIA_ALTRI = 128;       // lo stesso per gli altri giocatori, che possono essere molti

let ultimoNuovo = -1;             // momento dell'ultimo disegno creato per gli altri giocatori: al massimo uno per fotogramma

// Come si muove l'eroe adesso: velocità e direzione in unità del mondo, ora in millisecondi, quanto è immerso nell'acqua (da 0 a 1)
export type Moto = { vx: number; vy: number; dirX: number; dirY: number; tempoMs: number; acqua?: number; alto?: number }; // alto: pixel da terra, per salti e sassi
export type Eroe = { disegna: (ctx: CanvasRenderingContext2D, x: number, piedi: number, moto: Moto) => void };

// Dà un impulso morbido, da 0 a 1 e ritorno, tra due momenti dell'animazione
function impulso(k: number, da: number, a: number): number {
  return k <= da || k >= a ? 0 : Math.sin(((k - da) / (a - da)) * Math.PI);
}

// Descrive la posa da fermo: respira, muove coda e orecchie, sbatte le palpebre e si guarda attorno
export function posaFermo(specie: Specie, k: number): Posa {
  const th = (k / PASSI_FERMO) * TAU;
  return {
    fase: 0, corsa: 0, respiro: Math.sin(th * 2),
    coda: specie === "fennir" ? Math.sin(th * 3) * 0.85 + Math.sin(th) * 0.15 : Math.sin(th * 2) * 0.8 + Math.sin(th + 1) * 0.2,
    orecchie: [Math.max(impulso(k, 8, 13), impulso(k, 38, 42)), Math.max(impulso(k, 11, 16), impulso(k, 30, 34))],
    vento: Math.sin(th) * 0.9 + Math.sin(th * 2 + 1) * 0.5, sguardo: impulso(k, 24, 44) * 0.36 - impulso(k, 2, 18) * 0.2,
    chiusi: k === 20 || k === 21 || k === 45,
  };
}

// Descrive la posa in cammino: "fase" è il punto della falcata, "corsa" quanto è ampia
export function posaPasso(fase: number, corsa: number): Posa {
  const th = fase * TAU;
  return { fase, corsa, respiro: 0, coda: Math.sin(th) * 0.8, orecchie: [0.18 + 0.18 * Math.sin(th * 2), 0.18 - 0.18 * Math.sin(th * 2)], vento: Math.sin(th * 2) * 0.5 * corsa, sguardo: 0, chiusi: false };
}

// Trasforma un disegno in una tela pronta per il canvas
function inTela(m: Modello, dir: number, posa: Posa): HTMLCanvasElement {
  const t = disegnaCorpo(m, (dir / DIREZIONI) * TAU, posa), tela = document.createElement("canvas"), dati = new ImageData(TELA_W, TELA_H), px = new Uint32Array(dati.data.buffer);
  const colori = t.colori.map(([r, g, b], i) => (i ? ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0 : 0));
  for (let i = 0; i < px.length; i++) px[i] = colori[t.px[i]];
  tela.width = TELA_W; tela.height = TELA_H;
  tela.getContext("2d")?.putImageData(dati, 0, 0);
  return tela;
}

// Disegna mezzo giro di schiuma attorno alle gambe, dietro o davanti, a puntini irregolari che si muovono
function schiuma(ctx: CanvasRenderingContext2D, x: number, y: number, largo: number, davanti: boolean, tempoMs: number) {
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI + (davanti ? 0 : Math.PI), onda = Math.sin(i * 2.4 + tempoMs * 0.004), lato = largo + onda * 2;
    if (Math.sin(i * 4.7 + tempoMs * 0.0023) < -0.35) continue;
    ctx.fillStyle = onda > 0 ? "rgba(236,249,244,0.9)" : "rgba(141,195,198,0.85)";
    ctx.fillRect(Math.round((x + Math.cos(a) * lato) / 2) * 2, Math.round((y + Math.sin(a) * lato * 0.36) / 2) * 2, i % 3 ? 2 : 4, 2);
  }
}

// Crea l'eroe animato; va creato una volta sola e disegnato a ogni fotogramma.
// "leggero" è per gli altri giocatori: tiene meno disegni e non ne prepara in anticipo
export function creaEroe(specie: Specie, aspetto: Aspetto, leggero = false): Eroe {
  const modello = creaModello(specie, aspetto), pronti = new Map<string, HTMLCanvasElement>(), gamba = (modello.s.z.piedi - modello.s.z.anca) * SCALA;
  const falcata = 48 + gamba * 2;  // strada di una falcata completa: chi ha le gambe corte fa passi più fitti
  let angolo = 0, corsa = 0, fase = 0, precedente = 0, fermoDa = 0, prossimo = 0, riposa = false, ultima: HTMLCanvasElement | null = null;

  // Restituisce un disegno, creandolo la prima volta; i più vecchi lasciano il posto ai nuovi
  const prendi = (dir: number, livello: number, k: number) => {
    const chiave = `${dir}/${livello}/${k}`;
    let tela = pronti.get(chiave);
    if (tela) return tela;
    tela = inTela(modello, dir, livello ? posaPasso(k / FASI, livello / LIVELLI) : posaFermo(specie, k));
    if (pronti.size >= (leggero ? MEMORIA_ALTRI : MEMORIA)) pronti.delete(pronti.keys().next().value as string);
    pronti.set(chiave, tela);
    return tela;
  };

  // Prepara in anticipo la camminata, partendo dalle direzioni più vicine a quella attuale
  const anticipa = (dir: number) => {
    while (prossimo < DIREZIONI * FASI) {
      const n = prossimo++, giro = Math.floor(n / FASI), d = (dir + (giro % 2 ? 1 : -1) * Math.ceil(giro / 2) + DIREZIONI * 2) % DIREZIONI;
      if (!pronti.has(`${d}/${LIVELLI}/${n % FASI}`)) { prendi(d, LIVELLI, n % FASI); return; }
    }
  };

  // Disegna l'eroe immerso: la parte sotto la superficie si vede attraverso l'acqua, ondeggia e prende il suo colore
  const immerso = document.createElement("canvas");
  immerso.width = TELA_W; immerso.height = TELA_H;
  const ctxImmerso = immerso.getContext("2d");
  const disegnaImmerso = (ctx: CanvasRenderingContext2D, tela: HTMLCanvasElement, x: number, superficie: number, giu: number, tempoMs: number) => {
    if (!ctxImmerso) return;
    const linea = TERRA - giu, q = ctxImmerso, largo = 17 + corsa * 4;
    q.globalCompositeOperation = "source-over";
    q.clearRect(0, 0, TELA_W, TELA_H);
    q.drawImage(tela, 0, 0, TELA_W, linea, 0, 0, TELA_W, linea);
    for (let r = linea; r < TELA_H; r += 2) {
      const alto = Math.min(2, TELA_H - r);
      q.drawImage(tela, 0, r, TELA_W, alto, Math.round(Math.sin(r * 0.55 + tempoMs * 0.005) * 1.4), r, TELA_W, alto);
    }
    q.globalCompositeOperation = "source-atop";
    q.fillStyle = "rgba(58,114,144,0.5)";
    q.fillRect(0, linea, TELA_W, TELA_H);
    // Bagnato appena sopra la superficie e filo di luce dove l'acqua tocca il corpo
    q.fillStyle = "rgba(20,34,60,0.28)";
    q.fillRect(0, linea - 5, TELA_W, 5);
    q.fillStyle = "rgba(216,239,230,0.85)";
    for (let c = 0; c < TELA_W; c += 2) q.fillRect(c, linea + Math.round(Math.sin(c * 0.3 + tempoMs * 0.006)), 2, 2);
    // Più si scende, meno si vede
    q.globalCompositeOperation = "destination-out";
    const velo = q.createLinearGradient(0, linea, 0, linea + 26);
    velo.addColorStop(0, "rgba(0,0,0,0.2)"); velo.addColorStop(1, "rgba(0,0,0,0.8)");
    q.fillStyle = velo;
    q.fillRect(0, linea + 2, TELA_W, TELA_H);

    ctx.fillStyle = "rgba(27,51,80,0.3)";
    ctx.beginPath(); ctx.ellipse(x, superficie + 3, 25, 9, 0, 0, TAU); ctx.fill();
    schiuma(ctx, x, superficie, largo, false, tempoMs);
    ctx.drawImage(immerso, x - TELA_W / 2, superficie - linea);
    schiuma(ctx, x, superficie, largo, true, tempoMs);
  };

  // Aggiorna passo e orientamento, poi disegna ombra e personaggio con i piedi nel punto dato
  const disegna = (ctx: CanvasRenderingContext2D, x: number, piedi: number, { vx, vy, dirX, dirY, tempoMs, acqua = 0, alto = 0 }: Moto) => {
    const dt = precedente ? Math.max(0, Math.min(60, tempoMs - precedente)) : 0, v = Math.hypot(vx, vy);
    precedente = tempoMs;

    // Il passo si allunga e si accorcia con dolcezza e avanza con la strada fatta davvero
    corsa += ((v > 0.05 ? Math.min(1, 0.35 + (v / VELOCITA_PIENA) * 0.65) : 0) - corsa) * (1 - Math.exp(-dt / 80));
    fase = (fase + (v * GRANA * 0.06 * dt) / falcata) % 1;

    // Il corpo ruota verso la direzione di marcia per la via più breve
    if (dirX || dirY) {
      const giro = Math.atan2(Math.sin(Math.atan2(dirX, dirY) - angolo), Math.cos(Math.atan2(dirX, dirY) - angolo));
      angolo += giro * (1 - Math.exp(-dt / 75));
    }

    const dir = ((Math.round((angolo / TAU) * DIREZIONI) % DIREZIONI) + DIREZIONI) % DIREZIONI, livello = Math.round(corsa * LIVELLI);
    if (livello) fermoDa = tempoMs;
    const k = livello ? Math.floor(fase * FASI) % FASI : Math.floor((tempoMs - fermoDa) / DURATA_FERMO) % PASSI_FERMO, nuovo = !pronti.has(`${dir}/${livello}/${k}`);
    // Se in questo fotogramma è già nato un disegno, un altro giocatore tiene ancora per un attimo quello di prima
    const tela = leggero && nuovo && ultima && ultimoNuovo === tempoMs ? ultima : prendi(dir, livello, k);
    if (leggero && nuovo && tela !== ultima) ultimoNuovo = tempoMs;
    ultima = tela;

    const giu = Math.round(acqua * Math.min(IMMERSO, gamba * 0.62));
    if (giu > 1 && alto < 4) disegnaImmerso(ctx, tela, x, piedi, giu, tempoMs);
    else {
      ctx.fillStyle = "rgba(230,161,92,0.45)";
      ctx.beginPath();
      // Saltando l'ombra resta a terra e si stringe
      const stringi = 1 - Math.min(0.45, alto / 110);
      ctx.ellipse(x, piedi - 3, 29 * stringi, 10 * stringi, 0, 0, TAU);
      ctx.fill();
      ctx.drawImage(tela, x - TELA_W / 2, Math.round(piedi - TERRA - alto));
    }

    // Un disegno in anticipo ogni due fotogrammi, mai insieme a uno che serviva subito
    riposa = !riposa;
    if (!leggero && !nuovo && !riposa) anticipa(dir);
  };
  return { disegna };
}
