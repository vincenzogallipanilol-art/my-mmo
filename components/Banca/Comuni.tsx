import React from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { formatFull } from "@/components/Condivisi/Formulario";
import { IconaValuta } from "@/components/UI/IconaValuta";
import { M, Scelta } from "@/components/UI/Pannelli";
import type { Modifiche, Valuta } from "@/lib/logic/banca";
import type { Personaggio } from "@/lib/personaggi";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";

export const COLORI_VALUTE: Record<Valuta, string> = { argento: "#E4E4EA", oro: P.GOLD_LT, diamanti: "#7FD6FF" };

// Ciò che ogni scheda della Banca riceve: il personaggio e il modo di eseguire un'operazione.
// "esegui" salva le modifiche, mostra l'avviso e dice se è andata a buon fine
export type PropsScheda = { p: Personaggio; occupato: boolean; esegui: (operazione: (p: Personaggio) => Modifiche | null, fatto: string) => Promise<boolean> };

// Quantità di una valuta con la sua icona; con "segno" mostra anche il più
export function Importo({ valuta, n, misura = 13.5, segno = false, colore }: { valuta: Valuta; n: number; misura?: number; segno?: boolean; colore?: string }) {
  return (
    <View style={s.importo} accessible accessibilityLabel={`${formatFull(n)} ${valuta}`}>
      <Text style={{ color: colore ?? COLORI_VALUTE[valuta], fontSize: norm(misura), fontWeight: "800" }}>{segno && n > 0 ? "+" : ""}{formatFull(n)}</Text>
      <IconaValuta valuta={valuta} lato={norm(misura)} />
    </View>
  );
}

// Riga con un nome a sinistra e un valore a destra
export function Riga({ nome, children }: { nome: string; children: React.ReactNode }) {
  return (
    <View style={s.riga}>
      <Text style={s.nome}>{nome}</Text>
      {typeof children === "string" ? <Text style={s.valore}>{children}</Text> : children}
    </View>
  );
}

// Campo per scrivere una quantità, con i pulsanti per un quarto, metà e tutto
export function CampoQuantita({ valore, cambia, massimo, nome }: { valore: string; cambia: (v: string) => void; massimo: number; nome: string }) {
  return (
    <View style={s.blocco}>
      <TextInput style={s.campo} value={valore} onChangeText={(t) => cambia(t.replace(/\D/g, "").slice(0, 12))} placeholder={nome} placeholderTextColor={M.NOTA} keyboardType="number-pad" inputMode="numeric" accessibilityLabel={nome} />
      <View style={s.quote}>
        {([[0.25, "25%"], [0.5, "50%"], [1, "Tutto"]] as const).map(([q, testo]) => (
          <View key={testo} style={s.quota}><Scelta testo={testo} attivo={massimo > 0 && valore === String(Math.floor(massimo * q))} onPress={() => cambia(String(Math.floor(massimo * q)))} /></View>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  importo: { flexDirection: "row", alignItems: "center", gap: norm(4) },
  riga:    { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: norm(10), minHeight: norm(24) },
  nome:    { flexShrink: 1, color: M.NOTA, fontSize: norm(13) },
  valore:  { color: P.TEXT, fontSize: norm(13.5), fontWeight: "800" },
  blocco:  { gap: norm(8) },
  campo:   { minHeight: 44, paddingHorizontal: norm(12), borderWidth: 2, borderColor: M.SPENTO, borderRadius: norm(8), backgroundColor: "#000", color: P.TEXT, fontSize: Math.max(16, norm(15)), fontWeight: "700" },
  quote:   { flexDirection: "row", gap: norm(6) },
  quota:   { flex: 1 },
});
