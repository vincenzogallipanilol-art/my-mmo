import { useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { aggiornaPersonaggio, type Personaggio } from "@/lib/firestore";

// Intervallo tick in millisecondi (5 minuti)
const TICK_MS    = 5 * 60 * 1000;
// Percentuale rigenerazione mana e vigore per tick
const REGEN_PERC = 0.05;

// Hook sistema di gioco — gestisce rigenerazione mana e vigore
// La logica della fame è rimossa e rimandata alla v3.0 (modalità hardcore)
export function useSistemaGioco() {
  const { utente, personaggioAttivo } = useAuth();

  // Ref per accedere ai valori aggiornati dentro il setInterval senza re-render
  const refPG  = useRef(personaggioAttivo);
  const refUID = useRef(utente?.uid);

  // Aggiorna i ref ogni volta che cambiano personaggio o utente
  useEffect(() => {
    refPG.current  = personaggioAttivo;
    refUID.current = utente?.uid;
  }, [personaggioAttivo, utente]);

  useEffect(() => {
    if (!utente) return;

    // Funzione tick: calcola e applica la rigenerazione di mana e vigore
    async function tick() {
      const uid = refUID.current;
      const p   = refPG.current;
      if (!uid || !p) return;

      const now = Date.now();
      const aggiornamenti: Partial<Personaggio> = {};

      // Calcola i minuti passati dall'ultimo tick di rigenerazione
      const minsPassati = (now - (p.ultima_regen_update ?? now)) / 60000;
      const ticksFull   = Math.floor(minsPassati / 5);

      if (ticksFull > 0) {
        // Rigenera mana fino al massimo
        const nuovoMana   = Math.min(p.mana   + p.mana_max   * REGEN_PERC * ticksFull, p.mana_max);
        // Rigenera vigore fino al massimo
        const nuovoVigore = Math.min(p.vigore + p.vigore_max * REGEN_PERC * ticksFull, p.vigore_max);

        if (Math.round(nuovoMana)   !== p.mana)   aggiornamenti.mana   = Math.round(nuovoMana);
        if (Math.round(nuovoVigore) !== p.vigore)  aggiornamenti.vigore = Math.round(nuovoVigore);
        aggiornamenti.ultima_regen_update = now;
      }

      // Scrive su Firestore solo se ci sono aggiornamenti effettivi
      if (Object.keys(aggiornamenti).length === 0) return;

      try {
        await aggiornaPersonaggio(uid, p.id, aggiornamenti);
      } catch (e) {
        console.error("Errore tick sistema gioco:", e);
      }
    }

    tick();
    const interval = setInterval(tick, TICK_MS);
    return () => clearInterval(interval);
  }, [utente?.uid]);
}