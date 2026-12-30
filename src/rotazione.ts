// ─────────────────────────────────────────────────────────────────────────────
// rotazione.ts — verticale o orizzontale, scelto dal giocatore nel menu di gioco
// ─────────────────────────────────────────────────────────────────────────────
// Prima chiede al telefono di girare lo schermo. Se il telefono non lo permette,
// il gioco si disegna girato di 90 gradi: funziona ovunque, basta tenere il telefono di lato.

import { useEffect } from "react";
import { Platform } from "react-native";
import { creaPreferenza } from "@/src/preferenze";
import { attivaScorrimento } from "@/src/scorrimento";

const WEB = Platform.OS === "web" && typeof document !== "undefined";
const ATTESA_GIRO = 700; // millisecondi concessi al telefono per girare lo schermo

// "no" = verticale, "si" = schermo girato dal telefono, "disegno" = gioco disegnato girato
const scelta = creaPreferenza<"no" | "si" | "disegno">("gioco-orizzontale", ["no", "si", "disegno"], "no");

let girato = false;         // vero mentre il gioco è disegnato girato
let aSchermoIntero = false; // vero se lo schermo intero l'ha aperto il gioco per poter ruotare

// Dice al menu se il giocatore ha scelto l'orizzontale
export function useSceltaOrizzontale(): boolean {
  return scelta.usa() !== "no";
}

// Misure vere della pagina, senza contare la tastiera
function pagina() {
  return { w: document.documentElement.clientWidth, h: document.documentElement.clientHeight };
}

// Vero se il telefono tiene la pagina in orizzontale per conto suo
function paginaOrizzontale(): boolean {
  const { w, h } = pagina();
  return w > h;
}

// Sostituisce la lettura di una misura del browser con una che tiene conto del gioco girato
function correggi(oggetto: object, nome: string, calcola: () => number) {
  let proprietario: any = oggetto;
  while (proprietario && !Object.getOwnPropertyDescriptor(proprietario, nome)) proprietario = Object.getPrototypeOf(proprietario);
  const lettura = proprietario && Object.getOwnPropertyDescriptor(proprietario, nome)?.get;
  if (!lettura) return;
  Object.defineProperty(oggetto, nome, {
    configurable: true,
    get() {
      return girato ? calcola() : lettura.call(this);
    },
    set(valore) {
      Object.defineProperty(this, nome, { configurable: true, writable: true, value: valore });
    },
  });
}

// Fa vedere al resto del gioco uno schermo orizzontale: misure, tocchi e posizioni sono già convertiti
function preparaConversioni() {
  const vista = window.visualViewport;
  if (vista) {
    const lettura = (nome: string) => Object.getOwnPropertyDescriptor(Object.getPrototypeOf(vista), nome)?.get;
    const larghezza = lettura("width"), altezza = lettura("height");
    if (larghezza && altezza) {
      Object.defineProperty(vista, "width", { configurable: true, get: () => (girato ? pagina().h : larghezza.call(vista)) });
      Object.defineProperty(vista, "height", { configurable: true, get: () => (girato ? pagina().w : altezza.call(vista)) });
    }
  }
  correggi(window, "innerWidth", () => pagina().h);
  correggi(window, "innerHeight", () => pagina().w);

  // Un tocco nel punto (X, Y) dello schermo cade nel punto (Y, larghezza - X) del gioco girato
  for (const tipo of [window.MouseEvent, (window as any).Touch]) {
    if (!tipo) continue;
    for (const [orizzontale, verticale] of [["clientX", "clientY"], ["pageX", "pageY"], ["x", "y"]]) {
      const x = Object.getOwnPropertyDescriptor(tipo.prototype, orizzontale)?.get;
      const y = Object.getOwnPropertyDescriptor(tipo.prototype, verticale)?.get;
      if (!x || !y) continue;
      Object.defineProperty(tipo.prototype, orizzontale, { configurable: true, get() { return girato ? y.call(this) : x.call(this); } });
      Object.defineProperty(tipo.prototype, verticale, { configurable: true, get() { return girato ? pagina().w - x.call(this) : y.call(this); } });
    }
  }

  const riquadro = Element.prototype.getBoundingClientRect;
  // Posizione di un elemento, letta come se lo schermo fosse orizzontale
  Element.prototype.getBoundingClientRect = function () {
    const r = riquadro.call(this);
    return girato ? new DOMRect(r.top, pagina().w - r.right, r.height, r.width) : r;
  };
}

// Applica o toglie il disegno girato, in base alla scelta e a come sta la pagina
function aggiornaDisegno() {
  const serve = scelta.leggi() === "disegno" && !paginaOrizzontale();
  const { w, h } = pagina();
  const stile = document.body.style;
  if (serve) {
    stile.position = "fixed";
    stile.top = stile.left = "0";
    stile.width = `${h}px`;
    stile.height = `${w}px`;
    stile.transformOrigin = "0 0";
    stile.transform = `translateX(${w}px) rotate(90deg)`;
  } else if (girato) {
    for (const nome of ["position", "top", "left", "width", "height", "transform-origin", "transform"]) stile.removeProperty(nome);
  }
  if (serve === girato) return;
  girato = serve;
  // Avvisa tutte le schermate che le misure sono cambiate
  window.visualViewport?.dispatchEvent(new Event("resize"));
  window.dispatchEvent(new Event("resize"));
}

// Aspetta che il telefono abbia davvero girato la pagina
function attendiGiro(): Promise<boolean> {
  return new Promise((fine) => {
    const inizio = Date.now();
    // Controlla a intervalli brevi se la pagina è diventata orizzontale
    const controlla = () => {
      if (paginaOrizzontale()) fine(true);
      else if (Date.now() - inizio > ATTESA_GIRO) fine(false);
      else setTimeout(controlla, 50);
    };
    controlla();
  });
}

// Chiede al telefono di bloccare lo schermo in orizzontale; falso se rifiuta o se non lo gira
async function bloccaOrizzontale(): Promise<boolean> {
  try {
    // La risposta può non arrivare mai: conta solo se la pagina si gira
    return await Promise.race([
      (screen.orientation as any).lock("landscape").then(attendiGiro),
      new Promise<boolean>((fine) => setTimeout(() => fine(paginaOrizzontale()), ATTESA_GIRO * 2)),
    ]);
  } catch {
    return false;
  }
}

// Gira lo schermo del telefono; se serve apre prima lo schermo intero
async function giraTelefono(): Promise<boolean> {
  if (paginaOrizzontale()) return true;
  if (!(globalThis.screen as any)?.orientation?.lock) return false;
  if (await bloccaOrizzontale()) return true;
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
      aSchermoIntero = true;
    }
    if (await bloccaOrizzontale()) return true;
  } catch {}
  await liberaTelefono();
  return false;
}

// Lascia libero lo schermo del telefono e chiude lo schermo intero, se l'aveva aperto il gioco
async function liberaTelefono() {
  try {
    screen.orientation?.unlock?.();
  } catch {}
  if (aSchermoIntero && document.fullscreenElement) await document.exitFullscreen().catch(() => {});
  aSchermoIntero = false;
}

// Passa da verticale a orizzontale e viceversa
export async function cambiaRotazione() {
  if (!WEB) return;
  if (scelta.leggi() === "no") {
    scelta.scrivi((await giraTelefono()) ? "si" : "disegno");
  } else {
    scelta.scrivi("no");
    await liberaTelefono();
  }
  aggiornaDisegno();
}

// Tiene l'orizzontale scelto dal giocatore: segue i cambi della pagina e, dove gira il telefono,
// lo rimette al primo tocco dopo la riapertura
export function useMantieniRotazione() {
  useEffect(() => {
    if (!WEB) return;
    let occupato = false;
    // Al tocco gira di nuovo lo schermo, se la scelta è orizzontale ma la pagina è in verticale
    const alTocco = async () => {
      if (scelta.leggi() !== "si" || occupato || paginaOrizzontale()) return;
      occupato = true;
      const riuscito = await giraTelefono();
      if (scelta.leggi() === "no") await liberaTelefono();
      else if (!riuscito) scelta.scrivi("disegno");
      aggiornaDisegno();
      occupato = false;
    };
    document.addEventListener("click", alTocco, true);
    window.addEventListener("resize", aggiornaDisegno);
    return () => {
      document.removeEventListener("click", alTocco, true);
      window.removeEventListener("resize", aggiornaDisegno);
    };
  }, []);
}

// All'avvio, prima di misurare lo schermo, rimette subito il disegno girato
if (WEB) {
  preparaConversioni();
  attivaScorrimento(() => girato);
  aggiornaDisegno();
}
