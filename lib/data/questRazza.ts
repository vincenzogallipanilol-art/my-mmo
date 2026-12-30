import type { NpcRecord } from "./Npc";
import type { Quest } from "./Quest";

// ─────────────────────────────────────────────────────────────
// MISSIONI DI RAZZA — tre missioni per popolo nella regione natale: conoscere chi la guida,
// visitare un luogo vicino e difenderlo. Stanno nel codice, accanto a quelle della raccolta "Quests"
// ─────────────────────────────────────────────────────────────

export const BORGO = "borgo:"; // inizio del bersaglio "raggiungi" quando è un insediamento e non una regione

type Storia = {
  razza: string; luogo: string; citta: string;
  oste: string; osteNome: string;       // chi accoglie i nuovi arrivati (lib/data/accoglienza.ts)
  guida: string; guidaNome: string;     // chi rappresenta il popolo
  borgo: string; creatura: string; plurale: string;
  titoli: [string, string, string]; racconti: [string, string, string];
};

// Personaggi del popolo dove la raccolta "Npc" non ne ha
export const NPC_RAZZA: NpcRecord[] = [
  { id: "npc_razza_batraci", nome: "Vecchio Gorgo", ruolo: "Saggio dei Batraci", tipo: "Quest", orario: "Sempre", emoji: "🐸", luogo_id: "Loc_0005", id_razza: "Razza_71", sesso: "maschio", dialogo: "Prima dei mercanti di perle c'era l'acqua, e nell'acqua c'eravamo noi. I Pesci lo ricordano." },
  { id: "npc_razza_ipopul", nome: "Saeli", ruolo: "Cacciatore degli Ipopul", tipo: "Quest", orario: "Sempre", emoji: "🏹", luogo_id: "Loc_0013", id_razza: "Razza_74", sesso: "femmina", dialogo: "Noi Ipopul non mettiamo radici. Piantiamo una freccia, e se vibra bene ci fermiamo una stagione." },
  { id: "npc_razza_egitauri", nome: "Karth", ruolo: "Guardia della vetta", tipo: "Quest", orario: "Sempre", emoji: "🐐", luogo_id: "Loc_0012", id_razza: "Razza_73", sesso: "maschio", dialogo: "Gli Oratori parlano al vento. Noi Egitauri teniamo fermi i piedi, così il vento ha qualcosa da ascoltare." },
  { id: "npc_razza_aarakocra", nome: "Irel", ruolo: "Guardia dei nidi", tipo: "Quest", orario: "Sempre", emoji: "🪶", luogo_id: "Loc_0006", id_razza: "Razza_08", sesso: "femmina", dialogo: "Più il nido è in alto, più conti. Sopra tutti c'è solo l'Alto." },
  { id: "npc_razza_simsui", nome: "Maestra Neva", ruolo: "Pittrice dei canali", tipo: "Quest", orario: "Sempre", emoji: "🦊", luogo_id: "Loc_0003", id_razza: "Razza_09", sesso: "femmina", dialogo: "I canali d'argento riflettono chi sei. Guardaci dentro prima di prendere il pennello." },
];

const STORIE: Storia[] = [
  { razza: "Razza_01", luogo: "Loc_0002", citta: "Mythalia", oste: "npc_barnaby", osteNome: "Barnaby", guida: "NPC_013", guidaNome: "Capitano Kael", borgo: "Valle della Torre", creatura: "Coboldo", plurale: "Coboldi",
    titoli: ["Sotto il segno del Leone", "La Valle della Torre", "Artigli alle porte"],
    racconti: ["Ogni segno è legato a una figura che può invocarlo. A Mythalia è il re, e la guardia del re vuole conoscere chi nasce sotto il Leone.", "La Valle della Torre è il primo borgo oltre le mura. Il Consiglio dei Saggi vuole sapere se la strada è ancora sicura.", "I coboldi scavano vicino alle mura e rubano nelle dispense. Un figlio del Leone non lascia sola la sua gente."] },
  { razza: "Razza_02", luogo: "Loc_0001", citta: "Iron-Bastion", oste: "NPC_004", osteNome: "Hilda", guida: "NPC_003", guidaNome: "Comandante Thrak", borgo: "Primo Giuramento", creatura: "Lupo Grigio", plurale: "Lupi Grigi",
    titoli: ["Sotto il segno del Toro", "Il Primo Giuramento", "I pascoli delle Corna Basse"],
    racconti: ["Nella città-muro un Orco vale quanto la sua parola. Il Comandante Thrak ascolta quella di chi vuole servire la Legione d'Acciaio.", "I Figli del Muro giurano nel forte di Primo Giuramento prima di indossare il ferro. Tocca anche a te vedere quelle pietre.", "Le Corna Basse allevano tori nelle pianure e i lupi scendono fin sotto le mura. La tribù chiede braccia, non discorsi."] },
  { razza: "Razza_03", luogo: "Loc_0009", citta: "Luminalis", oste: "NPC_086", osteNome: "Cuoca Seela", guida: "NPC_082", guidaNome: "Alta Sacerdotessa Lumen", borgo: "Corte della Pioggia", creatura: "Pipistrello Gigante", plurale: "Pipistrelli Giganti",
    titoli: ["Sotto il segno della Bilancia", "La Corte della Pioggia", "Ombre sul Santuario"],
    racconti: ["Il Santuario Eterno pesa ogni cosa, anche chi arriva. L'Alta Sacerdotessa Lumen accoglie gli Elfi nati sotto la Bilancia.", "Alla Corte della Pioggia i guaritori raccolgono l'acqua per il Santuario. Qualcuno deve controllare che arrivi ancora limpida.", "I pipistrelli giganti spengono le lampade del luogo sacro. Riporta l'equilibrio senza odio: è così che pesa la Bilancia."] },
  { razza: "Razza_04", luogo: "Loc_0011", citta: "Karak-Zul", oste: "NPC_105", osteNome: "Birra Nori", guida: "NPC_102", guidaNome: "Re Durin", borgo: "Terra del Bosco", creatura: "Pipistrello Gigante", plurale: "Pipistrelli Giganti",
    titoli: ["Sotto il segno della Vergine", "Legna per le fucine", "Rumori nelle gallerie"],
    racconti: ["Re Durin vuole vedere in faccia ogni Nano che impugna un martello. La Vergine ama il lavoro fatto bene.", "Le fucine del Clan Martello mangiano legna giorno e notte, e la legna viene da Terra del Bosco. Vai a vedere se le scorte bastano.", "I pipistrelli giganti hanno preso le gallerie vecchie. I minatori non scendono finché qualcuno non le libera."] },
  { razza: "Razza_08", luogo: "Loc_0006", citta: "Aethelgard", oste: "NPC_057", osteNome: "Innkeeper Aura", guida: "npc_razza_aarakocra", guidaNome: "Irel", borgo: "Casa della Quercia", creatura: "Pipistrello Gigante", plurale: "Pipistrelli Giganti",
    titoli: ["Sotto il segno dei Gemelli", "Il nido più lontano", "Ali che non sono nostre"],
    racconti: ["Irel conta i nidi di Aethelgard, dal più basso a quello dell'Alto. Il tuo non è ancora nel suo elenco.", "Casa della Quercia è il nido più vicino oltre la capitale, eppure è lontana. Chi ci arriva a piedi si guadagna un ramo più in alto.", "I pipistrelli giganti rubano il posto ai nidi giovani. Il cielo di Aethelgard ha già i suoi padroni."] },
  { razza: "Razza_09", luogo: "Loc_0003", citta: "Sirusei", oste: "NPC_027", osteNome: "Ciro il Cuoco", guida: "npc_razza_simsui", guidaNome: "Maestra Neva", borgo: "Torre delle Ceneri", creatura: "Pipistrello Gigante", plurale: "Pipistrelli Giganti",
    titoli: ["Sotto il segno del Cancro", "Cenere e colore", "Silenzio sui canali"],
    racconti: ["La Maestra Neva dipinge ogni Simsui che torna ai canali d'argento. Dice che il Cancro protegge chi sa mostrarsi.", "Alla Torre delle Ceneri nasce il nero usato dalla Gilda degli Artisti. Il prossimo quadro di Neva aspetta quel colore.", "I pipistrelli giganti volano bassi sull'acqua e nessuno riesce più a posare. Ridai silenzio ai canali."] },
  { razza: "Razza_71", luogo: "Loc_0005", citta: "Riva June", oste: "NPC_047", osteNome: "Oste Marina", guida: "npc_razza_batraci", guidaNome: "Vecchio Gorgo", borgo: "Castel delle Spine", creatura: "Serpente Reale", plurale: "Serpenti Reali",
    titoli: ["Sotto il segno dei Pesci", "La strada delle perle", "Nidi nel canneto"],
    racconti: ["Il Vecchio Gorgo ricorda la riva prima delle navi. Ogni Batrace che salta verso il mondo passa prima da lui.", "Le perle di Riva June viaggiano fino a Castel delle Spine. Il Consorzio Mercantile paga, ma sono i Batraci a conoscere la via.", "I serpenti reali hanno fatto il nido dove i girini imparano a nuotare. I Pesci non attaccano per primi, ma difendono l'acqua."] },
  { razza: "Razza_07", luogo: "Loc_0010", citta: "Obsidian-Bay", oste: "NPC_095", osteNome: "Oste Lo Zoppo", guida: "NPC_098", guidaNome: "Nyx", borgo: "Faro Alto", creatura: "Coboldo", plurale: "Coboldi",
    titoli: ["Sotto il segno dello Scorpione", "La luce del Faro Alto", "Mani nel mercato nero"],
    racconti: ["Nyx mescola veleni e notizie per chi porta lo Scorpione. A Obsidian-Bay si comincia dal farsi riconoscere.", "Il Faro Alto guida le navi che non compaiono nei registri. Il Sindacato Ombra vuole sapere chi tiene accesa la luce.", "I coboldi rubano le merci rare prima che arrivino ai banchi. Il Sindacato perdona molte cose, ma non questa."] },
  { razza: "Razza_05", luogo: "Loc_0008", citta: "Xylos-Vam", oste: "NPC_075", osteNome: "Oste Gronk", guida: "NPC_074", guidaNome: "Coggle", borgo: "Castel delle Ceneri", creatura: "Pipistrello Gigante", plurale: "Pipistrelli Giganti",
    titoli: ["Sotto il segno dell'Acquario", "Carbone per le caldaie", "Ali negli ingranaggi"],
    racconti: ["Coggle compra invenzioni che non funzionano ancora. L'Acquario premia chi prova, dice, e intanto ti prende le misure.", "Senza il carbone di Castel delle Ceneri le caldaie dell'Unione Ingranaggi si fermano. E a Xylos-Vam niente deve fermarsi.", "I pipistrelli giganti dormono negli ingranaggi e li bloccano. Sfrattali prima che salti una valvola."] },
  { razza: "Razza_72", luogo: "Loc_0007", citta: "Helion-Oasis", oste: "NPC_065", osteNome: "Oste Karim", guida: "npc_sciamano_kael", guidaNome: "Sciamano Kael", borgo: "Borgo Bianco", creatura: "Serpente Reale", plurale: "Serpenti Reali",
    titoli: ["Sotto il segno dell'Ariete", "Tracce verso Borgo Bianco", "Veleno alla fonte"],
    racconti: ["Lo Sciamano Kael accende un fuoco per ogni Fennir che lascia la tana. L'Ariete parte per primo, ma non parte senza benedizione.", "Le carovane della Tribù del Sole si fermano a Borgo Bianco. Segui la pista prima che la sabbia la copra.", "I serpenti reali si sono presi l'ombra vicino all'acqua. Nel deserto chi perde l'acqua perde tutto."] },
  { razza: "Razza_73", luogo: "Loc_0012", citta: "Zenith-Atra", oste: "NPC_115", osteNome: "Oste Nimbus", guida: "npc_razza_egitauri", guidaNome: "Karth", borgo: "Castel del Mercato", creatura: "Coboldo", plurale: "Coboldi",
    titoli: ["Sotto il segno del Capricorno", "Giù dalla vetta", "Sassi che si muovono"],
    racconti: ["Karth sorveglia i sentieri dove si allenano gli Oratori. Il Capricorno sale piano e non cade: vuole vedere come cammini.", "Il sale e la lana di Zenith-Atra si scambiano a Castel del Mercato. La discesa è lunga, ma gli zoccoli la conoscono.", "I coboldi smuovono le pietre dei sentieri. Un passo falso, quassù, è l'ultimo."] },
  { razza: "Razza_74", luogo: "Loc_0013", citta: "Elowen-Vale", oste: "NPC_127", osteNome: "Oste Pip", guida: "npc_razza_ipopul", guidaNome: "Saeli", borgo: "Passo del Sole", creatura: "Serpente Reale", plurale: "Serpenti Reali",
    titoli: ["Sotto il segno del Sagittario", "Oltre il Passo del Sole", "Serpi tra il grano"],
    racconti: ["Saeli guida gli Ipopul che si fermano nella valle. Il Sagittario mira lontano, ma prima chiede dove poggi i piedi.", "Il Passo del Sole è la porta delle strade nomadi. Chi nasce Ipopul la attraversa almeno una volta a piedi.", "I contadini della Comunità Rurale non mietono più: ci sono serpenti reali tra il grano. Una freccia per ognuno."] },
];

const COMUNE = { tipo: "Secondaria" as const, premio_oro: 0, premio_item: null, premio_diamanti: 0, cooldown_ore: 0, livello_min: 1, attiva: true };

// Costruisce le tre missioni di un popolo; ognuna si apre dopo aver chiuso quella prima
function missioniDi(s: Storia): Quest[] {
  const id = (n: number) => `qst_razza_${s.razza}_${n}`, base = { ...COMUNE, luogo_assegnatore: s.luogo, razze_abilitate: [s.razza], id_catena: `razza_${s.razza}` };
  return [
    { ...base, id: id(1), ordine_catena: 1, titolo: s.titoli[0], lore: s.racconti[0], dopo: "qst_p01",
      descrizione: `${s.guidaNome} vuole conoscerti. Si trova a ${s.citta}.`,
      npc_assegnatore: s.oste, npc_consegna: s.guida, obiettivo_tipo: "parla", obiettivo_target: s.guida, obiettivo_quantita: 1, obiettivo_testo: `Parla con ${s.guidaNome}`, premio_exp: 30 },
    { ...base, id: id(2), ordine_catena: 2, titolo: s.titoli[1], lore: s.racconti[1], dopo: id(1),
      descrizione: `Raggiungi a piedi ${s.borgo}, poi torna da ${s.guidaNome}.`,
      npc_assegnatore: s.guida, npc_consegna: s.guida, obiettivo_tipo: "raggiungi", obiettivo_target: BORGO + s.borgo, obiettivo_quantita: 1, obiettivo_testo: `Raggiungi ${s.borgo}`, premio_exp: 60 },
    { ...base, id: id(3), ordine_catena: 3, titolo: s.titoli[2], lore: s.racconti[2], dopo: id(2),
      descrizione: `Sconfiggi 2 ${s.plurale} vicino a ${s.citta}.`,
      npc_assegnatore: s.guida, npc_consegna: s.guida, obiettivo_tipo: "uccidi", obiettivo_target: s.creatura, obiettivo_quantita: 2, obiettivo_testo: `Sconfiggi i ${s.plurale}`, premio_exp: 90, vicino_a: s.guida },
  ];
}

export const QUEST_RAZZA: Quest[] = STORIE.flatMap(missioniDi);
