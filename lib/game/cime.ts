// ─────────────────────────────────────────────────────────────
// CIME — disegna le montagne: un rilievo vero, con creste e canaloni, illuminato dall'alto a sinistra
// ─────────────────────────────────────────────────────────────

import { TAVOLOZZA, caso, contorna, grana, macchie, tono, vuota, type Figura, type Rampa } from "./natura";

// Crea una montagna larga "largo" e alta "alto" pixel; neve va da 0 (nessuna) a 1 (tutta bianca)
function cima(seme: number, largo: number, alto: number, col: Rampa, piede: Rampa, neve: number): Figura {
  const a = caso(seme), R = largo / 2 - 20, D = largo * 0.17, f = vuota(largo, alto + Math.ceil(D * 2) + 34, alto + Math.ceil(D * 2) + 22);
  const W = largo, V = Math.ceil(D * 2) + 26, base = f.ay, h = new Float32Array(W * V);
  // Una vetta principale fuori centro, un'altra quasi alta uguale e contrafforti più bassi: un massiccio, non un cono
  const lato = a() < 0.5 ? -1 : 1, sp = 0.1 + a() * 0.16;
  const vette = [[-lato * sp, -0.1, 0.8, 1], [lato * (0.3 + a() * 0.14), 0.1, 0.6, 0.62 + a() * 0.22], [-lato * (0.5 + a() * 0.1), 0.2, 0.46, 0.4 + a() * 0.16], [lato * 0.62, 0.15, 0.36, 0.3], [(a() - 0.5) * 0.6, 0.5, 0.46, 0.3 + a() * 0.1]];
  for (let v = 0; v < V; v += 2) for (let u = 0; u < W; u += 2) {
    const x = (u - W / 2) / R, y = (v - V / 2) / D;
    // I bordi sono mossi, così la base non è un ovale perfetto
    const mx = x + (macchie(u, v * 2, 46, seme) - 0.5) * 0.12, my = y + (macchie(u, v * 2, 40, seme + 1) - 0.5) * 0.14;
    let m = 0;
    for (const [cx, cy, r, q] of vette) m = Math.max(m, q * Math.pow(Math.max(0, 1 - Math.hypot((mx - cx) / r, (my - cy) / (r + 0.15))), 1.08));
    const cresta = (p: number, s: number) => 1 - Math.abs(macchie(u, v * 1.7, p, s) * 2 - 1);
    h[v * W + u] = m <= 0 ? 0 : alto * m * (0.44 + cresta(84, seme + 2) * 0.34 + cresta(36, seme + 3) * 0.2 + cresta(14, seme + 4) * 0.07);
  }
  // I punti saltati prendono la media dei vicini: metà del lavoro, stesso risultato
  for (let v = 0; v < V; v += 2) for (let u = 1; u < W - 1; u += 2) h[v * W + u] = (h[v * W + u - 1] + h[v * W + u + 1]) / 2;
  for (let v = 1; v < V - 1; v += 2) for (let u = 0; u < W; u++) h[v * W + u] = (h[(v - 1) * W + u] + h[(v + 1) * W + u]) / 2;
  // Dal fondo al primo piano, ogni punto copre ciò che gli sta dietro
  for (let v = 1; v < V - 1; v++) for (let u = 1; u < W - 1; u++) {
    const i = v * W + u, q = h[i];
    if (q <= 0.5) continue;
    const dx = (h[i + 1] - h[i - 1]) / 2, dy = (h[i + W] - h[i - W]) / 2, n = Math.hypot(dx, dy, 1.3);
    const luce = (dx * 0.6 + -dy * 0.12 + 1.3 * 0.62) / n, ripido = 1 - 1.3 / n;
    const Y = Math.round(base - V + v - q), sotto = Math.round(base - V + v - h[i + W]);
    const grigio = 0.34 + luce * 0.5 + (macchie(u, Y, 6, seme + 5) - 0.5) * 0.16 + (grana(u, Y, seme) - 0.5) * 0.05;
    let c = col[tono(grigio)];
    const quota = q / alto + (macchie(u, v * 2, 26, seme + 6) - 0.5) * 0.3;
    if (neve && quota > 1 - neve * 0.95 && ripido < 0.86 + neve * 0.12) c = TAVOLOZZA.neve[Math.max(1, Math.min(5, tono(grigio + 0.26)))];
    else if (q < 8 + macchie(u, v, 14, seme + 7) * 46 && macchie(u, Y, 7, seme + 8) > 0.4) c = piede[Math.max(1, tono(grigio) - 1)];
    for (let y = Math.min(Y, sotto - 1); y <= Math.max(Y, sotto); y++) if (y >= 0 && y < f.h) f.px[y * W + u] = c;
  }
  contorna(f);
  // Ombra a terra lungo tutta la base, verso destra
  for (let u = 12; u < W; u++) for (let v = V - 1; v > V / 2; v--) if (h[v * W + u - 12] > 0.5) {
    for (let k = -14; k < 8; k++) { const i = (base - V + v + k) * W + u; if (i < f.px.length && !f.px[i] && (k < 5 || (u + k) % 2)) f.px[i] = 0x601c0f0d; }
    break;
  }
  return f;
}

const { roccia, rocciaBruna, rocciaRossa, erba, terra, neve, secca } = TAVOLOZZA;

// Montagne per territorio: 0-3 grigie, 4-7 innevate, 8-11 rosse, 12-15 brune; per ogni gruppo due grandi, una media e una piccola
export const CIME = {
  cima: [
    () => cima(301, 560, 430, roccia, erba, 0.3), () => cima(313, 560, 370, roccia, erba, 0.16), () => cima(302, 430, 290, roccia, erba, 0), () => cima(303, 310, 190, roccia, erba, 0),
    () => cima(304, 560, 440, roccia, neve, 0.62), () => cima(314, 560, 380, roccia, neve, 0.7), () => cima(305, 430, 300, roccia, neve, 0.62), () => cima(306, 310, 200, roccia, neve, 0.7),
    () => cima(307, 560, 360, rocciaRossa, terra, 0), () => cima(315, 560, 310, rocciaRossa, terra, 0), () => cima(308, 430, 250, rocciaRossa, terra, 0), () => cima(309, 310, 170, rocciaRossa, terra, 0),
    () => cima(310, 560, 400, rocciaBruna, secca, 0.14), () => cima(316, 560, 350, rocciaBruna, secca, 0), () => cima(311, 430, 270, rocciaBruna, secca, 0), () => cima(312, 310, 180, rocciaBruna, secca, 0),
  ],
};
