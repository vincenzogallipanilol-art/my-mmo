import dati from "./alyseum.json";

// ─────────────────────────────────────────────────────────────
// MAPPA DI ALYSEUM — esportata da Azgaar (regioni, popoli, segni, tribù)
// Le coordinate sono in unità Azgaar e combaciano con l'immagine
// ─────────────────────────────────────────────────────────────

export type Regione = {
  id: string | null;          // ID_Luogo del gioco; null se la regione non è ancora giocabile
  nome: string;
  x: number;
  y: number;
  popolo: string;
  segno: string | null;       // null = nessuna fede
  biomi: string[];
  capitale: string;
  descrizione: string | null;
  contorno: string;           // path SVG
};

// Luogo di gioco che si trova dentro una regione (dungeon, montagna, foresta)
export type LuogoSpeciale = { id: string; nome: string; x: number; y: number; regione: string };

export const ALYSEUM = dati as unknown as {
  larghezza: number;
  altezza: number;
  regioni: Regione[];
  luoghi: LuogoSpeciale[];
  tribu: { nome: string; luoghi: string[] }[];
};

// Colori dei biomi sulla mappa geografica: gli stessi usati per disegnare alyseum.jpg
export const COLORE_BIOMA: Record<string, string> = {
  "Piano Erboso": "#9DBF62",
  "Foreste Umide": "#6A9A4A",
  "Foresta Tropicale": "#2F9A52",
  "Foresta pluviale": "#3F7F6B",
  "Boschi Fitti": "#2F5A3A",
  "Palude": "#6B7348",
  "Savana": "#C9B04E",
  "Deserto Caldo": "#D9874A",
  "Deserto Freddo": "#D8CFAE",
  "Tundra": "#9A8A6A",
  "Ghiaccio": "#EAF1F5",
};

// Colore dello stendardo di ogni regione
export const COLORE_REGIONE: Record<string, string> = {
  "Aethelgard": "#1E7078",
  "Astrum-Nadir": "#27357F",
  "Eclissia": "#17171F",
  "Elowen-Vale": "#9E2F45",
  "Helion-Oasis": "#BC4A1C",
  "Iron-Bastion": "#1F5130",
  "Karak-Zul": "#6E4325",
  "Luminalis": "#2C76B8",
  "Mythalia": "#94660F",
  "Nox-Calyx": "#5A2391",
  "Obsidian-Bay": "#46205C",
  "Riva June": "#0E7A60",
  "Sirusei": "#3C7D90",
  "Xylos-Vam": "#4F7A18",
  "Zenith-Atra": "#5D6C85",
  "Terre Selvagge": "#5F594A",
};

// Mappa geografica: biomi, rilievo e fiumi veri, regioni divise da linee
export const MAPPA_IMG = require("../../attached_assets/mappa/alyseum.jpg");

export const STEMMI: Record<string, any> = {
  "Aethelgard": require("../../attached_assets/mappa/stemmi/aethelgard.png"),
  "Astrum-Nadir": require("../../attached_assets/mappa/stemmi/astrum-nadir.png"),
  "Eclissia": require("../../attached_assets/mappa/stemmi/eclissia.png"),
  "Elowen-Vale": require("../../attached_assets/mappa/stemmi/elowen-vale.png"),
  "Helion-Oasis": require("../../attached_assets/mappa/stemmi/helion-oasis.png"),
  "Iron-Bastion": require("../../attached_assets/mappa/stemmi/iron-bastion.png"),
  "Karak-Zul": require("../../attached_assets/mappa/stemmi/karak-zul.png"),
  "Luminalis": require("../../attached_assets/mappa/stemmi/luminalis.png"),
  "Mythalia": require("../../attached_assets/mappa/stemmi/mythalia.png"),
  "Nox-Calyx": require("../../attached_assets/mappa/stemmi/nox-calyx.png"),
  "Obsidian-Bay": require("../../attached_assets/mappa/stemmi/obsidian-bay.png"),
  "Riva June": require("../../attached_assets/mappa/stemmi/riva-june.png"),
  "Sirusei": require("../../attached_assets/mappa/stemmi/sirusei.png"),
  "Xylos-Vam": require("../../attached_assets/mappa/stemmi/xylos-vam.png"),
  "Zenith-Atra": require("../../attached_assets/mappa/stemmi/zenith-atra.png"),
  "Terre Selvagge": require("../../attached_assets/mappa/stemmi/terre-selvagge.png"),
};

// Trasforma un contorno SVG (comandi M e l) in una lista di poligoni
function poligoni(contorno: string): [number, number][][] {
  return contorno.split(/[zZ]/).filter((p) => p.trim()).map((pezzo) => {
    const n = (pezzo.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    let x = n[0], y = n[1];
    const punti: [number, number][] = [[x, y]];
    for (let i = 2; i + 1 < n.length; i += 2) { x += n[i]; y += n[i + 1]; punti.push([x, y]); }
    return punti;
  });
}

const POLIGONI = new Map(ALYSEUM.regioni.map((r) => [r.nome, poligoni(r.contorno)]));

// Le Terre Selvagge non hanno ancora un luogo nel gioco: questo è il nome usato quando ci si cammina dentro
export const TERRE_SELVAGGE = "Terre_Selvagge";

// Trova la regione che contiene un punto della mappa (null = mare)
export function regioneAlPunto(px: number, py: number): Regione | null {
  return ALYSEUM.regioni.find((r) => {
    let dentro = false;
    for (const poli of POLIGONI.get(r.nome)!) {
      for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
        const [xi, yi] = poli[i], [xj, yj] = poli[j];
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) dentro = !dentro;
      }
    }
    return dentro;
  }) ?? null;
}

// Restituisce la regione con quel nome
export function regionePerNome(nome: string): Regione | undefined {
  return ALYSEUM.regioni.find((r) => r.nome === nome);
}

// Dà il segno della regione in cui si trova un luogo del gioco
export function segnoDelLuogo(id: string): string {
  const speciale = ALYSEUM.luoghi.find((l) => l.id === id);
  const regione = speciale ? regionePerNome(speciale.regione) : ALYSEUM.regioni.find((r) => r.id === id);
  return regione?.segno ?? "N/A";
}

// Luoghi speciali visibili adesso: Labirinthia appare solo la domenica dalle 9 (GMT+2)
export function luoghiVisibili(adesso = new Date()): LuogoSpeciale[] {
  const gmt2 = new Date(adesso.getTime() + 2 * 3600 * 1000);
  const aperta = gmt2.getUTCDay() === 0 && gmt2.getUTCHours() >= 9;
  return ALYSEUM.luoghi.filter((l) => l.nome !== "Labirinthia" || aperta);
}
