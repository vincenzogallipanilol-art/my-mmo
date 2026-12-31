// ─────────────────────────────────────────────────────────────
// STRADE — come andare a piedi da un punto all'altro girando attorno agli ostacoli:
// serve alla freccia guida e agli NPC che camminano
// ─────────────────────────────────────────────────────────────

import { casella } from "./mondo";

export type Punto = { x: number; y: number }; // in caselle

export const LATI: Punto[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const CASELLE_STRADA = 250000; // caselle esplorate al massimo per trovare la strada
const PEZZO = 40;             // caselle esplorate tra una pausa e l'altra
const RAGGIO_META = 160;      // caselle attorno a un punto toccato in cui si cerca dove poggiare i piedi
export const LARGO = 100000;  // moltiplicatore per scrivere una casella in un solo numero

// Dice se una casella si attraversa senza urtare nulla
export function libera(c: number, r: number): boolean {
  const q = casella(c, r);
  return q === 0 || q === 2;
}

// Trova il punto calpestabile più vicino a uno toccato sulla mappa, allargandosi ad anello; se non c'è lascia il punto com'è
export function puntoCalpestabile(p: Punto): Punto {
  const c = Math.floor(p.x), r = Math.floor(p.y);
  for (let raggio = 0; raggio <= RAGGIO_META; raggio++) {
    let migliore: Punto | null = null, minima = Infinity;
    for (let i = -raggio; i <= raggio; i++) for (const [dc, dr] of [[i, -raggio], [i, raggio], [-raggio, i], [raggio, i]]) {
      const d = Math.hypot(dc, dr);
      if (d < minima && libera(c + dc, r + dr)) { minima = d; migliore = { x: c + dc + 0.5, y: r + dr + 0.5 }; }
    }
    if (migliore) return migliore;
  }
  return p;
}

// Cerca la strada tra due punti un pezzo alla volta: si ferma ogni tanto, così il gioco non rallenta.
// Alla fine dà le caselle da percorrere; se la meta è irraggiungibile, o oltre il limite di caselle, arriva dove riesce ad avvicinarsi di più
export function* cercaStrada(da: Punto, meta: Punto, limite = CASELLE_STRADA): Generator<void, Punto[]> {
  const mc = Math.floor(meta.x), mr = Math.floor(meta.y), inizio = Math.floor(da.y) * LARGO + Math.floor(da.x);
  const stima = (c: number, r: number) => Math.hypot(c - mc, r - mr);
  const prima = new Map<number, number>(), costo = new Map<number, number>([[inizio, 0]]);
  // Mucchio ordinato: davanti sta sempre la casella più promettente
  const mucchio: [number, number][] = [];
  const metti = (v: number, k: number) => {
    let i = mucchio.push([v, k]) - 1;
    while (i > 0) { const su = (i - 1) >> 1; if (mucchio[su][0] <= mucchio[i][0]) break; [mucchio[su], mucchio[i]] = [mucchio[i], mucchio[su]]; i = su; }
  };
  const togli = (): number => {
    const k = mucchio[0][1], ultimo = mucchio.pop()!;
    if (mucchio.length) {
      mucchio[0] = ultimo;
      for (let i = 0; ;) {
        let m = i;
        for (const f of [2 * i + 1, 2 * i + 2]) if (f < mucchio.length && mucchio[f][0] < mucchio[m][0]) m = f;
        if (m === i) break;
        [mucchio[m], mucchio[i]] = [mucchio[i], mucchio[m]]; i = m;
      }
    }
    return k;
  };
  let arrivo = inizio, minima = stima(inizio % LARGO, Math.floor(inizio / LARGO));
  metti(minima, inizio);
  for (let giri = 1; mucchio.length && giri < limite; giri++) {
    if (giri % PEZZO === 0) yield;
    const k = togli(), c = k % LARGO, r = Math.floor(k / LARGO), h = stima(c, r);
    if (h < minima) { minima = h; arrivo = k; }
    if (h < 1.5) break;
    for (const l of LATI) {
      const nc = c + l.x, nr = r + l.y, n = nr * LARGO + nc, g = costo.get(k)! + 1;
      if (nc < 0 || nr < 0 || !libera(nc, nr) || g >= (costo.get(n) ?? Infinity)) continue;
      costo.set(n, g); prima.set(n, k);
      metti(g + stima(nc, nr) * 1.4, n);
    }
  }
  const strada: Punto[] = [];
  for (let k: number | undefined = arrivo; k !== undefined; k = prima.get(k)) strada.push({ x: (k % LARGO) + 0.5, y: Math.floor(k / LARGO) + 0.5 });
  return strada.reverse();
}

// Dice se tra due punti si passa in linea retta
export function inVista(a: Punto, b: Punto): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 3);
  for (let i = 1; i <= n; i++) if (!libera(Math.floor(a.x + ((b.x - a.x) * i) / n), Math.floor(a.y + ((b.y - a.y) * i) / n))) return false;
  return true;
}
