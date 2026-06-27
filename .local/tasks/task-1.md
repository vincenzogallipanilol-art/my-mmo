---
title: Firebase Auth + Firestore + Sistema di Gioco
---
# Firebase Auth + Firestore + Sistema di Gioco

## What & Why
Integrare Firebase nel gioco RPG Expo per abilitare autenticazione Google, salvataggi persistenti su Firestore e sistemi di gioco core (rigenerazione, fame, monete, EXP). Il gioco attualmente non ha backend persistente né autenticazione.

## Done looks like
- Schermata Login con pulsante "Accedi con Google" (Google Sign-In via Firebase Auth)
- Primo accesso reindirizza obbligatoriamente a Creazione Personaggio
- Dati personaggio (razza, archetipo, nome, stats, oro, EXP, livello, HP, mana, vigore) salvati su Firestore in tempo reale
- Header fisso su tutte le schermate del menu con: badge livello, barra EXP, barre HP/Mana/Vigore colorate, contatore oro
- Sistema di tick ogni 30 secondi che rigenera il 5% di Mana e Vigore (ma NON gli HP)
- Sistema Fame: timestamp "ultimo_pasto"; se passano >72 ore il personaggio muore (HP = 0)
- Completamento creazione personaggio salva su Firestore e porta alla home del gioco

## Out of scope
- Google Play / App Store publishing
- Missioni, mappa interattiva, sistema di battaglia completo
- Inventario e negozio funzionante
- Sistema di rigenerazione a 5 minuti (rimane a 30s per test)
- Lucide-react (si usano @expo/vector-icons già installato)

## Steps

1. **Salva credenziali Firebase come secrets** — Salvare apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId come variabili d'ambiente (`EXPO_PUBLIC_FIREBASE_*`) usando il sistema di secrets di Replit.

2. **Installa Firebase SDK** — Aggiungere `firebase` e `expo-auth-session` e `expo-web-browser` alle dipendenze tramite il sistema di package management di Replit (no npm diretto, no edits a package.json).

3. **Configura Firebase** — Creare `lib/firebase.ts` che inizializza Firebase App, Auth e Firestore usando le variabili d'ambiente. Creare `lib/firestore.ts` con funzioni CRUD per documenti utente/personaggio.

4. **Schermata Login con Google Sign-In** — Aggiornare `app/Login.tsx` con UI RPG (sfondo nero, oro) e pulsante Google Sign-In usando `expo-auth-session` con Firebase Auth. Dopo il login, controllare Firestore: se il documento utente non esiste, reindirizzare a `/CreazionePersonaggio`, altrimenti a `/menu-principale/Home`.

5. **Context autenticazione e personaggio** — Creare `contexts/AuthContext.tsx` che espone `utente`, `personaggio`, e funzioni `aggiornaStat`, `salvaPersonaggio`. Avvolge l'intera app nel root layout. Usa `onSnapshot` Firestore per aggiornamenti in tempo reale.

6. **Aggiorna Creazione Personaggio** — `app/CreazionePersonaggio.tsx` deve al termine salvare il personaggio su Firestore (`users/{uid}/personaggio`) con tutti i campi: nome, razza, archetipo, hp, mana, vigore, oro, exp, livello, posizione (`Loc_001`), timestamp `ultimo_pasto`.

7. **Header RPG globale** — Creare `components/HeaderRPG.tsx` con badge livello, barra EXP, 3 barre colorate (HP rosso, Mana blu, Vigore giallo) e contatore oro. Includerlo nel layout `app/menu-principale/_layout.tsx` sopra i tab.

8. **Sistema Tick e Fame** — Creare `hooks/useSistemaGioco.ts`. Avvia un intervallo 30s in `useEffect` che legge il personaggio dal Context e aggiorna Firestore: `mana = min(mana + mana_max*0.05, mana_max)`, `vigore = min(vigore + vigore_max*0.05, vigore_max)`. Controlla `ultimo_pasto`: se `Date.now() - ultimo_pasto > 72 * 3600 * 1000` setta `hp = 0`. Il hook va attivato nella schermata Home.

9. **Aggiorna flusso navigazione** — `app/_layout.tsx` deve controllare lo stato Auth: se non autenticato mostra Login, se autenticato ma senza personaggio mostra CreazionePersonaggio, altrimenti menu-principale. Proteggere le route con questo controllo.

## Relevant files
- `app/_layout.tsx`
- `app/Login.tsx`
- `app/CreazionePersonaggio.tsx`
- `app/menu-principale/_layout.tsx`
- `app/menu-principale/Home.tsx`
- `lib/query-client.ts`
- `constants/colors.ts`
- `assets/database/Razze.csv`
- `assets/database/Archetipi.csv`
- `src/Componenti/Ruote.tsx`