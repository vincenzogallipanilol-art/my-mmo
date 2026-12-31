import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { GILDE, GRADI, type Gilda } from "@/lib/data/gilde";
import { piazzaDelLuogo } from "@/lib/game/mondo";
import { UNITA } from "@/lib/game/rilievo";
import { conosce, sedeDi } from "@/lib/logic/gilde";
import type { Personaggio } from "@/lib/personaggi";
import { Griglia } from "@/components/UI/Adattivi";
import { M, Pannello } from "@/components/UI/Pannelli";
import { PulsanteTraccia } from "@/components/UI/PulsanteTraccia";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { tinta } from "./Comuni";

// Scheda di una gilda da leggere: motto, storia, bonus, vantaggi dei gradi e, se serve, dove andare
export function SchedaGilda({ gilda, dove = false, children }: { gilda: Gilda; dove?: boolean; children?: React.ReactNode }) {
  const colore = tinta(gilda), citta = sedeDi(gilda), piazza = dove ? piazzaDelLuogo(gilda.luogo_id) : null;
  return (
    <Pannello colore={colore}>
      <View style={s.testa}>
        <View style={[s.stemma, { backgroundColor: gilda.colore + "2E", borderColor: colore }]}><Text style={s.emoji}>{gilda.emoji}</Text></View>
        <View style={s.cresce}>
          <Text style={[s.nome, { color: colore }]}>{gilda.nome}</Text>
          <Text style={s.motto}>“{gilda.motto}”</Text>
        </View>
      </View>
      <Text style={s.testo}>{gilda.descrizione}</Text>
      <View style={s.blocco}>
        <Text style={s.nota}>Bonus d'iscrizione, per sempre</Text>
        <Text style={[s.bonus, { color: colore }]}>{gilda.bonus_label}</Text>
      </View>
      <View style={s.blocco}>
        <Text style={s.nota}>Vantaggi dei gradi</Text>
        {gilda.vantaggi.map((v, i) => <Text key={i} style={s.riga}><Text style={s.grado}>{GRADI[i + 1].nome}</Text>  {v.testo}</Text>)}
      </View>
      {children}
      {piazza && (
        <>
          <Text style={s.nota}>Ci si iscrive solo nella sua sede, a {citta}.</Text>
          <PulsanteTraccia nome={citta} x={piazza.x / UNITA} y={piazza.y / UNITA} scrivi />
        </>
      )}
    </Pannello>
  );
}

// Al posto di una gilda segreta: solo una voce, senza dire chi sono
function Diceria({ gilda }: { gilda: Gilda }) {
  return (
    <Pannello colore={M.SPENTO}>
      <View style={s.testa}>
        <View style={[s.stemma, { borderColor: M.SPENTO }]}><Text style={s.emoji}>❔</Text></View>
        <View style={s.cresce}>
          <Text style={[s.nome, { color: M.NOTA }]}>Una gilda senza nome</Text>
          <Text style={s.motto}>“Qualcuno lascia segni sui muri di {sedeDi(gilda)}”</Text>
        </View>
      </View>
    </Pannello>
  );
}

// Tutte le gilde tranne quelle indicate, da leggere
export function Elenco({ personaggio, tranne }: { personaggio: Personaggio; tranne: string[] }) {
  return (
    <Griglia gap={norm(12)}>
      {GILDE.filter((g) => !tranne.includes(g.id)).map((g) => (conosce(personaggio, g) ? <SchedaGilda key={g.id} gilda={g} dove={!personaggio.gilda_id} /> : <Diceria key={g.id} gilda={g} />))}
    </Griglia>
  );
}

const s = StyleSheet.create({
  testa:  { flexDirection: "row", alignItems: "center", gap: norm(12) },
  stemma: { width: norm(52), height: norm(52), alignItems: "center", justifyContent: "center", borderWidth: 2, borderRadius: norm(8) },
  emoji:  { fontSize: norm(26) },
  cresce: { flex: 1, gap: norm(2) },
  nome:   { fontSize: norm(16), fontWeight: "900" },
  motto:  { color: M.NOTA, fontSize: norm(12.5), fontStyle: "italic" },
  testo:  { color: P.TEXT, fontSize: norm(13), lineHeight: norm(19) },
  blocco: { gap: norm(3), paddingHorizontal: norm(10), paddingVertical: norm(8), borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.06)" },
  nota:   { color: M.NOTA, fontSize: norm(12) },
  bonus:  { fontSize: norm(14), fontWeight: "800" },
  riga:   { color: P.TEXT, fontSize: norm(12.5), lineHeight: norm(18) },
  grado:  { color: P.GOLD_LT, fontWeight: "700" },
});
