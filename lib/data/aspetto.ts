// ─────────────────────────────────────────────────────────────
// ASPETTO — voci di personalizzazione disponibili per ogni razza giocabile
// ─────────────────────────────────────────────────────────────

export type Voce = { id: string; nome: string; colore?: string };
export type ChiaveAspetto =
  | "variante" | "sesso" | "corporatura" | "pelle" | "pelle2" | "occhi" | "segni"
  | "stile" | "tinta" | "barba" | "tratto" | "abito" | "accessorio" | "metallo";
export type Aspetto = Partial<Record<ChiaveAspetto, string>>;
export type Categoria = "corpo" | "volto" | "capelli" | "abito" | "segno";
export type Opzione = { chiave: ChiaveAspetto; nome: string; categoria: Categoria; voci: Voce[] };

export type Specie =
  | "umano" | "orco" | "elfo" | "nano" | "aarakocra" | "simsui"
  | "batrace" | "yuanti" | "goblin" | "fennir" | "egitauro" | "ipopul";

// Collega l'ID della razza nel database al disegno da usare
export const SPECIE: Record<string, Specie> = {
  Razza_01: "umano", Razza_02: "orco", Razza_03: "elfo", Razza_04: "nano",
  Razza_08: "aarakocra", Razza_09: "simsui", Razza_71: "batrace", Razza_07: "yuanti",
  Razza_05: "goblin", Razza_72: "fennir", Razza_73: "egitauro", Razza_74: "ipopul",
};

// Crea una lista di colori da coppie "Nome #colore"
function tinte(testo: string): Voce[] {
  return testo.split(",").map((v) => {
    const [, nome, colore] = v.trim().match(/^(.*) (#\w{6})$/)!;
    return { id: codice(nome), nome, colore };
  });
}

// Crea una lista di forme da nomi separati da virgola
function forme(testo: string): Voce[] {
  return testo.split(",").map((v) => ({ id: codice(v.trim()), nome: v.trim() }));
}

// Trasforma un nome leggibile in un codice stabile da salvare
function codice(nome: string): string {
  return nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_");
}

const PELLE_UMANA = tinte("Avorio #F2CBA6,Rosata #E8B08A,Dorata #D99A66,Olivastra #BF8552,Bronzo #9A6240,Ebano #64402E");
const CHIOME = tinte("Corvino #2E2A36,Castano #6B4428,Biondo #C9973F,Rame #A84A22,Platino #D9CFB8,Argento #9A9FAB");
const OCCHI = tinte("Azzurri #3F8FD9,Verdi #46A35A,Ambra #D9962B,Nocciola #8A5630,Viola #9155C4,Rossi #C93A34");
const ABITI = tinte("Cuoio #7A4E2C,Notte #2F4468,Cremisi #8C2B30,Bosco #46582F,Porpora #573766,Cenere #55525C");
const METALLI = tinte("Oro #D9A835,Argento #A9B2BF,Bronzo #A8683A,Ossidiana #4A4458");
const ACCESSORI = forme("Medaglione,Fibbia,Diadema,Nessuno");
const SEGNI_VISO = forme("Nessuno,Cicatrice,Pittura,Lentiggini");
const CAPELLI = forme("Lunghi,Spettinati,Corti,Raccolti,Treccia,Rasati");

type Scheda = {
  pelle: [string, Voce[]]; pelle2?: [string, Voce[]]; stile: [string, Voce[]]; tinta?: [string, Voce[]];
  barba?: Voce[]; tratto?: [string, Voce[]]; variante?: Voce[]; segni?: Voce[]; occhi?: Voce[];
  base: Aspetto; femmina?: Aspetto;
};

const SCHEDE: Record<Specie, Scheda> = {
  umano: {
    pelle: ["Carnagione", PELLE_UMANA], stile: ["Capelli", CAPELLI], barba: forme("Curata,Lunga,Baffi,Nessuna"),
    base: { pelle: "rosata", stile: "lunghi", tinta: "castano", occhi: "azzurri", abito: "cremisi" },
  },
  orco: {
    pelle: ["Pelle", tinte("Verde grigia #7D8F69,Palude #5F7748,Pietra #7F8580,Muschio #8E9A4E,Ghiaccio #8FA9AD,Cenere #5E6660")],
    stile: ["Capelli", forme("Raccolti,Treccia,Rasati,Spettinati,Lunghi")], tratto: ["Zanne", forme("Medie,Lunghe,Corte,Spezzata")],
    segni: forme("Cicatrice,Cicatrici di guerra,Pittura,Nessuno"),
    base: { pelle: "verde_grigia", stile: "raccolti", tinta: "corvino", occhi: "ambra", abito: "cenere", corporatura: "robusta" },
  },
  elfo: {
    pelle: ["Carnagione", tinte("Perla #F6DCC4,Avorio #F2CBA6,Luna #DCD3DC,Rosata #E8B08A,Ambra #CF9A6A,Crepuscolo #8C7A9A")],
    stile: ["Capelli", CAPELLI], tratto: ["Orecchie", forme("Lunghe,Alte,Basse")],
    base: { pelle: "perla", stile: "lunghi", tinta: "platino", occhi: "azzurri", abito: "notte", corporatura: "esile" },
  },
  nano: {
    pelle: ["Carnagione", PELLE_UMANA], stile: ["Capelli", forme("Raccolti,Corti,Spettinati,Lunghi,Treccia,Rasati")],
    barba: forme("Intrecciata,Lunga,Doppia treccia,Curata,Nessuna"),
    base: { pelle: "rosata", stile: "raccolti", tinta: "rame", occhi: "nocciola", abito: "cuoio", corporatura: "robusta" },
    femmina: { stile: "treccia" },
  },
  aarakocra: {
    variante: forme("Falco,Colibrì,Volto umano"),
    pelle: ["Piume", tinte("Bruno #8A5C36,Grigio #7C828E,Smeraldo #2F8F6B,Zaffiro #34679E,Corvo #3D3947,Avorio #D9C9A6")],
    pelle2: ["Ventre", tinte("Crema #E6D3AC,Bianco #E8E6E0,Ruggine #B5623A,Turchese #56B5AE,Rubino #B23A4C")],
    stile: ["Cresta", forme("Alta,Ventaglio,All'indietro,Bassa")], tinta: ["Colore cresta", tinte("Bruno #6B4428,Oro #D19A34,Rubino #B8333F,Zaffiro #2F6DB5,Bianco #E6E2D6,Corvo #2E2A36")],
    base: { pelle: "bruno", pelle2: "crema", stile: "alta", tinta: "oro", occhi: "ambra", abito: "notte" },
  },
  simsui: {
    pelle: ["Pelliccia", tinte("Neve #E9EEF4,Ghiaccio #C3DBEC,Azzurra #8FBBDD,Perla #D8D3DE,Tempesta #7F93AB")],
    pelle2: ["Sfumature", tinte("Azzurro #7FB4DE,Bianco #F4F7FA,Blu #4E7FB8,Lilla #A99BCB,Grigio #8E98A6")],
    stile: ["Ciuffo", forme("Spettinati,Lunghi,Raccolti,Corti,Nessuno")], tinta: ["Colore ciuffo", tinte("Neve #EEF2F7,Azzurro #86B9E0,Blu #44699E,Lilla #A493C9,Argento #A3AEBC")],
    tratto: ["Coda", forme("Folta,Doppia,Raccolta")],
    base: { pelle: "neve", pelle2: "azzurro", stile: "spettinati", tinta: "azzurro", occhi: "azzurri", abito: "porpora", corporatura: "esile" },
  },
  batrace: {
    pelle: ["Pelle", tinte("Verde #5FA04A,Smeraldo #2F8C62,Oliva #8A963C,Turchese #3F9C9A,Ocra #C08A36,Rubino #A83F3A")],
    pelle2: ["Ventre", tinte("Crema #E3DDA6,Giallo #D9C25A,Bianco #DDE6DA,Arancio #D98A4A,Azzurro #9CCBD6")],
    stile: ["Dorso", forme("Macchie,Strisce,Liscio,Cresta")], tinta: ["Colore dorso", tinte("Verde scuro #2F6636,Nero #2B3230,Giallo #D1B53C,Blu #2F5F9C,Rosso #A5382F")],
    segni: forme("Nessuno,Cicatrice,Pittura"),
    base: { pelle: "verde", pelle2: "crema", stile: "macchie", tinta: "verde_scuro", occhi: "ambra", abito: "cuoio", corporatura: "esile" },
  },
  yuanti: {
    pelle: ["Carnagione", PELLE_UMANA],
    pelle2: ["Scaglie", tinte("Verdi #3F8A4C,Dorate #C29A35,Smeraldo #1F7F68,Nere #3B3A48,Cremisi #9A3436")],
    stile: ["Testa", forme("Cappuccio cobra,Lunghi,Raccolti,Treccia,Rasati")], tratto: ["Lingua", forme("Fuori,Nascosta")],
    base: { pelle: "olivastra", pelle2: "verdi", stile: "cappuccio_cobra", tinta: "corvino", occhi: "ambra", abito: "porpora", corporatura: "esile" },
  },
  goblin: {
    pelle: ["Pelle", tinte("Verde #6F9A3E,Muschio #4F7A3A,Limone #A3AD42,Palude #6A7B52,Petrolio #3F8078")],
    stile: ["Capelli", forme("Cresta,Spettinati,Raccolti,Corti,Rasati")], tratto: ["Occhiali", forme("Sugli occhi,Sulla fronte,Monocolo")],
    segni: forme("Nessuno,Cicatrice,Fuliggine,Lentiggini"),
    base: { pelle: "verde", stile: "cresta", tinta: "rame", occhi: "ambra", abito: "cuoio", corporatura: "esile" },
    femmina: { stile: "raccolti" },
  },
  fennir: {
    pelle: ["Pelliccia", tinte("Sabbia #DDB273,Rossiccia #C06A34,Duna #C99A5C,Crema #EBD3A2,Terra #8E5A36")],
    pelle2: ["Sfumature", tinte("Crema #F3E4C4,Rossiccio #B55A2C,Bianco #F2EEE6,Bruno #5E3A28")],
    stile: ["Ciuffo", forme("Spettinati,Corti,Raccolti,Lunghi,Nessuno")], tinta: ["Colore ciuffo", tinte("Rossiccio #B5542A,Sabbia #D6A45E,Bruno #5E3A28,Crema #EBD8B0,Nero #332A2C")],
    tratto: ["Corna d'ariete", forme("Piccole,Grandi,Nessuna")],
    base: { pelle: "sabbia", pelle2: "crema", stile: "spettinati", tinta: "rossiccio", occhi: "ambra", abito: "cremisi", corporatura: "esile" },
  },
  egitauro: {
    pelle: ["Carnagione", PELLE_UMANA],
    pelle2: ["Vello", tinte("Bruno #6B4630,Nero #37323A,Crema #D8C6A0,Grigio #85838A,Rossiccio #A35A30")],
    stile: ["Capelli", forme("Corti,Spettinati,Lunghi,Raccolti,Treccia,Rasati")], barba: forme("Barbetta,Lunga,Curata,Nessuna"),
    tratto: ["Corna", forme("Curve,A spirale,Dritte")],
    base: { pelle: "dorata", pelle2: "bruno", stile: "corti", tinta: "castano", occhi: "ambra", abito: "bosco", corporatura: "robusta" },
    femmina: { stile: "treccia" },
  },
  ipopul: {
    pelle: ["Carnagione", tinte("Abbronzata #C48550,Dorata #D99A66,Bronzo #9A6240,Rame #B06A40,Ebano #64402E,Rosata #E8B08A")],
    stile: ["Capelli", forme("Raccolti,Treccia,Lunghi,Corti,Spettinati,Rasati")], barba: forme("Nessuna,Curata,Baffi"),
    tratto: ["Arco", tinte("Legno chiaro #B07A40,Legno scuro #5E3B24,Osso #D8CBA6,Rosso #96352C")],
    base: { pelle: "abbronzata", stile: "raccolti", tinta: "corvino", occhi: "nocciola", abito: "bosco" },
  },
};

// Elenca le opzioni di personalizzazione della specie; quelle inutili con le scelte attuali vengono tolte
export function opzioniAspetto(specie: Specie, a: Aspetto = {}): Opzione[] {
  const s = SCHEDE[specie];
  const lista: (Opzione | null)[] = [
    s.variante ? { chiave: "variante", nome: "Variante", categoria: "corpo", voci: s.variante } : null,
    { chiave: "sesso", nome: "Sesso", categoria: "corpo", voci: forme("Maschio,Femmina") },
    { chiave: "corporatura", nome: "Corporatura", categoria: "corpo", voci: forme("Esile,Media,Robusta") },
    { chiave: "pelle", nome: s.pelle[0], categoria: "corpo", voci: s.pelle[1] },
    s.pelle2 ? { chiave: "pelle2", nome: s.pelle2[0], categoria: "corpo", voci: s.pelle2[1] } : null,
    { chiave: "occhi", nome: "Occhi", categoria: "volto", voci: s.occhi ?? OCCHI },
    { chiave: "segni", nome: "Segni sul volto", categoria: "volto", voci: s.segni ?? SEGNI_VISO },
    s.tratto ? { chiave: "tratto", nome: s.tratto[0], categoria: "volto", voci: s.tratto[1] } : null,
    { chiave: "stile", nome: s.stile[0], categoria: "capelli", voci: s.stile[1] },
    { chiave: "tinta", nome: s.tinta?.[0] ?? "Colore capelli", categoria: "capelli", voci: s.tinta?.[1] ?? CHIOME },
    s.barba && a.sesso !== "femmina" ? { chiave: "barba", nome: "Barba", categoria: "capelli", voci: s.barba } : null,
    { chiave: "abito", nome: "Colore abito", categoria: "abito", voci: ABITI },
    { chiave: "accessorio", nome: "Accessorio del segno", categoria: "segno", voci: ACCESSORI },
    a.accessorio === "nessuno" ? null : { chiave: "metallo", nome: "Metallo", categoria: "segno", voci: METALLI },
  ];
  // Arco e coda non sono parti del volto
  return lista.filter((o): o is Opzione => o !== null).map((o) => o.chiave !== "tratto" ? o
    : specie === "ipopul" ? { ...o, categoria: "abito" } : specie === "simsui" ? { ...o, categoria: "corpo" } : o);
}

// Restituisce l'aspetto iniziale della specie, sempre completo di tutte le voci
export function aspettoIniziale(specie: Specie, sesso = "maschio"): Aspetto {
  const a: Aspetto = { sesso, corporatura: "media", accessorio: "medaglione", metallo: "oro", ...SCHEDE[specie].base };
  if (sesso === "femmina") Object.assign(a, SCHEDE[specie].femmina);
  for (const o of opzioniAspetto(specie, a)) a[o.chiave] = a[o.chiave] ?? o.voci[0].id;
  return a;
}

// Cambia una voce; passando da maschio a femmina aggiorna anche l'acconciatura, se è quella iniziale
export function cambiaAspetto(specie: Specie, a: Aspetto, chiave: ChiaveAspetto, valore: string): Aspetto {
  const nuovo = { ...a, [chiave]: valore };
  if (chiave === "sesso" && a.stile === aspettoIniziale(specie, a.sesso).stile) nuovo.stile = aspettoIniziale(specie, valore).stile;
  return { ...aspettoIniziale(specie, nuovo.sesso), ...nuovo };
}

// Trova il colore scelto per una voce; se manca usa il primo disponibile
export function coloreDi(specie: Specie, a: Aspetto, chiave: ChiaveAspetto): string {
  const voci = opzioniAspetto(specie, { ...a, accessorio: "medaglione" }).find((o) => o.chiave === chiave)?.voci ?? [];
  return (voci.find((v) => v.id === a[chiave]) ?? voci[0])?.colore ?? "#888888";
}
