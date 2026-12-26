import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Dimensions,
  PixelRatio,
} from "react-native";
import type { Personaggio } from "@/lib/personaggi";
import { ITEMS, RARITA_COLOR, SLOT_MAP, getCategoriaIcon } from "@/lib/data/items";
import type { Item } from "@/lib/data/items";
import { formatBonus, formatNum } from "@/components/Condivisi/Formulario";

const { width: W } = Dimensions.get("window");
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD   = "#D4AF37";
const DIM    = "#555";
const DIM2   = "#888";
const PANEL  = "#111";
const BORDER = "rgba(212,175,55,0.12)";
const TEXT   = "#E8E8E8";
const VERDE  = "#27AE60";

// ── Colori categoria ──────────────────────────────────────
const TIPO_COLOR: Record<string, string> = {
  ARMA:           "#E74C3C",
  SCUDO:          "#3498DB",
  ELMO:           "#9B59B6",
  CORAZZA:        "#E67E22",
  GUANTI:         "#1ABC9C",
  GAMBALI:        "#2ECC71",
  STIVALI:        "#F39C12",
  ANELLO:         "#E91E63",
  COLLANA:        "#00BCD4",
  CONSUMABILE:    "#27AE60",
  COLLEZIONABILE: "#F1C40F",
  "UTILITA'":     "#95A5A6",
};

function tipoColor(categoria: string): string {
  return TIPO_COLOR[categoria.toUpperCase().trim()] ?? DIM2;
}

function getActionLabel(item: Item): string {
  if (item.consumabile) return "USA";
  if (SLOT_MAP[item.slot_equip]) return "EQUIP";
  if (item.categoria.toUpperCase().includes("COLLEZION")) return "INFO";
  return "INFO";
}

// ── Ordine rarità (stesso di Store.tsx) ─────────────────
const RARITA_ORDER: Record<string, number> = {
  Rovinato: 0, Comune: 1, Insolito: 2, Raro: 3, Eletto: 4,
  Nobile: 5, Epico: 6, Leggendario: 7, Etereo: 8, Ancestrale: 9,
};

// ── Filtri ───────────────────────────────────────────────
type FiltroCategoria = "tutti" | "equip" | "consumabili" | "altro";
type SortKey = "rarita" | "nome" | "valore" | "qty" | "livello";
type SortDir = "asc" | "desc";

const FILTRI: { id: FiltroCategoria; label: string }[] = [
  { id: "tutti",       label: "Tutti"    },
  { id: "equip",       label: "Equip"    },
  { id: "consumabili", label: "Consumi." },
  { id: "altro",       label: "Altro"    },
];

const EQUIP_CATS = new Set([
  "ARMA", "SCUDO", "ELMO", "CORAZZA",
  "GUANTI", "GAMBALI", "STIVALI", "ANELLO", "COLLANA",
]);

// ─────────────────────────────────────────────────────────
// Componente
// ─────────────────────────────────────────────────────────

interface InventoryTabProps {
  personaggio: Personaggio;
  onSelectItem: (item: Item, invIdx: number) => void;
}

export default function InventoryTab({ personaggio: p, onSelectItem }: InventoryTabProps) {
  const [ricerca,  setRicerca]  = useState("");
  const [filtro,   setFiltro]   = useState<FiltroCategoria>("tutti");
  const [sortKey,  setSortKey]  = useState<SortKey>("rarita");
  const [sortDir,  setSortDir]  = useState<SortDir>("desc");

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("asc"); }
  }

  // ── Filtra preservando l'indice originale ──
  const inventarioConIdx = p.inventario.map((slot, origIdx) => ({ slot, origIdx }));

  const filtrato = inventarioConIdx.filter(({ slot }) => {
    const item = ITEMS.find(i => i.id === slot.id_item);
    if (!item) return false;

    // Ricerca per nome
    if (ricerca.trim() && !item.nome.toLowerCase().includes(ricerca.toLowerCase())) return false;

    // Filtro categoria
    const cat = item.categoria.toUpperCase().trim();
    if (filtro === "equip"       && !EQUIP_CATS.has(cat)) return false;
    if (filtro === "consumabili" && !item.consumabile)    return false;
    if (filtro === "altro"       && (EQUIP_CATS.has(cat) || item.consumabile)) return false;

    return true;
  });

  // ── Ordina ──────────────────────────────────────────────
  const sorted = [...filtrato].sort((a, b) => {
    const iA = ITEMS.find(i => i.id === a.slot.id_item)!;
    const iB = ITEMS.find(i => i.id === b.slot.id_item)!;
    if (sortKey === "rarita") {
      const r = (RARITA_ORDER[iA.rarita] ?? 0) - (RARITA_ORDER[iB.rarita] ?? 0);
      const primary = sortDir === "asc" ? r : -r;
      if (primary !== 0) return primary;
      // Secondary: prezzo_oro desc (stesso di Store)
      return (iB.prezzo_oro ?? 0) - (iA.prezzo_oro ?? 0);
    }
    let cmp = 0;
    if (sortKey === "nome")    cmp = iA.nome.localeCompare(iB.nome);
    if (sortKey === "valore")  cmp = iA.prezzo_oro - iB.prezzo_oro;
    if (sortKey === "qty")     cmp = a.slot.quantita - b.slot.quantita;
    if (sortKey === "livello") cmp = iA.livello_min - iB.livello_min;
    return sortDir === "asc" ? cmp : -cmp;
  });

  const hasFilter = ricerca.trim() !== "" || filtro !== "tutti";

  return (
    <View>

      {/* ── Barra ricerca ── */}
      <View style={s.searchBar}>
        <Text style={s.searchIcon}>🔍</Text>
        <TextInput
          style={s.searchInput}
          placeholder="Cerca per nome..."
          placeholderTextColor={DIM}
          value={ricerca}
          onChangeText={setRicerca}
          returnKeyType="search"
          clearButtonMode="while-editing"
          autoCorrect={false}
          autoCapitalize="none"
        />
        {ricerca !== "" && (
          <TouchableOpacity onPress={() => setRicerca("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={s.clearBtn}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── Filtri categoria + contatore ── */}
      <View style={s.filtriRow}>
        {FILTRI.map(f => (
          <TouchableOpacity
            key={f.id}
            style={[s.filtroChip, filtro === f.id && s.filtroChipActive]}
            onPress={() => setFiltro(f.id)}
          >
            <Text style={[s.filtroTxt, filtro === f.id && s.filtroTxtActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
        <Text style={s.countTxt}>
          {filtrato.length}/{p.inventario.length}
        </Text>
      </View>

      {/* ── Header colonne cliccabili ── */}
      <View style={s.header}>
        <TouchableOpacity style={s.colQty} onPress={() => toggleSort("qty")}>
          <Text style={[s.hdrTxt, sortKey === "qty" && s.hdrActive]}>
            QTY{sortKey === "qty" ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ flex: 1 }} onPress={() => toggleSort("nome")}>
          <Text style={[s.hdrTxt, sortKey === "nome" && s.hdrActive]}>
            NOME{sortKey === "nome" ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.colValore} onPress={() => toggleSort("valore")}>
          <Text style={[s.hdrTxt, sortKey === "valore" && s.hdrActive]}>
            VALORE{sortKey === "valore" ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.colTipo} onPress={() => toggleSort("livello")}>
          <Text style={[s.hdrTxt, sortKey === "livello" && s.hdrActive]}>
            TIPO{sortKey === "livello" ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.colStats} onPress={() => toggleSort("rarita")}>
          <Text style={[s.hdrTxt, sortKey === "rarita" && s.hdrActive]}>
            STATS{sortKey === "rarita" ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── Righe ── */}
      {sorted.length === 0 ? (
        <View style={s.emptyBox}>
          <Text style={s.emptyIcon}>{hasFilter ? "🔍" : "🎒"}</Text>
          <Text style={s.emptyTxt}>
            {hasFilter ? "Nessun risultato" : "Inventario vuoto"}
          </Text>
          {hasFilter && (
            <TouchableOpacity onPress={() => { setRicerca(""); setFiltro("tutti"); }}>
              <Text style={s.resetTxt}>Rimuovi filtri</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        sorted.map(({ slot, origIdx }) => {
          const item = ITEMS.find(i => i.id === slot.id_item);
          if (!item) return null;

          const rc    = RARITA_COLOR[item.rarita] ?? DIM2;
          const tc    = tipoColor(item.categoria);
          const bonus = formatBonus(item);

          return (
            <TouchableOpacity
              key={`${slot.id_item}-${origIdx}`}
              style={s.row}
              onPress={() => onSelectItem(item, origIdx)}
              activeOpacity={0.7}
            >
              {/* QTY + emoji */}
              <View style={s.colQty}>
                <View style={s.iconWrap}>
                  <Text style={s.iconEmoji}>{getCategoriaIcon(item.categoria)}</Text>
                  <View style={s.qtyBadge}>
                    <Text style={s.qtyTxt}>×{slot.quantita}</Text>
                  </View>
                </View>
              </View>

              {/* Nome + tipo · livello */}
              <View style={{ flex: 1, paddingRight: norm(4) }}>
                <Text style={[s.nome, { color: rc }]} numberOfLines={1}>
                  {item.nome}
                </Text>
                <Text style={s.livello}>
                  {item.categoria.charAt(0) + item.categoria.slice(1).toLowerCase()} · Lv. {item.livello_min}
                </Text>
              </View>

              {/* Valore */}
              <View style={[s.colValore, { flexDirection: "row", alignItems: "center", gap: norm(2) }]}>
                <Text style={s.coinDot}>●</Text>
                <Text style={s.valoreTxt}>{formatNum(item.prezzo_oro)}</Text>
              </View>

              {/* Tipo */}
              <View style={s.colTipo}>
                <Text style={[s.tipoTxt, { color: tc }]} numberOfLines={1}>
                  {item.categoria.charAt(0) + item.categoria.slice(1).toLowerCase()}
                </Text>
              </View>

              {/* Stats */}
              <View style={s.colStats}>
                {bonus !== "—" ? (
                  <Text style={s.statsTxt} numberOfLines={1}>{bonus}</Text>
                ) : (
                  <Text style={s.statsDim}>—</Text>
                )}
              </View>

              {/* Freccia navigazione */}
              <Text style={s.chevron}>›</Text>
            </TouchableOpacity>
          );
        })
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────
// Stili
// ─────────────────────────────────────────────────────────
const s = StyleSheet.create({

  // ── Ricerca ──
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0A0A0A",
    borderRadius: norm(8),
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: norm(10),
    paddingVertical: norm(6),
    marginBottom: norm(8),
    gap: norm(6),
  },
  searchIcon:  { fontSize: norm(12), opacity: 0.5 },
  searchInput: {
    flex: 1,
    color: TEXT,
    fontSize: norm(12),
    paddingVertical: 0,
  },
  clearBtn: { color: DIM, fontSize: norm(12), fontWeight: "700" },

  // ── Filtri ──
  filtriRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: norm(5),
    marginBottom: norm(10),
  },
  filtroChip: {
    paddingHorizontal: norm(10),
    paddingVertical: norm(4),
    borderRadius: norm(12),
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  filtroChipActive: {
    borderColor: GOLD + "55",
    backgroundColor: GOLD + "12",
  },
  filtroTxt:       { color: DIM2, fontSize: norm(9), fontWeight: "800" },
  filtroTxtActive: { color: GOLD },
  countTxt: {
    marginLeft: "auto",
    color: DIM,
    fontSize: norm(9),
    fontWeight: "700",
  },

  // ── Header ──
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: norm(4),
    paddingVertical: norm(7),
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    marginBottom: norm(2),
  },
  hdrTxt: {
    color: DIM,
    fontSize: norm(8),
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  hdrActive: { color: GOLD },

  // ── Larghezze colonne ──
  colQty:    { width: norm(44), alignItems: "center" },
  colValore: { width: norm(44) },
  colTipo:   { width: norm(52) },
  colStats:  { width: norm(60) },

  // ── Riga ──
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: norm(4),
    paddingVertical: norm(8),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.04)",
  },

  // ── Icona con badge qty ──
  iconWrap: {
    width: norm(32),
    height: norm(32),
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  iconEmoji: { fontSize: norm(20) },
  qtyBadge: {
    position: "absolute",
    bottom: -norm(2),
    right: -norm(4),
    backgroundColor: "#000",
    borderRadius: norm(4),
    paddingHorizontal: norm(3),
    paddingVertical: norm(1),
    borderWidth: 1,
    borderColor: GOLD + "44",
  },
  qtyTxt: { color: GOLD, fontSize: norm(7), fontWeight: "900" },

  // ── Nome e livello ──
  nome:    { fontSize: norm(11), fontWeight: "700" },
  livello: { color: DIM2, fontSize: norm(9), marginTop: norm(1) },

  // ── Valore ──
  coinDot:   { color: GOLD, fontSize: norm(9), lineHeight: norm(13) },
  valoreTxt: { color: GOLD, fontSize: norm(10), fontWeight: "800" },

  // ── Tipo ──
  tipoTxt: { fontSize: norm(9), fontWeight: "700" },

  // ── Stats ──
  statsTxt: { color: VERDE, fontSize: norm(8), fontWeight: "700" },
  statsDim: { color: DIM,   fontSize: norm(9) },

  chevron: { color: DIM, fontSize: norm(14), fontWeight: "300", paddingLeft: norm(4) },

  // ── Empty state ──
  emptyBox: { alignItems: "center", paddingVertical: norm(48), gap: norm(8) },
  emptyIcon:{ fontSize: norm(32), opacity: 0.3 },
  emptyTxt: { color: DIM, fontSize: norm(13), fontStyle: "italic" },
  resetTxt: { color: GOLD, fontSize: norm(11), fontWeight: "700", marginTop: norm(4) },
});
