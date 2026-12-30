// ─────────────────────────────────────────────────────────────
// FOTO — compone le immagini della modalità foto: il mondo o il ritratto, con cornice, nome e segno
// ─────────────────────────────────────────────────────────────

import type { Aspetto, Specie } from "../data/aspetto";
import { ELEMENTO_POPOLO, popoloDi } from "../data/popoli";
import { segnoDi, stelleAccese } from "../data/zodiaco";
import { ritrattoPng } from "./ritratto";

const LARGA = 1080, ALTA = 1350;  // misure dell'immagine finale
const FASCIA = 190;               // altezza della fascia con il nome
const ORO = "#E2B85A";

export type Soggetto = { nome: string; livello: number; specie: Specie; aspetto: Aspetto; luogo: string };

// Carica un'immagine
function carica(src: string): Promise<HTMLImageElement> {
  return new Promise((bene, male) => { const i = new window.Image(); i.onload = () => bene(i); i.onerror = male; i.src = src; });
}

// Disegna la costellazione del segno in un riquadro quadrato; le stelle ancora spente restano tenui
function costellazione(ctx: CanvasRenderingContext2D, s: Soggetto, x: number, y: number, lato: number) {
  const segno = segnoDi(popoloDi(s.specie)?.segno);
  if (!segno) return;
  const { accese } = stelleAccese(segno, s.livello), k = lato / 100;
  for (const [a, b] of segno.cielo.linee) {
    const [x1, y1] = segno.cielo.stelle[a], [x2, y2] = segno.cielo.stelle[b];
    ctx.strokeStyle = a < accese && b < accese ? "rgba(255,226,150,0.75)" : "rgba(255,255,255,0.16)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + x1 * k, y + y1 * k); ctx.lineTo(x + x2 * k, y + y2 * k); ctx.stroke();
  }
  segno.cielo.stelle.forEach(([a, b], i) => {
    ctx.fillStyle = i < accese ? "#FFF3C4" : "rgba(255,255,255,0.35)";
    ctx.shadowColor = "#FFD86B"; ctx.shadowBlur = i < accese ? 26 : 0;
    ctx.beginPath(); ctx.arc(x + a * k, y + b * k, i < accese ? 11 : 7, 0, Math.PI * 2); ctx.fill();
  });
  ctx.shadowBlur = 0;
}

// Aggiunge cornice dorata e fascia con nome, popolo, segno, livello e luogo
function firma(ctx: CanvasRenderingContext2D, s: Soggetto) {
  const popolo = popoloDi(s.specie), y = ALTA - FASCIA;
  const sfumo = ctx.createLinearGradient(0, y - 110, 0, ALTA);
  sfumo.addColorStop(0, "rgba(8,7,14,0)"); sfumo.addColorStop(0.5, "rgba(8,7,14,0.88)"); sfumo.addColorStop(1, "rgba(8,7,14,0.96)");
  ctx.fillStyle = sfumo; ctx.fillRect(0, y - 110, LARGA, FASCIA + 110);
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#FFE9B0"; ctx.font = "78px AlmendraSC, Georgia, serif";
  ctx.fillText(s.nome, LARGA / 2, y + 62, LARGA - 140);
  ctx.fillStyle = "#EDE6D6"; ctx.font = "34px Georgia, serif";
  ctx.fillText([popolo && `${popolo.nome}, ${popolo.segno} ${popolo.simbolo}`, `Livello ${s.livello}`, s.luogo].filter(Boolean).join("   "), LARGA / 2, y + 122, LARGA - 120);
  ctx.strokeStyle = ORO; ctx.lineWidth = 6; ctx.strokeRect(24, 24, LARGA - 48, ALTA - 48);
  ctx.lineWidth = 2; ctx.strokeRect(38, 38, LARGA - 76, ALTA - 76);
}

// Compone la foto: dal mondo se si passa lo scatto, altrimenti il ritratto a figura intera sotto la propria costellazione
export async function componiFoto(s: Soggetto, scatto: string | null): Promise<string> {
  const tela = document.createElement("canvas"), ctx = tela.getContext("2d")!;
  tela.width = LARGA; tela.height = ALTA;
  if (scatto) {
    const i = await carica(scatto), k = Math.max(LARGA / i.width, ALTA / i.height);
    ctx.drawImage(i, (LARGA - i.width * k) / 2, (ALTA - i.height * k) / 2, i.width * k, i.height * k);
  } else {
    const popolo = popoloDi(s.specie), notte = ctx.createRadialGradient(LARGA / 2, 620, 80, LARGA / 2, 620, 980);
    notte.addColorStop(0, popolo ? ELEMENTO_POPOLO[popolo.elemento].colore + "AA" : "#3A3550"); notte.addColorStop(0.45, "#1C2038"); notte.addColorStop(1, "#090A14");
    ctx.fillStyle = "#0B0C18"; ctx.fillRect(0, 0, LARGA, ALTA);
    ctx.fillStyle = notte; ctx.fillRect(0, 0, LARGA, ALTA);
    // Cielo lontano, sempre uguale
    for (let n = 0; n < 120; n++) { ctx.fillStyle = `rgba(255,255,255,${0.12 + ((n * 0.37) % 1) * 0.35})`; ctx.fillRect((n * 0.618 % 1) * LARGA, (n * 0.755 % 1) * ALTA, 3, 3); }
    costellazione(ctx, s, 110, 80, 860);
    const i = await carica(ritrattoPng(s.specie, s.aspetto)), k = Math.floor((ALTA - 330) / i.height);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath(); ctx.ellipse(LARGA / 2, 210 + i.height * k - 6, 250, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(i, (LARGA - i.width * k) / 2, 210, i.width * k, i.height * k);
  }
  firma(ctx, s);
  return tela.toDataURL("image/jpeg", 0.92);
}
