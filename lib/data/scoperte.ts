// ─────────────────────────────────────────────────────────────
// SCOPERTE — testi e regole di ciò che si incontra esplorando: rovine, eventi e viandanti
// ─────────────────────────────────────────────────────────────

export type Prova = "for" | "int" | "vel" | "luk" | "cos";
export const NOME_PROVA: Record<Prova, string> = { for: "Forza", int: "Intelligenza", vel: "Velocità", luk: "Fortuna", cos: "Costituzione" };

// Cosa succede dopo una scelta: "premio" dice quanto è ricca la ricompensa, hp e vigore quanto si guadagna o si perde
export type Effetto = { testo: string; premio?: "piccolo" | "medio" | "grande"; hp?: number; vigore?: number };
// Una scelta: può costare argento e può dipendere da una prova, con un esito buono e uno cattivo
export type SceltaEvento = { testo: string; costo?: number; prova?: Prova; bene: Effetto; male?: Effetto };
// "figura" segue l'ordine dei disegni in lib/game/arredi.ts: falò, carro rotto, altare, forziere maledetto
export type Evento = { nome: string; racconto: string; scelte: SceltaEvento[] };

// Nomi delle gallerie
export const NOMI_GALLERIE = [
  "Galleria dei Sussurri", "Galleria di Vecchio Ferro", "Galleria delle Ossa", "Cunicolo del Corvo", "Galleria dell'Eco", "Passaggio dei Contrabbandieri", "Galleria di Mezzanotte", "Gola di Pietra Nera",
  "Galleria del Minatore Perduto", "Cunicolo delle Lanterne", "Galleria dei Tre Respiri", "Ventre di Hurm", "Galleria del Re Sepolto", "Cunicolo Storto", "Galleria della Goccia", "Passaggio di Saur",
];

// Nomi delle rovine
export const NOMI_ROVINE = [
  "Rovine di Vel-Ashar", "Colonne del Giuramento", "Tempio Spezzato", "Resti di Ormund", "Portico dei Senza Nome", "Bastione Caduto", "Arco di Thessara",
  "Casa delle Dodici Stelle", "Torre Muta", "Soglia di Kaelum", "Rovine del Re Cieco", "Cripta all'Aperto", "Sala del Vento", "Mura di Issen", "Osservatorio Perduto", "Pietre di Morwen", "Chiostro della Cenere",
];

// Ciò che si legge tra le rovine
export const ISCRIZIONI = [
  "«Dodici segni divisero la terra. Il tredicesimo non volle la sua parte: la prese.»",
  "Una mappa incisa nella pietra mostra strade che oggi nessuno percorre più.",
  "«Chi legge di giorno non vede ciò che è scritto per la notte.»",
  "Sotto il muschio, due popoli nemici si stringono la mano. I volti sono stati scalpellati via.",
  "«Qui il Leone e il Toro spezzarono lo stesso pane. Non accadde mai più.»",
  "Un registro di pietra: nomi, date, e accanto a ogni nome lo stesso simbolo del serpente.",
  "«Non temere le Anime che camminano. Temi quelle che restano ferme.»",
  "Il pavimento è un cielo di tessere: una costellazione è stata tolta con cura, pezzo per pezzo.",
  "«Pagammo il traghettatore due volte. Tornò indietro una volta sola.»",
  "Qualcuno ha dormito qui di recente. Il fuoco è ancora tiepido.",
];

// I primi EVENTI_PIANURA capitano ovunque, gli altri solo in montagna
export const EVENTI_PIANURA = 8;
export const EVENTI: Evento[] = [
  { nome: "Falò abbandonato", racconto: "Un fuoco acceso, una pentola che bolle e nessuno attorno. L'odore è buono.", scelte: [
    { testo: "Riposa accanto al fuoco", bene: { testo: "Ti scaldi e riprendi le forze.", hp: 25, vigore: 25 } },
    { testo: "Fruga tra le coperte", prova: "luk", bene: { testo: "Sotto una coperta c'era un piccolo bottino.", premio: "medio" }, male: { testo: "Un serpente dormiva al caldo. Non era l'unico ad avere freddo.", hp: -8 } },
  ] },
  { nome: "Carro rovesciato", racconto: "Un mercante cerca di rialzare il suo carro. La ruota affonda nel fango.", scelte: [
    { testo: "Solleva il carro", prova: "for", bene: { testo: "Il carro torna in piedi. Il mercante insiste per ringraziarti.", premio: "medio" }, male: { testo: "Il carro ricade. Il mercante ti ringrazia lo stesso.", premio: "piccolo", vigore: -10 } },
    { testo: "Comprane una parte del carico", costo: 40, bene: { testo: "Merce ammaccata, ma vale più di quanto hai pagato.", premio: "grande" } },
  ] },
  { nome: "Altare dimenticato", racconto: "Una ciotola di pietra, ancora piena d'acqua limpida. Attorno, offerte di secoli fa.", scelte: [
    { testo: "Lascia un'offerta", costo: 25, bene: { testo: "L'acqua si illumina. Ti senti rinato.", hp: 60, vigore: 40, premio: "piccolo" } },
    { testo: "Decifra le rune", prova: "int", bene: { testo: "Le rune parlano di te. Impari qualcosa che non sapevi di sapere.", premio: "medio" }, male: { testo: "Le rune si spengono prima dell'ultima riga.", vigore: -8 } },
  ] },
  { nome: "Forziere incatenato", racconto: "Un forziere stretto da catene nere. Dentro, qualcosa bussa piano.", scelte: [
    { testo: "Spezza le catene", prova: "for", bene: { testo: "Le catene cedono. Dentro non c'era nessuno, solo ricchezze.", premio: "grande" }, male: { testo: "La catena scatta come una frusta.", hp: -12 } },
    { testo: "Rispondi bussando", prova: "luk", bene: { testo: "Tre colpi, poi uno scatto. Il forziere si apre da solo.", premio: "medio" }, male: { testo: "Silenzio. Qualunque cosa fosse, ora sa che ci sei.", vigore: -10 } },
  ] },
  { nome: "Accampamento silenzioso", racconto: "Tende vuote attorno a un fuoco morente. Le impronte vanno in ogni direzione.", scelte: [
    { testo: "Segui le impronte", prova: "vel", bene: { testo: "Raggiungi i fuggitivi: temevano i banditi, ti pagano la compagnia.", premio: "medio" }, male: { testo: "Le tracce si perdono tra le rocce.", vigore: -8 } },
    { testo: "Ravviva il fuoco e aspetta", bene: { testo: "Nessuno torna, ma il riposo ti fa bene.", hp: 20, vigore: 30 } },
  ] },
  { nome: "Pellegrino ferito", racconto: "Un pellegrino siede accanto a un carretto senza ruote, con una gamba fasciata alla meglio.", scelte: [
    { testo: "Rifai la fasciatura", prova: "int", bene: { testo: "Il sangue si ferma. Ti affida ciò che portava al tempio.", premio: "medio" }, male: { testo: "Fai del tuo meglio. Lui sorride: basterà.", premio: "piccolo" } },
    { testo: "Dagli qualche moneta", costo: 15, bene: { testo: "«Chi dona per strada, per strada riceve.»", premio: "piccolo", vigore: 15 } },
  ] },
  { nome: "Pietra dei desideri", racconto: "Una pietra levigata dalle mani di mille viandanti. Ognuno ha lasciato una moneta e una domanda.", scelte: [
    { testo: "Lascia una moneta e chiedi", costo: 10, prova: "luk", bene: { testo: "La pietra trema. Qualcosa rotola ai tuoi piedi.", premio: "grande" }, male: { testo: "Nessuna risposta. Forse era la domanda sbagliata.", premio: "piccolo" } },
    { testo: "Appoggia la mano e basta", bene: { testo: "La pietra è calda come un respiro.", vigore: 20 } },
  ] },
  { nome: "Scrigno del giocatore", racconto: "Uno scrigno con tre leve e un biglietto: «Una ti premia, una ti insegna, una ti morde».", scelte: [
    { testo: "Tira una leva a caso", prova: "luk", bene: { testo: "Scatta quella giusta.", premio: "medio" }, male: { testo: "Era quella che morde.", hp: -10 } },
    { testo: "Smonta il meccanismo", prova: "int", bene: { testo: "Tutte e tre le leve, nessun morso.", premio: "grande" }, male: { testo: "Una molla salta via e lo scrigno si blocca.", vigore: -6 } },
  ] },
  { nome: "Valanga", racconto: "Un boato, poi il bianco. La slavina è passata da poco e da sotto la neve spunta una mano che si muove.", scelte: [
    { testo: "Scava a mani nude", prova: "cos", bene: { testo: "Lo tiri fuori vivo. Trema, ride e ti riempie le mani.", premio: "grande" }, male: { testo: "Le dita si gelano, ma alla fine esce da solo. Ti ringrazia comunque.", premio: "piccolo", hp: -8 } },
    { testo: "Corri a tagliare la seconda slavina", prova: "vel", bene: { testo: "Arrivi in cima un attimo prima. La montagna si ferma.", premio: "medio" }, male: { testo: "La neve ti travolge fino alle ginocchia.", hp: -12, vigore: -10 } },
  ] },
  { nome: "Frana", racconto: "Massi grandi come case hanno chiuso una vecchia miniera. Tra le pietre luccica qualcosa.", scelte: [
    { testo: "Sposta i massi", prova: "for", bene: { testo: "Dietro c'era il deposito dei minatori, intatto.", premio: "grande" }, male: { testo: "Un masso rotola dalla parte sbagliata.", hp: -10 } },
    { testo: "Studia le crepe", prova: "int", bene: { testo: "Basta un sasso, quello giusto. La parete si apre da sola.", premio: "medio" }, male: { testo: "Le crepe raccontano solo che è meglio allontanarsi.", vigore: -6 } },
  ] },
  { nome: "Bivacco dello scalatore", racconto: "Corde, picconi e un diario congelato. L'ultima pagina dice: «Domani la cima».", scelte: [
    { testo: "Leggi il diario", bene: { testo: "Impari dove mettere i piedi quando la montagna non ti vuole.", premio: "piccolo", vigore: 20 } },
    { testo: "Cerca lo scalatore", prova: "luk", bene: { testo: "È in una grotta qui sopra, con la caviglia rotta e il sorriso intero.", premio: "grande" }, male: { testo: "Trovi solo il suo cappello. Lo lasci dove il vento non lo prende.", vigore: -10 } },
  ] },
];

export type Viandante = { nome: string; ruolo: string; frase: string };
// Viandanti: {luogo}, {verso} e {passi} vengono sostituiti con un posto vero nei dintorni
export const VIANDANTI: Viandante[] = [
  { nome: "Pellegrino", ruolo: "Saggio errante", frase: "Cammino da quando il cielo ha perso una stella. Se cerchi riposo, {luogo} è a {verso}, circa {passi} passi." },
  { nome: "Mercante errante", ruolo: "Mercante", frase: "Le strade sono più sicure del bosco, e più veloci. {verso}, a {passi} passi, trovi {luogo}: lì si vende tutto." },
  { nome: "Cacciatrice", ruolo: "Cacciatrice", frase: "Ho seguito tracce strane fin qui. Vengono da {luogo}, a {verso}. Se ci vai, tieni la mano sull'arma." },
  { nome: "Cantastorie", ruolo: "Bibliotecario", frase: "A {luogo} raccontano una storia che non finisce mai. È a {verso}, {passi} passi: vai a sentire come continua." },
  { nome: "Guardia in congedo", ruolo: "Guardia", frase: "Trent'anni di servizio e nessuno mi ha mai chiesto la strada. {luogo}? A {verso}. {passi} passi, se non ti perdi." },
  { nome: "Erborista", ruolo: "Alchimista", frase: "I cerchi di pietre non sono morti: chi ci entra vede lontano. Il più vicino borgo è {luogo}, a {verso}." },
  { nome: "Minatore", ruolo: "Minatore", frase: "Certe gallerie crollate portano ancora dall'altra parte. Basta spalare. Per dormire c'è {luogo}, a {verso}." },
  { nome: "Mercenario", ruolo: "Mercenario", frase: "Paga la carovana, se hai fretta. Se hai coraggio, {luogo} è a {verso}: {passi} passi e qualche sorpresa." },
];
