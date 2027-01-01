import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Polygon, Text as SvgText } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import type { Personaggio } from "@/lib/personaggi";
import { SPECIE } from "@/lib/data/aspetto";
import { LIVELLO_ELEMENTO, getElementoById, getMaestria, MAESTRIA_COLORE, type SlotElemento } from "@/lib/data/elementi";
import { getElementoNascita } from "@/lib/data/razze";
import { CLASSI, getBonusClasse, leggiBonusClasse } from "@/lib/data/classi";
import { GRADI, getBonusGradi, getGildaById, gradoDi } from "@/lib/data/gilde";
import { calcolaBonusEquip, calcolaExpMax, calcolaLimiteMassimoStat } from "@/components/Condivisi/Formulario";
import { bonusPozioni } from "@/lib/logic/pozioni";
import { PannelloSegno } from "@/components/UI/PannelloSegno";
import { RitrattoPersonaggio } from "@/components/UI/RitrattoPersonaggio";
import { Barra, M, Pannello } from "@/components/UI/Pannelli";
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";

const LATO = 200, CENTRO = LATO / 2, RAGGIO = 72; // misure del grafico

// Punto del grafico per la statistica numero i, a una certa distanza dal centro
function punto(i: number, n: number, raggio: number): [number, number] {
  const a = (2 * Math.PI * i) / n - Math.PI / 2;
  return [CENTRO + raggio * Math.cos(a), CENTRO + raggio * Math.sin(a)];
}

// Grafico a cinque punte: quanto ogni statistica è vicina al massimo del livello
function Radar({ voci, livello }: { voci: { k: string; tot: number; c: string }[]; livello: number }) {
  const limite = calcolaLimiteMassimoStat(livello), n = voci.length;
  const anello = (q: number) => voci.map((_, i) => punto(i, n, RAGGIO * q).join(",")).join(" ");
  return (
    <Svg width={norm(170)} height={norm(170)} viewBox={`0 0 ${LATO} ${LATO}`}>
      {[1, 0.66, 0.33].map((q) => <Polygon key={q} points={anello(q)} fill="none" stroke={M.SPENTO} strokeWidth="1.5" />)}
      <Polygon points={voci.map((v, i) => punto(i, n, RAGGIO * Math.min(v.tot / limite, 1)).join(",")).join(" ")} fill={P.GOLD + "55"} stroke={P.GOLD_LT} strokeWidth="2.5" />
      {voci.map((v, i) => {
        const [x, y] = punto(i, n, RAGGIO + 17);
        return <SvgText key={v.k} x={x} y={y + 4} fill={v.c} fontSize="13" fontFamily="Inter_700Bold" textAnchor="middle">{v.k}</SvgText>;
      })}
    </Svg>
  );
}

// Una riga del pannello Elementi: simbolo, nome e dettaglio
function RigaElemento({ emoji, nome, nota, colore, coloreNota = M.NOTA }: { emoji: string; nome: string; nota: string; colore: string; coloreNota?: string }) {
  return (
    <View style={[s.elemento, { borderColor: colore, backgroundColor: colore + "2E" }]}>
      <Text style={s.emoji}>{emoji}</Text>
      <View style={s.cresce}>
        <Text style={s.nomeElemento}>{nome}</Text>
        <Text style={[s.nota, { color: coloreNota }]}>{nota}</Text>
      </View>
    </View>
  );
}

// Elemento magico: quello scelto, oppure quando si potrà scegliere
function ElementoMagico({ slot, livello }: { slot: SlotElemento | undefined; livello: number }) {
  if (!slot) {
    const pronto = livello >= LIVELLO_ELEMENTO;
    return <RigaElemento emoji={pronto ? "✨" : "🔒"} nome="Magia" nota={pronto ? "Sceglila nella scheda Elementi" : `Si sceglie al livello ${LIVELLO_ELEMENTO}`} colore={M.SPENTO} />;
  }
  const el = getElementoById(slot.elemento_id);
  if (!el) return null;
  const maestria = getMaestria(slot.livello);
  return <RigaElemento emoji={el.emoji} nome={el.nome} nota={`Lv ${slot.livello}, ${maestria}`} colore={el.colore} coloreNota={MAESTRIA_COLORE[maestria]} />;
}

// Statistiche dell'eroe: una colonna in verticale, due in orizzontale
export default function StatsTab({ personaggio: p }: { personaggio: Personaggio }) {
  const orizzontale = useOrizzontale();
  const equip = calcolaBonusEquip(p.equip), classe = getBonusClasse(p.archetipo), pozioni = bonusPozioni(p), gradi = getBonusGradi(p), gilda = getGildaById(p.gilda_id);
  const scelta = CLASSI.find((c) => c.id === p.archetipo), nascita = getElementoNascita(p.id_razza);
  const expMax = (p.expMax ?? 0) > 0 ? p.expMax! : calcolaExpMax(p.livello);

  // Equipaggiamento, classe, pozioni attive e grado di gilda: stessi totali usati in battaglia
  const voci = [
    { k: "FOR", nome: "Forza",        base: p.for ?? 0, bonus: equip.for + classe.for + pozioni.for + gradi.for, c: M.ROSSO },
    { k: "INT", nome: "Intelligenza", base: p.int ?? 0, bonus: equip.int + classe.int + gradi.int,               c: M.BLU },
    { k: "VEL", nome: "Velocità",     base: p.vel ?? 0, bonus: equip.vel + classe.vel + gradi.vel,               c: M.VERDE },
    { k: "COS", nome: "Costituzione", base: p.cos ?? 0, bonus: equip.cos + classe.cos + pozioni.cos + gradi.cos, c: "#C3CBD8" },
    { k: "LUK", nome: "Fortuna",      base: p.luk ?? 0, bonus: equip.luk + classe.luk + gradi.luk,               c: M.GIALLO },
  ].map((v) => ({ ...v, tot: v.base + v.bonus }));

  return (
    <View style={[s.pagina, orizzontale && s.affiancate]}>
      <View style={[s.colonna, orizzontale && s.cresce]}>
        <Pannello>
          <View style={s.scheda}>
            <View style={s.cornice}>
              <RitrattoPersonaggio specie={SPECIE[p.id_razza] ?? "umano"} aspetto={p.aspetto ?? {}} altezza={norm(150)} nome={p.nome} animato zoom={1.15} />
            </View>
            <View style={[s.cresce, s.dati]}>
              <View>
                <Text style={s.nome} numberOfLines={1}>{p.nome}</Text>
                <Text style={s.nota}>{[p.nome_razza, scelta?.nome].filter(Boolean).join(", ")}</Text>
                {gilda && <Text style={s.nota}>{GRADI[gradoDi(p.gilda_dati)].nome}, {gilda.nome}</Text>}
              </View>
              <Barra nome={`Livello ${p.livello}`} val={p.exp ?? 0} max={expMax} colore={P.GOLD_LT} />
              <Barra nome="Vita" val={p.hp ?? 0} max={(p.hp_max ?? 0) + equip.hp + gradi.hp_max} colore={M.ROSSO} />
              <Barra nome="Mana" val={p.mana ?? 0} max={(p.mana_max ?? 0) + equip.mana + gradi.mana_max} colore={M.BLU} />
              <Barra nome="Vigore" val={p.vigore ?? 0} max={(p.vigore_max ?? 0) + equip.vigore + gradi.vigore_max} colore={M.VERDE} />
            </View>
          </View>
        </Pannello>
        <PannelloSegno personaggio={p} />
        <Pannello titolo="Elementi">
          {nascita && <RigaElemento emoji={nascita.emoji} nome={nascita.nome} nota={["Nascita", nascita.segno].filter(Boolean).join(", ")} colore={nascita.colore} />}
          <ElementoMagico slot={p.elementi?.[0]} livello={p.livello} />
          {p.elementi?.[1] ? <ElementoMagico slot={p.elementi[1]} livello={p.livello} /> : null}
        </Pannello>
      </View>

      <View style={[s.colonna, orizzontale && s.cresce]}>
        <Pannello titolo="Caratteristiche">
          <View style={s.centro}><Radar voci={voci} livello={p.livello} /></View>
          <View>
            {voci.map((v) => (
              <View key={v.k} style={s.riga} accessible accessibilityLabel={`${v.nome} ${v.tot}${v.bonus ? `, di cui ${v.bonus} di bonus` : ""}`}>
                <Text style={[s.sigla, { color: v.c }]}>{v.k}</Text>
                <Text style={[s.voce, s.cresce]}>{v.nome}</Text>
                {v.bonus !== 0 && <Text style={s.bonus}>{v.bonus > 0 ? "+" : ""}{v.bonus}</Text>}
                <Text style={s.valore}>{v.tot}</Text>
              </View>
            ))}
          </View>
          {scelta?.bonus ? <Text style={[s.nota, { color: M.VERDE }]}>Bonus {scelta.nome}: {leggiBonusClasse(scelta)}, già compreso</Text> : null}
        </Pannello>

        <Pannello titolo="Statistiche partita">
          <View>
            {([
              ["skull", "NPC sconfitti", p.npc_uccisi],
              ["heart-dislike", "Morti", p.morti],
              ["trophy", "Tornei vinti", p.tornei_vinti],
            ] as const).map(([icona, nome, valore]) => (
              <View key={nome} style={s.riga}>
                <Ionicons name={icona} size={norm(17)} color={P.GOLD} />
                <Text style={[s.voce, s.cresce]}>{nome}</Text>
                <Text style={s.valore}>{valore ?? 0}</Text>
              </View>
            ))}
          </View>
        </Pannello>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  pagina:     { gap: norm(12) },
  affiancate: { flexDirection: "row", alignItems: "flex-start" },
  colonna:    { gap: norm(12) },
  cresce:     { flex: 1 },
  centro:     { alignItems: "center" },
  scheda:     { flexDirection: "row", gap: norm(12) },
  cornice:    { width: norm(112), height: norm(154), alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: M.SPENTO, borderRadius: norm(8), backgroundColor: "#1D2030", overflow: "hidden" },
  dati:       { justifyContent: "space-between", gap: norm(5) },
  nome:       { color: P.TEXT, fontSize: norm(17), fontWeight: "900" },
  nota:       { color: M.NOTA, fontSize: norm(12) },
  elemento:   { flexDirection: "row", alignItems: "center", gap: norm(10), paddingHorizontal: norm(10), paddingVertical: norm(7), borderWidth: 2, borderRadius: norm(8) },
  emoji:      { fontSize: norm(22) },
  nomeElemento: { color: P.TEXT, fontSize: norm(14), fontWeight: "800" },
  riga:       { flexDirection: "row", alignItems: "center", gap: norm(10), minHeight: norm(32), borderBottomWidth: 1, borderBottomColor: "rgba(201,168,76,0.18)" },
  sigla:      { width: norm(34), fontSize: norm(12.5), fontWeight: "900" },
  voce:       { color: P.TEXT, fontSize: norm(13.5), fontWeight: "600" },
  bonus:      { color: M.VERDE, fontSize: norm(12.5), fontWeight: "800" },
  valore:     { minWidth: norm(30), color: P.TEXT, fontSize: norm(16), fontWeight: "900", textAlign: "right" },
});
