// ─────────────────────────────────────────────────────────────
// VIANDANTI — gente che si incontra lungo le strade: ognuno conosce un luogo vero dei dintorni
// ─────────────────────────────────────────────────────────────

import { ALYSEUM, regioneAlPunto } from "../data/alyseum";
import { SPECIE } from "../data/aspetto";
import { VIANDANTI } from "../data/scoperte";
import { VIANDANTE, registraNpc, type Abitante } from "./abitanti";
import { TILE_SIZE } from "./mondo";
import { caso } from "./natura";
import { INSEDIAMENTI, UNITA } from "./rilievo";
import { scoperteTra, type Scoperta } from "./scoperte";

const VERSI = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ovest", "ovest", "nord-ovest"];
const RAZZE = Object.keys(SPECIE);
const DEL_POSTO = 0.65;       // quanti viandanti sono del popolo della regione
const RAGGIO = 48;            // caselle entro cui un viandante è in gioco
const MINIMA = 60;            // il luogo di cui parla non è mai quello accanto
const PASSO = 2;              // caselle per passo, come sulla bussola

// Popolo di ogni regione, con l'id della razza usato nel gioco
const RAZZA_DEL_POSTO: { [specie: string]: string } = Object.fromEntries(Object.entries(SPECIE).map(([id, s]) => [s, id]));
const SPECIE_REGIONE: { [regione: string]: string } = {
  Mythalia: "umano", "Iron-Bastion": "orco", Luminalis: "elfo", "Karak-Zul": "nano", Aethelgard: "aarakocra", Sirusei: "simsui", "Riva June": "batrace", "Obsidian-Bay": "yuanti", "Nox-Calyx": "yuanti",
  "Xylos-Vam": "goblin", "Helion-Oasis": "fennir", "Zenith-Atra": "egitauro", "Elowen-Vale": "ipopul",
};

const pronti = new Map<string, Abitante>();

// Crea il viandante di una scoperta
function crea(s: Scoperta): Abitante {
  const a = caso(s.seme * 3 + 11), chi = VIANDANTI[Math.floor(a() * VIANDANTI.length)], regione = regioneAlPunto(s.x / UNITA, s.y / UNITA);
  const tipica = RAZZA_DEL_POSTO[SPECIE_REGIONE[regione?.nome ?? ""] ?? ""], id_razza = tipica && a() < DEL_POSTO ? tipica : RAZZE[Math.floor(a() * RAZZE.length)];
  const lontani = INSEDIAMENTI.map((e) => ({ e, d: Math.hypot(e.x - s.x, e.y - s.y) })).filter(({ d }) => d > MINIMA).sort((p, q) => p.d - q.d).slice(0, 4);
  const { e, d } = lontani[Math.floor(a() * lontani.length)], gradi = (Math.atan2(e.x - s.x, s.y - e.y) * 180) / Math.PI + 360;
  const frase = chi.frase.replace("{luogo}", e.nome).replace("{verso}", VERSI[Math.round(gradi / 45) % 8]).replace("{passi}", String(Math.round(d / PASSO / 10) * 10));
  const scheda = registraNpc({ id: VIANDANTE + s.id, nome: chi.nome, ruolo: chi.ruolo, tipo: "Dialogo", orario: "", emoji: "🧑", luogo_id: regione?.id ?? ALYSEUM.regioni[0].id ?? "", dialogo: frase, id_razza });
  const x = s.x * TILE_SIZE, y = s.y * TILE_SIZE;
  return { x, y, height: 24, type: "npc:" + scheda.id, strada: 0, sinistra: a() < 0.5, tana: { x, y }, scheda };
}

// Restituisce i viandanti attorno a un punto, in caselle
export function viandantiVicino(x: number, y: number): Abitante[] {
  return scoperteTra(x - RAGGIO, y - RAGGIO, x + RAGGIO, y + RAGGIO).filter((s) => s.tipo === "viandante").map((s) => {
    let q = pronti.get(s.id);
    if (!q) pronti.set(s.id, (q = crea(s)));
    return q;
  });
}
