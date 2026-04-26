import React, {
  createContext, useContext, useEffect, useState, useCallback, useRef,
} from "react";
import { User, onAuthStateChanged, signOut as firebaseSignOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  Personaggio,
  getPersonaggi,
  getSlotAttivo,
  setSlotAttivo as firestoreSetSlotAttivo,
  salvaPersonaggio as firestoreSalva,
  aggiornaPersonaggio as firestoreAggiorna,
  eliminaPersonaggio,
  listenPersonaggio,
} from "@/lib/firestore";

type AuthContextType = {
  utente: User | null;
  personaggi: Personaggio[];
  personaggioAttivo: Personaggio | null;
  personaggio: Personaggio | null;          // alias per compatibilità
  caricando: boolean;
  haPersonaggio: boolean;
  setSlotAttivo: (id: string) => Promise<void>;
  creaPersonaggio: (pg: Personaggio) => Promise<void>;
  eliminaSlot: (pgId: string) => Promise<void>;
  aggiornaStat: (updates: Partial<Personaggio>) => Promise<void>;
  signOut: () => Promise<void>;
  ricaricaPersonaggi: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  utente: null,
  personaggi: [],
  personaggioAttivo: null,
  personaggio: null,
  caricando: true,
  haPersonaggio: false,
  setSlotAttivo: async () => {},
  creaPersonaggio: async () => {},
  eliminaSlot: async () => {},
  aggiornaStat: async () => {},
  signOut: async () => {},
  ricaricaPersonaggi: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [utente, setUtente] = useState<User | null>(null);
  const [personaggi, setPersonaggi] = useState<Personaggio[]>([]);
  const [personaggioAttivo, setPersonaggioAttivo] = useState<Personaggio | null>(null);
  const [caricando, setCaricando] = useState(true);
  const unsubListen = useRef<(() => void) | null>(null);

  // Carica tutti i personaggi e lo slot attivo per un utente
  async function caricaPersonaggi(uid: string) {
    try {
      const [pgs, slotId] = await Promise.all([
        getPersonaggi(uid),
        getSlotAttivo(uid),
      ]);
      setPersonaggi(pgs);
      const attivo = slotId ? pgs.find((p) => p.id === slotId) ?? null : null;
      setPersonaggioAttivo(attivo);
      if (attivo) avviaListener(uid, attivo.id);
    } catch (e) {
      console.error("Errore caricamento personaggi:", e);
      setPersonaggi([]);
      setPersonaggioAttivo(null);
    }
  }

  function avviaListener(uid: string, pgId: string) {
    unsubListen.current?.();
    unsubListen.current = listenPersonaggio(uid, pgId, (p) => {
      setPersonaggioAttivo(p);
      setPersonaggi((prev) =>
        p
          ? prev.map((pg) => (pg.id === p.id ? p : pg))
          : prev.filter((pg) => pg.id !== pgId)
      );
    });
  }

  useEffect(() => {
    let unsub: (() => void) | undefined;
    try {
      unsub = onAuthStateChanged(auth, async (user) => {
        setUtente(user);
        if (!user) {
          setPersonaggi([]);
          setPersonaggioAttivo(null);
          unsubListen.current?.();
          setCaricando(false);
          return;
        }
        await caricaPersonaggi(user.uid);
        setCaricando(false);
      }, (error) => {
        console.error("[Auth] Errore:", error.message);
        setCaricando(false);
      });
    } catch (e) {
      console.error("[Auth] Firebase non configurato:", e);
      setCaricando(false);
    }
    return () => {
      unsub?.();
      unsubListen.current?.();
    };
  }, []);

  const setSlotAttivo = useCallback(async (pgId: string) => {
    if (!utente) return;
    await firestoreSetSlotAttivo(utente.uid, pgId);
    const pg = personaggi.find((p) => p.id === pgId) ?? null;
    setPersonaggioAttivo(pg);
    if (pg) avviaListener(utente.uid, pg.id);
  }, [utente, personaggi]);

  const creaPersonaggio = useCallback(async (pg: Personaggio) => {
    if (!utente) return;
    await firestoreSalva(utente.uid, pg);
    await firestoreSetSlotAttivo(utente.uid, pg.id);
    setPersonaggi((prev) => [...prev, pg]);
    setPersonaggioAttivo(pg);
    avviaListener(utente.uid, pg.id);
  }, [utente]);

  const eliminaSlot = useCallback(async (pgId: string) => {
    if (!utente) return;
    await eliminaPersonaggio(utente.uid, pgId);
    const nuovi = personaggi.filter((p) => p.id !== pgId);
    setPersonaggi(nuovi);
    if (personaggioAttivo?.id === pgId) {
      setPersonaggioAttivo(null);
      await firestoreSetSlotAttivo(utente.uid, null);
      unsubListen.current?.();
    }
  }, [utente, personaggi, personaggioAttivo]);

  const aggiornaStat = useCallback(async (updates: Partial<Personaggio>) => {
    if (!utente || !personaggioAttivo) return;
    await firestoreAggiorna(utente.uid, personaggioAttivo.id, updates);
  }, [utente, personaggioAttivo]);

  const ricaricaPersonaggi = useCallback(async () => {
    if (!utente) return;
    await caricaPersonaggi(utente.uid);
  }, [utente]);

  const signOut = useCallback(async () => {
    unsubListen.current?.();
    await firebaseSignOut(auth);
    setPersonaggi([]);
    setPersonaggioAttivo(null);
  }, []);

  return (
    <AuthContext.Provider value={{
      utente,
      personaggi,
      personaggioAttivo,
      personaggio: personaggioAttivo,
      caricando,
      haPersonaggio: personaggioAttivo !== null,
      setSlotAttivo,
      creaPersonaggio,
      eliminaSlot,
      aggiornaStat,
      signOut,
      ricaricaPersonaggi,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
