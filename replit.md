# Project Overview

RPG-style mobile app built with Expo (React Native) + TypeScript and Express backend.

## Architecture

- **Frontend**: Expo Router (file-based routing), React Native, TypeScript
- **Backend**: Express server on port 5000
- **Frontend Dev Server**: Expo on port 8081

## File Structure

```
app/                         # Expo Router screens
  _layout.tsx                # Root stack layout
  Login.tsx                  # Login screen (stack)
  CreazionePersonaggio.tsx   # Character creation screen (stack)
  (tabs)/                    # Tab navigation group
    _layout.tsx              # Tab layout (Home, Mappa, Battaglia, Eroe, Store)
    Home.tsx                 # Home tab
    Mappa.tsx                # Map tab
    Battaglia.tsx            # Battle tab
    Eroe.tsx                 # Hero tab
    Store.tsx                # Store tab
    index.tsx                # Default tab (hidden, redirects to Home)

src/                         # Core logic
  gioco/                     # Game logic
    Eroe.tsx                 # Hero game logic
    Stats.tsx                # Stats logic
    Quest.tsx                # Quest logic
  database/                  # Data definitions
    Item.tsx                 # Item data
    Razze.tsx                # Races data
    Archetipi.tsx            # Archetypes data
  componenti/                # Shared components
    Ruote.tsx                # Wheels component
  stili/                     # Shared styles

server/                      # Express backend
  index.ts                   # Server entry
  routes.ts                  # API routes
  storage.ts                 # Data storage
  templates/                 # HTML templates

components/                  # Shared RN components (ErrorBoundary, etc.)
constants/                   # Theme colors
lib/                         # Query client, utilities
shared/                      # Shared schemas (drizzle)
```

## Key Dependencies

- expo-router (file-based routing)
- @tanstack/react-query (data fetching)
- react-native-reanimated (animations)
- react-native-gesture-handler (gestures)
- react-native-keyboard-controller (keyboard handling)
- @expo/vector-icons (icons)
- expo-glass-effect (liquid glass tabs on iOS 26+)
