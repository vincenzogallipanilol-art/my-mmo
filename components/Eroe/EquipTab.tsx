import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Personaggio } from "@/lib/personaggi";
import { ITEMS, RARITA_COLOR } from "@/lib/data/items";
import type { Item, EquipSlots } from "@/lib/data/items";
import { SPECIE } from "@/lib/data/aspetto";
import { getRazzaById } from "@/lib/data/razze";
import { getAbilitaById, getAbilitaNome } from "@/lib/data/abilita";
import { calcolaBonusEquip, formatBonus } from "@/components/Condivisi/Formulario";
import { Disegno, IconaOggetto, M, Pannello } from "@/components/UI/Pannelli";
import { RitrattoPersonaggio } from "@/components/UI/RitrattoPersonaggio";
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";

type Posto = { key: keyof EquipSlots | "Speciale"; label: string; icona: string; categoria?: string };

// Posti dell'equipaggiamento ai due lati del personaggio
const SINISTRA: Posto[] = [
  { key: "Elmo",    label: "Elmo",    icona: "⛑️", categoria: "ELMO"    },
  { key: "Collana", label: "Collana", icona: "📿", categoria: "COLLANA" },
  { key: "Corazza", label: "Corazza", icona: "🦺", categoria: "CORAZZA" },
  { key: "Guanti",  label: "Guanti",  icona: "🧤", categoria: "GUANTI"  },
  { key: "Anello",  label: "Anello",  icona: "💍", categoria: "ANELLO"  },
];
const DESTRA: Posto[] = [
  { key: "Arma_Dx",  label: "Arma",     icona: "🗡️", categoria: "ARMA"    },
  { key: "Arma_Sx",  label: "Scudo",    icona: "🛡️", categoria: "SCUDO"   },
  { key: "Gambali",  label: "Gambali",  icona: "🦵", categoria: "GAMBALI" },
  { key: "Stivali",  label: "Stivali",  icona: "👢", categoria: "STIVALI" },
  { key: "Speciale", label: "Speciale", icona: "🔒" },
];

interface EquipTabProps {
  personaggio: Personaggio;
  quickSlots: (string | null)[];
  onOpenEquipSlot: (slot: { key: keyof EquipSlots; label: string; categoryFilter: string }) => void;
  onOpenEquipItem: (data: { item: Item; slotKey: keyof EquipSlots }) => void;
  onOpenQuickSlot: (index: number) => void;
  onOpenQuickItem: (data: { item: Item; slotIndex: number }) => void;
  onOpenAbilita: (data: { nome: string; descrizione: string; tipo?: string; livello?: number }) => void;
}

// Un posto dell'equipaggiamento: oggetto indossato con i suoi bonus, vuoto oppure bloccato
function Casella({ posto, item, onPress }: { posto: Posto; item?: Item; onPress: () => void }) {
  const bloccato = !posto.categoria, colore = item ? RARITA_COLOR[item.rarita] ?? P.GOLD : M.SPENTO;
  return (
    <Pressable
      style={({ pressed }) => [s.casella, { borderColor: colore, backgroundColor: item ? colore + "1F" : "rgba(255,255,255,0.05)" }, bloccato && s.bloccato, pressed && s.premuto]}
      onPress={onPress} disabled={bloccato} accessibilityRole="button"
      accessibilityLabel={`${posto.label}: ${item ? item.nome : bloccato ? "bloccato" : "vuoto, tocca per equipaggiare"}`}
    >
      <View style={s.testaCasella}>
        {item ? <IconaOggetto item={item} lato={norm(29)} /> : <View style={s.vuoto}><Text style={s.sagoma}>{posto.icona}</Text></View>}
        <Text style={s.posto} numberOfLines={1}>{posto.label}</Text>
      </View>
      <Text style={[s.nomeOggetto, !item && { color: M.NOTA, fontWeight: "500" }]} numberOfLines={1}>{item ? item.nome : bloccato ? "Bloccato" : "Vuoto"}</Text>
      {item && formatBonus(item) !== "—" && <Text style={s.bonus} numberOfLines={1}>{formatBonus(item)}</Text>}
    </Pressable>
  );
}

// Casella piccola per magie, oggetti rapidi e abilità
function Rapido({ children, nome, colore, spento = false, etichetta, onPress }: { children: React.ReactNode; nome: string; colore: string; spento?: boolean; etichetta?: string; onPress?: () => void }) {
  return (
    <Pressable style={({ pressed }) => [s.rapido, { borderColor: colore, backgroundColor: colore + "2E" }, spento && s.bloccato, pressed && s.premuto]} onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={etichetta ?? nome}>
      <View style={s.figura}>{children}</View>
      <Text style={s.nomeRapido} numberOfLines={2}>{nome}</Text>
    </Pressable>
  );
}

// Equipaggiamento: personaggio al centro con i posti ai lati, poi oggetti rapidi, magie e abilità
export default function EquipTab({ personaggio: p, quickSlots, onOpenEquipSlot, onOpenEquipItem, onOpenQuickSlot, onOpenQuickItem, onOpenAbilita }: EquipTabProps) {
  const orizzontale = useOrizzontale();
  const razza = getRazzaById(p.id_razza), b = calcolaBonusEquip(p.equip);
  const totali = ([["FOR", b.for], ["INT", b.int], ["VEL", b.vel], ["COS", b.cos], ["LUK", b.luk], ["Vita", b.hp], ["Mana", b.mana], ["Vigore", b.vigore]] as [string, number][]).filter(([, v]) => v);

  // Mostra una colonna di posti; il tocco apre l'oggetto indossato o la scelta di uno nuovo
  const colonna = (posti: Posto[]) => (
    <View style={s.colonna}>
      {posti.map((posto) => {
        const slotKey = posto.key as keyof EquipSlots, id = posto.categoria ? p.equip[slotKey] : null;
        const item = id ? ITEMS.find((i) => i.id === id) : undefined;
        return (
          <Casella key={posto.key} posto={posto} item={item} onPress={() => {
            if (item) onOpenEquipItem({ item, slotKey });
            else if (posto.categoria) onOpenEquipSlot({ key: slotKey, label: posto.label, categoryFilter: posto.categoria });
          }} />
        );
      })}
    </View>
  );

  return (
    <View style={[s.lati, orizzontale && s.affiancati]}>
      <Pannello titolo="Equipaggiamento" stile={orizzontale && s.meta}>
        <View style={s.manichino}>
          {colonna(SINISTRA)}
          <View style={s.centro}>
            <RitrattoPersonaggio specie={SPECIE[p.id_razza] ?? "umano"} aspetto={p.aspetto ?? {}} altezza={norm(210)} nome={p.nome} animato />
            <View style={s.totali}>
              <Text style={s.totaliTit}>Bonus totali</Text>
              {totali.length ? totali.map(([k, v]) => <Text key={k} style={s.totale}>{k} {v > 0 ? "+" : ""}{v}</Text>) : <Text style={s.nessuno}>Nessuno</Text>}
            </View>
          </View>
          {colonna(DESTRA)}
        </View>
      </Pannello>

      <View style={[s.lati, orizzontale && s.meta]}>
        <Pannello titolo="Oggetti rapidi">
          <View style={s.riga}>
            {[0, 1, 2].map((i) => {
              const item = quickSlots[i] ? ITEMS.find((x) => x.id === quickSlots[i]) : undefined;
              if (!item) return <Rapido key={i} nome="Vuoto" colore={M.SPENTO} etichetta="Oggetto rapido vuoto, tocca per scegliere" onPress={() => onOpenQuickSlot(i)}><Text style={s.piu}>+</Text></Rapido>;
              const quanti = p.inventario.reduce((t, x) => t + (x.id_item === item.id ? x.quantita : 0), 0);
              return (
                <Rapido key={i} nome={item.nome} colore={P.GOLD} etichetta={`${item.nome}, ne hai ${quanti}`} onPress={() => onOpenQuickItem({ item, slotIndex: i })}>
                  <IconaOggetto item={item} lato={norm(40)} />
                  <Text style={s.quanti}>x{quanti}</Text>
                </Rapido>
              );
            })}
          </View>
        </Pannello>

        <Pannello titolo="Abilità razziali" destra="Prossimo aggiornamento">
          <View style={s.riga}>
            {(razza?.abilita ?? p.abilita ?? []).slice(0, 3).map((id, i) => {
              const dati = getAbilitaById(id), nome = getAbilitaNome(id);
              return (
                <Rapido key={i} nome={nome} colore={M.VIOLA} onPress={() => onOpenAbilita({ nome, descrizione: dati?.descrizione ?? `Abilità razziale di ${p.nome_razza}.`, tipo: dati?.tipo, livello: dati?.livello_necessario })}>
                  <Disegno icona="abilita" lato={norm(34)} />
                </Rapido>
              );
            })}
          </View>
        </Pannello>

        <Pannello titolo="Magie rapide" destra="Prossimo aggiornamento">
          <View style={s.riga}>
            {[0, 1, 2].map((i) => <Rapido key={i} nome="Vuoto" colore={M.SPENTO} spento><Disegno icona="abilita" lato={norm(34)} /></Rapido>)}
          </View>
        </Pannello>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  manichino:  { flexDirection: "row", gap: norm(6) },
  colonna:    { flex: 1, gap: norm(6) },
  centro:     { width: norm(104), alignItems: "center", justifyContent: "space-around", borderRadius: norm(8), backgroundColor: "#1D2030", overflow: "hidden" },
  totali:     { alignItems: "center", paddingBottom: norm(6) },
  totaliTit:  { color: P.GOLD_LT, fontSize: norm(12), fontWeight: "800" },
  totale:     { color: M.VERDE, fontSize: norm(12), fontWeight: "700" },
  nessuno:    { color: M.NOTA, fontSize: norm(12) },
  casella:    { minHeight: norm(78), justifyContent: "center", gap: norm(1), padding: norm(5), borderWidth: 2, borderRadius: norm(8) },
  testaCasella: { flexDirection: "row", alignItems: "center", gap: norm(4) },
  vuoto:      { width: norm(26), height: norm(29), alignItems: "center", justifyContent: "center" },
  sagoma:     { fontSize: norm(19), opacity: 0.5 },
  posto:      { flex: 1, color: P.TEXT, fontSize: norm(12), fontWeight: "800" },
  nomeOggetto: { color: P.TEXT, fontSize: norm(11), fontWeight: "600" },
  bonus:      { color: M.VERDE, fontSize: norm(11), fontWeight: "700" },
  bloccato:   { opacity: 0.45 },
  premuto:    { opacity: 0.7 },
  lati:       { gap: norm(12) },
  affiancati: { flexDirection: "row", alignItems: "flex-start" },
  meta:       { flex: 1 },
  riga:       { flexDirection: "row", gap: norm(7) },
  rapido:     { flex: 1, minHeight: norm(80), alignItems: "center", gap: norm(4), padding: norm(6), borderWidth: 2, borderRadius: norm(8) },
  figura:     { height: norm(42), alignItems: "center", justifyContent: "center" },
  nomeRapido: { color: P.TEXT, fontSize: norm(11.5), fontWeight: "700", textAlign: "center" },
  piu:        { color: P.GOLD_LT, fontSize: norm(26), lineHeight: norm(32), fontWeight: "700" },
  quanti:     { position: "absolute", right: -norm(13), bottom: -norm(2), paddingHorizontal: norm(4), borderRadius: norm(4), backgroundColor: "#000", color: P.TEXT, fontSize: norm(11), fontWeight: "800" },
});
