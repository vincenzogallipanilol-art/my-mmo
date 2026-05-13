import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import {
  getAuth, initializeAuth,
  type Auth, type Persistence, type User, type NextOrObserver,
} from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyCRn5z6tBfNKKzc3b5dF9OpKwc-Q-hTAhU",
  authDomain: "my-mmo-2c63a.firebaseapp.com",
  projectId: "my-mmo-2c63a",
  storageBucket: "my-mmo-2c63a.firebasestorage.app",
  messagingSenderId: "657064027682",
  appId: "1:657064027682:web:2fbbd030f48e8029514c7b",
  measurementId: "G-HZ1M1TN55Z"
};

const missingVars = Object.entries(firebaseConfig)
  .filter(([, v]) => !v)
  .map(([k]) => k);

export const firebaseConfigured = missingVars.length === 0;

if (!firebaseConfigured) {
  console.warn(
    "[Firebase] Configurazione mancante:", missingVars.join(", "),
    "\nImpostare i segreti EXPO_PUBLIC_FIREBASE_* in Replit per abilitare il login."
  );
}

function buildReactNativePersistence(storage: typeof AsyncStorage): Persistence {
  const { getReactNativePersistence } = require("firebase/auth") as {
    getReactNativePersistence: (s: typeof AsyncStorage) => Persistence;
  };
  return getReactNativePersistence(storage);
}

/* ── Stub auth usato quando Firebase non è configurato ── */
const stubAuth = {
  onAuthStateChanged: (callback: NextOrObserver<User>) => {
    if (typeof callback === "function") {
      setTimeout(() => callback(null), 0);
    }
    return () => {};
  },
  currentUser: null,
} as unknown as Auth;

let app: FirebaseApp | null = null;
let _auth: Auth = stubAuth;
let _db: Firestore | null = null;

if (firebaseConfigured) {
  try {
    const isNew = getApps().length === 0;
    app = isNew ? initializeApp(firebaseConfig) : getApp();
    if (Platform.OS === "web") {
      _auth = getAuth(app);
    } else if (isNew) {
      _auth = initializeAuth(app, {
        persistence: buildReactNativePersistence(AsyncStorage),
      });
    } else {
      _auth = getAuth(app);
    }
    _db = getFirestore(app);
  } catch (e) {
    console.error("[Firebase] Errore inizializzazione:", e);
    _auth = stubAuth;
  }
}

export const auth = _auth;
export const db   = _db as Firestore;
export default app as FirebaseApp;
