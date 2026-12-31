import { AppState } from "react-native";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { segnalaPresenza, type Presenze } from "./sociale";
import type { Rotta } from "./game/rotta";
import { UNITA } from "./game/rilievo";
import { sotterraneo } from "./game/sotterraneo";
import { aggiornaCompagni, dimenticaCompagni, haPubblico, leggiNotizia, sentiCompagno, type Notizia } from "./game/compagni";

// ─────────────────────────────────────────────────────────────
// ONLINE — manda agli altri la posizione dell'eroe e riceve la loro.
// La mappa è divisa in zone, una per canale: si ascoltano solo quelle attorno e si manda solo se c'è qualcuno vicino
// ─────────────────────────────────────────────────────────────

const CONTROLLO = 200;          // millisecondi tra un'occhiata alla posizione e l'altra
const IN_CAMMINO = 600;         // ogni quanto si manda la posizione camminando dritti
const DA_FERMO = 5000;          // lo stesso quando si sta fermi
const SVOLTA = 20;              // gradi: girando di più si manda subito, così gli altri vedono la curva
const RINNOVO = 15000;          // ogni quanto si chiede al server chi c'è
const ATTESA_SERVER = 4000;     // tempo minimo tra due richieste al server
const ATTESA_IGNOTO = 30000;    // dopo quanto si richiede al server di un giocatore che non conosceva
const LATO_ZONA = 256;          // caselle per lato di ogni zona
const ENTRA = 48, ESCE = 90;    // caselle oltre il confine: da qui si ascolta la zona accanto, da qui si smette
const PUBBLICO = 200;           // caselle entro cui qualcuno può vederci arrivare prima del prossimo controllo
const VIAGGIO = 12;             // caselle percorse in un colpo solo: è un viaggio, chi c'è attorno cambia

// Nome del canale di una zona
function canaleDi(c: number, r: number): string {
  return `mmo-mondo:${c}:${r}`;
}

// Canali delle zone toccate da un quadrato attorno a un punto, in caselle
function zoneAttorno(x: number, y: number, margine: number): Set<string> {
  const nomi = new Set<string>(), zona = (n: number) => Math.max(0, Math.floor(n / LATO_ZONA));
  for (let r = zona(y - margine); r <= zona(y + margine); r++) for (let c = zona(x - margine); c <= zona(x + margine); c++) nomi.add(canaleDi(c, r));
  return nomi;
}

// Differenza tra due direzioni, in gradi
function svolta(a: number, b: number): number {
  return Math.abs(((a - b + 540) % 360) - 180);
}

// Tiene in contatto un personaggio con gli altri giocatori; "aggiorna" riceve chi è online e chi è vicino. Restituisce la funzione per smettere
export function avviaOnline(pgId: string, rotta: { current: Rotta | null }, aggiorna: (p: Presenze) => void): () => void {
  const canali = new Map<string, { canale: RealtimeChannel; pronto: boolean }>(), ignoti = new Map<string, number>();
  let vivo = true, chiesto = -Infinity, daChiedere = false, zonaMia = "";
  let mandata: Notizia | null = null, vista: { x: number; y: number } | null = null, camminava = false;

  // Punto del mondo in cui gli altri ci trovano: in galleria vale la sua prima bocca, uguale per tutti quelli che sono dentro
  const punto = (r: Rotta) => sotterraneo()?.bocche[0] ?? r;

  // Chiede al server chi c'è e gli dice dove siamo
  const chiedi = () => {
    const r = rotta.current;
    if (!r) return;
    const { x, y } = punto(r);
    chiesto = performance.now();
    daChiedere = false;
    segnalaPresenza(pgId, x / UNITA, y / UNITA).then((p) => {
      if (!vivo) return;
      aggiornaCompagni(p.vicini, performance.now());
      aggiorna(p);
    }).catch(() => {});
  };

  // Riceve una notizia; di chi non si conosce si chiede al server, senza insistere
  const ricevi = (dati: unknown) => {
    const n = leggiNotizia(dati), ora = performance.now();
    if (!vivo || !n || n.i === pgId || sentiCompagno(n, ora)) return;
    if (ora - (ignoti.get(n.i) ?? -Infinity) < ATTESA_IGNOTO) return;
    if (ignoti.size > 200) ignoti.clear();
    ignoti.set(n.i, ora);
    daChiedere = true;
  };

  // Apre i canali delle zone vicine e chiude quelli rimasti lontani
  const seguiZone = (x: number, y: number) => {
    const tenere = zoneAttorno(x, y, ESCE);
    for (const [nome, q] of canali) if (!tenere.has(nome)) { canali.delete(nome); supabase.removeChannel(q.canale); }
    const aperti = supabase.getChannels();
    for (const nome of zoneAttorno(x, y, ENTRA)) {
      // Se il vecchio canale con lo stesso nome si sta ancora chiudendo, riprova tra poco
      if (canali.has(nome) || aperti.some((c) => c.topic === "realtime:" + nome)) continue;
      const q = { canale: supabase.channel(nome, { config: { private: true, broadcast: { self: false, ack: false } } }), pronto: false };
      canali.set(nome, q);
      q.canale.on("broadcast", { event: "p" }, (e) => ricevi(e.payload)).subscribe((stato) => { q.pronto = stato === "SUBSCRIBED"; });
    }
  };

  // Manda una notizia su un canale; se non è collegato non fa nulla
  const manda = (nome: string, n: Notizia) => {
    const q = canali.get(nome);
    if (q?.pronto) q.canale.send({ type: "broadcast", event: "p", payload: n });
    return !!q?.pronto;
  };

  // Guarda dov'è l'eroe e, se serve, lo dice agli altri
  const controlla = () => {
    const r = rotta.current, ora = performance.now();
    if (!r || AppState.currentState !== "active") return;
    const { x, y } = punto(r), galleria = sotterraneo()?.id ?? "", passo = vista ? Math.hypot(r.x - vista.x, r.y - vista.y) : 0;
    vista = { x: r.x, y: r.y };
    if (passo > VIAGGIO) daChiedere = true;
    if (ora - chiesto > (daChiedere ? ATTESA_SERVER : RINNOVO)) chiedi();
    const zona = canaleDi(Math.floor(x / LATO_ZONA), Math.floor(y / LATO_ZONA)), prima = zonaMia;
    const n: Notizia = { i: pgId, t: Math.round(ora), x: Math.round(r.x * 100) / 100, y: Math.round(r.y * 100) / 100, d: Math.round((Math.atan2(r.dirY, r.dirX) * 180) / Math.PI), s: galleria };
    // Chi resta nella zona appena lasciata deve sapere che siamo andati via
    if (prima && prima !== zona && mandata) manda(prima, n);
    seguiZone(x, y);
    zonaMia = zona;

    const cammina = passo > 0.02, trascorso = mandata ? n.t - mandata.t : Infinity;
    const subito = !mandata || cammina !== camminava || mandata.s !== galleria || svolta(n.d, mandata.d) > SVOLTA;
    camminava = cammina;
    if (!subito && trascorso < (cammina ? IN_CAMMINO : DA_FERMO)) return;
    if (!haPubblico(x, y, PUBBLICO, ora)) { mandata = null; return; }
    if (manda(zona, n)) mandata = n;
  };

  // Mettendo il gioco in secondo piano, o chiudendolo, saluta: gli altri non lo vedono più
  const saluta = () => {
    const r = rotta.current;
    if (r && mandata) manda(zonaMia, { i: pgId, t: Math.round(performance.now()), x: r.x, y: r.y, d: 0, s: "", via: true });
    mandata = null;
  };

  dimenticaCompagni();
  const timer = setInterval(controlla, CONTROLLO);
  const ascolto = AppState.addEventListener("change", (stato) => { if (stato === "active") daChiedere = true; else saluta(); });
  return () => {
    saluta();
    vivo = false;
    clearInterval(timer);
    ascolto.remove();
    for (const q of canali.values()) supabase.removeChannel(q.canale);
    canali.clear();
    dimenticaCompagni();
  };
}
