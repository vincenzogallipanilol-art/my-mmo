// ─────────────────────────────────────────────────────────────
// DIARIO — ricorda sul dispositivo cosa ha già scoperto ogni personaggio nel mondo:
// casse aperte, gallerie sgombrate, ponti riparati, luoghi avvistati. Non tocca i dati del personaggio
// ─────────────────────────────────────────────────────────────

const CHIAVE = "alysium-diario:";
const GIORNO = 24 * 3600 * 1000;

let pagina = "";                          // personaggio di cui è aperto il diario
let voci: Record<string, number> = {};    // scoperta e momento in cui è stata fatta

// Dice se il dispositivo ha una memoria in cui scrivere
function memoria(): Storage | null {
  try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; }
}

// Apre il diario di un personaggio; dice se è cambiato rispetto a prima
export function apriDiario(id: string): boolean {
  if (pagina === id) return false;
  pagina = id;
  try { voci = JSON.parse(memoria()?.getItem(CHIAVE + id) ?? "{}") ?? {}; } catch { voci = {}; }
  return true;
}

// Segna una scoperta e la salva
export function segnaNelDiario(...chiavi: string[]) {
  for (const k of chiavi) voci[k] = Date.now();
  try { memoria()?.setItem(CHIAVE + pagina, JSON.stringify(voci)); } catch { /* memoria piena o bloccata: vale solo per questa partita */ }
}

// Dice se una scoperta è già stata fatta; con "ogniGiorno" torna disponibile dopo 24 ore
export function nelDiario(chiave: string, ogniGiorno = false): boolean {
  const quando = voci[chiave];
  return !!quando && (!ogniGiorno || Date.now() - quando < GIORNO);
}

// Elenca le scoperte la cui chiave comincia in un certo modo
export function vociDelDiario(inizio: string): string[] {
  return Object.keys(voci).filter((k) => k.startsWith(inizio));
}
