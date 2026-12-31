import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SPECIE } from "@/lib/data/aspetto";
import type { Gilda } from "@/lib/data/gilde";
import { NPCS, fetchNpcsFromSupabase } from "@/lib/data/Npc";
import { aspettoNpc } from "@/lib/game/abitanti";
import type { Premio, Tiro } from "@/lib/logic/gilde";
import type { Personaggio } from "@/lib/personaggi";
import { M } from "@/components/UI/Pannelli";
import { RitrattoPersonaggio } from "@/components/UI/RitrattoPersonaggio";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";

// Salva le modifiche al personaggio; false se non è riuscito
export type Salva = (modifiche: Partial<Personaggio>) => Promise<boolean>;
export type Avviso = { titolo: string; testo: string; emoji?: string };

// Colore di una gilda reso leggibile sul fondo scuro
export function tinta(g: Gilda): string {
  return g.id === "ombre" ? "#9C9CE6" : g.colore;
}

// Riassume un premio in una riga, con grado e livello nuovi
export function leggiPremio(p: Premio): string {
  return [
    `+${p.rep} reputazione, +${p.exp} EXP, +${p.argento} argento.`,
    p.grado ? `Nuovo grado: ${p.grado}!` : "",
    p.livello ? `Sei salito al livello ${p.livello}!` : "",
  ].filter(Boolean).join("\n");
}

// Racconta un tiro di dado, per esempio "Dado 14 + 3 = 17, ne servivano 12"
export function leggiTiro(t: Tiro, difficolta: number): string {
  const conto = `Dado ${t.dado} + ${t.bonus} = ${t.totale}, ne servivano ${difficolta}`;
  return t.dado === 20 ? `${conto}. Venti: riesce sempre!` : t.dado === 1 ? `${conto}. Uno: fallisce sempre.` : `${conto}.`;
}

// Il maestro della gilda con ritratto, nome e la sua battuta
export function Maestro({ gilda, battuta }: { gilda: Gilda; battuta: string }) {
  const [, setPronti] = useState(NPCS.length > 0);
  // Carica i personaggi, se non lo sono già, per disegnare quello giusto
  useEffect(() => {
    let vivo = true;
    fetchNpcsFromSupabase().then(() => { if (vivo) setPronti(true); });
    return () => { vivo = false; };
  }, []);
  const npc = NPCS.find((n) => n.id === gilda.maestro), figura = npc ? aspettoNpc(npc) : null, nome = npc?.nome ?? gilda.maestroNome;
  return (
    <View style={s.maestro}>
      <View style={[s.cornice, { borderColor: tinta(gilda) }]}>
        {figura ? <RitrattoPersonaggio specie={figura.specie ?? SPECIE.Razza_01} aspetto={figura.aspetto} altezza={norm(96)} nome={nome} zoom={1.5} /> : <Text style={s.emoji}>{gilda.emoji}</Text>}
      </View>
      <View style={s.fumetto}>
        <Text style={[s.nome, { color: tinta(gilda) }]}>{nome}</Text>
        <Text style={s.battuta}>“{battuta}”</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  maestro: { flexDirection: "row", alignItems: "center", gap: norm(12) },
  cornice: { width: norm(84), height: norm(100), alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 2, borderRadius: norm(8), backgroundColor: M.FONDO },
  emoji:   { fontSize: norm(38) },
  fumetto: { flex: 1, gap: norm(4) },
  nome:    { fontSize: norm(14), fontWeight: "800" },
  battuta: { color: P.TEXT, fontSize: norm(13.5), lineHeight: norm(19), fontStyle: "italic" },
});
