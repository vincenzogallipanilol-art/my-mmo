// ─────────────────────────────────────────────────────────────
// GUIDA — ciò che si disegna attorno all'eroe: freccia verso la meta, fumetto e movimenti delle emote
// ─────────────────────────────────────────────────────────────

export type Emote = { id: string; nome: string; emoji: string; durata: number };

export const EMOTE: Emote[] = [
  { id: "saluto", nome: "Saluta", emoji: "👋", durata: 2600 },
  { id: "ballo", nome: "Balla", emoji: "🎶", durata: 6000 },
  { id: "esulta", nome: "Esulta", emoji: "🎉", durata: 3000 },
  { id: "risata", nome: "Ridi", emoji: "😂", durata: 2600 },
  { id: "tristezza", nome: "Triste", emoji: "😢", durata: 3000 },
  { id: "cuore", nome: "Cuore", emoji: "❤️", durata: 2800 },
];

const GIRO_X = 72, GIRO_Y = 21;   // semiassi dell'anello su cui gira la freccia, attorno ai piedi
const SCHIACCIA = 0.5;           // la freccia è stesa a terra, quindi più bassa che larga
const SOPRA = 150;                // altezza del fumetto sopra i piedi, in pixel disegnati

// Movimento del corpo durante un'emote: quanto si sposta, dove guarda e quanto muove gli arti
export type Mossa = { dx: number; dy: number; dirX?: number; dirY?: number; passo: number };

// Calcola il movimento di un'emote dopo "ms" millisecondi
export function mossaEmote(id: string, ms: number): Mossa {
  const t = ms / 1000;
  if (id === "ballo") return { dx: Math.sin(t * 5) * 7, dy: -Math.abs(Math.sin(t * 7)) * 7, dirX: Math.sin(t * 2.6), dirY: Math.cos(t * 2.6), passo: 1.7 };
  if (id === "esulta") return { dx: 0, dy: -Math.abs(Math.sin(t * 6)) * 24, dirX: 0, dirY: 1, passo: 0 };
  if (id === "risata") return { dx: 0, dy: -Math.abs(Math.sin(t * 16)) * 3, dirX: 0.2, dirY: 1, passo: 0 };
  if (id === "tristezza") return { dx: 0, dy: 0, dirX: 0.8, dirY: 1, passo: 0 };
  return { dx: Math.sin(t * 6) * 3, dy: 0, dirX: Math.sin(t * 6) * 0.35, dirY: 1, passo: 0 };
}

// Disegna a terra la freccia dorata verso la meta; dx e dy sono la distanza da percorrere
export function disegnaFreccia(ctx: CanvasRenderingContext2D, x: number, piedi: number, dx: number, dy: number, ora: number) {
  const a = Math.atan2(dy, dx), spinta = 1 + Math.sin(ora / 190) * 0.05;
  ctx.save();
  ctx.translate(x + Math.cos(a) * GIRO_X * spinta, piedi - 5 + Math.sin(a) * GIRO_Y * spinta);
  ctx.scale(1, SCHIACCIA);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(29, 0); ctx.lineTo(-17, -27); ctx.lineTo(-7, 0); ctx.lineTo(-17, 27); ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineWidth = 6; ctx.strokeStyle = "#3A2606"; ctx.stroke();
  ctx.fillStyle = "#FFD25A"; ctx.fill();
  ctx.restore();
}

// Disegna il fumetto dell'emote sopra la testa: compare con un piccolo salto e poi svanisce
export function disegnaFumetto(ctx: CanvasRenderingContext2D, x: number, piedi: number, emote: Emote, ms: number) {
  const entra = Math.min(1, ms / 180), esce = Math.min(1, Math.max(0, (emote.durata - ms) / 300)), k = entra * (1.15 - 0.15 * entra);
  ctx.save();
  ctx.globalAlpha = esce;
  ctx.translate(x, piedi - SOPRA + Math.sin(ms / 260) * 2);
  ctx.scale(k, k);
  ctx.fillStyle = "#FBF6E6"; ctx.strokeStyle = "#3A2606"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(0, 29); ctx.lineTo(6, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillRect(-5, 14, 10, 6);
  ctx.font = "24px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#000000"; ctx.fillText(emote.emoji, 0, 2);
  ctx.restore();
}
