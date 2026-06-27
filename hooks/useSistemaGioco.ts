import { useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { aggiornaPersonaggio, type Personaggio } from "@/lib/firestore";
import { calcolaStatTotali } from "@/components/Condivisi/Formulario";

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
        // Usa le stat totali (include bonus equip) per regen e cap
        const statTot = calcolaStatTotali(p);
        const hpMax     = Math.max(statTot.hp_max,     p.hp_max     ?? 0);
        const manaMax   = Math.max(statTot.mana_max,   p.mana_max   ?? 0);
        const vigoreMax = Math.max(statTot.vigore_max, p.vigore_max ?? 0);

        // La regen NON deve mai abbassare i valori correnti.
        // Usa Math.max per garantire che il risultato sia >= al valore attuale.
        const nuovoHp     = Math.max(p.hp     ?? 0, Math.min((p.hp     ?? 0) + hpMax     * REGEN_PERC * ticksFull, hpMax));
        const nuovoMana   = Math.max(p.mana   ?? 0, Math.min((p.mana   ?? 0) + manaMax   * REGEN_PERC * ticksFull, manaMax));
        const nuovoVigore = Math.max(p.vigore ?? 0, Math.min((p.vigore ?? 0) + vigoreMax * REGEN_PERC * ticksFull, vigoreMax));

        // Aggiorna solo se il valore sale (mai scendere tramite regen)
        if (Math.round(nuovoHp)     > (p.hp     ?? 0)) aggiornamenti.hp     = Math.round(nuovoHp);
        if (Math.round(nuovoMana)   > (p.mana   ?? 0)) aggiornamenti.mana   = Math.round(nuovoMana);
        if (Math.round(nuovoVigore) > (p.vigore ?? 0)) aggiornamenti.vigore = Math.round(nuovoVigore);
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