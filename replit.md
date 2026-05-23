# Project Overview

RPG mobile game ("Cronache del Destino") built with Expo (React Native) + TypeScript, Express backend, Firebase Auth + Firestore.

## Architecture

- **Frontend**: Expo Router (file-based routing), React Native, TypeScript
- **Backend**: Express server on port 5000
- **Frontend Dev Server**: Expo on port 8081
- **Auth**: Firebase Authentication (Google Sign-In via expo-auth-session on native, signInWithPopup on web)
- **Database**: Firebase Firestore — `personaggi/{uid}` (flat collection)

## Auth Flow (app/_layout.tsx GatewayNavigation)

1. Not logged in → `/Login`
2. Logged in, no personaggio → `/CreazionePersonaggio`
3. Logged in + personaggio → `/menu-principale/Home`

## Tab Structure (5 tabs, order matters)

1. **Store** 🛒 — item shop with category filter
2. **Missioni** 📜 — quest cards
3. **Home** 🏠 — location card, NPC modals, move modal (center tab, larger icon)
4. **Inventario** 👜 — inventory grid + equip logic
5. **Eroe** 👤 — stats (radar chart via react-native-svg), skills, equipment sub-tabs

Hidden tabs (href: null): index, Mappa, Battaglia

## Key Files

```
app/
  _layout.tsx                # Root layout + GatewayNavigation auth guard
  index.tsx                  # Loading spinner while auth resolves
  Login.tsx                  # Google Sign-In screen
  CreazionePersonaggio.tsx   # 2-step character creation (race cards + name)
  menu-principale/
    _layout.tsx              # 5-tab layout (Store/Missioni/Home/Inventario/Eroe) + HeaderRPG
    Home.tsx                 # Location card, NPC modals, move modal + useSistemaGioco
    Eroe.tsx                 # Stats radar chart (SVG), skills, equipment viewer
    Inventario.tsx                # Inventory grid, equip/unequip, use/drop items
    Missioni.tsx             # Quest tracker
    Store.tsx                # Item shop with category filter
    Mappa.tsx                # Hidden (href: null)
    Battaglia.tsx            # Hidden (href: null)

lib/
  firebase.ts                # Firebase init (AsyncStorage persistence on native)
  firestore.ts               # Personaggio type, CRUD, nuovoPersonaggioBase()
  data/
    razze.ts                 # 10 playable races
    luoghi.ts                # 15 locations + NPC_MYTHALIA
    items.ts                 # Item catalog, RARITA_COLOR, EquipSlots, SLOT_MAP
    quest.ts                 # 3 quests

contexts/
  AuthContext.tsx            # Auth + personaggio state, real-time Firestore listener

components/
  HeaderRPG.tsx              # HP/Mana/Vigor bars, EXP, gold, level badge, hunger icon

hooks/
  useSistemaGioco.ts         # 5min tick: hunger countdown, mana/vigor regen, hunger penalty
```

## Personaggio Schema (Firestore: personaggi/{uid})

```typescript
{
  uid, nome, nome_razza, livello, exp, oro,
  hp, hp_max, mana, mana_max, vigore, vigore_max,
  for, int, vel, res, luk,          // 5 core stats
  contatore_fame,                    // seconds remaining (max 259200 = 72h)
  ultima_fame_update,                // timestamp ms
  ultima_regen_update,               // timestamp ms
  posizione_corrente,                // location id
  inventario: ItemInventario[],
  equip: EquipSlots,
  missioni_attive, missioni_completate
}
```

## Game Systems

- **Fame (Hunger)**: countdown from 259200s (72h), ticks every 5min, -10% HP penalty at 0
- **Regen**: mana + vigore +5% per 5min tick
- **Equipment**: 2H weapon rules, slot validation, item type checks
- **EXP max**: computed as `livello * 100` (no stored field)

## Environment Variables

- `EXPO_PUBLIC_FIREBASE_*` — Firebase client config (all 6 set in Replit Secrets)
- `SESSION_SECRET` — Express session secret

## Theme ("Minimal Gold")

- Background: `#0A0A0A`, Panel: `#111111`
- Gold: `#D4AF37`
- HP: `#EF4444`, Mana: `#3B82F6`, Vigore: `#EAB308`

## Key Dependencies

- expo-router (file-based routing)
- @tanstack/react-query (data fetching)
- react-native-reanimated (animations)
- react-native-gesture-handler (gestures)
- react-native-keyboard-controller (keyboard handling)
- react-native-svg (radar chart in Eroe.tsx)
- @expo/vector-icons (Ionicons)
- expo-auth-session + expo-application + expo-crypto (Google Sign-In)
- firebase (Auth + Firestore)

## Metro Config Notes

- `metro.config.js`: blockList excludes `.local/` only (nested node_modules must NOT be blocked — they contain required Expo internal files)
- `semver` must be v7+ (v6 lacks `functions/` subpath exports needed by react-native-reanimated)

## Firebase Config

Firebase reads config from `EXPO_PUBLIC_FIREBASE_*` Replit Secrets. If secrets are missing:
- `lib/firebase.ts` exports a stub auth that calls `onAuthStateChanged` with null
- Login screen shows a yellow "Firebase non configurato" banner
- App does NOT crash — it shows the Login screen gracefully

To enable login: set all 6 `EXPO_PUBLIC_FIREBASE_*` secrets in Replit Secrets panel and restart the Start Frontend workflow.

## Project Cleanup (April 2026)

Files/folders removed:
- `server/` (Express backend — app is now Firebase-only)
- `shared/` (Drizzle schema)
- `attached_assets/` (reference ZIP, xlsx, prompt files)
- `assets/database/` (Classi.csv, Razze.csv, Archetipi.csv)
- `.aaltro/` (backup folder)
- `drizzle.config.ts`
- `lib/query-client.ts`
- `components/KeyboardAwareScrollViewCompat.tsx`

Code changes:
- `app/_layout.tsx`: Removed QueryClientProvider wrapper (no longer needed)
- `tsconfig.json`: Removed `@shared/*` path alias

Note: `package.json` still lists server-related packages (express, drizzle-orm, etc.) as declared deps — they are not imported by any source file and do not affect the bundle. Remove them via the Replit Packages panel if desired.
