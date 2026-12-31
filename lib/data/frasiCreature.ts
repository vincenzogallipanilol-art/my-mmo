// ─────────────────────────────────────────────────────────────
// FRASI DELLE CREATURE — cosa dicono o fanno nemici e animali quando ti fermano nel mondo.
// "muto": non parla, le sue frasi descrivono quello che fa
// ─────────────────────────────────────────────────────────────

export type Frasi = { inizio: string; convinto: string; offeso: string; muto?: boolean };

const BESTIA: Frasi = { inizio: "Ti fissa, pronto a scattare.", convinto: "Ti annusa, si calma e si allontana.", offeso: "Non si fida: mostra i denti.", muto: true };
const COSTRUTTO: Frasi = { inizio: "Si volta verso di te. Ogni suo passo fa tremare il terreno.", convinto: "Resta immobile, poi ti lascia passare.", offeso: "Le tue parole non lo toccano: continua ad avanzare.", muto: true };
const ELEMENTO: Frasi = { inizio: "L'aria vibra. Due occhi di luce si accendono davanti a te.", convinto: "La sua forma si placa e si disperde.", offeso: "Ribolle, sempre più grande.", muto: true };
const CADAVERE: Frasi = { inizio: "Barcolla verso di te con le mani tese.", convinto: "Perde interesse e torna a vagare.", offeso: "Non capisce una parola. Ha solo fame.", muto: true };
const OSSA: Frasi = { inizio: "Le ossa scricchiolano mentre alza l'arma.", convinto: "Abbassa l'arma e crolla in un mucchio d'ossa.", offeso: "Batte i denti: sembra una risata.", muto: true };

// Frasi di ogni creatura, cercate per nome
const FRASI: Record<string, Frasi> = {
  "Bandito": { inizio: "Fermo lì. Questa strada è mia: o la borsa, o la vita.", convinto: "…Va bene, va bene. Non ti ho mai visto. Sparisci.", offeso: "Belle parole. Peccato che non riempiano la pancia." },
  "Draugr Inquieto": { inizio: "Chi… osa… svegliare i morti?", convinto: "Il giuramento… è compiuto. Torno alla terra.", offeso: "Le parole dei vivi… sono cenere." },
  "Lich": { inizio: "Un altro cuore che batte. Rimedierò io.", convinto: "Hai spirito. Torna quando sarai morto: ne riparleremo.", offeso: "Ho sentito suppliche migliori mille anni fa." },
  "Centauro": { inizio: "Calpesti erba che non ti appartiene, due-gambe.", convinto: "La foresta ti concede il passo. Una volta sola.", offeso: "Le tue parole hanno meno radici di un'erbaccia." },
  "Arpia": { inizio: "Kraaa! Carne fresca, e cammina da sola!", convinto: "Troppo magro. Volo altrove.", offeso: "Kraaa! Strilli bene, preda!" },
  "Minotauro": { inizio: "Nessuno esce dal mio labirinto.", convinto: "Hmpf. Trovati l'uscita da solo.", offeso: "Parli troppo. Io carico." },
  "Minotauro Maggiore": { inizio: "Inginocchiati, o ti piego io.", convinto: "Hai coraggio. Passa, prima che cambi idea.", offeso: "Le parole sono per chi non ha corna." },
  "Naga": { inizio: "Sssenti la marea? Porta sssempre qualcosa da mangiare.", convinto: "L'acqua ti lassscia andare. Anch'io.", offeso: "Sssciocco. Il mare non tratta." },
  "Lamia": { inizio: "Avvicinati, caro… un po' di più.", convinto: "Che lingua dolce. Quasi quanto la mia. Va'.", offeso: "Peccato. Mi piacevi, prima che parlassi." },
  "Gnoll": { inizio: "Hihihi! Il branco ha fame, e tu profumi!", convinto: "Hihi… puzzi di guai. Ce ne andiamo.", offeso: "Hihihi! Il cibo che parla è il migliore!" },
  "Silvano": { inizio: "Ogni ramo spezzato ha un nome. Tu quanti ne hai spezzati?", convinto: "Cammina leggero, e il bosco ti ignorerà.", offeso: "Le radici non credono a chi porta il ferro." },
  "Coboldo": { inizio: "Mio! Tutto mio! Tu via, grosso!", convinto: "Uff… Coboldo va. Ma tiene il sacco!", offeso: "Bla bla bla. Coboldo morde." },
  "Efreet": { inizio: "Un mortale che osa farmi ombra? Brucerai.", convinto: "Mi hai divertito. La fiamma ti risparmia.", offeso: "Il tuo fiato alimenta solo il mio fuoco." },
  "Spettro": { inizio: "Freddo… tu sei così caldo…", convinto: "Ricordo… il mio nome. Lasciami andare.", offeso: "Le tue parole… mi attraversano." },
  "Ombra": { inizio: "Guarda a terra. Quella non è più la tua ombra.", convinto: "Torno dove la luce non arriva.", offeso: "Ti ascolto. Da dietro." },
  "Banshee": { inizio: "Piango per te. Non sai ancora perché.", convinto: "Non è oggi il tuo giorno. Il pianto si ferma.", offeso: "AAAAAAAH!" },
  "Vampiro Minore": { inizio: "Buonasera. Posso rubarle un istante? E qualche sorso?", convinto: "Che maniere squisite. Cenerò altrove.", offeso: "La conversazione rovina l'appetito. Il suo, non il mio." },
  "Cavaliere della Morte": { inizio: "Ho già giurato una volta. Ora mieto.", convinto: "C'è ancora onore in te. Passa.", offeso: "Anch'io parlavo così, prima di cadere." },
  "Licantropo": { inizio: "Scappa… finché riesco ancora a… GRRR!", convinto: "La luna… allenta la presa. Va' via, presto!", offeso: "GRRR! Troppo tardi!" },
  "Uomo Orso": { inizio: "La mia tana. Il mio cibo. Il mio turno.", convinto: "Hrrm. Torno a dormire.", offeso: "Hrrr! Parli come una mosca." },
  "Uomo Cinghiale": { inizio: "Grunf! Ti passo sopra!", convinto: "Grunf. Non vali la rincorsa.", offeso: "Grunf! Basta chiacchiere!" },
  "Wererat": { inizio: "Psst… bella borsa. Pesa? Te la porto io.", convinto: "Squit! Affare fatto, non ci siamo visti.", offeso: "Squit! Mi prendi per un topo qualsiasi?" },
  "Doppelganger": { inizio: "Fermo lì. Uno di noi due è di troppo, e io sono quello vero.", convinto: "Va bene. Tieniti la tua faccia, per ora.", offeso: "Avrei detto la stessa cosa. Con la tua stessa voce." },
  "Gargoyle": { inizio: "Secoli di silenzio. E poi, i tuoi passi.", convinto: "Torno pietra. Non svegliarmi più.", offeso: "La pietra non si commuove." },
  "Imp": { inizio: "Ehi ehi ehi! Giochiamo a bruciarti le scarpe?", convinto: "Uffa, che noia! Cerco qualcuno di più infiammabile.", offeso: "Hahaha! Ripetilo mentre bruci!" },
  "Succube": { inizio: "Sembri così stanco. Posa le armi e resta con me.", convinto: "Resisti bene. Mi piace. Alla prossima.", offeso: "Oh, tesoro. Ero io a dover convincere te." },
  "Demone Maggiore": { inizio: "Le mie legioni riposano. Per te basto io.", convinto: "Un patto, dunque: oggi vivi. Me ne ricorderò.", offeso: "Ho divorato re che parlavano meglio." },
  "Beholder": { inizio: "Ti vedo. Ti vedo. Ti vedo. Da ogni lato.", convinto: "Interessante. Ti osserverò da lontano.", offeso: "Nessuno dei miei occhi ti crede." },
  "Orco Nero": { inizio: "Ferro migliore, braccio migliore. Vuoi vedere?", convinto: "Hai fegato. Tienitelo in pancia e vattene.", offeso: "Un orco non tratta. Un orco colpisce." },
  "Goblin Sciamano": { inizio: "Gli spiriti dicono: tu cadi. Gli spiriti hanno ragione!", convinto: "Spiriti cambiano idea. Tu fortunato!", offeso: "Spiriti ridono di te. Anch'io!" },
  "Mummia": { inizio: "Chi profana… la sabbia del re?", convinto: "Il sigillo… regge ancora. Vattene.", offeso: "La maledizione… non ascolta." },
  "Recluta Corrotta": { inizio: "Le voci mi hanno dato un ordine. L'ordine sei tu.", convinto: "Io… che cosa sto facendo? Va', presto!", offeso: "Le voci gridano più forte di te." },
  "Slime": { inizio: "Gorgoglia e rimbalza verso di te.", convinto: "Fa una bolla e rotola via.", offeso: "Fa blop. Non sembra un sì.", muto: true },
  "Scheletro": OSSA, "Arciere Scheletro": OSSA, "Drago Non-Morto": { ...OSSA, inizio: "Spalanca le ali d'osso e ti copre di buio.", convinto: "Richiude le ali e si accuccia sulle sue rovine." },
  "Zombie": CADAVERE, "Ghoul": CADAVERE,
  "Golem": COSTRUTTO, "Golem di Ferro": COSTRUTTO, "Troll di Pietra": COSTRUTTO, "Elementale Terra": COSTRUTTO,
  "Elementale Fuoco": ELEMENTO, "Elementale Acqua": ELEMENTO, "Elementale Aria": ELEMENTO,
};

// Dà le frasi di una creatura; chi non è in elenco si comporta da bestia
export function frasiDi(nome: string): Frasi {
  return FRASI[nome] ?? BESTIA;
}
