import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Personaggio } from "@/lib/personaggi";
import { ITEMS, RARITA_COLOR, ricavoVendita } from "@/lib/data/items";
import type { Item } from "@/lib/data/items";
import { formatBonus, formatNum } from "@/components/Condivisi/Formulario";
import { Griglia } from "@/components/UI/Adattivi";
import { Bottone, IconaOggetto, M, Scelta } from "@/components/UI/Pannelli";
import { IconaValuta } from "@/components/UI/IconaValuta";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";

// Ordine delle rarità, dalla più comune alla più preziosa
const RARITA_ORDER: Record<string, number> = {
  Rovinato: 0, Comune: 1, Insolito: 2, Raro: 3, Eletto: 4,
  Nobile: 5, Epico: 6, Leggendario: 7, Etereo: 8, Ancestrale: 9,
};

type Filtro = "tutti" | "equip" | "consumabili" | "altro";
type Ordine = "rarita" | "nome" | "valore" | "livello" | "qty";
type Voce = { item: Item; quantita: number; origIdx: number };

const FILTRI: { id: Filtro; nome: string }[] = [
  { id: "tutti", nome: "Tutti" }, { id: "equip", nome: "Equip" }, { id: "consumabili", nome: "Consumabili" }, { id: "altro", nome: "Altro" },
];
const ORDINI: { id: Ordine; nome: string }[] = [
  { id: "rarita", nome: "Rarità" }, { id: "nome", nome: "Nome" }, { id: "valore", nome: "Valore" }, { id: "livello", nome: "Livello" }, { id: "qty", nome: "Quantità" },
];
const EQUIP_CATS = new Set(["ARMA", "SCUDO", "ELMO", "CORAZZA", "GUANTI", "GAMBALI", "STIVALI", "ANELLO", "COLLANA"]);

// Dice se un oggetto appartiene al filtro scelto
function nelFiltro(item: Item, filtro: Filtro): boolean {
  const equip = EQUIP_CATS.has(item.categoria.toUpperCase().trim());
  if (filtro === "equip") return equip;
  if (filtro === "consumabili") return item.consumabile;
  return filtro === "tutti" || (!equip && !item.consumabile);
}

// Confronta due oggetti secondo l'ordinamento scelto, dal più piccolo al più grande
function confronta(a: Voce, b: Voce, ordine: Ordine): number {
  if (ordine === "nome") return a.item.nome.localeCompare(b.item.nome);
  if (ordine === "valore") return a.item.prezzo_oro - b.item.prezzo_oro;
  if (ordine === "livello") return a.item.livello_min - b.item.livello_min;
  if (ordine === "qty") return a.quantita - b.quantita;
  return (RARITA_ORDER[a.item.rarita] ?? 0) - (RARITA_ORDER[b.item.rarita] ?? 0);
}

// Una riga dell'inventario: icona, nome, bonus, quantità e ricavo della vendita
function Riga({ voce: { item, quantita }, onPress }: { voce: Voce; onPress: () => void }) {
  const colore = RARITA_COLOR[item.rarita] ?? M.NOTA, bonus = formatBonus(item), ricavo = ricavoVendita(item);
  return (
    <Pressable style={({ pressed }) => [s.riga, pressed && s.premuta]} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${item.nome}, ${item.rarita}, ne hai ${quantita}`}>
      <IconaOggetto item={item} lato={norm(44)} />
      <View style={s.cresce}>
        <Text style={s.nome} numberOfLines={1}>{item.nome}</Text>
        <Text style={s.nota} numberOfLines={1}><Text style={{ color: colore, fontWeight: "700" }}>{item.rarita}</Text>  {item.categoria.charAt(0) + item.categoria.slice(1).toLowerCase()}  Lv {item.livello_min}</Text>
        {bonus !== "—" && <Text style={s.bonus} numberOfLines={1}>{bonus}</Text>}
      </View>
      <View style={s.fine}>
        <Text style={s.quantita}>x{quantita}</Text>
        <View style={s.valore}>
          <Text style={s.valoreTxt}>{formatNum(ricavo.oro || ricavo.argento)}</Text>
          <IconaValuta valuta={ricavo.oro ? "oro" : "argento"} lato={norm(13)} />
        </View>
      </View>
    </Pressable>
  );
}

// Inventario dell'eroe: ricerca, filtri, ordinamento ed elenco degli oggetti
export default function InventoryTab({ personaggio: p, onSelectItem }: { personaggio: Personaggio; onSelectItem: (item: Item, invIdx: number) => void }) {
  const [ricerca, setRicerca] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("tutti");
  const [ordine, setOrdine] = useState<Ordine>("rarita");
  const [cresce, setCresce] = useState(false); // vero dal più piccolo al più grande

  // Ordina per la voce toccata; se è già quella, inverte il verso
  function ordinaPer(id: Ordine) {
    if (id === ordine) setCresce((c) => !c);
    else { setOrdine(id); setCresce(id === "nome"); }
  }

  // Toglie ricerca e filtro
  function azzera() {
    setRicerca("");
    setFiltro("tutti");
  }

  // Ogni voce ricorda la sua posizione nell'inventario del personaggio
  const cerca = ricerca.trim().toLowerCase();
  const voci = p.inventario
    .map((slot, origIdx) => ({ item: ITEMS.find((i) => i.id === slot.id_item), quantita: slot.quantita, origIdx }))
    .filter((v): v is Voce => !!v.item && v.item.nome.toLowerCase().includes(cerca) && nelFiltro(v.item, filtro))
    .sort((a, b) => (cresce ? 1 : -1) * confronta(a, b, ordine) || b.item.prezzo_oro - a.item.prezzo_oro);
  const filtrato = cerca !== "" || filtro !== "tutti";

  return (
    <View style={s.pagina}>
      <View style={s.cerca}>
        <Ionicons name="search" size={norm(17)} color={P.GOLD_LT} />
        <TextInput style={s.campo} placeholder="Cerca per nome" placeholderTextColor={M.NOTA} value={ricerca} onChangeText={setRicerca} returnKeyType="search" autoCorrect={false} autoCapitalize="none" accessibilityLabel="Cerca un oggetto per nome" />
        {ricerca !== "" && <Pressable onPress={() => setRicerca("")} hitSlop={12} accessibilityRole="button" accessibilityLabel="Cancella la ricerca"><Ionicons name="close" size={norm(19)} color={P.TEXT} /></Pressable>}
      </View>

      <View style={s.scelte}>
        {FILTRI.map((f) => <Scelta key={f.id} testo={f.nome} attivo={filtro === f.id} onPress={() => setFiltro(f.id)} />)}
        <Text style={s.conto}>{voci.length}/{p.inventario.length}</Text>
      </View>

      <View style={s.scelte}>
        {ORDINI.map((o) => {
          const attivo = ordine === o.id;
          return <Scelta key={o.id} testo={o.nome + (attivo ? (cresce ? " ↑" : " ↓") : "")} attivo={attivo} descrizione={`Ordina per ${o.nome}${attivo ? (cresce ? ", crescente" : ", decrescente") : ""}`} onPress={() => ordinaPer(o.id)} />;
        })}
      </View>

      {voci.length === 0 ? (
        <View style={s.vuoto}>
          <Text style={s.vuotoTxt}>{filtrato ? "Nessun risultato" : "Inventario vuoto"}</Text>
          {filtrato && <Bottone testo="Rimuovi filtri" onPress={azzera} />}
        </View>
      ) : (
        <Griglia gap={norm(6)}>
          {voci.map((v) => <Riga key={`${v.item.id}-${v.origIdx}`} voce={v} onPress={() => onSelectItem(v.item, v.origIdx)} />)}
        </Griglia>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  pagina:    { gap: norm(10) },
  cresce:    { flex: 1 },
  cerca:     { flexDirection: "row", alignItems: "center", gap: norm(8), minHeight: 44, paddingHorizontal: norm(12), borderWidth: 2, borderColor: M.SPENTO, borderRadius: norm(8), backgroundColor: M.RIQUADRO },
  campo:     { flex: 1, minWidth: 0, paddingVertical: norm(8), color: P.TEXT, fontSize: Math.max(16, norm(14)) },
  scelte:    { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: norm(5) },
  conto:     { marginLeft: "auto", color: M.NOTA, fontSize: norm(12), fontWeight: "700" },
  riga:      { flexDirection: "row", alignItems: "center", gap: norm(10), padding: norm(8), borderWidth: 2, borderColor: "#38332E", borderRadius: norm(8), backgroundColor: M.RIQUADRO },
  premuta:   { borderColor: P.GOLD },
  nome:      { color: P.TEXT, fontSize: norm(14), fontWeight: "800" },
  nota:      { color: M.NOTA, fontSize: norm(12) },
  bonus:     { color: M.VERDE, fontSize: norm(12), fontWeight: "700" },
  fine:      { alignItems: "flex-end", gap: norm(4) },
  quantita:  { color: P.TEXT, fontSize: norm(14), fontWeight: "800" },
  valore:    { flexDirection: "row", alignItems: "center", gap: norm(3) },
  valoreTxt: { color: P.GOLD_LT, fontSize: norm(12.5), fontWeight: "700" },
  vuoto:     { alignItems: "center", gap: norm(12), paddingVertical: norm(40) },
  vuotoTxt:  { color: M.NOTA, fontSize: norm(14) },
});
