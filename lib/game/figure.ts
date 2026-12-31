// ─────────────────────────────────────────────────────────────
// FIGURE — il catalogo unico di ciò che sta in piedi nel mondo: natura, montagne, edifici e scoperte
// ─────────────────────────────────────────────────────────────

import { ARREDI } from "./arredi";
import { CIME } from "./cime";
import { EDIFICI } from "./edifici";
import { CATALOGO as NATURA, type Figura } from "./natura";

export const CATALOGO = { ...NATURA, ...CIME, ...EDIFICI, ...ARREDI };
export type Tipo = keyof typeof CATALOGO;

const pronte = new Map<string, Figura>();

// Restituisce una figura del catalogo; ognuna viene disegnata una volta sola
export function figura(tipo: Tipo, variante: number): Figura {
  const chiave = tipo + variante;
  let f = pronte.get(chiave);
  if (!f) { f = CATALOGO[tipo][variante % CATALOGO[tipo].length](); pronte.set(chiave, f); }
  return f;
}
