// ─────────────────────────────────────────────────────────────
// FIGURE — il catalogo unico di ciò che sta in piedi nel mondo: natura, edifici, scoperte e sotterranei
// ─────────────────────────────────────────────────────────────

import { ARREDI } from "./arredi";
import { EDIFICI } from "./edifici";
import { GROTTE } from "./grotte";
import { CATALOGO as NATURA, type Figura } from "./natura";
import { POSTAZIONI } from "./postazioni";
import { SEDI } from "./sedi";

export const CATALOGO = { ...NATURA, ...EDIFICI, ...SEDI, ...ARREDI, ...GROTTE, ...POSTAZIONI };
export type Tipo = keyof typeof CATALOGO;

const pronte = new Map<string, Figura>();

// Restituisce una figura del catalogo; ognuna viene disegnata una volta sola
export function figura(tipo: Tipo, variante: number): Figura {
  const chiave = tipo + variante;
  let f = pronte.get(chiave);
  if (!f) { f = CATALOGO[tipo][variante % CATALOGO[tipo].length](); pronte.set(chiave, f); }
  return f;
}
