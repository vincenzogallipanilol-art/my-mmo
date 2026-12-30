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
const MEMORIA = 640;             // disegni tenuti pronti al massimo

// Come si muove l'eroe adesso: velocità e direzione in unità del mondo, ora in millisecondi
export type Moto = { vx: number; vy: number; dirX: number; dirY: number; tempoMs: number };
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

// Crea l'eroe animato; va creato una volta sola e disegnato a ogni fotogramma
export function creaEroe(specie: Specie, aspetto: Aspetto): Eroe {
  const modello = creaModello(specie, aspetto), pronti = new Map<string, HTMLCanvasElement>(), gamba = (modello.s.z.piedi - modello.s.z.anca) * SCALA;
  const falcata = 48 + gamba * 2;  // strada di una falcata completa: chi ha le gambe corte fa passi più fitti
  let angolo = 0, corsa = 0, fase = 0, precedente = 0, fermoDa = 0, prossimo = 0, riposa = false;

  // Restituisce un disegno, creandolo la prima volta; i più vecchi lasciano il posto ai nuovi
  const prendi = (dir: number, livello: number, k: number) => {
    const chiave = `${dir}/${livello}/${k}`;
    let tela = pronti.get(chiave);
    if (tela) return tela;
    tela = inTela(modello, dir, livello ? posaPasso(k / FASI, livello / LIVELLI) : posaFermo(specie, k));
    if (pronti.size >= MEMORIA) pronti.delete(pronti.keys().next().value as string);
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

  // Aggiorna passo e orientamento, poi disegna ombra e personaggio con i piedi nel punto dato
  const disegna = (ctx: CanvasRenderingContext2D, x: number, piedi: number, { vx, vy, dirX, dirY, tempoMs }: Moto) => {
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
    const k = livello ? Math.floor(fase * FASI) % FASI : Math.floor((tempoMs - fermoDa) / DURATA_FERMO) % PASSI_FERMO, nuovo = !pronti.has(`${dir}/${livello}/${k}`), tela = prendi(dir, livello, k);

    ctx.fillStyle = "rgba(230,161,92,0.45)";
    ctx.beginPath();
    ctx.ellipse(x, piedi - 3, 29, 10, 0, 0, TAU);
    ctx.fill();
    ctx.drawImage(tela, x - TELA_W / 2, piedi - TERRA);

    // Un disegno in anticipo ogni due fotogrammi, mai insieme a uno che serviva subito
    riposa = !riposa;
    if (!nuovo && !riposa) anticipa(dir);
  };
  return { disegna };
}
