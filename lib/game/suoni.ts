// ─────────────────────────────────────────────────────────────
// SUONI — la musica e l'ambiente di ogni città-regno, composti dal codice mentre si cammina.
// Nessun file audio: strumenti, scala, ritmo e rumori di fondo cambiano con lo stile della città
// ─────────────────────────────────────────────────────────────

import { nellAbitato } from "./citta";
import { caso } from "./natura";
import { insediamentoVicino } from "./rilievo";
import { STILI, stileDi } from "./stili";

type Strumento = "liuto" | "flauto" | "campana" | "corno" | "tamburo" | "ferro" | "coro" | "marimba";
type Fondo = "vento" | "acqua" | "brace" | "folla" | "macchine";
type Rumore = "martello" | "goccia" | "uccello" | "sbuffo" | "campanella" | "grillo" | "rintocco" | "nessuno";
// nota: frequenza più bassa; scala: semitoni; passo: secondi tra una nota e l'altra; pieno: quante note si suonano; ritmo: colpi di tamburo sugli 8 passi
type Musica = { nota: number; scala: number[]; passo: number; pieno: number; voce: Strumento; sotto: Strumento; ritmo?: string; fondo: Fondo; rumore: Rumore };

const MAGGIORE = [0, 2, 4, 7, 9], MINORE = [0, 3, 5, 7, 10], DORICA = [0, 2, 3, 5, 7, 9, 10], DESERTO = [0, 1, 4, 5, 7, 8, 11], GIAPPONE = [0, 1, 5, 7, 8], LIDIA = [0, 2, 4, 6, 7, 9, 11], OSCURA = [0, 1, 3, 6, 7, 8], INTERA = [0, 2, 4, 6, 8, 10];

const BORGO: Musica = { nota: 220, scala: MAGGIORE, passo: 0.42, pieno: 0.5, voce: "liuto", sotto: "flauto", fondo: "folla", rumore: "uccello" };
const MUSICHE: { [stile: string]: Musica } = {
  Mythalia: { nota: 196, scala: MAGGIORE, passo: 0.36, pieno: 0.6, voce: "liuto", sotto: "corno", ritmo: "x...x...", fondo: "folla", rumore: "rintocco" },
  "Iron-Bastion": { nota: 98, scala: MINORE, passo: 0.46, pieno: 0.34, voce: "corno", sotto: "corno", ritmo: "x..xx.x.", fondo: "brace", rumore: "martello" },
  Luminalis: { nota: 330, scala: LIDIA, passo: 0.55, pieno: 0.5, voce: "campana", sotto: "coro", fondo: "vento", rumore: "campanella" },
  "Karak-Zul": { nota: 110, scala: DORICA, passo: 0.5, pieno: 0.42, voce: "corno", sotto: "coro", ritmo: "x...x.x.", fondo: "brace", rumore: "martello" },
  Aethelgard: { nota: 392, scala: MAGGIORE, passo: 0.5, pieno: 0.45, voce: "flauto", sotto: "flauto", fondo: "vento", rumore: "uccello" },
  Sirusei: { nota: 262, scala: GIAPPONE, passo: 0.52, pieno: 0.5, voce: "liuto", sotto: "flauto", fondo: "acqua", rumore: "goccia" },
  "Riva June": { nota: 196, scala: MAGGIORE, passo: 0.3, pieno: 0.55, voce: "marimba", sotto: "marimba", ritmo: "x..x..x.", fondo: "acqua", rumore: "grillo" },
  "Obsidian-Bay": { nota: 147, scala: OSCURA, passo: 0.6, pieno: 0.38, voce: "liuto", sotto: "coro", fondo: "acqua", rumore: "goccia" },
  "Nox-Calyx": { nota: 165, scala: OSCURA, passo: 0.72, pieno: 0.36, voce: "campana", sotto: "coro", fondo: "vento", rumore: "rintocco" },
  "Xylos-Vam": { nota: 165, scala: INTERA, passo: 0.24, pieno: 0.5, voce: "ferro", sotto: "ferro", ritmo: "x.xx.xx.", fondo: "macchine", rumore: "sbuffo" },
  "Helion-Oasis": { nota: 220, scala: DESERTO, passo: 0.32, pieno: 0.55, voce: "flauto", sotto: "liuto", ritmo: "x.xx..x.", fondo: "vento", rumore: "campanella" },
  "Zenith-Atra": { nota: 131, scala: MINORE, passo: 0.8, pieno: 0.35, voce: "campana", sotto: "corno", fondo: "vento", rumore: "campanella" },
  "Elowen-Vale": { nota: 294, scala: MAGGIORE, passo: 0.28, pieno: 0.62, voce: "flauto", sotto: "liuto", ritmo: "x..x..x.", fondo: "folla", rumore: "uccello" },
  "Astrum-Nadir": { nota: 147, scala: DORICA, passo: 0.62, pieno: 0.4, voce: "liuto", sotto: "coro", fondo: "acqua", rumore: "rintocco" },
  Eclissia: { nota: 123, scala: [0, 2, 3, 7, 8], passo: 0.95, pieno: 0.35, voce: "coro", sotto: "coro", fondo: "vento", rumore: "nessuno" },
};
const FONDI: { [f in Fondo]: [BiquadFilterType, number, number, number] } = { vento: ["bandpass", 420, 0.05, 0.13], acqua: ["lowpass", 620, 0.06, 0.4], brace: ["lowpass", 190, 0.13, 0.9], folla: ["bandpass", 520, 0.022, 0.7], macchine: ["lowpass", 260, 0.1, 2.6] }; // filtro, frequenza, volume, respiro al secondo

const CHIAVE = "mmo_suoni", VOLUME = 0.32, SFUMA = 14, OGNI = 400, AVANTI = 0.9; // volume massimo, caselle in cui la musica cresce, millisecondi tra un controllo e l'altro, secondi preparati in anticipo
let audio: AudioContext | null = null, scena: { stile: number; uscita: GainNode; fondo: AudioBufferSourceNode; prossima: number; passo: number; grado: number; a: () => number } | null = null;
let accesi: boolean | null = null, volume = 0, stile = -1, orologio: ReturnType<typeof setInterval> | null = null, brusio: AudioBuffer | null = null;

// Dice se musica e suoni sono accesi; la scelta resta sul dispositivo
export function suoniAccesi(): boolean {
  if (accesi === null) { try { accesi = globalThis.localStorage?.getItem(CHIAVE) !== "no"; } catch { accesi = true; } }
  return accesi;
}

// Accende o spegne musica e suoni
export function cambiaSuoni(si: boolean) {
  accesi = si;
  try { globalThis.localStorage?.setItem(CHIAVE, si ? "si" : "no"); } catch { /* memoria non disponibile: vale solo per ora */ }
  aggiorna();
}

// Suona una nota: ogni strumento ha la sua onda, il suo attacco e la sua coda
function nota(c: AudioContext, dove: AudioNode, tipo: Strumento, hz: number, quando: number, forza: number) {
  const parti: [OscillatorType, number, number][] = { liuto: [["triangle", 1, 1], ["sawtooth", 2, 0.12]], flauto: [["sine", 1, 1], ["triangle", 2, 0.12]], campana: [["sine", 1, 0.8], ["sine", 2.76, 0.3], ["sine", 5.4, 0.12]], corno: [["sawtooth", 1, 0.4], ["triangle", 0.5, 0.5]], tamburo: [["sine", 1, 1]], ferro: [["square", 1, 0.25], ["sine", 3.4, 0.3]], coro: [["sine", 1, 0.6], ["sine", 1.006, 0.6], ["triangle", 2.003, 0.1]], marimba: [["sine", 1, 1], ["sine", 4, 0.2]] }[tipo] as [OscillatorType, number, number][];
  const [attacco, coda] = { liuto: [0.006, 0.9], flauto: [0.07, 0.8], campana: [0.004, 2.6], corno: [0.1, 1.3], tamburo: [0.003, 0.28], ferro: [0.003, 0.2], coro: [0.7, 3.2], marimba: [0.004, 0.42] }[tipo];
  const g = c.createGain(), f = c.createBiquadFilter();
  f.type = "lowpass"; f.frequency.value = tipo === "corno" ? hz * 4 : tipo === "ferro" ? 2600 : 5200;
  g.gain.setValueAtTime(0.0001, quando);
  g.gain.exponentialRampToValueAtTime(forza, quando + attacco);
  g.gain.exponentialRampToValueAtTime(0.0001, quando + attacco + coda);
  f.connect(g); g.connect(dove);
  for (const [onda, k, v] of parti) {
    const o = c.createOscillator(), q = c.createGain();
    o.type = onda; o.frequency.setValueAtTime(hz * k, quando); q.gain.value = v;
    if (tipo === "tamburo") o.frequency.exponentialRampToValueAtTime(hz * 0.45, quando + 0.16);
    o.connect(q); q.connect(f); o.start(quando); o.stop(quando + attacco + coda + 0.05);
  }
}

// Suona ogni tanto un rumore del posto: un martello, una goccia, un uccello
function rumore(c: AudioContext, dove: AudioNode, tipo: Rumore, quando: number, a: () => number) {
  if (tipo === "martello") for (let i = 0; i < 3; i++) nota(c, dove, "ferro", 1180 + a() * 60, quando + i * 0.42, 0.05);
  if (tipo === "goccia") nota(c, dove, "marimba", 900 + a() * 700, quando, 0.06);
  if (tipo === "campanella") for (let i = 0; i < 3; i++) nota(c, dove, "campana", 1400 + a() * 900, quando + i * 0.17, 0.018);
  if (tipo === "rintocco") nota(c, dove, "campana", 196, quando, 0.09);
  if (tipo === "grillo") for (let i = 0; i < 4; i++) nota(c, dove, "ferro", 210 + (i % 2) * 40, quando + i * 0.13, 0.04);
  if (tipo === "uccello" || tipo === "sbuffo") {
    const o = c.createOscillator(), g = c.createGain(), alto = tipo === "uccello" ? 2100 + a() * 900 : 120;
    o.type = tipo === "uccello" ? "sine" : "sawtooth";
    o.frequency.setValueAtTime(alto, quando); o.frequency.exponentialRampToValueAtTime(alto * (tipo === "uccello" ? 1.5 : 0.5), quando + 0.12); o.frequency.exponentialRampToValueAtTime(alto, quando + 0.3);
    g.gain.setValueAtTime(0.0001, quando); g.gain.exponentialRampToValueAtTime(0.02, quando + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, quando + 0.34);
    o.connect(g); g.connect(dove); o.start(quando); o.stop(quando + 0.4);
  }
}

// Musica di uno stile; chi non ha un regno suona come un borgo qualsiasi
function musicaDi(s: number): Musica { return MUSICHE[STILI[s].nome] ?? BORGO; }

// Fa svanire la città che si sta lasciando
function chiudiScena(c: AudioContext) {
  if (!scena) return;
  const { uscita, fondo } = scena;
  uscita.gain.setTargetAtTime(0, c.currentTime, 0.5);
  fondo.stop(c.currentTime + 3);
  setTimeout(() => uscita.disconnect(), 3500);
  scena = null;
}

// Prepara una città: un volume tutto suo e il rumore di fondo che va e viene
function apriScena(c: AudioContext, s: number) {
  if (!brusio) { brusio = c.createBuffer(1, c.sampleRate * 4, c.sampleRate); const v = brusio.getChannelData(0), a = caso(5); for (let i = 0; i < v.length; i++) v[i] = a() * 2 - 1; }
  const m = musicaDi(s), uscita = c.createGain(), fondo = c.createBufferSource(), filtro = c.createBiquadFilter(), g = c.createGain(), respiro = c.createOscillator(), quanto = c.createGain(), [tipo, hz, forte, lento] = FONDI[m.fondo];
  uscita.gain.value = 0; uscita.connect(c.destination);
  fondo.buffer = brusio; fondo.loop = true; filtro.type = tipo; filtro.frequency.value = hz; g.gain.value = forte;
  respiro.frequency.value = lento; quanto.gain.value = forte * 0.5; respiro.connect(quanto); quanto.connect(g.gain);
  fondo.connect(filtro); filtro.connect(g); g.connect(uscita); fondo.start(); respiro.start();
  fondo.onended = () => respiro.stop();
  scena = { stile: s, uscita, fondo, prossima: c.currentTime + 0.3, passo: 0, grado: 4, a: caso(s * 97 + 3) };
}

// Compone le prossime note: una melodia che sale e scende sulla scala, con pause tra una frase e l'altra
function componi(c: AudioContext) {
  const q = scena!, m = musicaDi(q.stile), tono = (g: number) => m.nota * Math.pow(2, (m.scala[((g % m.scala.length) + m.scala.length) % m.scala.length] + 12 * Math.floor(g / m.scala.length)) / 12);
  if (q.prossima < c.currentTime) q.prossima = c.currentTime + 0.1; // dopo una pausa del telefono non recupera le note perse
  while (q.prossima < c.currentTime + AVANTI) {
    const battuta = q.passo % 8, frase = Math.floor(q.passo / 8) % 6;
    if (frase < 4 && (battuta === 0 || q.a() < m.pieno)) {
      q.grado = Math.max(0, Math.min(m.scala.length * 2 - 1, q.grado + Math.round((q.a() - 0.5) * 4)));
      nota(c, q.uscita, m.voce, tono(battuta === 0 && frase === 0 ? m.scala.length : q.grado), q.prossima, 0.16);
    }
    if (battuta === 0) nota(c, q.uscita, m.sotto, tono([0, 0, 3, 0, 2, 0][frase]) / 2, q.prossima, 0.1);
    if (m.ritmo?.[battuta] === "x") nota(c, q.uscita, "tamburo", battuta ? 96 : 74, q.prossima, 0.2);
    if (battuta === 5 && q.a() < 0.3) rumore(c, q.uscita, m.rumore, q.prossima, q.a);
    q.passo++;
    q.prossima += m.passo;
  }
}

// Accende, spegne e cambia città secondo dove si trova l'eroe
function aggiorna() {
  const c = audio;
  if (!c) return;
  const suona = suoniAccesi() && stile >= 0 && volume > 0.01 && document.visibilityState === "visible";
  if (!suona) { chiudiScena(c); return; }
  if (c.state === "suspended") c.resume().catch(() => {});
  if (c.state !== "running") return;
  if (scena?.stile !== stile) { chiudiScena(c); apriScena(c, stile); }
  scena!.uscita.gain.setTargetAtTime(volume * VOLUME, c.currentTime, 0.6);
  componi(c);
}

// Il telefono permette i suoni solo dopo un tocco: qui si prepara l'audio al primo
function prepara() {
  const Classe = globalThis.AudioContext ?? (globalThis as any).webkitAudioContext;
  if (!Classe || !suoniAccesi()) return;
  if (!audio) audio = new Classe();
  if (audio!.state === "suspended") audio!.resume().catch(() => {});
}

// Comincia ad ascoltare dove si trova l'eroe; restituisce come smettere
export function avviaSuoni(): () => void {
  if (typeof window === "undefined" || !window.addEventListener) return () => {};
  const tocchi = ["pointerdown", "touchend", "keydown"] as const;
  tocchi.forEach((t) => window.addEventListener(t, prepara, true));
  if (!orologio) orologio = setInterval(aggiorna, OGNI);
  return () => {
    tocchi.forEach((t) => window.removeEventListener(t, prepara, true));
    if (orologio) clearInterval(orologio);
    orologio = null; stile = -1;
    if (audio) chiudiScena(audio);
  };
}

// Segue l'eroe, in caselle: la musica cresce avvicinandosi alle prime case
export function ascoltaDa(x: number, y: number) {
  const e = insediamentoVicino(x, y);
  volume = e ? Math.max(0, Math.min(1, 1 + nellAbitato(e, x, y) / SFUMA)) : 0;
  if (e && volume) stile = stileDi(e);
}
