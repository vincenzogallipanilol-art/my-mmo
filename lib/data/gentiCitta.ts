import type { Aspetto } from "./aspetto";
import type { NpcRecord } from "./Npc";
import type { Quest } from "./Quest";

// ─────────────────────────────────────────────────────────────
// GENTI DELLE CITTÀ — chi si incontra in ogni regione: popolo, vestiti, divisa delle guardie,
// cosa vendono i mercanti, cosa dicono gli abitanti e le due missioni locali di ogni capitale
// ─────────────────────────────────────────────────────────────

type Persona = { nome: string; sesso: "maschio" | "femmina"; ruolo: string; dialogo: string };
export type Gente = {
  luogo: string; razza: string | null;           // null = gente di ogni razza
  colori: string[]; dettagli: string[];          // tinte dei vestiti di tutti i giorni
  divisa: Aspetto; corpo: string;                // vestito e nome della guardia
  nomi: [string, string];                        // nomi maschili e femminili
  merci: string[];                               // mestieri dei mercanti ai banchi
  guardie: string[]; banchi: string[]; voci: string[];
  capitano?: Persona; mercante?: Persona;        // i due personaggi delle missioni locali
  missioni?: [{ titolo: string; lore: string; descrizione: string }, { titolo: string; lore: string; creatura: string; plurale: string }];
};

export const GENTI: { [regione: string]: Gente } = {
  Mythalia: {
    luogo: "Loc_0002", razza: "Razza_01", colori: ["cremisi", "mattone", "senape", "lino"], dettagli: ["senape", "lino"], divisa: { busto: "farsetto", busto_colore: "cremisi", busto_dettagli: "senape", gambe_colore: "carbone", muscoli: 65 }, corpo: "Guardia del Leone",
    nomi: ["Tiberio,Marco,Ettore,Livio,Corrado,Ruggero", "Livia,Bianca,Elena,Giulia,Costanza,Viola"], merci: ["Fornaio", "Orafo", "Venditrice di spezie"],
    guardie: ["Tieni la lama nel fodero e la testa alta. Qui comanda il Leone.", "Il re vuole le porte aperte di giorno. Di notte vuole noi svegli.", "Hai la schiena dritta. Hai mai pensato alla guardia?"],
    banchi: ["Pane caldo, oro freddo. Scegli in fretta, la fila è lunga.", "Tutto ciò che luccica qui è passato dalle mie mani.", "Zafferano di Helion-Oasis! Costa quanto un anello e dura meno."],
    voci: ["I tetti rossi si vedono fin dalla Valle della Torre. Mio nonno ci ha lasciato la schiena.", "Quando suona la campana grande, anche i leoni di pietra sembrano voltarsi.", "Il Consiglio dei Saggi litiga da tre giorni. Vuol dire che stanno per decidere qualcosa."],
    capitano: { nome: "Sergente Aurea", sesso: "femmina", ruolo: "Guardia del Leone", dialogo: "Un leone che dorme è pur sempre un leone. Una guardia che dorme è solo una guardia licenziata." },
    mercante: { nome: "Orsino il Tegolaio", sesso: "maschio", ruolo: "Mercante di tegole", dialogo: "Ogni tetto rosso che vedi è uscito dal mio forno. Quelli storti sono di mio cognato." },
    missioni: [{ titolo: "Tegole contate", lore: "Dal deposito di Orsino spariscono tegole ogni notte, e chi le porta via lascia impronte piccole con tre dita.", descrizione: "Orsino vuole che la guardia sappia dei furti al deposito. Avvisa il Sergente Aurea." }, { titolo: "Impronte con tre dita", lore: "Aurea conosce quelle impronte: sono coboldi, e le tegole gli servono per coprire una tana.", creatura: "Coboldo", plurale: "Coboldi" }],
  },
  "Iron-Bastion": {
    luogo: "Loc_0001", razza: "Razza_02", colori: ["carbone", "cenere", "bruno", "ruggine"], dettagli: ["fumo", "ruggine"], divisa: { busto: "farsetto", busto_colore: "carbone", busto_dettagli: "bosco", gambe_colore: "carbone", muscoli: 95 }, corpo: "Legionario",
    nomi: ["Grum,Vorak,Durg,Hargan,Brok,Urzak", "Marga,Ruka,Shagra,Vurna,Ghera,Orka"], merci: ["Fabbro", "Macellaio", "Conciatore di pelli"],
    guardie: ["Il Muro non dorme. Nemmeno io.", "Parola data, parola mantenuta. Altrimenti c'è il fossato.", "Armi lucide, bocca chiusa. Passa."],
    banchi: ["Ferro dei Martelli Rossi. Se si rompe, ti sei rotto prima tu.", "Carne delle Corna Basse, tagliata stamattina.", "Cuoio di toro. Regge le frecce e le suocere."],
    voci: ["Nei bracieri del Muro il fuoco brucia da prima che nascesse mio nonno.", "Karvath batte il ferro, noi battiamo i nemici. Funziona.", "Le corna sui tetti non sono decorazioni. Sono promesse."],
    capitano: { nome: "Vigile Morga", sesso: "femmina", ruolo: "Legione d'Acciaio", dialogo: "Ho contato i mattoni di questo tratto di Muro. Se ne manca uno, lo so." },
    mercante: { nome: "Durgan Mezzocorno", sesso: "maschio", ruolo: "Mercante di ferro", dialogo: "Il corno l'ho perso in un duello. L'altro orco ha perso il resto." },
    missioni: [{ titolo: "Un carico troppo leggero", lore: "Il ferro di Karvath arriva sempre pesato due volte. Stavolta mancano tre barre e i carrettieri giurano di non aver dormito.", descrizione: "Durgan vuole che la Legione controlli la strada dei carri. Parla con Vigile Morga." }, { titolo: "Denti sulla strada dei carri", lore: "I carrettieri hanno gettato il ferro per scappare dai lupi. Si vergognavano a dirlo.", creatura: "Lupo Grigio", plurale: "Lupi Grigi" }],
  },
  Luminalis: {
    luogo: "Loc_0009", razza: "Razza_03", colori: ["lino", "carta_da_zucchero", "lavanda", "salvia"], dettagli: ["lino", "senape"], divisa: { busto: "tunica", busto_colore: "carta_da_zucchero", busto_dettagli: "senape", gambe_colore: "lino" }, corpo: "Custode della Bilancia",
    nomi: ["Elandor,Silvan,Thalion,Maeris,Faelar,Ilian", "Ielenia,Sylwen,Naeris,Aelia,Lirien,Mirael"], merci: ["Erborista", "Vetraia", "Liutaio"],
    guardie: ["Cammina piano: le guglie ascoltano.", "Ogni passo pesa. Il tuo è leggero, puoi entrare.", "La Bilancia non guarda l'arma. Guarda la mano."],
    banchi: ["Erbe colte prima dell'alba, quando ancora sanno di stelle.", "Questo vetro tiene la luce del mattino fino a sera.", "Una corda di liuto e un ramo d'argento: il resto è silenzio."],
    voci: ["I cristalli dei lampioni si accendono da soli. Nessuno ricorda chi l'ha chiesto.", "Qui si costruisce verso l'alto, perché a terra c'è già il bosco.", "Il Santuario ha contato le mie lacrime. Erano pari."],
    capitano: { nome: "Custode Saerin", sesso: "maschio", ruolo: "Guardia del Santuario", dialogo: "Non fermo chi entra. Fermo ciò che entra insieme a chi entra." },
    mercante: { nome: "Nimiel", sesso: "femmina", ruolo: "Mercante di cristalli", dialogo: "Un cristallo sano canta quando lo sfiori. Questi, da qualche notte, stonano." },
    missioni: [{ titolo: "Cristalli stonati", lore: "I cristalli dei lampioni vibrano per un rumore che gli Elfi non sentono e che li tiene svegli lo stesso.", descrizione: "Nimiel teme per i cristalli della città. Racconta tutto al Custode Saerin." }, { titolo: "Il coro sbagliato", lore: "Sono i richiami dei pipistrelli giganti a far stonare i cristalli. Un coro va diretto, o zittito.", creatura: "Pipistrello Gigante", plurale: "Pipistrelli Giganti" }],
  },
  "Karak-Zul": {
    luogo: "Loc_0011", razza: "Razza_04", colori: ["cuoio", "terra", "ruggine", "cenere"], dettagli: ["ruggine", "senape"], divisa: { busto: "farsetto", busto_colore: "cenere", busto_dettagli: "ruggine", gambe_colore: "bruno", muscoli: 85 }, corpo: "Guardia della Pietra",
    nomi: ["Borin,Thrain,Dolgrim,Farin,Balbek,Kordin", "Helga,Dagna,Brunna,Tilda,Gerda,Runa"], merci: ["Gemmaio", "Fabbro", "Birraio"],
    guardie: ["Testa bassa sotto gli architravi. Non per rispetto, per altezza.", "La montagna ha una porta sola. Ce l'hai davanti.", "Re Durin sa già che sei qui. Le pietre parlano."],
    banchi: ["Questa gemma ha dormito mille anni. Svegliala con garbo.", "Rame, ferro, acciaio. In quest'ordine di carattere.", "Birra scura di fondo. Quella chiara la diamo agli ospiti."],
    voci: ["Le case non le costruiamo: togliamo la roccia che avanza.", "Le rune accanto alle porte si scaldano quando arriva l'inverno.", "Drakon-Spire brontola da ieri. Il drago digerisce male."],
    capitano: { nome: "Capomastro Dagra", sesso: "femmina", ruolo: "Guardia della Pietra", dialogo: "Una galleria è sicura finché la rispetti. Poi è una bara con la vista chiusa." },
    mercante: { nome: "Kolbrin Barbarame", sesso: "maschio", ruolo: "Mercante di gemme", dialogo: "Le gemme non mentono. I clienti sì, ma pagano lo stesso." },
    missioni: [{ titolo: "La vena che batte", lore: "Dietro il banco di Kolbrin la parete batte come un cuore, sempre alla stessa ora della notte.", descrizione: "Kolbrin sente dei colpi dietro la roccia. Chiedi un controllo al Capomastro Dagra." }, { titolo: "Colpi nella galleria cieca", lore: "Non è la montagna: sono pipistrelli giganti che sbattono contro una galleria murata.", creatura: "Pipistrello Gigante", plurale: "Pipistrelli Giganti" }],
  },
  Aethelgard: {
    luogo: "Loc_0006", razza: "Razza_08", colori: ["petrolio", "lavanda", "lino", "notte"], dettagli: ["lino", "senape"], divisa: { busto: "gilet", busto_colore: "petrolio", busto_dettagli: "senape", gambe_colore: "lino" }, corpo: "Sentinella dei nidi",
    nomi: ["Kree,Aruun,Zefir,Tarok,Alcione,Oruk", "Ariela,Skaya,Piuma,Nembia,Iride,Ventula"], merci: ["Cestaio", "Venditrice di piume", "Aquilonaio"],
    guardie: ["Da quassù vedo i tuoi pensieri prima dei tuoi passi.", "Se senti fischiare, non è il vento. Sono io.", "Chi non vola usa la scala. Non c'è vergogna, solo fatica."],
    banchi: ["Una cesta intrecciata bene porta l'acqua. Quasi.", "Piume cadute, mai strappate. Garantisco io.", "Questo aquilone è tornato da solo tre volte."],
    voci: ["I pali scricchiolano, ma il nido di mia nonna è lassù da ottant'anni.", "I nuovi nati guardano giù prima di guardare noi.", "L'Alto è sceso una volta sola. Il vento si è fermato per la sorpresa."],
    capitano: { nome: "Sentinella Kaiar", sesso: "maschio", ruolo: "Guardia dei nidi", dialogo: "Conto le ali che partono e quelle che tornano. Stasera i conti non tornano." },
    mercante: { nome: "Zefira", sesso: "femmina", ruolo: "Mercante di piume", dialogo: "Compro piume dal vento e le vendo a chi ha i piedi per terra." },
    missioni: [{ titolo: "Piume sbagliate", lore: "Tra le piume raccolte sotto i nidi ce ne sono alcune che non sono piume: sono brandelli di pelle.", descrizione: "Zefira ha trovato qualcosa sotto i nidi. Portane notizia alla Sentinella Kaiar." }, { titolo: "Chi dorme a testa in giù", lore: "I pipistrelli giganti si appendono sotto i pavimenti dei nidi. I pulcini li sentono respirare.", creatura: "Pipistrello Gigante", plurale: "Pipistrelli Giganti" }],
  },
  Sirusei: {
    luogo: "Loc_0003", razza: "Razza_09", colori: ["porpora", "carta_da_zucchero", "lino", "cremisi"], dettagli: ["lino", "lavanda"], divisa: { busto: "tunica", busto_colore: "denim", busto_dettagli: "lino", gambe_colore: "notte" }, corpo: "Guardiano dei canali",
    nomi: ["Haruki,Ren,Soma,Kaito,Isamu,Yoru", "Akemi,Sumi,Hana,Mizuki,Yuna,Kohana"], merci: ["Venditrice di colori", "Pescivendolo", "Lanternaia"],
    guardie: ["Attraversa sui ponti. L'acqua ricorda chi la disturba.", "Le lanterne rosse vogliono dire festa. Quelle spente, coprifuoco.", "Hai le dita sporche di colore? Allora sei dei nostri."],
    banchi: ["Blu di conchiglia, rosso di corallo. Il nero te lo porta la notte.", "Pesce di canale, ancora offeso.", "Ogni lanterna ha dentro un desiderio. Non chiedermi di chi."],
    voci: ["Ridipingiamo i muri a ogni luna: la città non si annoia mai di sé.", "Mia sorella ha ritratto il canale per vent'anni. Lui non ha mai detto se gli piaceva.", "Chi cade in acqua offre da bere. È la legge più antica che abbiamo."],
    capitano: { nome: "Guardiano Ryo", sesso: "maschio", ruolo: "Guardia dei canali", dialogo: "La mia spada è asciutta. I miei stivali mai." },
    mercante: { nome: "Kohaku", sesso: "femmina", ruolo: "Mercante di colori", dialogo: "Un colore costa quanto la strada che ha fatto per arrivare qui." },
    missioni: [{ titolo: "Il blu che manca", lore: "Le conchiglie da cui nasce il blu di Sirusei sono sparite dalla riva, e con loro due raccoglitori.", descrizione: "Kohaku è preoccupata per i raccoglitori di conchiglie. Avvisa il Guardiano Ryo." }, { titolo: "Ali sopra la riva", lore: "I raccoglitori sono salvi, nascosti in un capanno. Fuori li aspettano i pipistrelli giganti.", creatura: "Pipistrello Gigante", plurale: "Pipistrelli Giganti" }],
  },
  "Riva June": {
    luogo: "Loc_0005", razza: "Razza_71", colori: ["bosco", "salvia", "petrolio", "canapa"], dettagli: ["canapa", "senape"], divisa: { busto: "gilet", busto_colore: "petrolio", busto_dettagli: "canapa", gambe_colore: "bosco", muscoli: 50 }, corpo: "Guardia del canneto",
    nomi: ["Brugo,Gro,Limo,Tonfo,Ranuncolo,Salto", "Ninfea,Goccia,Bolla,Rugiada,Palude,Lenticchia"], merci: ["Pescatore di perle", "Venditrice di canne", "Pescivendolo"],
    guardie: ["Piedi asciutti? Resta sulle passerelle. Io no, io sto bene così.", "Se l'acqua si increspa e non sono io, corri.", "Salta quanto vuoi, ma non sui tetti. Sono di paglia."],
    banchi: ["Perle di fondale. Le ostriche hanno firmato, giuro.", "Una canna buona è casa, flauto e canna da pesca.", "Pesce fresco. Così fresco che discute il prezzo."],
    voci: ["Le case stanno sui pali perché la laguna viene a trovarci due volte al mese.", "I girini imparano prima a nuotare, poi a contare le perle.", "Il Vecchio Gorgo dice che il mare sta pensando. Mi preoccupa quando finirà."],
    capitano: { nome: "Vedetta Ranno", sesso: "maschio", ruolo: "Guardia del canneto", dialogo: "Sto fermo sotto il pelo dell'acqua anche mezza giornata. Mi annoio, ma vedo tutto." },
    mercante: { nome: "Perlina", sesso: "femmina", ruolo: "Mercante di perle", dialogo: "Le perle grosse ai nobili, le storte agli artisti. Le più belle me le tengo." },
    missioni: [{ titolo: "Ostriche vuote", lore: "Le nasse di Perlina tornano su piene di gusci vuoti, puliti come se qualcuno li avesse leccati.", descrizione: "Perlina vuole sapere chi svuota le sue nasse. Chiedi alla Vedetta Ranno." }, { titolo: "Spire sotto le palafitte", lore: "Ranno li ha visti: serpenti reali che dormono arrotolati ai pali delle case.", creatura: "Serpente Reale", plurale: "Serpenti Reali" }],
  },
  "Obsidian-Bay": {
    luogo: "Loc_0010", razza: "Razza_07", colori: ["porpora", "carbone", "vinaccia", "petrolio"], dettagli: ["carbone", "salvia"], divisa: { busto: "casacca", busto_colore: "carbone", busto_dettagli: "salvia", gambe_colore: "porpora" }, corpo: "Occhio del Sindacato",
    nomi: ["Seth,Ozrin,Vass,Izkar,Nerun,Sath", "Issa,Nissara,Vexia,Zhara,Selith,Ophira"], merci: ["Speziale", "Mercante di curiosità", "Vetraio"],
    guardie: ["Non ti ho visto. Tu non hai visto me. Buona serata.", "Al porto si paga. In denaro, o in altro.", "Le luci verdi indicano la strada. Quelle spente indicano noi."],
    banchi: ["Veleno, antidoto. Oggi in offerta: l'ordine giusto.", "Non chiedere da dove viene. Chiedi quanto costa.", "Specchi d'ossidiana. Non sempre riflettono chi guarda."],
    voci: ["Le guglie sono affilate per davvero. Le usiamo per i patti.", "Il mare qui è nero, ma di giorno se ne vergogna.", "Chi parla piano ha un segreto. Chi grida, un complice."],
    capitano: { nome: "Vessa", sesso: "femmina", ruolo: "Guardia del Sindacato Ombra", dialogo: "Al Sindacato piacciono le città tranquille. Io sono la tranquillità." },
    mercante: { nome: "Ozrik Lingua d'Argento", sesso: "maschio", ruolo: "Mercante di curiosità", dialogo: "Tutto ha un prezzo. Le cose senza prezzo ne hanno due." },
    missioni: [{ titolo: "Merce che cammina", lore: "Tre casse di Ozrik si sono spostate da sole durante la notte. Una ha anche morso il guardiano.", descrizione: "Ozrik non vuole scandali. Parla con Vessa, e a bassa voce." }, { titolo: "Dentro le casse", lore: "Qualcuno ha spedito coboldi vivi nelle casse del porto. Adesso sono fuori e hanno fame.", creatura: "Coboldo", plurale: "Coboldi" }],
  },
  "Nox-Calyx": {
    luogo: "Loc_0004", razza: "Razza_07", colori: ["porpora", "lavanda", "vinaccia", "notte"], dettagli: ["lavanda", "fumo"], divisa: { busto: "veste_lunga", busto_colore: "porpora", busto_dettagli: "fumo", gambe_colore: "carbone" }, corpo: "Vegliante del Calice",
    nomi: ["Noctis,Azer,Morvan,Silas,Umbro,Iskar", "Nyssa,Velia,Morwen,Lilith,Selene,Calyx"], merci: ["Venditrice di fiori notturni", "Speziale", "Candelaio"],
    guardie: ["Qui il giorno è un ospite. Tu anche.", "Il Calice è mezzo pieno. Non chiedere di cosa.", "Abbassa il cappuccio, o alzalo del tutto."],
    banchi: ["Questi fiori si aprono solo se nessuno li guarda. Fidati.", "Una goccia per dormire, due per ricordare.", "Candele viola: bruciano al contrario."],
    voci: ["Anche i muri servono il Culto. Quello dietro di te, per esempio.", "Sogniamo tutti la stessa porta. Nessuno ha ancora bussato.", "Le guglie crescono di un palmo l'anno. Nessuno le innaffia."],
    capitano: { nome: "Vegliante Morvane", sesso: "femmina", ruolo: "Guardia del Calice", dialogo: "Veglio da undici notti. Alla dodicesima, dicono, si comincia a vedere." },
    mercante: { nome: "Azriel il Fioraio", sesso: "maschio", ruolo: "Mercante di fiori notturni", dialogo: "I miei fiori hanno paura del buio. È per questo che brillano." },
    missioni: [{ titolo: "Petali strappati", lore: "Nella serra di Azriel i fiori notturni si trovano recisi a morsi, sempre poco prima dell'alba.", descrizione: "Azriel vuole un occhio sveglio sulla serra. Chiedi alla Vegliante Morvane." }, { titolo: "Chi beve dai calici", lore: "I pipistrelli giganti sono ghiotti di nettare notturno, e il nettare li rende cattivi.", creatura: "Pipistrello Gigante", plurale: "Pipistrelli Giganti" }],
  },
  "Xylos-Vam": {
    luogo: "Loc_0008", razza: "Razza_05", colori: ["cuoio", "ruggine", "muschio", "senape"], dettagli: ["senape", "cenere"], divisa: { busto: "gilet", busto_colore: "muschio", busto_dettagli: "ruggine", gambe_colore: "carbone" }, corpo: "Guardia Bullonata",
    nomi: ["Zik,Spillo,Fuso,Rattle,Bolt,Grizz", "Vite,Pinza,Molla,Zilla,Scheggia,Latta"], merci: ["Rigattiere", "Inventrice", "Venditore di bulloni"],
    guardie: ["Se fischia, scappa. Se smette di fischiare, scappa più forte.", "Divieto di fiamme libere. Quelle incatenate vanno bene.", "La mia armatura ha tre brevetti e un buco."],
    banchi: ["Funziona! Cioè, funzionava. Cioè, funzionerà.", "Bulloni usati: hanno già esperienza.", "Il prezzo sale se tocchi la leva. Hai toccato la leva?"],
    voci: ["Il tetto di casa mia era una nave. Prima ancora, una pentola.", "Coggle ha comprato la mia invenzione. Adesso esplode a casa sua.", "Dormo bene solo col rumore degli ingranaggi. Il silenzio costa."],
    capitano: { nome: "Bullone Grak", sesso: "maschio", ruolo: "Guardia dell'Unione Ingranaggi", dialogo: "Ordine e disciplina! Beh, disciplina. Beh, siamo qui." },
    mercante: { nome: "Zilla Mezzavite", sesso: "femmina", ruolo: "Mercante di rottami", dialogo: "Rottame è una parola brutta. Io dico tesoro con la ruggine." },
    missioni: [{ titolo: "Pezzi che spariscono", lore: "Dal banco di Zilla mancano solo i pezzi lucidi. I ladri goblin prendono tutto, quindi non sono goblin.", descrizione: "Zilla sospetta di qualcuno che non è goblin. Fai rapporto a Bullone Grak." }, { titolo: "Ladri con la coda", lore: "I coboldi stanno costruendo qualcosa con i pezzi rubati. Grak vuole fermarli, poi copiarlo.", creatura: "Coboldo", plurale: "Coboldi" }],
  },
  "Helion-Oasis": {
    luogo: "Loc_0007", razza: "Razza_72", colori: ["cremisi", "senape", "ruggine", "lino"], dettagli: ["senape", "lino"], divisa: { busto: "tunica", busto_colore: "ruggine", busto_dettagli: "senape", gambe_colore: "lino" }, corpo: "Lancia del Sole",
    nomi: ["Karim,Zahir,Idris,Samir,Tarek,Nadir", "Amira,Zahra,Leila,Nour,Samira,Yasmin"], merci: ["Mercante di spezie", "Venditrice di tappeti", "Vasaio"],
    guardie: ["L'acqua si divide. L'ombra si chiede. La sabbia è gratis.", "Il sole vede tutto, io vedo il resto.", "Chi arriva a piedi ha già passato la prova."],
    banchi: ["Tappeti annodati all'ombra: portano fresco in casa.", "Annusa. Adesso starnutisci. Vedi? È buono.", "Vasi di terra rossa. L'acqua ci resta fredda tre giorni."],
    voci: ["Le tende si smontano in un'ora. La città cambia pianta quando vuole.", "Di notte il deserto canta. Chi conosce le parole trova l'acqua.", "Mia madre mi ha insegnato a correre prima che a camminare."],
    capitano: { nome: "Lancia Zahira", sesso: "femmina", ruolo: "Guardia del Sole", dialogo: "La mia ombra è la cosa più fresca che possiedo. Non la presto." },
    mercante: { nome: "Tarik delle Spezie", sesso: "maschio", ruolo: "Mercante di spezie", dialogo: "Sette spezie, sette storie. L'ottava è in ritardo con la carovana." },
    missioni: [{ titolo: "La carovana in ritardo", lore: "La carovana dell'ottava spezia doveva arrivare tre tramonti fa. I cammelli sono tornati da soli.", descrizione: "Tarik aspetta una carovana che non arriva. Chiedi aiuto a Lancia Zahira." }, { titolo: "Spire sulla pista", lore: "I carovanieri si sono chiusi in un cerchio di carri. Attorno, sotto la sabbia, ci sono serpenti reali.", creatura: "Serpente Reale", plurale: "Serpenti Reali" }],
  },
  "Zenith-Atra": {
    luogo: "Loc_0012", razza: "Razza_73", colori: ["mattone", "lino", "senape", "bosco"], dettagli: ["lino", "senape"], divisa: { busto: "tunica", busto_colore: "mattone", busto_dettagli: "lino", gambe_colore: "bruno", muscoli: 75 }, corpo: "Guardia della vetta",
    nomi: ["Tenzin,Karth,Dorje,Orun,Pemar,Tashi", "Pema,Yeshe,Sonam,Dolma,Kesang,Lhami"], merci: ["Lanaiolo", "Venditrice di campane", "Mercante di sale"],
    guardie: ["Respira. Qui l'aria va guadagnata.", "Gli Oratori parlano, noi teniamo fermo il pavimento.", "Una bandierina per ogni passo sicuro. Quella nera, meglio saltarla."],
    banchi: ["Lana di vetta: calda come una bugia ben detta.", "Suonala. Se torna l'eco, è tua.", "Il sale scende, il grano sale. Io sto nel mezzo."],
    voci: ["Imbianchiamo le mura a ogni primavera. La montagna ricomincia da capo.", "Le bandierine portano via i pensieri. Le mie ne hanno portati via troppi.", "Un Egitauro non scivola: cambia sentiero."],
    capitano: { nome: "Orun Passolento", sesso: "maschio", ruolo: "Guardia della vetta", dialogo: "Mi chiamano lento. Non sono mai arrivato tardi." },
    mercante: { nome: "Pemala", sesso: "femmina", ruolo: "Mercante di campane", dialogo: "Ogni campana ha una nota che non ti dice subito." },
    missioni: [{ titolo: "La campana muta", lore: "La campana del sentiero basso non suona più da due albe. Era l'avviso per chi sale con la nebbia.", descrizione: "Pemala teme per chi sale nella nebbia. Avvisa Orun Passolento." }, { titolo: "Mani sul batacchio", lore: "I coboldi hanno rubato il batacchio e ora lo usano come clava. Fa un rumore terribile.", creatura: "Coboldo", plurale: "Coboldi" }],
  },
  "Elowen-Vale": {
    luogo: "Loc_0013", razza: "Razza_74", colori: ["bosco", "vinaccia", "senape", "salvia"], dettagli: ["lino", "senape"], divisa: { busto: "gilet", busto_colore: "vinaccia", busto_dettagli: "senape", gambe_colore: "terra" }, corpo: "Arciere della valle",
    nomi: ["Arno,Teo,Saar,Bram,Falco,Olmo", "Mirta,Betta,Ginestra,Saia,Felce,Alba"], merci: ["Contadina", "Costruttore d'archi", "Apicoltore"],
    guardie: ["Una freccia per avviso. La seconda non avvisa.", "Pesta il sentiero, non i fiori. Sono sul tetto di qualcuno.", "Galoppi o cammini? Qui si chiede prima quello."],
    banchi: ["Mele, miele, mai fretta.", "Un arco giusto si piega come un amico, non come un servo.", "Le api conoscono tutti in paese. Anche te, da stamattina."],
    voci: ["Mucche sul tetto? Solo una volta, e il tetto ha retto.", "Le porte sono tonde perché gli angoli attirano la polvere e i guai.", "Se la freccia vibra bene, ci fermiamo una stagione. La mia vibra da vent'anni."],
    capitano: { nome: "Corra", sesso: "femmina", ruolo: "Arciere della valle", dialogo: "Colpisco una mela a cento passi. Le mele hanno chiesto una tregua." },
    mercante: { nome: "Bram Dolcemiele", sesso: "maschio", ruolo: "Mercante di miele", dialogo: "Il miele di quest'anno sa di timo. E un poco di paura." },
    missioni: [{ titolo: "Arnie vuote", lore: "Le api di Bram hanno lasciato le arnie del campo basso tutte insieme, in pieno giorno.", descrizione: "Bram non ha mai visto le api fuggire. Racconta tutto a Corra." }, { titolo: "Fruscio nel campo basso", lore: "Sotto le arnie c'è un nido di serpenti reali. Le api se ne sono accorte prima di tutti.", creatura: "Serpente Reale", plurale: "Serpenti Reali" }],
  },
  "Astrum-Nadir": {
    luogo: "Loc_0014", razza: null, colori: ["cenere", "fumo", "canapa", "notte"], dettagli: ["cenere", "bruno"], divisa: { busto: "casacca", busto_colore: "notte", busto_dettagli: "fumo", gambe_colore: "cenere" }, corpo: "Guardiano del molo",
    nomi: ["Nessuno,Orso,Settimo,Ombro,Relitto,Tomo", "Cenere,Vela,Ultima,Nebbia,Sale,Notte"], merci: ["Rigattiere", "Pescivendolo", "Traghettatrice"],
    guardie: ["Da qui si parte e basta. Se stai tornando, sei il primo.", "Non chiedo nomi. Quasi nessuno ha ancora il suo.", "L'ultima barca per le Terre Selvagge parte quando è piena. O quando ha paura."],
    banchi: ["Roba lasciata da chi non torna. Quasi nuova.", "Pesce grigio. Il mare qui non ha altri colori.", "Un posto in barca? Prima dimmi da cosa scappi."],
    voci: ["La mia gente mi ha cacciato. La tua, invece?", "Vivo sotto una barca rovesciata. Almeno lei ha smesso di affondare.", "Pregavo tre dei. Adesso ci diamo del tu.", "Siamo Quasi Morti. È il quasi che conta."],
  },
  "Terre Selvagge": {
    luogo: "Terre_Selvagge", razza: null, colori: ["cuoio", "bruno", "canapa", "bosco"], dettagli: ["canapa", "bruno"], divisa: { busto: "gilet", busto_colore: "cuoio", busto_dettagli: "bruno", gambe_colore: "bruno", muscoli: 65 }, corpo: "Guardia del borgo",
    nomi: ["Aldo,Rocco,Drago,Milo,Gaspare,Tobia", "Nella,Irma,Rosa,Berta,Ivana,Agata"], merci: ["Rigattiere", "Cacciatore di pelli", "Erborista"],
    guardie: ["Niente re, niente tasse, niente aiuto. Bene arrivato.", "Qui la legge è chi arriva prima.", "Se porti guai, portane abbastanza per tutti."],
    banchi: ["Si baratta. L'oro qui serve a tenere ferme le porte.", "Pelle di lupo. Il lupo non era d'accordo.", "Erbe per ogni male. Quasi ogni."],
    voci: ["Siamo arrivati con l'ultima barca. Nessuno ha mai chiesto da dove.", "Ogni casa qui parla una lingua diversa. La zuppa è uguale per tutti.", "Di notte teniamo il fuoco alto. Fuori c'è chi lo guarda."],
  },
  Eclissia: {
    luogo: "Loc_0019", razza: null, colori: ["cenere", "fumo", "carbone", "lino"], dettagli: ["fumo", "lino"], divisa: { busto: "veste_lunga", busto_colore: "carbone", busto_dettagli: "fumo", testa: "cappuccio", testa_colore: "carbone" }, corpo: "Custode delle Anime",
    nomi: ["Un tempo Aldo,Un tempo Rurik,Un tempo Kesh,Eco,Riflesso", "Un tempo Mira,Un tempo Sela,Un tempo Una,Penombra,Brina"], merci: ["Venditore di ricordi", "Tessitrice di veli", "Candelaio"],
    guardie: ["Qui si entra leggeri. Lascia fuori il respiro, se puoi.", "Il Serpentario conta le anime. Tu fai rumore: sei di troppo.", "Le fiammelle non bruciano. Ricordano."],
    banchi: ["Un ricordo felice, usato poco. Lo cedo per uno triste.", "Un velo per non essere visti. Funziona troppo bene.", "Questa candela è la mia. Non è in vendita."],
    voci: ["Sai che stagione è? Me lo chiedo da un po'. Un secolo, forse.", "Avevo un nome che finiva in a. O forse era una domanda.", "Tu proietti ancora un'ombra. Che eleganza."],
  },
};

const COMUNE = { tipo: "Secondaria" as const, premio_oro: 0, premio_item: null, premio_diamanti: 0, cooldown_ore: 0, livello_min: 1, razze_abilitate: null, attiva: true };

// Nome in codice di un personaggio delle missioni di città
function idDi(g: Gente, chi: "capitano" | "mercante"): string {
  return `npc_citta_${chi}_${g.luogo}`;
}

const CON_MISSIONI = Object.entries(GENTI).filter(([, g]) => g.missioni);

// Capitani e mercanti delle capitali: danno le missioni locali a chiunque passi, di ogni razza
export const NPC_CITTA: NpcRecord[] = CON_MISSIONI.flatMap(([, g]) => (["mercante", "capitano"] as const).map((chi) => {
  const { nome, sesso, ruolo, dialogo } = g[chi]!;
  return { id: idDi(g, chi), nome, sesso, ruolo, dialogo, tipo: "Quest" as const, orario: "Sempre", emoji: chi === "capitano" ? "🛡️" : "⚖️", luogo_id: g.luogo, id_razza: g.razza ?? undefined };
}));

// Due missioni per capitale: portare la notizia dal mercante al capitano, poi risolvere il guaio
export const QUEST_CITTA: Quest[] = CON_MISSIONI.flatMap(([citta, g]) => {
  const [prima, seconda] = g.missioni!, m = idDi(g, "mercante"), c = idDi(g, "capitano"), id = (n: number) => `qst_citta_${g.luogo}_${n}`, base = { ...COMUNE, luogo_assegnatore: g.luogo, id_catena: `citta_${g.luogo}` };
  return [
    { ...base, id: id(1), ordine_catena: 1, titolo: prima.titolo, lore: prima.lore, descrizione: prima.descrizione, npc_assegnatore: m, npc_consegna: c, obiettivo_tipo: "parla" as const, obiettivo_target: c, obiettivo_quantita: 1, obiettivo_testo: `Parla con ${g.capitano!.nome}`, premio_exp: 25 },
    { ...base, id: id(2), ordine_catena: 2, dopo: id(1), titolo: seconda.titolo, lore: seconda.lore, descrizione: `Sconfiggi 2 ${seconda.plurale} vicino a ${citta}, poi torna da ${g.capitano!.nome}.`, npc_assegnatore: c, npc_consegna: c, obiettivo_tipo: "uccidi" as const, obiettivo_target: seconda.creatura, obiettivo_quantita: 2, obiettivo_testo: `Sconfiggi i ${seconda.plurale}`, premio_exp: 70, vicino_a: c },
  ];
});
