// ─────────────────────────────────────────────────────────────────────────────
// scorrimento.ts — fa scorrere elenchi e finestre col dito quando il gioco è disegnato girato
// ─────────────────────────────────────────────────────────────────────────────
// Il browser scorre solo nel verso dello schermo: a gioco girato lo si fa da qui.
// Le coordinate dei tocchi arrivano già convertite da rotazione.ts.

const SOGLIA = 6;        // pixel prima di capire il verso del dito
const FRENO = 0.95;      // quanta velocità resta a ogni fotogramma dopo aver lasciato il dito
const VELOCITA_MIN = 0.02; // pixel al millisecondo sotto cui si ferma

type Asse = "x" | "y";

// Dice se un elemento può scorrere lungo un asse
function scorre(e: Element, asse: Asse): boolean {
  const stile = getComputedStyle(e);
  const modo = asse === "y" ? stile.overflowY : stile.overflowX;
  if (modo !== "auto" && modo !== "scroll") return false;
  return asse === "y" ? e.scrollHeight > e.clientHeight : e.scrollWidth > e.clientWidth;
}

// Cerca l'elenco da far scorrere sotto il dito; si ferma su ciò che usa il dito in altro modo, come leva, mappa e cursori
function trovaElenco(partenza: EventTarget | null, asse: Asse): Element | null {
  for (let e = partenza instanceof Element ? partenza : null; e && e !== document.body; e = e.parentElement) {
    const tocco = getComputedStyle(e).touchAction;
    if (tocco !== "auto" && tocco !== "manipulation" && !tocco.includes(`pan-${asse}`)) return null;
    if (scorre(e, asse)) return e;
  }
  return null;
}

// Attiva lo scorrimento col dito, valido solo quando attivo() risponde vero
export function attivaScorrimento(attivo: () => boolean) {
  let elenco: Element | null = null;
  let asse: Asse | null = null;
  let inizio = { x: 0, y: 0 }, ultimo = 0, ora = 0, velocita = 0, giro = 0;

  // Sposta l'elenco e dice se si è mosso davvero
  const sposta = (quanto: number): boolean => {
    if (!elenco) return false;
    const campo = asse === "y" ? "scrollTop" : "scrollLeft";
    const prima = elenco[campo];
    elenco[campo] = prima + quanto;
    return elenco[campo] !== prima;
  };

  // Segna dove si appoggia il dito e ferma lo scorrimento in corso
  const appoggia = (e: TouchEvent) => {
    cancelAnimationFrame(giro);
    elenco = null; asse = null; velocita = 0;
    if (e.touches.length === 1) inizio = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  // Segue il dito
  const muovi = (e: TouchEvent) => {
    if (!attivo() || e.touches.length !== 1) return;
    const { clientX: x, clientY: y } = e.touches[0];
    if (!asse) {
      const dx = Math.abs(x - inizio.x), dy = Math.abs(y - inizio.y);
      if (Math.max(dx, dy) < SOGLIA) return;
      asse = dy >= dx ? "y" : "x";
      elenco = trovaElenco(e.target, asse);
      ultimo = asse === "y" ? y : x;
      ora = e.timeStamp;
    }
    if (!elenco) return;
    if (e.cancelable) e.preventDefault();
    const punto = asse === "y" ? y : x, passo = ultimo - punto, tempo = Math.max(1, e.timeStamp - ora);
    sposta(passo);
    velocita = velocita * 0.4 + (passo / tempo) * 0.6;
    ultimo = punto; ora = e.timeStamp;
  };

  // Lasciato il dito, l'elenco prosegue e rallenta
  const lascia = (e: TouchEvent) => {
    if (!elenco || e.timeStamp - ora > 80) return;
    let prima = performance.now();
    // Un fotogramma di scorrimento libero
    const prosegui = (adesso: number) => {
      const tempo = Math.min(40, Math.max(0, adesso - prima));
      prima = adesso;
      velocita *= Math.pow(FRENO, tempo / 16);
      if (Math.abs(velocita) < VELOCITA_MIN || (tempo > 0 && !sposta(velocita * tempo))) return;
      giro = requestAnimationFrame(prosegui);
    };
    giro = requestAnimationFrame(prosegui);
  };

  document.addEventListener("touchstart", appoggia, { capture: true, passive: true });
  document.addEventListener("touchmove", muovi, { capture: true, passive: false });
  document.addEventListener("touchend", lascia, { capture: true, passive: true });
}
