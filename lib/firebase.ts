import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import {
  getAuth, initializeAuth, getReactNativePersistence,
  type Auth, type User, type NextOrObserver,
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

export const firebaseConfigured = true;

/* ── Stub auth usato come fallback ── */
const stubAuth = {
  onAuthStateChanged: (callback: NextOrObserver<User>) => {
    if (typeof callback === "function") setTimeout(() => callback(null), 0);
    return () => {};
  },
  currentUser: null,
} as unknown as Auth;

let _app: FirebaseApp;
let _auth: Auth = stubAuth;
let _db: Firestore;

try {
  const isNew = getApps().length === 0;
  _app = isNew ? initializeApp(firebaseConfig) : getApp();

  if (Platform.OS === "web") {
    _auth = getAuth(_app);
  } else if (isNew) {
    _auth = initializeAuth(_app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } else {
    _auth = getAuth(_app);
  }

  _db = getFirestore(_app);
} catch (e) {
  console.error("[Firebase] Errore inizializzazione:", e);
  // _auth resta stubAuth, _db resta undefined — verrà gestito dai chiamanti
}

export const auth = _auth;
export const db   = _db!;
export default _app!;
