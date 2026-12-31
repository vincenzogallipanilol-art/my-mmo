// ─────────────────────────────────────────────────────────────
// GILDE — le cinque gilde: sede, maestro, prova d'ingresso, vantaggi dei gradi, incarichi e storia.
// Il bonus d'iscrizione si applica UNA VOLTA e non si può cambiare gilda.
// I vantaggi dei gradi invece si sommano a video e in battaglia, come quelli della classe: non cambiano i dati salvati
// ─────────────────────────────────────────────────────────────

export type BonusGilda = {
  for?: number;
  int?: number;
  vel?: number;
  res?: number;
  luk?: number;
  hp_max?: number;
  mana_max?: number;
  vigore_max?: number;
};

export type Gilda = {
  id:          string;
  nome:        string;
  emoji:       string;
  colore:      string;
  motto:       string;
  descrizione: string;
  bonus:       BonusGilda;
  bonus_label: string;   // testo leggibile del bonus per la UI
  luogo_id:    string;   // sede della gilda
  segreta?:    boolean;  // si mostra solo a chi ha trovato l'indizio
  maestro:     string;   // id dell'NPC che accoglie e affida la storia
  maestroNome: string;   // nome da mostrare se gli NPC non sono ancora caricati
  accoglienza: string;   // cosa dice il maestro a chi non è iscritto
  saluto:      string;   // cosa dice ai membri
  prova:       Prova;
  vantaggi:    Vantaggio[]; // uno per ogni grado sopra Recluta, si sommano
  incarichi:   Incarico[];
  storia:      [Capitolo, Capitolo, Capitolo];
};

// Statistiche con cui si tira il dado
export type StatProva = "for" | "int" | "vel" | "cos" | "luk";
export type Turno = { testo: string; stat: StatProva; difficolta: number };
export type Prova = { titolo: string; turni: [Turno, Turno, Turno] }; // ne servono due riuscite su tre

// Vantaggio di un grado: punti alle statistiche oppure sconto nella Bottega, in percentuale
export type Vantaggio = { testo: string; for?: number; int?: number; vel?: number; cos?: number; luk?: number; hp_max?: number; mana_max?: number; vigore_max?: number; sconto?: number };

// Obiettivi: "nemici", "missioni" e "luoghi" contano da quando si accetta; "oggetti" si consegnano dallo zaino;
// "plico" si porta alla sede delle gilde di un'altra capitale; "dado" si gioca subito, una volta sola
export type Obiettivo =
  | { tipo: "nemici" | "missioni" | "luoghi"; quanti: number }
  | { tipo: "oggetti"; item: string; nome: string; quanti: number }
  | { tipo: "plico" }
  | { tipo: "dado"; stat: StatProva; difficolta: number };
export type Incarico = { id: string; titolo: string; testo: string; obiettivo: Obiettivo };
export type Capitolo = { titolo: string; testo: string; fine: string; grado: number; obiettivo: Exclude<Obiettivo, { tipo: "dado" }> };

// Progressi del personaggio nella gilda; assente finché non fa la prima azione
export type DatiGilda = {
  rep?: number;                    // reputazione
  giorno?: string;                 // giorno a cui si riferiscono gli incarichi
  incarichi?: Record<string, { base: number; meta?: string; fatto?: boolean; fallito?: boolean }>;
  storia?: number;                 // capitoli conclusi, da 0 a 3
  capitolo?: { base: number; meta?: string } | null; // capitolo in corso
  indizio?: boolean;               // ha scoperto la gilda segreta
  cercato?: string;                // ultimo giorno in cui ha cercato l'indizio
};

export type Grado = { nome: string; rep: number };
// Gradi e reputazione necessaria; per l'ultimo serve anche la storia conclusa
export const GRADI: Grado[] = [
  { nome: "Recluta", rep: 0 }, { nome: "Membro", rep: 100 }, { nome: "Veterano", rep: 300 }, { nome: "Ufficiale", rep: 650 }, { nome: "Maestro", rep: 1100 },
];
export const CAPITOLI = 3;            // capitoli della storia di ogni gilda
export const REP_INCARICO = 20;       // reputazione di un incarico del giorno
export const REP_CAPITOLO = [60, 90, 150]; // reputazione dei tre capitoli
export const INCARICHI_AL_GIORNO = 3;
export const SCONTO_BOTTEGA_GILDA = 10; // per cento in meno per i membri, rispetto alla Bottega

// Scrive un incarico in una riga
const inc = (id: string, titolo: string, testo: string, obiettivo: Obiettivo): Incarico => ({ id, titolo, testo, obiettivo });

export const GILDE: Gilda[] = [
  {
    id: "guerrieri", nome: "Gilda dei Guerrieri", emoji: "🗡️", colore: "#D63A3A", motto: "Forza e resistenza sopra tutto",
    descrizione: "La gilda più antica. Forgia guerrieri capaci di resistere a qualsiasi tempesta. Chi entra esce più forte — o non esce.",
    bonus: { for: 2, res: 1, hp_max: 20 }, bonus_label: "+2 FOR  +1 RES  +20 HP max", luogo_id: "Loc_0001",
    maestro: "NPC_003", maestroNome: "Comandante Thrak",
    accoglienza: "Qui non si entra chiedendo permesso. Tre assalti contro di me: reggine due e il ferro è tuo.",
    saluto: "La Legione non dorme mai, e nemmeno noi. Cosa hai abbattuto oggi?",
    prova: { titolo: "Duello con il Comandante", turni: [
      { testo: "Thrak carica a testa bassa: fermalo con lo scudo.", stat: "cos", difficolta: 12 },
      { testo: "Le lame si incrociano: spingi più forte di lui.", stat: "for", difficolta: 12 },
      { testo: "Ultimo assalto: colpisci prima che si rialzi.", stat: "for", difficolta: 13 },
    ] },
    vantaggi: [{ testo: "+10 HP massimi", hp_max: 10 }, { testo: "+1 COS", cos: 1 }, { testo: "+15 HP massimi", hp_max: 15 }, { testo: "+2 FOR", for: 2 }],
    incarichi: [
      inc("caccia", "Caccia al nemico", "Sconfiggi 5 nemici, dove vuoi.", { tipo: "nemici", quanti: 5 }),
      inc("ronda", "Ronda breve", "Sconfiggi 3 nemici lungo la strada.", { tipo: "nemici", quanti: 3 }),
      inc("ferro", "Ferro per la fucina", "Porta 2 Frammenti di Ferro ai fabbri della gilda.", { tipo: "oggetti", item: "Itm_0127", nome: "Frammento di Ferro", quanti: 2 }),
      inc("ordini", "Ordini sigillati", "Consegna gli ordini a un'altra sede.", { tipo: "plico" }),
      inc("allenamento", "Braccio di ferro", "Sfida un veterano davanti a tutti: un solo tentativo.", { tipo: "dado", stat: "for", difficolta: 13 }),
      inc("onore", "Parola data", "Porta a termine una missione qualsiasi.", { tipo: "missioni", quanti: 1 }),
    ],
    storia: [
      { titolo: "Il ferro spezzato", testo: "Una lama della Legione è tornata senza il suo padrone. Thrak vuole sapere cosa gira fuori dalle mura: abbatti 10 nemici e porta la risposta.", fine: "Dieci. E nessuno di loro sapeva usare un'arma. Allora chi ha spezzato quella lama?", grado: 0, obiettivo: { tipo: "nemici", quanti: 10 } },
      { titolo: "Il nome sulla lama", testo: "Sull'elsa c'è un nome graffiato. Porta l'elsa alla sede di un'altra capitale: là qualcuno saprà leggerlo.", fine: "Era un nostro fratello, caduto coprendo una ritirata. Ora ha di nuovo un nome.", grado: 1, obiettivo: { tipo: "plico" } },
      { titolo: "Chi resta in piedi", testo: "Il fratello caduto teneva il muro da solo. Adesso tocca a te: abbatti 25 nemici in suo onore.", fine: "Il muro ha retto. Da oggi, quando parlo io, parli anche tu.", grado: 2, obiettivo: { tipo: "nemici", quanti: 25 } },
    ],
  },
  {
    id: "maghi", nome: "Gilda dei Maghi", emoji: "🔮", colore: "#9B59B6", motto: "La magia governa il mondo",
    descrizione: "La conoscenza è potere. La Gilda dei Maghi studia le energie primordiali e le concentra in chi merita di portare il titolo di Mago.",
    bonus: { int: 3, mana_max: 30 }, bonus_label: "+3 INT  +30 MANA max", luogo_id: "Loc_0009",
    maestro: "NPC_089", maestroNome: "Oracolo Cieco",
    accoglienza: "Non vedo il tuo volto, ma sento il tuo potere tremare. Rispondi a tre enigmi e capiremo se trema di paura.",
    saluto: "Ti ho sentito arrivare prima che partissi. Siediti, c'è da studiare.",
    prova: { titolo: "I tre enigmi dell'Oracolo", turni: [
      { testo: "Una runa si accende a metà: completa il segno mancante.", stat: "int", difficolta: 12 },
      { testo: "L'Oracolo tace e ti lascia nel buio: tieni ferma la mente.", stat: "cos", difficolta: 10 },
      { testo: "Tre fiamme, una sola è vera: scegli quale spegnere.", stat: "int", difficolta: 13 },
    ] },
    vantaggi: [{ testo: "+10 MANA massimo", mana_max: 10 }, { testo: "+1 INT", int: 1 }, { testo: "+20 MANA massimo", mana_max: 20 }, { testo: "+2 INT", int: 2 }],
    incarichi: [
      inc("reagenti", "Reagenti freschi", "Porta 2 Erbe Curative al laboratorio.", { tipo: "oggetti", item: "Itm_0126", nome: "Erba Curativa", quanti: 2 }),
      inc("ampolle", "Ampolle di mana", "Porta una Pozione di Mana Piccola agli apprendisti.", { tipo: "oggetti", item: "Itm_0189", nome: "Pozione di Mana Piccola", quanti: 1 }),
      inc("runa", "Decifrare la runa", "Leggi una runa antica: un solo tentativo.", { tipo: "dado", stat: "int", difficolta: 13 }),
      inc("tomo", "Il tomo in prestito", "Riporta un tomo alla sede di un'altra capitale.", { tipo: "plico" }),
      inc("rilievi", "Rilievi arcani", "Entra in un luogo in cui non sei mai stato.", { tipo: "luoghi", quanti: 1 }),
      inc("essenze", "Essenze dei caduti", "Sconfiggi 3 nemici e raccogline l'energia.", { tipo: "nemici", quanti: 3 }),
    ],
    storia: [
      { titolo: "La pagina bianca", testo: "Dal libro più antico della gilda è sparita una pagina. L'Oracolo dice che il mondo ne conserva l'eco: visita 2 luoghi nuovi e ascolta.", fine: "Sì, la sento anch'io. La pagina non è stata strappata: se n'è andata da sola.", grado: 0, obiettivo: { tipo: "luoghi", quanti: 2 } },
      { titolo: "Fuoco per vedere", testo: "Per leggere ciò che non vuole essere letto serve luce viva. Porta un'Essenza di Fuoco Minore.", fine: "Guarda: le parole tornano. Parlano di te, e questo non mi piace.", grado: 1, obiettivo: { tipo: "oggetti", item: "Itm_0137", nome: "Essenza di Fuoco Minore", quanti: 1 } },
      { titolo: "La mano che scrive", testo: "La pagina chiede di essere riscritta da chi ha vissuto abbastanza. Porta a termine 3 missioni e torna a raccontarle.", fine: "Il libro è di nuovo intero, e l'ultima riga è tua. Un Maestro non legge la storia: la aggiunge.", grado: 2, obiettivo: { tipo: "missioni", quanti: 3 } },
    ],
  },
  {
    id: "ladri", nome: "Gilda dei Ladri", emoji: "🦹", colore: "#F39C12", motto: "Velocità e fortuna sono le nostre armi",
    descrizione: "Non chiedono chi sei né da dove vieni. Se sei veloce abbastanza da entrare, sei abbastanza veloce per servire la Gilda.",
    bonus: { vel: 2, luk: 2 }, bonus_label: "+2 VEL  +2 LUK", luogo_id: "Loc_0010",
    maestro: "NPC_093", maestroNome: "Scum",
    accoglienza: "Da dove vieni non è affar mio. Prendimi la borsa senza farti vedere e ne parliamo.",
    saluto: "Le mani le hai ancora tutte e due? Bene, allora si lavora.",
    prova: { titolo: "La borsa di Scum", turni: [
      { testo: "La stanza è piena: attraversala senza urtare nessuno.", stat: "vel", difficolta: 12 },
      { testo: "Scum si gira all'improvviso: spera che guardi altrove.", stat: "luk", difficolta: 11 },
      { testo: "La borsa è a un palmo: prendila e sparisci.", stat: "vel", difficolta: 13 },
    ] },
    vantaggi: [{ testo: "+10 VIGORE massimo", vigore_max: 10 }, { testo: "+1 VEL", vel: 1 }, { testo: "+1 LUK", luk: 1 }, { testo: "+2 VEL", vel: 2 }],
    incarichi: [
      inc("borseggio", "Dita leggere", "Alleggerisci un mercante distratto: un solo tentativo.", { tipo: "dado", stat: "vel", difficolta: 13 }),
      inc("serratura", "Serratura ostinata", "Apri uno scrigno senza chiave: un solo tentativo.", { tipo: "dado", stat: "luk", difficolta: 12 }),
      inc("merce", "Merce che scotta", "Porta un pacco alla sede di un'altra capitale, senza domande.", { tipo: "plico" }),
      inc("ottone", "Chiavi per ogni porta", "Porta una Chiave d'Ottone Inutile: per noi non lo è.", { tipo: "oggetti", item: "Itm_0128", nome: "Chiave d'Ottone Inutile", quanti: 1 }),
      inc("vie", "Vie di fuga", "Entra in un luogo in cui non sei mai stato.", { tipo: "luoghi", quanti: 1 }),
      inc("testimoni", "Testimoni scomodi", "Sconfiggi 3 nemici che hanno visto troppo.", { tipo: "nemici", quanti: 3 }),
    ],
    storia: [
      { titolo: "Il colpo mancato", testo: "Qualcuno ha svuotato il nascondiglio prima di noi. Scum vuole nuove tane: scopri 2 luoghi in cui non sei mai stato.", fine: "Buone tane. In una c'era il nostro sacco, vuoto. Qualcuno ci conosce bene.", grado: 0, obiettivo: { tipo: "luoghi", quanti: 2 } },
      { titolo: "La moneta segnata", testo: "Nel sacco è rimasta una moneta con un segno. Portane una uguale, una Moneta del Destino, e la confronteremo.", fine: "Stesso conio. Il ladro dei ladri è uno di noi, e sa che lo cerchiamo.", grado: 1, obiettivo: { tipo: "oggetti", item: "Itm_0131", nome: "Moneta del Destino", quanti: 1 } },
      { titolo: "Rubare al ladro", testo: "Il traditore si nasconde in un'altra capitale. Lasciagli questo messaggio nella sede delle gilde: capirà che lo abbiamo trovato.", fine: "Ha restituito tutto, fino all'ultima moneta. Nessuna lama, solo paura: così lavora un Maestro.", grado: 2, obiettivo: { tipo: "plico" } },
    ],
  },
  {
    id: "mercanti", nome: "Gilda dei Mercanti", emoji: "⚖️", colore: "#2ECC71", motto: "Il commercio è potere",
    descrizione: "Oro, argento, diamanti — la Gilda dei Mercanti controlla le rotte commerciali di tutto il mondo conosciuto. L'iscrizione apre porte che nessuna spada può aprire.",
    bonus: { luk: 1, for: 1, int: 1 }, bonus_label: "+1 FOR  +1 INT  +1 LUK", luogo_id: "Loc_0005",
    maestro: "NPC_042", maestroNome: "Marcus Oro",
    accoglienza: "Compro tutto, vendo a caro prezzo. Oggi il prezzo sei tu: convincimi che vali l'investimento.",
    saluto: "Ogni passo che fai costa suole. Vediamo di farle fruttare.",
    prova: { titolo: "La trattativa", turni: [
      { testo: "Marcus spara una cifra assurda: fai i conti prima di lui.", stat: "int", difficolta: 12 },
      { testo: "Un facchino ti mette alla prova: solleva la cassa di perle.", stat: "for", difficolta: 11 },
      { testo: "Ultima offerta, prendere o lasciare: rischia.", stat: "luk", difficolta: 12 },
    ] },
    vantaggi: [{ testo: "Bottega: sconto del 3%", sconto: 3 }, { testo: "Bottega: sconto del 6%", sconto: 3 }, { testo: "Bottega: sconto del 9%", sconto: 3 }, { testo: "Bottega: sconto del 12%", sconto: 3 }],
    incarichi: [
      inc("trattativa", "Prezzo di favore", "Chiudi una trattativa difficile: un solo tentativo.", { tipo: "dado", stat: "int", difficolta: 12 }),
      inc("campionario", "Campionario", "Porta un campione alla sede di un'altra capitale.", { tipo: "plico" }),
      inc("viveri", "Viveri per la carovana", "Porta 3 Pani del Viandante.", { tipo: "oggetti", item: "Itm_0190", nome: "Pane del Viandante", quanti: 3 }),
      inc("gemma", "Pietra da stimare", "Porta una Gemma Grezza al banco.", { tipo: "oggetti", item: "Itm_0135", nome: "Gemma Grezza", quanti: 1 }),
      inc("piazze", "Nuove piazze", "Entra in un luogo in cui non sei mai stato.", { tipo: "luoghi", quanti: 1 }),
      inc("strade", "Strade sicure", "Sconfiggi 3 nemici che minacciano le carovane.", { tipo: "nemici", quanti: 3 }),
    ],
    storia: [
      { titolo: "La nave in ritardo", testo: "Un carico di perle non è mai arrivato. Porta la polizza alla sede di un'altra capitale e chiedi chi l'ha pagata.", fine: "Pagata due volte, da due padroni. Qualcuno vende ciò che non ha.", grado: 0, obiettivo: { tipo: "plico" } },
      { titolo: "Il peso giusto", testo: "Per smascherare un falso serve un originale. Porta un Lingotto d'Acciaio di buona lega.", fine: "La bilancia non mente: le loro casse sono piene di sabbia.", grado: 1, obiettivo: { tipo: "oggetti", item: "Itm_0132", nome: "Lingotto d'Acciaio", quanti: 1 } },
      { titolo: "Aprire la rotta", testo: "Con i truffatori fuori gioco serve una rotta nuova. Scopri 4 luoghi in cui non sei mai stato e tracciala tu.", fine: "Una rotta con il tuo nome sopra. È la sola firma che un mercante rispetti, Maestro.", grado: 2, obiettivo: { tipo: "luoghi", quanti: 4 } },
    ],
  },
  {
    id: "ombre", nome: "Gilda delle Ombre", emoji: "🌑", colore: "#4A4A8A", motto: "L'oscurità è la nostra alleata",
    descrizione: "Non ne parla nessuno. Eppure esistono. Si vocifera che i loro agenti abitino ogni città — che ogni ombra possa essere un loro membro. Unirsi significa sparire.",
    bonus: { luk: 3, vel: 1, vigore_max: 15 }, bonus_label: "+3 LUK  +1 VEL  +15 VIGORE max", luogo_id: "Loc_0010", segreta: true,
    maestro: "NPC_177", maestroNome: "Spia Hiss",
    accoglienza: "Hai visto il segno. Pochi lo vedono, meno ancora lo seguono. Fammi vedere come sparisci.",
    saluto: "Nessuno ti ha visto entrare. Nemmeno io, quasi.",
    prova: { titolo: "Sparire", turni: [
      { testo: "Una lanterna si avvicina: scivola fuori dalla luce.", stat: "vel", difficolta: 12 },
      { testo: "Il pavimento scricchiola: affidati alla sorte.", stat: "luk", difficolta: 12 },
      { testo: "Resta immobile finché Hiss non smette di cercarti.", stat: "cos", difficolta: 11 },
    ] },
    vantaggi: [{ testo: "+10 VIGORE massimo", vigore_max: 10 }, { testo: "+1 LUK", luk: 1 }, { testo: "+1 VEL", vel: 1 }, { testo: "+2 LUK", luk: 2 }],
    incarichi: [
      inc("ascolto", "Orecchio alla porta", "Ascolta una conversazione che non ti riguarda: un solo tentativo.", { tipo: "dado", stat: "luk", difficolta: 13 }),
      inc("pedinare", "Un passo indietro", "Pedina un messaggero senza farti notare: un solo tentativo.", { tipo: "dado", stat: "vel", difficolta: 13 }),
      inc("cifrato", "Messaggio cifrato", "Lascia un biglietto alla sede di un'altra capitale.", { tipo: "plico" }),
      inc("contratto", "Il contratto", "Sconfiggi 4 nemici. Nessuna domanda.", { tipo: "nemici", quanti: 4 }),
      inc("antidoto", "Precauzioni", "Porta un Antidoto: qualcuno ne avrà bisogno.", { tipo: "oggetti", item: "Itm_0192", nome: "Antidoto", quanti: 1 }),
      inc("occhi", "Occhi ovunque", "Entra in un luogo in cui non sei mai stato.", { tipo: "luoghi", quanti: 1 }),
    ],
    storia: [
      { titolo: "Il primo silenzio", testo: "Qualcuno ha fatto il nostro nome ad alta voce. Abbatti 8 nemici: la voce deve smettere di correre.", fine: "Silenzio. Ma chi ha parlato conosceva il segno sul muro.", grado: 0, obiettivo: { tipo: "nemici", quanti: 8 } },
      { titolo: "Il traditore", testo: "Un medaglione passa di mano a ogni tradimento. Trova un Medaglione del Traditore e portalo qui.", fine: "Dentro c'è un ritratto. È il mio. Interessante.", grado: 1, obiettivo: { tipo: "oggetti", item: "Itm_0144", nome: "Medaglione del Traditore", quanti: 1 } },
      { titolo: "Nessuno alla porta", testo: "Porta questo sigillo spezzato alla sede di un'altra capitale. Chi deve capire capirà, e io non sarò più l'unica ombra qui dentro.", fine: "È finita, e nessuno saprà mai che eri tu. Benvenuto dove non c'è nessuno, Maestro.", grado: 2, obiettivo: { tipo: "plico" } },
    ],
  },
];

// Cerca una gilda dal suo id
export function getGildaById(id: string | null | undefined): Gilda | undefined {
  return GILDE.find((g) => g.id === id);
}

// Grado raggiunto, da 0 a 4: l'ultimo chiede anche la storia conclusa
export function gradoDi(dati: DatiGilda | undefined): number {
  const rep = dati?.rep ?? 0;
  let grado = 0;
  while (grado < GRADI.length - 1 && rep >= GRADI[grado + 1].rep) grado++;
  return grado === GRADI.length - 1 && (dati?.storia ?? 0) < CAPITOLI ? grado - 1 : grado;
}

export type BonusGradi = { for: number; int: number; vel: number; cos: number; luk: number; hp_max: number; mana_max: number; vigore_max: number; sconto: number };

// Somma i vantaggi dei gradi raggiunti; zero per chi non ha una gilda
export function getBonusGradi(p: { gilda_id?: string | null; gilda_dati?: DatiGilda }): BonusGradi {
  const tot: BonusGradi = { for: 0, int: 0, vel: 0, cos: 0, luk: 0, hp_max: 0, mana_max: 0, vigore_max: 0, sconto: 0 };
  getGildaById(p.gilda_id)?.vantaggi.slice(0, gradoDi(p.gilda_dati)).forEach((v) => {
    (Object.keys(tot) as (keyof BonusGradi)[]).forEach((k) => { tot[k] += v[k] ?? 0; });
  });
  return tot;
}

// Prezzo della Bottega con lo sconto dei Mercanti
export function prezzoScontato(prezzo: number, p: { gilda_id?: string | null; gilda_dati?: DatiGilda }, inPiu = 0): number {
  return Math.max(1, Math.round((prezzo * (100 - getBonusGradi(p).sconto - inPiu)) / 100));
}
