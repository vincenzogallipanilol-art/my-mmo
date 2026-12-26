import React, {
  createContext, useContext, useEffect, useState, useCallback, useRef,
} from "react";
import { supabase, convertiUtente, type User } from "@/lib/supabase";
import {
  Personaggio,
  getPersonaggi,
  setSlotAttivo as dbSetSlotAttivo,
  salvaPersonaggio as dbSalva,
  aggiornaPersonaggio as dbAggiorna,
  eliminaPersonaggio,
  listenPersonaggio,
} from "@/lib/personaggi";

type AuthContextType = {
  utente: User | null;
  personaggi: Personaggio[];
  personaggioAttivo: Personaggio | null;
  personaggio: Personaggio | null;
  caricando: boolean;
  haPersonaggio: boolean;
  setSlotAttivo: (id: string | null) => Promise<void>;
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

// Fornisce a tutta l'app utente, personaggi e azioni sul personaggio attivo
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [utente, setUtente] = useState<User | null>(null);
  const [personaggi, setPersonaggi] = useState<Personaggio[]>([]);
  const [personaggioAttivo, setPersonaggioAttivo] = useState<Personaggio | null>(null);
  const [caricando, setCaricando] = useState(true);
  const unsubListen = useRef<(() => void) | null>(null);

  // Carica i personaggi dell'utente
  async function caricaPersonaggi(uid: string) {
    try {
      const pgs = await getPersonaggi(uid);
      setPersonaggi(pgs);
      setPersonaggioAttivo(null);
    } catch (e) {
      console.error("Errore caricamento personaggi:", e);
      setPersonaggi([]);
      setPersonaggioAttivo(null);
    }
  }

  // Ascolta le modifiche del personaggio attivo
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

  // Segue la sessione Supabase: carica i personaggi all'accesso e pulisce tutto all'uscita
  useEffect(() => {
    let uidCorrente: string | null | undefined;
    let attivo = true;

    // Gestisce il cambio di utente; ignora i semplici rinnovi del token
    async function cambiaUtente(user: User | null) {
      const uid = user?.uid ?? null;
      if (uid === uidCorrente) return;
      uidCorrente = uid;
      if (!user) {
        setUtente(null);
        setPersonaggi([]);
        setPersonaggioAttivo(null);
        unsubListen.current?.();
        setCaricando(false);
        return;
      }
      setCaricando(true);
      setUtente(user);
      await caricaPersonaggi(user.uid);
      if (attivo) setCaricando(false);
    }

    const { data } = supabase.auth.onAuthStateChange((_evento, sessione) => {
      // Rimanda le query fuori dal callback, come richiesto da Supabase
      setTimeout(() => { if (attivo) cambiaUtente(convertiUtente(sessione?.user)); }, 0);
    });

    return () => {
      attivo = false;
      data.subscription.unsubscribe();
      unsubListen.current?.();
    };
  }, []);

  // Seleziona o deseleziona il personaggio attivo
  const setSlotAttivo = useCallback(async (pgId: string | null) => {
    if (!utente) return;
    if (pgId) {
      await dbSetSlotAttivo(utente.uid, pgId);
    } else {
      await dbSetSlotAttivo(utente.uid, "");
    }
    const pg = personaggi.find((p) => p.id === pgId) ?? null;
    setPersonaggioAttivo(pg);
    if (pg) avviaListener(utente.uid, pg.id);
  }, [utente, personaggi]);

  // Salva un nuovo personaggio e lo rende attivo
  const creaPersonaggio = useCallback(async (pg: Personaggio) => {
    if (!utente) return;
    await dbSalva(utente.uid, pg);
    await dbSetSlotAttivo(utente.uid, pg.id);
    setPersonaggi((prev) => [...prev, pg]);
    setPersonaggioAttivo(pg);
    avviaListener(utente.uid, pg.id);
  }, [utente]);

  // Elimina un personaggio
  const eliminaSlot = useCallback(async (pgId: string) => {
    if (!utente) return;
    await eliminaPersonaggio(utente.uid, pgId);
    const nuovi = personaggi.filter((p) => p.id !== pgId);
    setPersonaggi(nuovi);
    if (personaggioAttivo?.id === pgId) {
      setPersonaggioAttivo(null);
      await dbSetSlotAttivo(utente.uid, null);
      unsubListen.current?.();
    }
  }, [utente, personaggi, personaggioAttivo]);

  // Aggiorna i campi del personaggio attivo
  const aggiornaStat = useCallback(async (updates: Partial<Personaggio>) => {
    if (!utente || !personaggioAttivo) return;
    await dbAggiorna(utente.uid, personaggioAttivo.id, updates);
  }, [utente, personaggioAttivo]);

  // Rilegge i personaggi dal database
  const ricaricaPersonaggi = useCallback(async () => {
    if (!utente) return;
    await caricaPersonaggi(utente.uid);
  }, [utente]);

  // Esce dall'account
  const signOut = useCallback(async () => {
    unsubListen.current?.();
    await supabase.auth.signOut({ scope: "local" });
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

// Hook per leggere il contesto di autenticazione
export function useAuth() {
  return useContext(AuthContext);
}