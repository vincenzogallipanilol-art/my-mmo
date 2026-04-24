import { useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { aggiornaPersonaggio } from "@/lib/firestore";

const TICK_MS = 30_000;
const REGEN_PERC = 0.05;
const FAME_MS = 72 * 60 * 60 * 1000;

export function useSistemaGioco() {
  const { utente, personaggio } = useAuth();
  const refPersonaggio = useRef(personaggio);
  const refUtente = useRef(utente);

  useEffect(() => {
    refPersonaggio.current = personaggio;
    refUtente.current = utente;
  }, [personaggio, utente]);

  useEffect(() => {
    if (!utente) return;

    const interval = setInterval(async () => {
      const uid = refUtente.current?.uid;
      const p = refPersonaggio.current;
      if (!uid || !p) return;

      const aggiornamenti: Record<string, number> = {};
      const ora = Date.now();

      if (ora - p.ultimo_pasto > FAME_MS && p.hp > 0) {
        aggiornamenti.hp = 0;
      }

      if (p.hp > 0) {
        const nuovoMana = Math.min(p.mana + p.mana_max * REGEN_PERC, p.mana_max);
        const nuovoVigore = Math.min(
          p.vigore + p.vigore_max * REGEN_PERC,
          p.vigore_max
        );
        if (Math.round(nuovoMana) !== p.mana) aggiornamenti.mana = Math.round(nuovoMana);
        if (Math.round(nuovoVigore) !== p.vigore) aggiornamenti.vigore = Math.round(nuovoVigore);
      }

      if (Object.keys(aggiornamenti).length > 0) {
        try {
          await aggiornaPersonaggio(uid, aggiornamenti as any);
        } catch (e) {
          console.error("Errore tick:", e);
        }
      }
    }, TICK_MS);

    return () => clearInterval(interval);
  }, [utente?.uid]);
}
