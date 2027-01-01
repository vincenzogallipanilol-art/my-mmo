// ─────────────────────────────────────────────────────────────
// TIPI DI ARMA — riconosciuti dal nome, per i disegni e per potenziare un'arma in una dello stesso tipo
// ─────────────────────────────────────────────────────────────

export type TipoArma = "daga" | "ascia" | "mazza" | "lancia" | "arco" | "falce" | "magia" | "spada";
const TIPI_ARMA: [RegExp, TipoArma][] = [
  [/\b(daga|pugnal[ei])\b/, "daga"], [/\bascia\b/, "ascia"], [/\b(mazza|martello)\b/, "mazza"], [/\blancia\b/, "lancia"],
  [/\b(arco|balestra)\b/, "arco"], [/\b(falce|taglia-anime)\b/, "falce"], [/\b(bastone|globo|grimorio|sfera|cuore)\b/, "magia"],
];

// Riconosce il tipo di un'arma dal nome; le lame senza altro nome sono spade
export function tipoArma(nome: string): TipoArma {
  return TIPI_ARMA.find(([parola]) => parola.test(nome.toLowerCase()))?.[1] ?? "spada";
}
