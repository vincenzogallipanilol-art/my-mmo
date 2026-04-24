import { useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { aggiornaPersonaggio, type Personaggio } from "@/lib/firestore";

const TICK_MS       = 5 * 60 * 1000;
const REGEN_PERC    = 0.05;
const PENALITA_FAME = 0.10;

export function useSistemaGioco() {
  const { utente, personaggio } = useAuth();
  const refPG = useRef(personaggio);
  const refUID = useRef(utente?.uid);

  useEffect(() => {
    refPG.current  = personaggio;
    refUID.current = utente?.uid;
  }, [personaggio, utente]);

  useEffect(() => {
    if (!utente) return;

    async function tick() {
      const uid = refUID.current;
      const p   = refPG.current;
      if (!uid || !p) return;

      const now = Date.now();
      const aggiornamenti: Partial<Personaggio> = {};

      /* ── FAME ── */
      const secsPassati = (now - (p.ultima_fame_update ?? now)) / 1000;
      const nuovaFame   = Math.max(0, (p.contatore_fame ?? 0) - secsPassati);
      aggiornamenti.contatore_fame      = Math.round(nuovaFame);
      aggiornamenti.ultima_fame_update  = now;

      if (nuovaFame <= 0 && p.hp > 0) {
        const hpPenalizzato = Math.max(0, p.hp - Math.ceil(p.hp_max * PENALITA_FAME));
        aggiornamenti.hp = hpPenalizzato;
      }

      /* ── REGEN MANA + VIGORE (ogni 5 min) ── */
      const minsPassati = (now - (p.ultima_regen_update ?? now)) / 60000;
      const ticksFull   = Math.floor(minsPassati / 5);

      if (ticksFull > 0) {
        const nuovoMana   = Math.min(p.mana   + p.mana_max   * REGEN_PERC * ticksFull, p.mana_max);
        const nuovoVigore = Math.min(p.vigore + p.vigore_max * REGEN_PERC * ticksFull, p.vigore_max);
        if (Math.round(nuovoMana)   !== p.mana)   aggiornamenti.mana   = Math.round(nuovoMana);
        if (Math.round(nuovoVigore) !== p.vigore)  aggiornamenti.vigore = Math.round(nuovoVigore);
        aggiornamenti.ultima_regen_update = now;
      }

      try {
        await aggiornaPersonaggio(uid, aggiornamenti);
      } catch (e) {
        console.error("Errore tick sistema gioco:", e);
      }
    }

    tick();
    const interval = setInterval(tick, TICK_MS);
    return () => clearInterval(interval);
  }, [utente?.uid]);
}
