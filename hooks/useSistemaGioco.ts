import { useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { aggiornaPersonaggio, type Personaggio } from "@/lib/personaggi";
import { fetchItemsFromSupabase } from "@/lib/data/items";
import { calcolaStatTotali } from "@/components/Condivisi/Formulario";

// Intervallo tick in millisecondi (5 minuti)
const TICK_MS    = 5 * 60 * 1000;
// Percentuale rigenerazione mana e vigore per tick
const REGEN_PERC = 0.05;

// Punti recuperati: almeno 1 per tick, altrimenti con massimi bassi non si recupera mai nulla
function rigenera(massimo: number, tick: number): number {
  return Math.max(1, Math.round(massimo * REGEN_PERC)) * tick;
}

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
      // Gli oggetti equipaggiati possono alzare i massimi: servono prima del calcolo
      await fetchItemsFromSupabase();
      const uid = refUID.current;
      const p   = refPG.current;
      if (!uid || !p) return;

      const now = Date.now();
      const aggiornamenti: Partial<Personaggio> = {};

      // Conta quanti tick interi sono passati dall'ultima rigenerazione
      const ultima      = p.ultima_regen_update ?? 0;
      const ticksFull   = Math.floor((now - ultima) / TICK_MS);

      if (ticksFull > 0) {
        // Usa le stat totali (include bonus equip) per regen e cap
        const statTot = calcolaStatTotali(p);
        const hpMax     = Math.max(statTot.hp_max,     p.hp_max     ?? 0);
        const manaMax   = Math.max(statTot.mana_max,   p.mana_max   ?? 0);
        const vigoreMax = Math.max(statTot.vigore_max, p.vigore_max ?? 0);

        // La regen NON deve mai abbassare i valori correnti.
        // Usa Math.max per garantire che il risultato sia >= al valore attuale.
        const nuovoHp     = Math.max(p.hp     ?? 0, Math.min((p.hp     ?? 0) + rigenera(hpMax, ticksFull), hpMax));
        const nuovoMana   = Math.max(p.mana   ?? 0, Math.min((p.mana   ?? 0) + rigenera(manaMax, ticksFull), manaMax));
        const nuovoVigore = Math.max(p.vigore ?? 0, Math.min((p.vigore ?? 0) + rigenera(vigoreMax, ticksFull), vigoreMax));

        // Aggiorna solo se il valore sale (mai scendere tramite regen)
        if (Math.round(nuovoHp)     > (p.hp     ?? 0)) aggiornamenti.hp     = Math.round(nuovoHp);
        if (Math.round(nuovoMana)   > (p.mana   ?? 0)) aggiornamenti.mana   = Math.round(nuovoMana);
        if (Math.round(nuovoVigore) > (p.vigore ?? 0)) aggiornamenti.vigore = Math.round(nuovoVigore);
        // Conserva i minuti avanzati, così l'attesa non riparte da zero
        aggiornamenti.ultima_regen_update = ultima + ticksFull * TICK_MS;
      }

      // Scrive su Supabase solo se ci sono aggiornamenti effettivi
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
  }, [utente?.uid, personaggioAttivo?.id]);
}