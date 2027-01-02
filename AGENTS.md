# Alyseum (My MMO): regole per chi scrive codice

Vale per qualunque AI o persona che modifica questo repository. Leggilo tutto prima di toccare un file.
`replit.md` e `app/menu-principale/Home.tsx.bak` sono vecchi (parlano di Firebase ed Express, che non esistono più): non usarli come riferimento.

## 1. Le regole che non si discutono

1. **Fai solo ciò che è stato chiesto.** Niente refactoring, rinomine, librerie o "già che c'ero". Se trovi un difetto fuori dalla richiesta, segnalalo in una riga e non correggerlo.
2. **Non toccare i dati dei personaggi esistenti** (`mmo_personaggi`), salvo un bug che Vincenzo ha indicato. Mai cancellare, azzerare o riscrivere in massa.
3. **`master` è il gioco online.** Ogni unione su `master` pubblica subito il sito. Si lavora su un ramo, si apre una PR e si unisce solo dopo l'ok di Vincenzo.
4. **Un batch alla volta** (sezione 9).
5. **Ogni funzione ha un commento in italiano** che dice a cosa serve.
6. **Il repository è pubblico.** Mai scriverci chiavi segrete, `service_role`, email, password, né storia e segreti degli NPC.
7. **Non togliere funzioni esistenti** quando rifai una schermata, se non è stato chiesto.
8. **Riusa prima di creare.** Cerca nel codice se formula, componente o costante esiste già (sezioni 4 e 5).

### Da non toccare
- Il ramo `main`: è la versione vecchia. Il ramo giusto è `master`.
- Vercel: non si usa. `vercel.json` è un residuo, lascialo com'è e non proporre di pubblicare lì.
- Firebase: è stato sostituito da Supabase. Non reintrodurlo.
- Le migrazioni già presenti in `supabase/migrations`: sono già applicate, non si modificano. Si aggiunge un file nuovo.
- Gli identificativi tecnici rimasti dal vecchio nome: slug, scheme e bundle `mythalia`, cache `mythalia-v6`, chiave `alysium-diario:`, sessione `my-mmo-auth`. Cambiarli fa perdere dati o accesso ai giocatori.
- `experiments.baseUrl: "/my-mmo"` in `app.json`: senza, il sito pubblicato non si apre.
- Le altre app e gli altri database di Vincenzo: qui si usano solo tabelle e funzioni con prefisso `mmo_`.

## 2. Tecnologie

- React Native 0.81 con Expo 54 ed Expo Router 6, React 19, TypeScript `strict`. Si gioca soprattutto dal sito installato sul telefono (PWA).
- Supabase: accesso, database Postgres, tempo reale, due Edge Function (`mmo-registra`, `mmo-recupera`).
- GitHub Pages, pubblicato da `.github/workflows/pages.yml`. `keepalive.yml` evita la pausa del database gratuito.
- Il mondo è disegnato da codice proprio (canvas e WebGL), senza motori di gioco.
- Non aggiungere dipendenze senza l'ok di Vincenzo. Tutto deve restare nei piani gratuiti.

## 3. Dove va ogni cosa

| Cartella | Contenuto |
|---|---|
| `app/` | Solo schermate: ogni file è un indirizzo. `Auth/` accesso e creazione, `menu-principale/` il gioco, `menu-principale/World/` gli interni degli edifici, `admin.tsx` il pannello |
| `components/Condivisi/` | Pezzi centrali: `Formulario.ts` (formule), `HeaderRPG.tsx` (barra in alto), `CanvasWrapper.tsx` (mondo), `Pop-Up.tsx` (finestre) |
| `components/UI/` | Componenti grafici riusabili |
| `components/Admin`, `Banca`, `Eroe`, `Gilda` | Pezzi di una sola sezione |
| `contexts/AuthContext.tsx` | Utente, personaggio attivo e `aggiornaStat` |
| `hooks/` | `useSistemaGioco.ts` è in uso; gli altri tre al momento non li importa nessuno |
| `lib/data/` | Dati, tipi, testi, tabelle di valori e lettura delle raccolte da Supabase |
| `lib/logic/` | Regole di gioco in funzioni pure, senza React |
| `lib/game/` | Motore e disegni del mondo, senza React |
| `lib/*.ts` | Collegamento al server: `supabase`, `personaggi`, `online`, `sociale`, `gildaOnline`, `arena`, `admin` |
| `src/` | Misure (`schermo.ts`), colori (`theme.ts`), rotazione, preferenze |
| `supabase/migrations/` | SQL numerato |
| `attached_assets/` | Immagini e caratteri |

**Divisione fissa:** nei `.ts` calcoli, regole e dati; nei `.tsx` solo interfaccia, che chiama le funzioni dei `.ts`.
Una sezione nuova di solito è: `lib/data/nome.ts` (valori e testi), `lib/logic/nome.ts` (regole), una schermata e, se cresce, `components/Nome/`. Esempi da copiare: **lavori** (`lib/data/lavori.ts`, `lib/logic/lavori.ts`, `World/Lavoro.tsx`) e **banca** (`lib/logic/banca.ts`, `lib/data/finanza.ts`, `components/Banca/`).

## 4. Come si scrive il codice

- **Nomi in italiano**, senza accenti: `calcolaExpMax`, `prezzoCarovana`, `occupato`. Funzioni e variabili in camelCase, costanti in `MAIUSCOLO_CON_TRATTINI`, tipi e componenti con la maiuscola. I campi salvati nei dati sono in `snake_case` (`quest_attive`, `loc_attuale`).
- **Le funzioni cominciano con un verbo**: `calcola`, `leggi`, `scrivi`, `genera`, `apri`. Le letture delle raccolte si chiamano `fetchXxxFromSupabase`.
- **Commento sopra ogni funzione**, in italiano: dice cosa fa, non come.
- **Intestazione in cima ai file di `lib/`**, tra due righe di trattini:

```ts
// ─────────────────────────────────────────────────────────────
// VIAGGIO — costo, durata e requisiti di uno spostamento sulla mappa
// ─────────────────────────────────────────────────────────────

const ORO_BASE = 1; // oro di partenza di ogni viaggio rapido

// Prezzo in argento di una carovana: cresce con la strada da fare
export function prezzoCarovana(distanza: number): number {
  return CAROVANA_BASE + Math.round(distanza / UNITA_PER_ARGENTO);
}
```

- **Numeri di bilanciamento** in costanti con nome, in cima al file, con il commento. Mai sparsi nelle schermate.
- **Import** con l'alias `@/` (`@/lib/...`), oppure relativi dentro la stessa cartella `lib`.
- **Testi per il giocatore in italiano**, brevi, dandogli del tu.
- Gli stili stanno in fondo al file in `StyleSheet.create`.

### Interfaccia
- Misure solo con `norm()` e orientamento con `useOrizzontale()`, da `src/schermo.ts`. **Mai `Dimensions.get`** nelle schermate. Per i canvas usare `clientWidth` e `clientHeight`.
- Ogni schermata deve funzionare in **verticale e in orizzontale**: usa `Griglia`, `DueColonne`, `Intestazione`, `FinestraScorrevole` di `components/UI/Adattivi.tsx`.
- Colori: `P` da `src/theme.ts` e `M` da `components/UI/Pannelli.tsx`. Pannelli, pulsanti, barre e schede: `Pannello`, `Bottone`, `Barra`, `Scelta`, `Schede`, `IconaOggetto`, sempre da `Pannelli.tsx`.
- **Non usare `Alert.alert`**: sul web non mostra nulla. Usa `PopUp`, `InfoPopUp`, `ConfirmPopUp` di `components/Condivisi/Pop-Up.tsx`. I punti che lo usano ancora (per esempio Store e Quest) sono difetti noti, non esempi.
- Ciò che sta sopra il mondo della Home e non si tocca ha `pointerEvents="none"`, altrimenti blocca la leva.
- Aree da toccare alte almeno 44, con `accessibilityRole` ed etichetta. Mentre si salva, il pulsante è disattivato.
- Le schermate di `World/` si aprono dagli edifici: gli indirizzi stanno in `lib/data/attivita.ts` e non vanno cambiati.

### Formule
`components/Condivisi/Formulario.ts` è l'unica fonte. Non riscrivere altrove: `calcolaExpMax`, `checkLevelUp`, `calcolaStatTotali`, `limitaVitali`, `lanciaD20`, `confrontaD20`, `aggiungiItem`, `rimuoviItem`, `contaItem`, `usaConsumabile`, `formatNum`, `formatFull`.
- Per le statistiche effettive usa sempre `calcolaStatTotali(p)`, mai `p.for` da solo: equipaggiamento, classe, pozioni e gradi di gilda sono calcolati lì e non salvati.
- Chi assegna exp deve passare da `checkLevelUp`.
- Per pagare anche con la banca usa `paga()` o `pagaNelloStore()` di `lib/logic/banca.ts`. Il cambio è `ARGENTO_PER_ORO` (500).

## 5. Dati di gioco

- I dati modificabili stanno nella tabella `mmo_dati`, divisi in raccolte: `Items`, `Razze`, `Npc`, `Mappa`, `Quests`, `Abilita`, `CraftingRecipes`, `Case`. Ogni riga ha `raccolta`, `id`, `dati` (jsonb).
- Ogni raccolta ha il suo file in `lib/data/` che la legge **una volta sola** con `leggiRaccolta`, converte i nomi dei campi del foglio (`Nome_item`, `id_luogo_attuale`) in quelli del codice (`nome`, `luogo_id`) e riempie una lista esportata (`ITEMS`, `NPCS`, `QUESTS`, `LUOGHI`). Nelle schermate si usano solo i nomi del codice.
- Aggiungi un campo nel tipo, nella conversione e con un valore di riserva (`?? 0`), così le righe vecchie funzionano.
- Le regole e i testi legati al codice restano in `lib/data/*.ts` (lavori, gilde, tornei, merci, drop, missioni di razza e di città).
- Identificativi: `Itm_0001`, `Razza_01`, `Loc_0001`, `NPC_001`, `FAZ_01`, `qst_p01`. Non si riusano e non si cambiano. Prima di inventarne uno controlla che non esista.
- I materiali di `lib/data/farming.ts` hanno `item_id` uguali agli id in `Items` e sono letti anche da fucina, lavori e missioni: non togliere `item_id`, `tipo_luogo`, `livello_min`.

### Il personaggio
- Il tipo `Personaggio` è in `lib/personaggi.ts`. È salvato tutto nel campo jsonb `dati`.
- **Un campo nuovo è sempre facoltativo** (`campo?: tipo`) e il codice funziona quando manca: i personaggi creati prima non ce l'hanno. Non rinominare e non cambiare il significato di quelli esistenti.
- Si legge e si salva da `useAuth()`:

```ts
const { personaggio, aggiornaStat } = useAuth();
await aggiornaStat({ argento: personaggio.argento - costo, inventario: nuovo }); // solo i campi cambiati, in una sola chiamata
```

- Mai scrivere direttamente su `mmo_personaggi`: `aggiornaPersonaggio` mette in fila i salvataggi e tiene HP, mana e vigore nei limiti.
- L'unione dei campi è al primo livello: un oggetto come `gilda_dati` o `mestieri` va riscritto intero, non solo la parte cambiata.
- Le funzioni in `lib/logic/` ricevono il personaggio e **restituiscono i campi da salvare** (`Partial<Personaggio>`), oppure `null` se l'azione non è permessa. Salva la schermata.
- Scoperte e casse già aperte stanno sul dispositivo (`lib/game/diario.ts`), le preferenze in `src/preferenze.ts`.

### Il mondo (`lib/game/`)
- Una sola mappa generata a zone da `rilievo.json`, che nasce dalla mappa Azgaar: il JSON non si modifica a mano.
- Lo stesso punto è **sempre uguale**: natura, scoperte e tane nascono dalla posizione con `caso()` di `natura.ts`. Lì non usare `Math.random()`.
- Una figura nuova si disegna in pixel art dal codice e si aggiunge al catalogo in `figure.ts`. Non cambiare i raggi di `INSEDIAMENTI`: la minimappa ne ricava il tipo di luogo.
- Il disegno gira a ogni fotogramma sul telefono: niente calcoli pesanti o oggetti creati dentro il ciclo, riusa ciò che è già disegnato.

## 6. Database Supabase

| Tabella | Contenuto | Chi la usa dall'app |
|---|---|---|
| `mmo_dati` (`raccolta`, `id`, `dati`) | Dati di gioco | Letta da chi ha fatto l'accesso; si scrive da SQL o dal pannello admin |
| `mmo_utenti` (`uid`, `slot_attivo`) | Ultimo eroe scelto | Solo il proprietario |
| `mmo_personaggi` (`id`, `uid`, `dati`, `versione`, `creato_il`) | Personaggi | Solo il proprietario |
| `mmo_admin` | Chi entra nel pannello | Nessuno: si compila a mano |
| `mmo_npc_schede` | Storia e segreti degli NPC | Solo gli admin |
| `mmo_chat`, `mmo_gilda_chat` | Messaggi | Si leggono; si scrivono solo con le funzioni |
| `mmo_presenze`, `mmo_recupero`, `mmo_arena`, `mmo_duelli` | Posizioni, codici di recupero, punti e duelli | Solo tramite funzioni |

Funzioni chiamate dall'app: `mmo_aggiorna_personaggio`, `mmo_presenza`, `mmo_scrivi_chat`, `mmo_crea_codice_recupero`, `mmo_ha_codice_recupero`, `mmo_gilda_membri`, `mmo_scrivi_gilda`, `mmo_arena_stato`, `mmo_arena_inizia`, `mmo_arena_concludi`, `mmo_sono_admin`, `mmo_salva_npc`, `mmo_salva_casa`, `mmo_elimina_casa`.

`mmo_dati` è leggibile da ogni giocatore: i segreti vanno solo in `mmo_npc_schede`, e mai nel repository.

### Aggiungere una migrazione
1. Crea `supabase/migrations/NNN_nome_breve.sql` con il primo numero libero. L'ultima è la `016`; controlla anche le PR aperte, per non usare due volte lo stesso numero.
2. In cima scrivi in italiano cosa cambia e cosa **non** cambia. Se modifichi dei valori, annota quelli precedenti.
3. Dati nuovi: `insert ... on conflict (raccolta, id) do nothing`. Dati da cambiare: `update ... set dati = dati || jsonb_build_object(...)`, con la condizione sulla `raccolta` e sugli `id` precisi.
4. Tabella nuova: prefisso `mmo_`, `enable row level security`, `revoke all ... from anon, authenticated`, poi solo i permessi necessari, `grant all ... to service_role` e le policy.
5. Funzione nuova: prefisso `mmo_`, `set search_path = ''`, nomi completi (`public.mmo_...`), controllo che il personaggio sia di `auth.uid()`, `revoke all on function ... from public, anon` e poi `grant execute ... to authenticated`. Con `security definer` il controllo su `auth.uid()` è obbligatorio; una funzione interna non si concede a nessuno.
6. **Il file non si applica da solo: Vincenzo lo incolla a mano nell'editor SQL di Supabase.** Dagli il file completo e digli se va eseguito prima di unire la PR.
7. Finché la migrazione manca, il gioco deve continuare a funzionare: la parte nuova mostra "non disponibile".

Modelli da copiare: `014_forgia.sql` (dati), `015_gilde.sql` (tabella, policy e funzioni).

## 7. Costruire e provare

```bash
npm ci                 # Node 22, come nella pubblicazione
npx tsc --noEmit       # controllo dei tipi
npm run expo:dev       # gioco nel browser, porta 5000

# stessa costruzione della pubblicazione
EXPO_ROUTER_APP_ROOT=./app EXPO_ROUTER_IMPORT_MODE_WEB=sync NODE_OPTIONS=--max_old_space_size=4096 \
  npx expo export --platform web && node scripts/pwa-setup.js
```

- `tsc` oggi dà **6 errori già noti**: 1 in `app/menu-principale/_layout.tsx`, 4 in `components/Condivisi/HeaderRPG.tsx`, 1 in `hooks/usePlayerStats.ts`. Non devono aumentare; correggili solo se richiesto.
- Non ci sono test automatici né regole di lint configurate. Prova nel browser il percorso cambiato, in verticale e in orizzontale.
- La cartella `dist` non si salva nel repository.
- Blocco dello zoom, manifest e logo di avvio li mette `scripts/pwa-setup.js`: si vedono solo nel sito costruito.
- Scrivi con chiarezza cosa hai provato e cosa no. Non dire che funziona sul telefono se non è stato provato lì.

## 8. Pubblicare

1. Ramo nuovo da `master` aggiornato, con un nome breve in italiano (`lavori-bacheca`).
2. Commit con un messaggio in italiano che dice cosa cambia per chi gioca.
3. PR verso `master` con: cosa cambia, migrazioni da eseguire prima, prove fatte e non fatte.
4. Ok di Vincenzo, eventuale SQL incollato da lui, poi unione. `pages.yml` pubblica su https://vincenzogallipanilol-art.github.io/my-mmo/.

## 9. Come si lavora con Vincenzo

- **Un batch alla volta, nell'ordine dato.** A fine batch: build, commit e push, poi un breve report con cosa cambia e come verificarlo nel gioco. Il batch successivo parte solo dopo la sua conferma.
- Rispondi in italiano, senza spiegazioni non richieste.
- Indica sempre il **percorso del file** da aggiornare.
- Se non hai accesso al repository, restituisci il **file completo**, mai pezzi con "resto invariato". Prima fatti dare la versione attuale del file: non ricostruirla a memoria.
- Se una scelta cambia il gioco (regole, valori, lore), chiedi prima. Se decidi tu un dettaglio, dillo nel report.
- Due AI non lavorano insieme sugli stessi file: prima si unisce una PR, poi si parte dall'ultimo `master`.

## 10. Scelte di design da rispettare

Decise da Vincenzo. Si cambiano solo se lo chiede lui.

**Identità**
- Il gioco si chiama **Alyseum** (non Alysium). Mythalia è solo la regione degli Umani.
- Dark fantasy, nero e oro, **pixel art**. Immagini e icone del mondo sono disegnate dal codice.
- Logo: una A con Solis sopra, Lunera sotto e il cerchio dei 12 segni zodiacali.

**Mondo**
- Una sola mappa percorribile, esplorazione "alla Skyrim". I territori sfumano uno nell'altro, visuale inclinata, vegetazione mossa dal vento.
- Il viaggio rapido porta solo nei luoghi già visitati e si paga in oro.
- Ogni città-regno ha architettura, popolo e atmosfera propri. Helion-Oasis è un deserto caldo e rosso; Iron-Bastion è degli Orchi.
- **Le attività stanno negli edifici**, non in un menu: fucina e banca in città e capitali, arena e gilde nelle capitali, bacheca dei lavori ovunque, raccolta nella natura.
- La Mappa è geografica (biomi, rilievo, fiumi), non politica. Ci si arriva passando tra le nuvole.

**Home e comandi**
- Meno cose possibile sullo schermo. Barra in alto trasparente, tondi con sola icona per chat e vicini.
- La leva appare dove si tocca: è una sola, senza scelta tra destra e sinistra.
- Vita, mana e vigore sono provette verticali sul bordo sinistro.
- L'orizzontale si sceglie dal menu di gioco, non è automatico. Niente zoom della pagina: le due dita funzionano solo nella mappa.

**Personaggi**
- 12 razze giocabili, una per segno: Umani, Orchi, Elfi, Nani, Aarakocra, Simsui, Batraci (rane, non uomini lucertola), Yuan-ti, Goblinidi, Fennir, Egitauri, Ipopul.
- Tre classi: Mago (+2 INT), Corpo a corpo, A distanza. Le specializzazioni si sceglieranno in gioco, più avanti.

**Incontri e combattimento**
- Non si passa attraverso gli NPC. Gli incontri sono faccia a faccia, con dialogo.
- I nemici sono rari, vengono incontro all'eroe e costringono a scegliere: combattere, scappare o persuadere.
- Un dado a 20 facce a testa: vince il più alto, il pareggio va a chi si difende, scarto di 10 o più è critico, il 20 vince il duello.
- Decide il caso: niente percentuali di riuscita fisse sugli attacchi. Anche un nemico debole è una sfida. Lo scontro deve essere veloce.

**Economia e crescita**
- 1 oro = 500 argento. Le ricompense in oro sono piccole: confrontale con quelle attuali prima di aggiungerne.
- Camminando: un tiro ogni 5 passi, monete 90% argento e 10% oro, pesi diversi per luogo in `lib/data/drop.ts`.
- Exp per livello: `100·L + 20·(L-1)²`. Una missione dà al massimo circa l'80% del livello a cui si sblocca.
- Comprare, forgiare e rivendere non deve mai creare guadagno infinito.
- Una sola gilda per personaggio, per sempre. La gilda delle Ombre è nascosta.
- Fame, veleno e maledizioni non sono attivi nel gioco: non aggiungere effetti che ne dipendono.

**Online**
- I giocatori si vedono nel mondo e hanno la chat. Niente combattimento condiviso o gruppi per ora; il PvP è contro la copia dell'avversario.
- Il piano gratuito limita i messaggi in tempo reale: non aumentare la frequenza delle posizioni in `lib/online.ts`.
