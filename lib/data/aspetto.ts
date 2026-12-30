// ─────────────────────────────────────────────────────────────
// ASPETTO — opzioni di personalizzazione disponibili per ogni razza giocabile
// Tre tipi di opzione: lista di forme, lista di colori, cursore da 0 a 100
// ─────────────────────────────────────────────────────────────

export type Voce = { id: string; nome: string; colore?: string };
export type Aspetto = Record<string, string | number>;
export type Categoria = "corpo" | "volto" | "capelli" | "segni" | "vestiti" | "zodiaco";
export type Opzione = {
  chiave: string; nome: string; categoria: Categoria; gruppo: string;
  voci?: Voce[];                   // forme o colori; se manca è un cursore
  estremi?: [string, string];      // etichette ai lati del cursore
  iniziale?: string | number;
  se?: (a: Aspetto) => boolean;    // l'opzione compare solo quando ha effetto
};

export type Specie =
  | "umano" | "orco" | "elfo" | "nano" | "aarakocra" | "simsui"
  | "batrace" | "yuanti" | "goblin" | "fennir" | "egitauro" | "ipopul";

// Collega l'ID della razza nel database al disegno da usare
export const SPECIE: Record<string, Specie> = {
  Razza_01: "umano", Razza_02: "orco", Razza_03: "elfo", Razza_04: "nano",
  Razza_08: "aarakocra", Razza_09: "simsui", Razza_71: "batrace", Razza_07: "yuanti",
  Razza_05: "goblin", Razza_72: "fennir", Razza_73: "egitauro", Razza_74: "ipopul",
};

// Razze bestiali: al posto di capelli e trucco hanno manto, creste e motivi
export function bestiale(s: Specie): boolean {
  return s === "aarakocra" || s === "simsui" || s === "batrace" || s === "fennir";
}

// Trasforma un nome leggibile in un codice stabile da salvare
function codice(nome: string): string {
  return nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_");
}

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

// ── Colori ────────────────────────────────────────────────────

const PELLE = tinte("Porcellana #F9E0CC,Avorio #F2CBA6,Rosata #E8B08A,Pesca #EBB58F,Sabbia #DDB083,Dorata #D99A66,Miele #C98B52,Olivastra #BF8552,Abbronzata #C48550,Rame #B06A40,Bronzo #9A6240,Nocciola #86543A,Cacao #744A34,Ebano #64402E,Notte #4A2F26,Cenere #A89A94");
const CHIOME = tinte("Corvino #2E2A36,Nero blu #26304A,Bruno #4A3228,Castano #6B4428,Nocciola #8A5C36,Rame #A84A22,Rosso fuoco #C2371F,Mogano #6E2A24,Fragola #C9785A,Miele #B57A35,Biondo #C9973F,Grano #DDB968,Platino #D9CFB8,Argento #9A9FAB,Bianco #ECEAE6,Blu #3560A8,Turchese #2F9C9C,Verde #3F8A4C,Viola #7A4AA8,Rosa #CC6B94");
const OCCHI = tinte("Azzurri #3F8FD9,Ghiaccio #9CCBE6,Blu notte #2E4C9C,Turchesi #2FB0A8,Verdi #46A35A,Smeraldo #1F8A5C,Oliva #8A8F3A,Ambra #D9962B,Oro #EBC23A,Nocciola #8A5630,Castani #5E3820,Neri #35303A,Grigi #8C95A0,Viola #9155C4,Magenta #C9489A,Rossi #C93A34,Arancio #E0702A,Bianchi #DDE2E8");
const STOFFE = tinte("Lino #CFC0A0,Canapa #A99468,Cuoio #7A4E2C,Bruno #5A3D28,Terra #8A6242,Ruggine #A0522D,Mattone #8E4434,Cremisi #8C2B30,Vinaccia #5E2A3C,Porpora #573766,Lavanda #7E6F98,Notte #2F4468,Denim #4A6A8C,Carta da zucchero #7F9BB0,Petrolio #0E6A82,Salvia #7C8C68,Bosco #46582F,Muschio #66702F,Senape #B08A32,Cenere #55525C,Fumo #85838A,Carbone #35323A");
const METALLI = tinte("Oro #D9A835,Oro rosa #D08A70,Ottone #B08D3C,Rame #B5613A,Bronzo #A8683A,Argento #A9B2BF,Platino #D5DBE0,Ferro #6C7480,Ossidiana #4A4458,Osso #DCCFAE,Giada #4F9A70,Legno #7A5230");
const PIETRE = tinte("Rubino #C22F3E,Ambra #E0952B,Topazio #E8C840,Smeraldo #2F9C55,Giada #7ABF92,Acquamarina #58C4C4,Zaffiro #2F62C9,Ametista #8B4CC4,Quarzo rosa #E09AB4,Perla #EDE8E0,Onice #302C38");
const INCHIOSTRI = tinte("Nero #2A2530,Blu #2C4C8C,Rosso #9C2A2E,Verde #2F6B40,Viola #5E3490,Bianco #E8E4DC,Oro metallico #E0B040,Argento metallico #C2CAD4,Rame metallico #C8744A,Azzurro luminoso #4FD8FF,Verde luminoso #6CFF8A,Viola luminoso #C77CFF,Rosso luminoso #FF5A4A,Oro luminoso #FFE066");
const VELLI = tinte("Neve #E9EEF4,Crema #EBD8B0,Sabbia #DDB273,Duna #C99A5C,Rossiccio #B55A2C,Ruggine #8E4426,Bruno #6B4630,Cacao #4A3226,Nero #37323A,Grigio #85838A,Tempesta #7F93AB,Perla #D8D3DE,Ghiaccio #C3DBEC,Azzurro #7FB4DE,Blu #4E7FB8,Lilla #A99BCB");
const PIUME = tinte("Bruno #8A5C36,Fulvo #B5793F,Sabbia #D0AE78,Avorio #D9C9A6,Bianco #E8E6E0,Grigio #7C828E,Corvo #3D3947,Smeraldo #2F8F6B,Verde #5C9C3E,Turchese #3FA8A8,Zaffiro #34679E,Indaco #4A4A9C,Viola #7A4A9C,Magenta #B0407C,Rubino #B23A3E,Arancio #D9782F,Oro #D9A734");
const UMIDE = tinte("Verde #5FA04A,Smeraldo #2F8C62,Lime #97B83A,Oliva #8A963C,Muschio #56683A,Turchese #3F9C9A,Azzurro #4F8FC9,Blu #2F5F9C,Viola #75509C,Rubino #A83F3A,Arancio #D9772F,Ocra #C08A36,Giallo #D9BC3A,Fango #7A6248,Nero #35393A,Crema #E3DDA6");
const ORCHESCHE = tinte("Verde grigia #7D8F69,Palude #5F7748,Muschio #8E9A4E,Oliva #6E7440,Bosco #4C6640,Pietra #7F8580,Ghiaccio #8FA9AD,Cenere #5E6660,Ruggine #96694E,Fango #75624E,Ardesia #56606E,Sabbia nera #4C4640");
const GOBLINESCHE = tinte("Verde #6F9A3E,Mela #8DB548,Limone #A3AD42,Muschio #4F7A3A,Palude #6A7B52,Giada #4F9A70,Petrolio #3F8078,Azzurra #5C8CA0,Ocra #B0903F,Ruggine #A06A42,Cenere #7A8078");

const UGUALE: Voce = { id: "uguale", nome: "Uguale" };
const NESSUNO: Voce = { id: "nessuno", nome: "Nessuno" };

// ── Costruttori di opzioni ────────────────────────────────────

// Opzione con forme o colori tra cui scegliere
function scelta(categoria: Categoria, gruppo: string, chiave: string, nome: string, voci: Voce[], altro: Partial<Opzione> = {}): Opzione {
  return { categoria, gruppo, chiave, nome, voci, ...altro };
}

// Opzione regolata con un cursore da 0 a 100
function cursore(categoria: Categoria, gruppo: string, chiave: string, nome: string, estremi: [string, string], iniziale: number, altro: Partial<Opzione> = {}): Opzione {
  return { categoria, gruppo, chiave, nome, estremi, iniziale, ...altro };
}

const ACCONCIATURE = "Lunghi,Lisci,Spettinati,Ricci,Corti,Caschetto,Ciuffo laterale,Raccolti,Coda alta,Coda bassa,Doppio chignon,Treccia,Doppia treccia,Trecce sottili,Corona di trecce,Cresta,Rasati ai lati,Rasati,Calvo";

type Scheda = { pelle: Voce[]; nomePelle?: string; base: Aspetto; donna?: Aspetto; barba?: boolean };

const SCHEDE: Record<Specie, Scheda> = {
  umano: { pelle: PELLE, barba: true, base: { pelle: "rosata", stile: "lunghi", tinta: "castano", barba: "curata", occhi: "azzurri", busto_colore: "cremisi", gambe_colore: "bruno" } },
  orco: { pelle: ORCHESCHE, barba: true, base: { stile: "raccolti", tinta: "corvino", barba: "nessuna", occhi: "ambra", muscoli: 80, grasso: 25, cicatrice_viso: "occhio_destro", busto_colore: "cenere", gambe_colore: "bruno", naso: "largo", naso_dim: 60, sopracciglia: "arrabbiate" } },
  elfo: { pelle: tinte("Perla #F6DCC4,Luna #DCD3DC,Crepuscolo #8C7A9A,Ombra #5E5470").concat(PELLE), base: { stile: "lunghi", tinta: "platino", occhi: "azzurri", muscoli: 20, grasso: 5, busto_colore: "notte", busto_dettagli: "lino", gambe_colore: "fumo", occhi_forma: "allungati" } },
  nano: { pelle: PELLE, barba: true, base: { pelle: "rosata", stile: "raccolti", tinta: "rame", barba: "intrecciata", barba_lunghezza: 60, occhi: "nocciola", muscoli: 60, grasso: 45, busto_colore: "cuoio", gambe_colore: "cenere", naso: "largo", naso_dim: 60 }, donna: { stile: "doppia_treccia" } },
  aarakocra: { pelle: PIUME, nomePelle: "Colore piume", base: { pelle2: "crema", stile: "alta", tinta: "oro", occhi: "ambra", busto_colore: "notte", gambe_colore: "notte" } },
  simsui: { pelle: VELLI, nomePelle: "Colore pelliccia", base: { pelle: "neve", pelle2: "azzurro", stile: "spettinati", tinta: "azzurro", occhi: "azzurri", muscoli: 20, grasso: 15, busto_colore: "porpora", busto_dettagli: "lino", gambe_colore: "cenere" } },
  batrace: { pelle: UMIDE, nomePelle: "Colore pelle", base: { pelle: "verde", pelle2: "crema", motivo: "maculato", motivo_colore: "muschio", occhi: "ambra", muscoli: 25, grasso: 25, busto_colore: "cuoio", gambe_colore: "bosco" } },
  yuanti: { pelle: PELLE, base: { pelle: "olivastra", pelle2: "verdi", stile: "calvo", tinta: "corvino", occhi: "ambra", muscoli: 25, grasso: 10, busto_colore: "porpora", busto_dettagli: "carbone", gambe_colore: "carbone" } },
  goblin: { pelle: GOBLINESCHE, base: { stile: "cresta", tinta: "rame", occhi: "ambra", muscoli: 15, grasso: 15, busto_colore: "cuoio", gambe_colore: "muschio", naso: "a_punta", naso_dim: 60 }, donna: { stile: "raccolti" } },
  fennir: { pelle: VELLI, nomePelle: "Colore pelliccia", base: { pelle: "sabbia", pelle2: "crema", stile: "spettinati", tinta: "rossiccio", occhi: "ambra", muscoli: 25, grasso: 10, corna: "a_spirale", corna_dim: 30, busto_colore: "cremisi", busto_dettagli: "senape", gambe_colore: "cenere" } },
  egitauro: { pelle: PELLE, barba: true, base: { pelle: "dorata", pelle2: "bruno", stile: "corti", tinta: "castano", barba: "pizzetto", occhi: "ambra", muscoli: 60, corna: "curve", busto_colore: "bosco", gambe_colore: "bosco", gambe: "gonnellino" }, donna: { stile: "treccia" } },
  ipopul: { pelle: PELLE, barba: true, base: { pelle: "abbronzata", stile: "coda_alta", tinta: "corvino", barba: "nessuna", occhi: "nocciola", muscoli: 45, grasso: 10, busto_colore: "bosco", gambe_colore: "terra" } },
};

// Dice se un'opzione vale una delle voci indicate
const vale = (chiave: string, ...valori: string[]) => (a: Aspetto) => valori.includes(String(a[chiave]));
// Dice se un'opzione non vale nessuna delle voci indicate
const nonVale = (chiave: string, ...valori: string[]) => (a: Aspetto) => !valori.includes(String(a[chiave]));

// Elenca le opzioni del corpo
function opzioniCorpo(s: Specie): Opzione[] {
  const c = "corpo", sch = SCHEDE[s];
  return [
    ...(s === "aarakocra" ? [scelta(c, "Fisico", "variante", "Variante", forme("Falco,Colibrì,Volto umano"))] : []),
    scelta(c, "Fisico", "sesso", "Sesso", forme("Maschio,Femmina")),
    cursore(c, "Fisico", "altezza", "Altezza", ["Basso", "Alto"], 50),
    cursore(c, "Fisico", "muscoli", "Muscoli", ["Esile", "Muscoloso"], 35),
    cursore(c, "Fisico", "grasso", "Grasso", ["Asciutto", "Grasso"], 20),
    scelta(c, "Colori", "pelle", sch.nomePelle ?? "Carnagione", sch.pelle),
    ...(s === "aarakocra" ? [scelta(c, "Colori", "pelle2", "Ventre e volto", PIUME.concat(tinte("Crema #E6D3AC")))]
      : s === "simsui" || s === "fennir" ? [scelta(c, "Colori", "pelle2", "Muso, zampe e punta della coda", VELLI)]
      : s === "batrace" ? [scelta(c, "Colori", "pelle2", "Ventre", UMIDE)] : []),
    ...(s === "simsui" || s === "fennir" ? [scelta(c, "Coda", "coda", "Coda", forme("Folta,Sottile,Raccolta,Doppia"))] : []),
    ...(s === "ipopul" ? [scelta(c, "Arco", "arco", "Colore arco", tinte("Legno chiaro #B07A40,Legno scuro #5E3B24,Mogano #7A3226,Osso #D8CBA6,Nero #38323A,Verde #4F6A38"))] : []),
  ];
}

// Elenca le opzioni del volto
function opzioniVolto(s: Specie): Opzione[] {
  const v = "volto", rana = s === "batrace", volpe = s === "simsui" || s === "fennir", uccello = s === "aarakocra";
  const lista: Opzione[] = [
    ...(rana ? [] : [
      scelta(v, "Occhi", "occhi_forma", "Forma", forme("Normali,Tondi,Allungati,Stretti,Socchiusi")),
      cursore(v, "Occhi", "occhi_dist", "Distanza", ["Vicini", "Lontani"], 50),
    ]),
    cursore(v, "Occhi", "occhi_dim", "Dimensione", ["Piccoli", "Grandi"], 50),
    scelta(v, "Occhi", "occhi", "Colore", OCCHI),
    scelta(v, "Occhi", "occhio_destro", "Secondo occhio", [UGUALE, ...OCCHI]),
    cursore(v, "Occhi", "opacita", "Opacità", ["Limpidi", "Velati"], 0),
  ];
  if (!bestiale(s)) lista.push(
    scelta(v, "Sopracciglia", "sopracciglia", "Forma", forme("Arcuate,Dritte,Arrabbiate,Tristi,Nessuna")),
    cursore(v, "Sopracciglia", "soprac_folte", "Foltezza", ["Sottili", "Folte"], 20, { se: nonVale("sopracciglia", "nessuna") }),
    cursore(v, "Sopracciglia", "soprac_lunghe", "Lunghezza", ["Corte", "Lunghe"], 50, { se: nonVale("sopracciglia", "nessuna") }),
    scelta(v, "Sopracciglia", "soprac_colore", "Colore", [UGUALE, ...CHIOME], { se: nonVale("sopracciglia", "nessuna") }),
    scelta(v, "Naso", "naso", "Forma", forme("Piccolo,Dritto,Largo,Aquilino,A punta")),
    cursore(v, "Naso", "naso_dim", "Dimensione", ["Piccolo", "Grande"], 40),
    scelta(v, "Labbra", "labbra", "Forma", forme("Sottili,Carnose,Sorriso,Broncio")),
    cursore(v, "Labbra", "labbra_dim", "Larghezza", ["Strette", "Larghe"], 30),
    scelta(v, "Labbra", "labbra_colore", "Colore", [{ id: "naturale", nome: "Naturale" }, ...tinte("Rosa #C9706C,Rosse #A8343A,Vinaccia #6E2A3C,Corallo #D9694A,Viola #75448C,Blu #3C558C,Nere #2E2830")]),
  );
  if (volpe) lista.push(cursore(v, "Muso", "muso_dim", "Dimensione muso", ["Corto", "Pronunciato"], 40), cursore(v, "Muso", "orecchie_dim", "Dimensione orecchie", ["Piccole", "Grandi"], s === "fennir" ? 70 : 35));
  if (uccello) lista.push(
    cursore(v, "Becco", "muso_dim", "Dimensione becco", ["Corto", "Lungo"], 50, { se: nonVale("variante", "volto_umano") }),
    scelta(v, "Becco", "becco_colore", "Colore becco", tinte("Giallo #E0A63A,Arancio #D9702A,Rosso #B03A30,Nero #4A4048,Avorio #DCCFB0,Grigio #8C9098"), { se: nonVale("variante", "volto_umano") }));
  if (rana) lista.push(cursore(v, "Bocca", "muso_dim", "Larghezza bocca", ["Stretta", "Larga"], 70));
  if (s === "orco") lista.push(scelta(v, "Zanne", "zanne", "Forma", forme("Intere,Spezzata,Una sola,Ad anello")), cursore(v, "Zanne", "zanne_dim", "Lunghezza", ["Corte", "Lunghe"], 45));
  if (s === "elfo" || s === "goblin" || s === "orco") lista.push(
    cursore(v, "Orecchie", "orecchie_dim", "Lunghezza", ["Corte", "Lunghe"], 50),
    cursore(v, "Orecchie", "orecchie_alte", "Inclinazione", ["Basse", "Alte"], 50));
  if (s === "goblin") lista.push(scelta(v, "Occhiali", "occhiali", "Posizione", forme("Sugli occhi,Sulla fronte,Monocolo,Nessuno")), scelta(v, "Occhiali", "lenti", "Lenti", PIETRE, { iniziale: "acquamarina", se: nonVale("occhiali", "nessuno") }));
  if (s === "yuanti") lista.push(scelta(v, "Lingua", "lingua", "Lingua", forme("Fuori,Nascosta")));
  if (!bestiale(s)) lista.push(
    cursore(v, "Età e pelle", "rughe", "Rughe", ["Giovane", "Anziano"], 0),
    cursore(v, "Età e pelle", "lentiggini", "Lentiggini", ["Nessuna", "Molte"], 0),
    cursore(v, "Età e pelle", "pori", "Pori", ["Liscia", "Ruvida"], 0));
  return lista;
}

// Elenca le opzioni di capelli e barba, oppure manto e creste per le razze bestiali
function opzioniCapelli(s: Specie): Opzione[] {
  const c = "capelli", conChioma = nonVale("stile", "calvo", "nessuno");
  const motivi = [
    scelta(c, "Motivo", "motivo", s === "batrace" ? "Motivo della pelle" : s === "aarakocra" ? "Motivo delle piume" : "Motivo della pelliccia", forme("Tinta unita,Tigrato,Maculato,Pezzato,Calzini,Sfumato,Dorso scuro")),
    scelta(c, "Motivo", "motivo_colore", "Colore del motivo", s === "batrace" ? UMIDE : s === "aarakocra" ? PIUME : VELLI, { iniziale: s === "simsui" ? "tempesta" : "bruno", se: nonVale("motivo", "tinta_unita") }),
    cursore(c, "Motivo", "motivo_quanto", "Intensità", ["Leggero", "Fitto"], 50, { se: nonVale("motivo", "tinta_unita") }),
  ];
  const corna = (nessuna: boolean) => [
    scelta(c, "Corna", "corna", "Forma", forme("A spirale,Curve,Dritte,Corte" + (nessuna ? ",Nessuna" : ""))),
    cursore(c, "Corna", "corna_dim", "Dimensione", ["Piccole", "Grandi"], 60, { se: nonVale("corna", "nessuna") }),
    scelta(c, "Corna", "corna_colore", "Colore", tinte("Osso #C9B183,Pietra #A8937A,Ebano #4A3E40,Grigio #8C8C92,Avorio #E3D8BC,Rosse #8C3A30"), { se: nonVale("corna", "nessuna") }),
  ];
  if (s === "aarakocra") return [
    scelta(c, "Cresta", "stile", "Forma", forme("Alta,Ventaglio,All'indietro,Bassa,Nessuno")),
    cursore(c, "Cresta", "cresta_dim", "Lunghezza", ["Corta", "Lunga"], 50, { se: conChioma }),
    scelta(c, "Cresta", "tinta", "Colore", PIUME), ...motivi,
  ];
  if (s === "batrace") return [
    scelta(c, "Cresta", "stile", "Cresta", forme("Nessuno,Pinna,Spine")),
    cursore(c, "Cresta", "cresta_dim", "Lunghezza", ["Corta", "Lunga"], 50, { se: conChioma }),
    scelta(c, "Cresta", "tinta", "Colore", UMIDE, { iniziale: "rubino", se: conChioma }), ...motivi,
  ];
  if (s === "simsui" || s === "fennir") return [
    ...motivi, scelta(c, "Ciuffo", "stile", "Forma", forme("Nessuno,Spettinati,Corti,Lunghi,Raccolti,Coda bassa,Treccia")),
    scelta(c, "Ciuffo", "tinta", "Colore", VELLI, { se: conChioma }), ...(s === "fennir" ? corna(true) : []),
  ];
  const lista: Opzione[] = [
    ...(s === "yuanti" ? [
      scelta(c, "Squame", "cappuccio", "Collo da cobra", forme("Aperto,Stretto,Nessuno")),
      cursore(c, "Squame", "squame", "Quantità", ["Poche", "Ovunque"], 55),
      scelta(c, "Squame", "pelle2", "Colore", tinte("Verdi #3F8A4C,Smeraldo #1F7F68,Oliva #7C8436,Dorate #C29A35,Rame #A8623A,Cremisi #9A3436,Viola #6C4590,Blu #34608F,Turchesi #2F9494,Nere #3B3A48,Bianche #D5D6D0")),
      scelta(c, "Squame", "squame_colore2", "Riflessi", tinte("Dorati #D0A83C,Verdi #5CAA5C,Rossi #B0443C,Neri #34323E,Bianchi #E0E0D8,Azzurri #5AA0C8")),
    ] : []),
    scelta(c, "Capelli", "stile", "Acconciatura", forme(ACCONCIATURE)),
    scelta(c, "Capelli", "tinta", "Colore", CHIOME, { se: conChioma }),
    scelta(c, "Capelli", "meches", "Mèches", [NESSUNO, ...CHIOME], { se: conChioma }),
    cursore(c, "Capelli", "meches_quante", "Quantità mèches", ["Poche", "Molte"], 40, { se: (a) => conChioma(a) && a.meches !== "nessuno" }),
    scelta(c, "Capelli", "punte", "Sfumatura alle punte", [NESSUNO, ...CHIOME], { se: conChioma }),
    cursore(c, "Capelli", "punte_quanto", "Altezza sfumatura", ["Solo punte", "Alta"], 40, { se: (a) => conChioma(a) && a.punte !== "nessuno" }),
    cursore(c, "Capelli", "grigio", "Ingrigimento", ["Nessuno", "Completo"], 0, { se: conChioma }),
  ];
  if (SCHEDE[s].barba) {
    const uomo = (a: Aspetto) => a.sesso !== "femmina", conBarba = (a: Aspetto) => uomo(a) && a.barba !== "nessuna";
    lista.push(
      scelta(c, "Barba", "barba", "Forma", forme("Nessuna,Incolta,Pizzetto,Curata,Piena,Baffi,Baffi lunghi,Basette,Intrecciata,Doppia treccia"), { se: uomo }),
      cursore(c, "Barba", "barba_lunghezza", "Lunghezza", ["Corta", "Lunga"], 35, { se: (a) => conBarba(a) && !vale("barba", "incolta", "basette")(a) }),
      cursore(c, "Barba", "barba_folta", "Foltezza", ["Rada", "Folta"], 60, { se: conBarba }),
      scelta(c, "Barba", "barba_colore", "Colore", [UGUALE, ...CHIOME], { se: conBarba }));
  }
  if (s === "egitauro") lista.push(...corna(false), scelta(c, "Vello", "pelle2", "Colore del vello", VELLI));
  return lista;
}

// Elenca cicatrici, tatuaggi e pitture; le razze bestiali hanno solo le cicatrici
function opzioniSegni(s: Specie): Opzione[] {
  const g = "segni", ferito = (a: Aspetto) => a.cicatrice_viso !== "nessuna" || a.cicatrice_corpo !== "nessuna";
  const lista: Opzione[] = [
    scelta(g, "Cicatrici", "cicatrice_viso", "Viso", forme("Nessuna,Occhio sinistro,Occhio destro,Guancia sinistra,Guancia destra,Fronte,Labbro,Graffi")),
    scelta(g, "Cicatrici", "cicatrice_corpo", "Corpo", forme("Nessuna,Petto,Braccio sinistro,Braccio destro,Entrambe le braccia,Gambe")),
    cursore(g, "Cicatrici", "cicatrice_fonda", "Profondità", ["Leggera", "Profonda"], 40, { se: ferito }),
    cursore(g, "Cicatrici", "cicatrice_guarita", "Guarigione", ["Fresca", "Rimarginata"], 70, { se: ferito }),
  ];
  if (!bestiale(s)) lista.push(
    scelta(g, "Tatuaggi", "tatuaggio", "Simbolo", forme("Nessuno,Tribale,Runa arcana,Spirale,Fulmine,Fiamma,Occhio,Stemma del segno")),
    scelta(g, "Tatuaggi", "tatuaggio_zona", "Zona", forme("Guancia,Fronte,Petto,Braccio sinistro,Braccio destro,Entrambe le braccia,Gambe"), { se: nonVale("tatuaggio", "nessuno") }),
    scelta(g, "Tatuaggi", "tatuaggio_colore", "Colore", INCHIOSTRI, { se: nonVale("tatuaggio", "nessuno") }),
    scelta(g, "Pittura di guerra", "pittura", "Forma", forme("Nessuna,Strisce,Maschera,Metà volto,Artigli,Punti,Linea verticale")),
    scelta(g, "Pittura di guerra", "pittura_colore", "Colore", INCHIOSTRI, { iniziale: "rosso", se: nonVale("pittura", "nessuna") }));
  return lista;
}

// Elenca le parti del vestiario iniziale: modello e colore di ognuna
function opzioniVestiti(s: Specie): Opzione[] {
  const v = "vestiti", zampe = s === "aarakocra" || s === "batrace" || s === "egitauro", volpe = s === "simsui" || s === "fennir";
  const gambe = s === "egitauro" || s === "aarakocra" ? "Gonnellino,Brache corte,Gonna" : s === "batrace" ? "Brache corte,Pantaloni larghi,Gonnellino,Gonna" : "Pantaloni,Pantaloni larghi,Brache corte,Gonna,Gonnellino";
  const testa = s === "umano" || s === "orco" || s === "elfo" || s === "nano" || s === "goblin" || s === "ipopul" ? "Nessuno,Bandana,Cappuccio,Cappello di paglia" : "Nessuno,Bandana";
  return [
    scelta(v, "Testa", "testa", "Modello", forme(testa)),
    scelta(v, "Testa", "testa_colore", "Colore", STOFFE, { iniziale: "mattone", se: nonVale("testa", "nessuno") }),
    scelta(v, "Busto", "busto", "Modello", forme("Tradizionale,Tunica,Camicia,Casacca,Gilet,Farsetto,Veste lunga")),
    scelta(v, "Busto", "busto_colore", "Colore", STOFFE),
    scelta(v, "Busto", "busto_dettagli", "Cintura e dettagli", STOFFE, { iniziale: "cuoio" }),
    scelta(v, "Mani", "mani", "Modello", forme("Nessuno,Polsini,Fasce,Mezzi guanti"), { iniziale: s === "umano" || s === "ipopul" ? "polsini" : "nessuno" }),
    scelta(v, "Mani", "mani_colore", "Colore", STOFFE, { iniziale: "cuoio", se: nonVale("mani", "nessuno") }),
    scelta(v, "Gambe", "gambe", "Modello", forme(gambe)),
    scelta(v, "Gambe", "gambe_colore", "Colore", STOFFE),
    ...(zampe ? [] : [
      scelta(v, "Piedi", "piedi", "Modello", forme("Stivali,Scarpe,Sandali,Fasce,Nessuno"), { iniziale: volpe ? "nessuno" : "stivali" }),
      scelta(v, "Piedi", "piedi_colore", "Colore", STOFFE, { iniziale: "cuoio", se: nonVale("piedi", "nessuno") }),
    ]),
  ];
}

// Elenca gli accessori con il simbolo del segno zodiacale
function opzioniZodiaco(): Opzione[] {
  const z = "zodiaco", g = "Accessorio del segno", gioiello = nonVale("accessorio", "nessuno", "tatuaggio");
  return [
    scelta(z, g, "accessorio", "Tipo", forme("Collana,Anello,Orecchino,Due orecchini,Spilla,Bracciale,Fibbia,Diadema,Tatuaggio,Nessuno")),
    scelta(z, g, "metallo", "Materiale", METALLI, { se: gioiello }),
    scelta(z, g, "pietra", "Pietra", PIETRE, { se: gioiello }),
    scelta(z, g, "segno_zona", "Zona del tatuaggio", forme("Guancia,Fronte,Petto,Braccio sinistro,Braccio destro,Gambe"), { se: vale("accessorio", "tatuaggio") }),
    scelta(z, g, "segno_colore", "Colore del tatuaggio", INCHIOSTRI, { se: vale("accessorio", "tatuaggio") }),
  ];
}

const elenchi = new Map<Specie, Opzione[]>();

// Restituisce tutte le opzioni della specie, calcolate una volta sola
function tutteLeOpzioni(s: Specie): Opzione[] {
  let o = elenchi.get(s);
  if (!o) elenchi.set(s, (o = [...opzioniCorpo(s), ...opzioniVolto(s), ...opzioniCapelli(s), ...opzioniSegni(s), ...opzioniVestiti(s), ...opzioniZodiaco()]));
  return o;
}

// Restituisce solo le opzioni che hanno effetto con le scelte attuali
export function opzioniAspetto(specie: Specie, a: Aspetto): Opzione[] {
  return tutteLeOpzioni(specie).filter((o) => !o.se || o.se(a));
}

// Restituisce l'aspetto iniziale della specie, sempre completo di tutte le voci
export function aspettoIniziale(specie: Specie, sesso = "maschio"): Aspetto {
  const s = SCHEDE[specie], scelte: Aspetto = { ...s.base, ...(sesso === "femmina" ? s.donna : {}), sesso };
  const a: Aspetto = {};
  for (const o of tutteLeOpzioni(specie)) a[o.chiave] = scelte[o.chiave] ?? o.iniziale ?? o.voci![0].id;
  return a;
}

// Cursori che di solito restano bassi, perché ai valori alti coprono il volto
const RARI = ["rughe", "lentiggini", "pori", "opacita", "grigio"];
// Voci facoltative che nella scelta casuale compaiono solo ogni tanto
const FACOLTATIVE = ["occhio_destro", "tatuaggio", "pittura", "meches", "punte", "cicatrice_viso", "cicatrice_corpo", "soprac_colore", "barba_colore"];

// Crea un aspetto casuale per la specie, sempre valido e completo
export function aspettoCasuale(specie: Specie): Aspetto {
  const a: Aspetto = {};
  for (const o of tutteLeOpzioni(specie)) {
    if (o.voci) a[o.chiave] = FACOLTATIVE.includes(o.chiave) && Math.random() < 0.7 ? o.voci[0].id : o.voci[Math.floor(Math.random() * o.voci.length)].id;
    else a[o.chiave] = RARI.includes(o.chiave) ? (Math.random() < 0.75 ? 0 : Math.round(Math.random() * 50)) : Math.round(10 + Math.random() * 80);
  }
  if (a.accessorio === "nessuno") a.accessorio = "collana";
  return aspettoCompleto(specie, a);
}

// Completa un aspetto salvato: aggiunge le voci mancanti e corregge quelle che non esistono più
export function aspettoCompleto(specie: Specie, a: Aspetto): Aspetto {
  const c = aspettoIniziale(specie, a.sesso === "femmina" ? "femmina" : "maschio");
  for (const o of tutteLeOpzioni(specie)) {
    const v = a[o.chiave];
    if (o.voci ? o.voci.some((x) => x.id === v) : typeof v === "number") c[o.chiave] = v;
  }
  return c;
}

// Cambia una voce; passando da maschio a femmina aggiorna anche l'acconciatura, se è quella iniziale
export function cambiaAspetto(specie: Specie, a: Aspetto, chiave: string, valore: string | number): Aspetto {
  const nuovo = { ...a, [chiave]: valore };
  if (chiave === "sesso" && a.stile === aspettoIniziale(specie, String(a.sesso)).stile) nuovo.stile = aspettoIniziale(specie, String(valore)).stile;
  return nuovo;
}

// Trova il colore scelto per una voce; null se la scelta non è un colore ("Uguale", "Nessuno")
export function coloreDi(specie: Specie, a: Aspetto, chiave: string): string | null {
  return tutteLeOpzioni(specie).find((o) => o.chiave === chiave)?.voci?.find((v) => v.id === a[chiave])?.colore ?? null;
}

// Valori iniziali di muscoli e grasso: il disegno parte da qui per allargare o stringere la figura
export function fisicoBase(specie: Specie): [number, number] {
  const b = SCHEDE[specie].base;
  return [Number(b.muscoli ?? 35) / 100, Number(b.grasso ?? 20) / 100];
}

// ── Simboli dei segni zodiacali ───────────────────────────────

export const EMBLEMI: Record<Specie, string[]> = {
  umano: [".#.#.#.", "#######", "##.#.##", "#######", ".##.##.", ".#####.", "..###.."],        // Leone
  orco: ["#.....#", "#.....#", ".#####.", "..###..", ".#####.", ".#####.", "..###.."],         // Toro
  elfo: ["...#...", "#######", "#..#..#", "#..#..#", "##.#.##", "...#...", ".#####."],         // Bilancia
  nano: ["#.#.#..", "######.", "#.#.###", "#.#.#.#", "#.#.##.", "#.#.#..", "...##.#"],         // Vergine
  aarakocra: ["#######", ".#...#.", ".#...#.", ".#...#.", ".#...#.", ".#...#.", "#######"],    // Gemelli
  simsui: ["##...##", "#.#.#.#", ".#...#.", "..###..", "#######", ".#####.", "#.#.#.#"],       // Cancro
  batrace: ["#.....#", ".#...#.", "..#.#..", "#######", "..#.#..", ".#...#.", "#.....#"],      // Pesci
  yuanti: ["..###..", ".#...#.", ".....#.", "#.###.#", ".#####.", "#.###.#", ".#...#."],       // Scorpione
  goblin: [".......", ".#..#..", "#.##.##", ".......", ".#..#..", "#.##.##", "......."],       // Acquario
  fennir: [".##.##.", "#..#..#", "#..#..#", "...#...", "...#...", "...#...", "...#..."],       // Ariete
  egitauro: ["#..#...", "#.#.#..", ".#..#..", ".#..##.", ".#.#..#", "..##..#", "..#.##."],     // Capricorno
  ipopul: ["...####", ".....##", "....#.#", "#..#..#", ".##....", ".##....", "#..#..."],       // Sagittario
};
