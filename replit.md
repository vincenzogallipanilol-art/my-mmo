# Project Overview

RPG mobile game app ("Cronache del Destino") built with Expo (React Native) + TypeScript, Express backend, Firebase Auth + Firestore.

## Architecture

- **Frontend**: Expo Router (file-based routing), React Native, TypeScript
- **Backend**: Express server on port 5000
- **Frontend Dev Server**: Expo on port 8081
- **Auth**: Firebase Authentication (Google Sign-In via expo-auth-session on native, signInWithPopup on web)
- **Database**: Firebase Firestore (user/personaggio documents)

## Auth Flow (app/_layout.tsx GatewayNavigation)

1. Not logged in → `/Login`
2. Logged in, no personaggio → `/CreazionePersonaggio`
3. Logged in + personaggio → `/menu-principale/Home`

## Key Files

```
app/
  _layout.tsx                # Root layout + GatewayNavigation auth guard
  index.tsx                  # Loading spinner while auth resolves
  Login.tsx                  # Google Sign-In screen
  CreazionePersonaggio.tsx   # Character creation with RuotaDestino + Firestore save
  menu-principale/
    _layout.tsx              # Tab layout with HeaderRPG
    Home.tsx                 # Home tab + useSistemaGioco tick hook
    Eroe.tsx                 # Character stats screen
    Mappa.tsx / Battaglia.tsx / Store.tsx

lib/
  firebase.ts                # Firebase init (AsyncStorage persistence on native)
  firestore.ts               # Personaggio CRUD, types, stat calc

contexts/
  AuthContext.tsx            # Auth + personaggio state, real-time listener

components/
  HeaderRPG.tsx              # HP/Mana/Vigor bars, EXP, gold, level badge

hooks/
  useSistemaGioco.ts         # 30s tick: mana/vigor regen, 72h hunger death

src/
  Logica/Caricatori/LoaderCSV.ts   # CSV loader for Razze/Archetipi
  Componenti/Ruote.tsx              # Destiny wheel component

patches/
  metro-file-map+0.83.3.patch      # ENOENT crash fix for FallbackWatcher
```

## Environment Variables

- `EXPO_PUBLIC_FIREBASE_*` — Firebase client config (all set)
- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` — Google OAuth Web Client ID (needed for native Sign-In)

## Theme

- Background: `#0A0A0A` (nero)
- Gold: `#D4AF37`
- HP: `#EF4444` (rosso), Mana: `#3B82F6` (blu), Vigor: `#EAB308` (giallo)

## Key Dependencies

- expo-router (file-based routing)
- @tanstack/react-query (data fetching)
- react-native-reanimated (animations)
- react-native-gesture-handler (gestures)
- react-native-keyboard-controller (keyboard handling)
- @expo/vector-icons (icons)
- expo-glass-effect (liquid glass tabs on iOS 26+)
