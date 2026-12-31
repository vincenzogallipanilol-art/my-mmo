// ─────────────────────────────────────────────────────────────
// TROVA PASSI — ricalcola lib/data/passi.json: posizione, nome, altezza e rifugio di ogni passo di montagna
// Si lancia con: node scripts/trova-passi.cjs   (dopo aver cambiato strade, altezze o nomi dei passi)
// ─────────────────────────────────────────────────────────────

const fs = require("fs"), path = require("path"), Module = require("module"), ts = require("typescript");
const RADICE = path.join(__dirname, ".."), FINTO = path.join(__dirname, "trova-passi.cjs");

// Compila un file TypeScript mentre viene caricato
const compila = (testo) => ts.transpileModule(testo, { compilerOptions: { module: 1, target: 9, esModuleInterop: true } }).outputText;
require.extensions[".ts"] = (m, f) => m._compile(compila(fs.readFileSync(f, "utf8")), f);
for (const e of [".png", ".jpg"]) require.extensions[e] = (m) => { m.exports = 1; };

// Preferisce i file .ts ai .json con lo stesso nome
const risolvi = Module._resolveFilename;
Module._resolveFilename = function (q, da, ...a) {
  if (q.startsWith("@/")) q = path.join(RADICE, q.slice(2));
  const p = q.startsWith(".") ? path.resolve(path.dirname(da.filename), q) : q;
  return fs.existsSync(p + ".ts") ? p + ".ts" : risolvi.call(this, q, da, ...a);
};

const TROVA = String.raw`
import { regioneAlPunto } from "../lib/data/alyseum.ts";
import { altezza, montagna, pendenza } from "../lib/game/altezze";
import { TRACCIATI, UNITA, dalTracciato, insediamentoVicino, quota, lontanoDallaStrada, profondita } from "../lib/game/rilievo";
type Passo = any;
declare const DOVE: string;
const TRA_PASSI = 170;       // caselle minime tra un passo e l'altro
const PARETI = 4.5;          // altezza minima delle pareti da entrambi i lati, in caselle
const LARGO = 18;            // caselle controllate da ogni lato della strada
const ENTRATA = 11;          // caselle dal centro entro cui si è nel passo

// Nomi per regione, dal passo più imponente al più modesto; quelli senza regione valgono ovunque
const NOMI: { [regione: string]: string[] } = {
  "Iron-Bastion": ["Passo di Grum", "Gola delle Corna", "Passo dell'Incudine", "Sella di Karg", "Passo del Toro Morto", "Stretta dei Martelli", "Passo di Urzog", "Gola della Legione", "Passo Zanna Rotta", "Sella del Muro", "Passo di Brakka", "Gola di Ferro", "Passo del Corno Nero", "Stretta di Dorgash"],
  "Karak-Zul": ["Passo di Thrain", "Porta dei Nani", "Gola del Piccone", "Sella di Durim", "Passo della Barba Grigia", "Stretta delle Rune", "Passo di Balgrun", "Gola dell'Eco", "Sella del Minatore"],
  "Aethelgard": ["Passo del Vento Alto", "Sella delle Piume", "Passo del Nido", "Gola del Falco"],
  "Helion-Oasis": ["Gola del Sole Rosso", "Passo dell'Ariete", "Stretta di Brace", "Sella delle Dune", "Passo di Shaar", "Gola della Sete", "Passo dello Sciacallo", "Sella di Ambra", "Gola del Miraggio"],
  "Elowen-Vale": ["Passo della Freccia", "Sella del Vento Caldo", "Gola di Sylvar", "Passo del Fuoco Verde", "Stretta dell'Arciere"],
  "Luminalis": ["Passo delle Due Lune", "Sella di Aelin", "Gola del Silenzio"],
  "": ["Passo dell'Ultimo Passo", "Gola dei Dispersi", "Sella del Serpente", "Passo del Corvo", "Stretta dei Venti", "Passo del Viandante", "Gola della Nebbia"],
};

let elenco: Passo[] | null = null;

// Trova una volta sola tutti i passi del mondo, dal più imponente
export function passi(): Passo[] {
  if (elenco) return elenco;
  const punti: { x: number; y: number; alto: number; voto: number }[] = [];
  for (const { p } of TRACCIATI.strade) for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], lungo = Math.hypot(dx, dy);
    for (let k = 0; k < lungo; k += 8) {
      const gx = p[i] + (dx * k) / lungo, gy = p[i + 1] + (dy * k) / lungo;
      if (quota(gx, gy) < 0.3) continue;
      const q = dalTracciato(gx, gy);
      if (insediamentoVicino(q.x, q.y)) continue;
      // Le due pareti ai lati della strada: conta la più bassa
      const alto = altezza(q.x, q.y), lati = [1, -1].map((v) => { let h = 0; for (let t = 4; t < LARGO; t += 2) h = Math.max(h, altezza(q.x - (dy / lungo) * t * v, q.y + (dx / lungo) * t * v) - alto); return h; });
      const parete = Math.min(...lati);
      if (parete > PARETI) punti.push({ ...q, alto, voto: parete + alto * 0.4 });
    }
  }
  const usati: { [regione: string]: number } = {};
  elenco = [];
  for (const q of punti.sort((a, b) => b.voto - a.voto)) {
    if (elenco.some((e) => Math.hypot(e.x - q.x, e.y - q.y) < TRA_PASSI)) continue;
    const regione = regioneAlPunto(q.x / UNITA, q.y / UNITA)?.nome ?? "Terre Selvagge", chiave = NOMI[regione]?.[usati[regione] ?? 0] ? regione : "", nome = NOMI[chiave][usati[chiave] ?? 0];
    if (!nome) continue;
    usati[chiave] = (usati[chiave] ?? 0) + 1;
    elenco.push({ nome, regione, x: q.x, y: q.y, alto: q.alto });
  }
  return elenco;
}


const DAL_PASSO=26,r1=(n:number)=>Math.round(n*10)/10;
const out=passi().map((p:any)=>{let m:any=null,voto=Infinity;for(let g=0;g<260;g++){const raggio=3+(g/260)*(DAL_PASSO-3),x=p.x+Math.cos(g*2.4)*raggio,y=p.y+Math.sin(g*2.4)*raggio,d=Math.min(12,lontanoDallaStrada(x,y)),v=raggio*.3+Math.abs(d-3)*1.5+montagna(x,y)*3;if(d<2||v>=voto||profondita(x,y)>-.12||Math.hypot(...pendenza(x,y))>.7)continue;m=[r1(x),r1(y)];voto=v}
return {nome:p.nome,regione:p.regione,x:r1(p.x),y:r1(p.y),alto:r1(p.alto),rifugio:m&&{x:m[0],y:m[1]}}});
require("fs").writeFileSync(DOVE,JSON.stringify(out));console.log(out.length);
`;

const m = new Module(FINTO);
m.filename = FINTO; m.paths = module.paths;
m._compile(compila(TROVA).replace("DOVE", JSON.stringify(path.join(RADICE, "lib/data/passi.json"))), FINTO);
