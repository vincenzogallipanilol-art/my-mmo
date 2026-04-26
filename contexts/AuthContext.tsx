import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { User, onAuthStateChanged, signOut as firebaseSignOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  Personaggio,
  getPersonaggio,
  salvaPersonaggio as firestoreSalva,
  aggiornaPersonaggio,
  listenPersonaggio,
} from "@/lib/firestore";

type AuthContextType = {
  utente: User | null;
  personaggio: Personaggio | null;
  caricando: boolean;
  haPersonaggio: boolean;
  aggiornaStat: (updates: Partial<Personaggio>) => Promise<void>;
  salvaPersonaggio: (dati: Partial<Personaggio>) => Promise<void>;
  signOut: () => Promise<void>;
  ricaricaPersonaggio: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  utente: null,
  personaggio: null,
  caricando: true,
  haPersonaggio: false,
  aggiornaStat: async () => {},
  salvaPersonaggio: async () => {},
  signOut: async () => {},
  ricaricaPersonaggio: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [utente, setUtente] = useState<User | null>(null);
  const [personaggio, setPersonaggio] = useState<Personaggio | null>(null);
  const [caricando, setCaricando] = useState(true);
  const [haPersonaggio, setHaPersonaggio] = useState(false);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    try {
      unsub = onAuthStateChanged(auth, async (user) => {
        setUtente(user);
        if (!user) {
          setPersonaggio(null);
          setHaPersonaggio(false);
          setCaricando(false);
          return;
        }
        try {
          const p = await getPersonaggio(user.uid);
          setPersonaggio(p);
          setHaPersonaggio(p !== null);
        } catch (e) {
          console.error("Errore caricamento personaggio:", e);
          setPersonaggio(null);
          setHaPersonaggio(false);
        } finally {
          setCaricando(false);
        }
      }, (error) => {
        console.error("[Auth] Errore Firebase Auth:", error.message);
        setCaricando(false);
      });
    } catch (e) {
      console.error("[Auth] Firebase non configurato:", e);
      setCaricando(false);
    }
    return () => { unsub?.(); };
  }, []);

  useEffect(() => {
    if (!utente) return;
    const unsub = listenPersonaggio(utente.uid, (p) => {
      setPersonaggio(p);
      setHaPersonaggio(p !== null);
    });
    return unsub;
  }, [utente]);

  const aggiornaStat = useCallback(
    async (updates: Partial<Personaggio>) => {
      if (!utente) return;
      await aggiornaPersonaggio(utente.uid, updates);
    },
    [utente]
  );

  const salvaPersonaggio = useCallback(
    async (dati: Partial<Personaggio>) => {
      if (!utente) return;
      await firestoreSalva(utente.uid, dati);
    },
    [utente]
  );

  const ricaricaPersonaggio = useCallback(async () => {
    if (!utente) return;
    try {
      const p = await getPersonaggio(utente.uid);
      setPersonaggio(p);
      setHaPersonaggio(p !== null);
    } catch (e) {
      console.error("Errore ricarica personaggio:", e);
    }
  }, [utente]);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setPersonaggio(null);
    setHaPersonaggio(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        utente,
        personaggio,
        caricando,
        haPersonaggio,
        aggiornaStat,
        salvaPersonaggio,
        signOut,
        ricaricaPersonaggio,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
