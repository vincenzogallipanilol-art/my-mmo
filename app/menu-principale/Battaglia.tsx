import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Modal,
  Dimensions, PixelRatio, Platform, type DimensionValue,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { checkLevelUp, type Personaggio } from "@/lib/firestore";
import { getCreaturaByNome } from "@/lib/data/creature";
import { ITEMS } from "@/lib/data/items";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const BG     = "#0A0A0A";
const PANEL  = "#0F0F0F";
const PANEL2 = "#161616";
const GOLD   = "#D4AF37";
const RED    = "#C0392B";
const BLUE   = "#2980B9";
const GREEN  = "#27AE60";
const ORANGE = "#E67E22";
const BORDER = "rgba(212,175,55,0.22)";
const DIM    = "#555";
const COSTO_MANA = 20;

function rollDice(): number[] {
  return Array.from({ length: 3 }, () => Math.floor(Math.random() * 6) + 1).sort((a, b) => b - a);
}
function compareDice(atk: number[], def: number[]): { winsAtk: number; winsDef: number } {
  let winsAtk = 0, winsDef = 0;
  for (let i = 0; i < 3; i++) {
    if (atk[i] > def[i]) winsAtk++;
    else winsDef++;
  }
  return { winsAtk, winsDef };
}

type Fase   = "attacco" | "difesa";
type Esito  = "vinto"   | "perso"  | null;

type LootVittoria = {
  exp: number;
  argento: number;
  oro: number;
  diamanti: number;
  item_id: string | null;
};

function generaLoot(crLuk: number, pLuk: number, loot_id: string, exp: number): LootVittoria {
  const forte = crLuk > pLuk;
  const r = Math.random();
  const base: LootVittoria = { exp, argento: 0, oro: 0, diamanti: 0, item_id: null };
  if (forte) {
    base.argento = Math.floor(Math.random() * 20) + 10;
    if (r < 0.15) base.diamanti = Math.floor(Math.random() * 2) + 1;
    else if (r < 0.45) base.oro = Math.floor(Math.random() * 4) + 2;
    else if (r < 0.80) base.item_id = loot_id;
  } else {
    base.argento = Math.floor(Math.random() * 30) + 5;
    if (r < 0.05) base.diamanti = 1;
    else if (r < 0.25) base.oro = Math.floor(Math.random() * 2) + 1;
    else if (r < 0.65) base.item_id = loot_id;
  }
  return base;
}

function delay(ms: number): Promise<void> {
  return new Promise(res => setTimeout(res, ms));
}

export default function Battaglia() {
  const insets = useSafeAreaInsets();
  const { personaggio, aggiornaStat } = useAuth();
  const { nome } = useLocalSearchParams<{ nome: string }>();

  const creatura = getCreaturaByNome(nome ?? "");

  const [nemicoHp,    setNemicoHp]    = useState(creatura.hp_max);
  const [nemicoVigore, setNemicoVigore] = useState(creatura.vigore_max);
  const [fase,        setFase]        = useState<Fase>("attacco");
  const [log,         setLog]         = useState<string[]>(["Lo scontro ha inizio!"]);
  const [esito,       setEsito]       = useState<Esito>(null);
  const [loot,        setLoot]        = useState<LootVittoria | null>(null);

  const [playerDice, setPlayerDice] = useState([0, 0, 0]);
  const [enemyDice,  setEnemyDice]  = useState([0, 0, 0]);
  const [revealed,   setRevealed]   = useState(0);
  const [animating,  setAnimating]  = useState(false);

  const dannoTot   = useRef(0);
  const nemicoHpRef = useRef(creatura.hp_max);

  const p = personaggio;

  useEffect(() => {
    if (!p) return;
    if (creatura.velocita > p.vel) {
      setFase("difesa");
      addLog(`Il nemico è più veloce (VEL ${creatura.velocita} vs ${p.vel}). Inizia la difesa!`);
    } else {
      addLog(`Inizi tu (VEL ${p.vel} vs ${creatura.velocita}). Attacca!`);
    }
  }, []);

  function addLog(msg: string) {
    setLog(prev => [msg, ...prev].slice(0, 4));
  }

  if (!p) return <View style={s.container} />;

  function addItem(itemId: string) {
    const inv = [...p!.inventario];
    const idx = inv.findIndex(x => x.id_item === itemId);
    if (idx >= 0) inv[idx] = { ...inv[idx], quantita: inv[idx].quantita + 1 };
    else inv.push({ id_item: itemId, quantita: 1, assicurato: false });
    return inv;
  }

  async function animaDadi(pl: number[], en: number[]): Promise<void> {
    setPlayerDice(pl);
    setEnemyDice(en);
    setRevealed(0);
    setAnimating(true);
    await delay(400);
    setRevealed(1);
    await delay(2000);
    setRevealed(2);
    await delay(2000);
    setRevealed(3);
    await delay(700);
    setAnimating(false);
  }

  async function attacca(tipo: "fisico" | 0 | 1 | 2) {
    if (animating || !p) return;
    const isMagia = tipo !== "fisico";
    if (isMagia && p.mana < COSTO_MANA) { addLog("Mana insufficiente!"); return; }

    const pl = rollDice();
    const en = rollDice();
    await animaDadi(pl, en);

    const { winsAtk, winsDef } = compareDice(pl, en);
    const forzaBase = isMagia ? p.int : p.for;
    const dannoBase = Math.max(0, (forzaBase * winsAtk) - (creatura.costituzione * winsDef));

    let dannoFinale = dannoBase;
    let vigoreLoss  = 0;

    if (winsAtk === 3) {
      dannoFinale = Math.floor(dannoBase * 1.25);
      addLog(`⚡ CRITICO! Vinti 3/3. Danni: ${dannoFinale}!`);
    } else {
      vigoreLoss = dannoFinale * (3 - winsAtk);
      addLog(`Vinti ${winsAtk}/3 dadi. Danni: ${dannoFinale}. Vigore -${vigoreLoss}.`);
    }

    const nuovoVigore = Math.max(0, p.vigore - vigoreLoss);
    const nuovoMana   = isMagia ? Math.max(0, p.mana - COSTO_MANA) : p.mana;

    const nuovoHpNem = Math.max(0, nemicoHpRef.current - dannoFinale);
    nemicoHpRef.current = nuovoHpNem;
    setNemicoHp(nuovoHpNem);
    setNemicoVigore(prev => Math.max(0, prev - Math.floor(vigoreLoss * 0.4)));
    dannoTot.current += dannoFinale;

    if (nuovoHpNem <= 0) {
      const lootGen = generaLoot(creatura.luk, p.luk, creatura.loot_id, creatura.exp);
      const stato = checkLevelUp({ ...p, exp: p.exp + lootGen.exp });
      const invFin = lootGen.item_id ? addItem(lootGen.item_id) : p.inventario;
      await aggiornaStat({
        ...stato,
        inventario: invFin,
        argento:  p.argento  + lootGen.argento,
        oro:      p.oro      + lootGen.oro,
        diamanti: p.diamanti + lootGen.diamanti,
        vigore:   nuovoVigore,
        mana:     nuovoMana,
      });
      setLoot(lootGen);
      setEsito("vinto");
    } else {
      await aggiornaStat({ vigore: nuovoVigore, mana: nuovoMana });
      setFase("difesa");
    }
  }

  async function difendi(tipo: "schivare" | "parare") {
    if (animating || !p) return;

    const en = rollDice();
    const pl = rollDice();
    await animaDadi(pl, en);

    const { winsAtk: winsEn, winsDef: winsPl } = compareDice(en, pl);
    let dannoSubito: number;
    if (tipo === "schivare") {
      dannoSubito = Math.max(0, (creatura.velocita * winsEn) - (p.vel * winsPl));
    } else {
      dannoSubito = Math.max(0, (creatura.forza * winsEn) - (p.res * winsPl));
    }
    const persi      = 3 - winsPl;
    const vigoreLoss = dannoSubito * persi;
    addLog(`${tipo === "schivare" ? "Schivata" : "Parata"}: vinti ${winsPl}/3. HP -${dannoSubito}. Vigore -${vigoreLoss}.`);

    const nuovoHp     = Math.max(0, p.hp - dannoSubito);
    const nuovoVigore = Math.max(0, p.vigore - vigoreLoss);

    if (nuovoHp <= 0) {
      const expParziale = Math.floor((dannoTot.current / creatura.hp_max) * creatura.exp * 0.3);
      const stato = checkLevelUp({ ...p, exp: p.exp + expParziale });
      await aggiornaStat({ ...stato, hp: 0, vigore: nuovoVigore });
      setLoot({ exp: expParziale, argento: 0, oro: 0, diamanti: 0, item_id: null });
      setEsito("perso");
    } else {
      await aggiornaStat({ hp: nuovoHp, vigore: nuovoVigore });
      setFase("attacco");
    }
  }

  async function fuggi() {
    if (animating || !p) return;
    if (p.luk >= creatura.luk) {
      addLog("Sei riuscito a fuggire!");
      setTimeout(() => router.replace("/menu-principale/Home"), 1200);
    } else {
      const danno = 5;
      const nuovoHp = Math.max(0, p.hp - danno);
      await aggiornaStat({ hp: nuovoHp });
      addLog(`Fuga fallita! -${danno} HP.`);
      if (nuovoHp <= 0) {
        const stato = checkLevelUp({ ...p, exp: p.exp });
        await aggiornaStat({ ...stato, hp: 0 });
        setLoot({ exp: 0, argento: 0, oro: 0, diamanti: 0, item_id: null });
        setEsito("perso");
      }
    }
  }

  const top = Platform.OS === "web" ? 67 : insets.top;
  const bot = Platform.OS === "web" ? 34 : insets.bottom;

  const diceColor = (i: number, isPlayer: boolean): string => {
    if (i >= revealed) return DIM;
    const playerWins = playerDice[i] > enemyDice[i];
    if (isPlayer) return playerWins ? GREEN : RED;
    return playerWins ? RED : GREEN;
  };

  return (
    <View style={[s.container, { paddingTop: top }]}>

      {/* ══ BARRE STATS ══ */}
      <View style={s.statsHeader}>
        {/* Giocatore */}
        <View style={s.statBlock}>
          <Text style={s.charName} numberOfLines={1}>{p.nome.toUpperCase()}</Text>
          <StatBar label="HP"  val={p.hp}     max={p.hp_max}     color={RED}    />
          <StatBar label="VIG" val={p.vigore}  max={p.vigore_max} color={ORANGE} />
          <StatBar label="MP"  val={p.mana}   max={Math.max(1, p.mana_max)}   color={BLUE}   />
        </View>

        {/* Separatore */}
        <View style={s.statSep}><Text style={s.statSepTxt}>VS</Text></View>

        {/* Nemico */}
        <View style={[s.statBlock, s.statBlockRight]}>
          <Text style={[s.charName, { textAlign: "right" }]} numberOfLines={1}>{creatura.nome.toUpperCase()}</Text>
          <StatBar label="HP"  val={nemicoHp}     max={creatura.hp_max}     color={RED}    right />
          <StatBar label="VIG" val={nemicoVigore} max={creatura.vigore_max} color={ORANGE} right />
          <StatBar label="MP"  val={creatura.mana_max} max={Math.max(1, creatura.mana_max)} color={BLUE} right />
        </View>
      </View>

      {/* ══ ARENA ══ */}
      <View style={s.arena}>
        <View style={s.charBox}>
          <Text style={s.avatar}>🛡️</Text>
          <View style={s.platform} />
        </View>
        <View style={s.arenaCenter}>
          <View style={[s.faseBadge, fase === "difesa" && s.faseDifesa]}>
            <Text style={s.faseTxt}>{fase === "attacco" ? "⚔ ATTACCO" : "🛡 DIFESA"}</Text>
          </View>
        </View>
        <View style={s.charBox}>
          <Text style={s.avatar}>{creatura.emoji}</Text>
          <View style={s.platform} />
        </View>
      </View>

      {/* ══ DADI ══ */}
      <View style={s.diceArea}>
        <View style={s.diceRow}>
          <Text style={s.diceLabel}>TU   </Text>
          {[0, 1, 2].map(i => (
            <View key={i} style={[s.die, { borderColor: diceColor(i, true) }]}>
              <Text style={[s.dieNum, { color: i < revealed ? diceColor(i, true) : "#333" }]}>
                {i < revealed ? String(playerDice[i]) : "?"}
              </Text>
            </View>
          ))}
        </View>
        <View style={s.diceRow}>
          <Text style={s.diceLabel}>NEM  </Text>
          {[0, 1, 2].map(i => (
            <View key={i} style={[s.die, { borderColor: diceColor(i, false) }]}>
              <Text style={[s.dieNum, { color: i < revealed ? diceColor(i, false) : "#333" }]}>
                {i < revealed ? String(enemyDice[i]) : "?"}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* ══ LOG ══ */}
      <View style={s.logBox}>
        {log.slice(0, 2).map((l, i) => (
          <Text key={i} style={[s.logTxt, i > 0 && s.logOld]}>{l}</Text>
        ))}
      </View>

      {/* ══ COMANDI ══ */}
      <View style={[s.controls, { paddingBottom: bot + norm(8) }]}>
        {fase === "attacco" ? (
          <>
            <View style={s.magieRow}>
              {(p.abilita ?? ["Magia I", "Magia II", "Magia III"]).map((nomeAb, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[s.btn, s.btnMagia, (animating || p.mana < COSTO_MANA) && s.btnDis]}
                  onPress={() => attacca(idx as 0 | 1 | 2)}
                  disabled={animating || p.mana < COSTO_MANA}
                >
                  <Text style={s.btnTxt} numberOfLines={1}>{nomeAb || `Magia ${idx + 1}`}</Text>
                  <Text style={s.btnSub}>-{COSTO_MANA} MP</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[s.btn, s.btnAtk, animating && s.btnDis]}
              onPress={() => attacca("fisico")}
              disabled={animating}
            >
              <Text style={s.btnTxt}>⚔  ATTACCA</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={s.defRow}>
            <TouchableOpacity
              style={[s.btn, s.btnSch, animating && s.btnDis]}
              onPress={() => difendi("schivare")}
              disabled={animating}
            >
              <Text style={s.btnTxt}>💨 SCHIVARE</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.btn, s.btnPar, animating && s.btnDis]}
              onPress={() => difendi("parare")}
              disabled={animating}
            >
              <Text style={s.btnTxt}>🛡 PARARE</Text>
            </TouchableOpacity>
          </View>
        )}
        <TouchableOpacity
          style={[s.btnFuga, animating && { opacity: 0.25 }]}
          onPress={fuggi}
          disabled={animating}
        >
          <Text style={s.btnFugaTxt}>🏃 TENTA LA FUGA</Text>
        </TouchableOpacity>
      </View>

      {/* ══ MODAL FINE PARTITA ══ */}
      <Modal visible={esito !== null} transparent animationType="fade">
        <View style={s.overlay}>
          <View style={s.modalBox}>
            <Text style={[s.modalTitle, { color: esito === "vinto" ? GOLD : RED }]}>
              {esito === "vinto" ? "🏆  VITTORIA!" : "💀  SCONFITTA"}
            </Text>
            <View style={s.modalDivider} />

            {loot && (
              <View style={s.lootTable}>
                <LootRow emoji="⭐" label="EXP guadagnata" value={`+${loot.exp}`} color={GOLD} />
                {loot.argento  > 0 && <LootRow emoji="🪙" label="Argento"   value={`+${loot.argento}`}  color="#C0C0C0" />}
                {loot.oro      > 0 && <LootRow emoji="💰" label="Oro"       value={`+${loot.oro}`}      color={GOLD}    />}
                {loot.diamanti > 0 && <LootRow emoji="💎" label="Diamanti"  value={`+${loot.diamanti}`} color="#74C0FC" />}
                {loot.item_id && (() => {
                  const item = ITEMS.find(x => x.id === loot.item_id);
                  return item
                    ? <LootRow emoji={item.emoji} label={item.nome} value="Trovato!" color={GREEN} />
                    : null;
                })()}
                {esito === "perso" && (
                  <LootRow
                    emoji="⚔"
                    label="Danni inflitti"
                    value={`${dannoTot.current}/${creatura.hp_max} HP`}
                    color="#777"
                  />
                )}
              </View>
            )}

            <TouchableOpacity
              style={s.btnTorna}
              onPress={() => router.replace("/menu-principale/Home")}
            >
              <Text style={s.btnTornaTxt}>TORNA ALLA MAPPA</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function StatBar({
  label, val, max, color, right,
}: { label: string; val: number; max: number; color: string; right?: boolean }) {
  const pct: DimensionValue = `${Math.min(100, Math.max(0, (val / max) * 100))}%`;
  return (
    <View style={[sb.row, right && sb.rowRight]}>
      {right && <Text style={[sb.num, { color }]}>{val}</Text>}
      <View style={sb.track}>
        <View
          style={[
            sb.fill,
            { width: pct, backgroundColor: color },
            right && { alignSelf: "flex-end" },
          ]}
        />
      </View>
      {!right && <Text style={[sb.num, { color }]}>{val}</Text>}
      <Text style={sb.lbl}>{label}</Text>
    </View>
  );
}

function LootRow({ emoji, label, value, color }: { emoji: string; label: string; value: string; color: string }) {
  return (
    <View style={lr.row}>
      <Text style={lr.emoji}>{emoji}</Text>
      <Text style={lr.label}>{label}</Text>
      <Text style={[lr.value, { color }]}>{value}</Text>
    </View>
  );
}

/* ─── StatBar styles ─────────────────────────────── */
const sb = StyleSheet.create({
  row:      { flexDirection: "row", alignItems: "center", gap: norm(4), marginBottom: norm(3) },
  rowRight: { flexDirection: "row-reverse" },
  track:    { flex: 1, height: norm(5), backgroundColor: "#1E1E1E", borderRadius: norm(3), overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: "#333" },
  fill:     { height: "100%", borderRadius: norm(3) },
  num:      { fontSize: norm(8), fontWeight: "800", width: norm(22), textAlign: "right" },
  lbl:      { fontSize: norm(7), color: DIM, fontWeight: "700", width: norm(20), letterSpacing: 0.5 },
});

/* ─── LootRow styles ─────────────────────────────── */
const lr = StyleSheet.create({
  row:   { flexDirection: "row", alignItems: "center", gap: norm(8) },
  emoji: { fontSize: norm(18), width: norm(26) },
  label: { flex: 1, color: "#AAA", fontSize: norm(12), fontWeight: "600" },
  value: { fontSize: norm(13), fontWeight: "900" },
});

/* ─── Main styles ─────────────────────────────────── */
const s = StyleSheet.create({
  container:      { flex: 1, backgroundColor: BG },

  statsHeader:    {
    flexDirection: "row", alignItems: "flex-start",
    backgroundColor: PANEL,
    borderBottomWidth: 1, borderBottomColor: BORDER,
    paddingHorizontal: norm(12), paddingVertical: norm(10),
    gap: norm(6),
  },
  statBlock:      { flex: 1, gap: norm(1) },
  statBlockRight: {},
  statSep:        { alignItems: "center", justifyContent: "center", paddingTop: norm(8) },
  statSepTxt:     { color: BORDER, fontSize: norm(10), fontWeight: "900", letterSpacing: 1 },
  charName:       { color: GOLD, fontSize: norm(8), fontWeight: "900", letterSpacing: 1, marginBottom: norm(3) },

  arena:          {
    flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around",
    paddingVertical: norm(10), paddingHorizontal: norm(24),
  },
  charBox:        { alignItems: "center" },
  avatar:         { fontSize: norm(54) },
  platform:       {
    width: norm(56), height: norm(8),
    backgroundColor: "rgba(255,255,255,0.05)", borderRadius: norm(28),
    marginTop: -norm(2), transform: [{ scaleX: 2.2 }],
  },
  arenaCenter:    { alignItems: "center", justifyContent: "center" },
  faseBadge:      {
    paddingHorizontal: norm(10), paddingVertical: norm(5),
    borderRadius: norm(20), borderWidth: 1,
    borderColor: RED, backgroundColor: RED + "1A",
  },
  faseDifesa:     { borderColor: GREEN, backgroundColor: GREEN + "1A" },
  faseTxt:        { color: "#FFF", fontSize: norm(9), fontWeight: "900", letterSpacing: 2 },

  diceArea:       { paddingHorizontal: norm(14), gap: norm(5) },
  diceRow:        { flexDirection: "row", alignItems: "center", gap: norm(7) },
  diceLabel:      { color: DIM, fontSize: norm(7), fontWeight: "800", width: norm(28), letterSpacing: 1 },
  die:            {
    width: norm(34), height: norm(34),
    borderWidth: 2, borderRadius: norm(7),
    alignItems: "center", justifyContent: "center",
    backgroundColor: "#111",
  },
  dieNum:         { fontSize: norm(14), fontWeight: "900" },

  logBox:         {
    marginHorizontal: norm(14), marginVertical: norm(7),
    backgroundColor: PANEL2, borderRadius: norm(8),
    borderWidth: 1, borderColor: BORDER,
    padding: norm(9), gap: norm(3), minHeight: norm(40),
  },
  logTxt:         { color: GOLD, fontSize: norm(11), fontWeight: "700", textAlign: "center" },
  logOld:         { opacity: 0.38, fontSize: norm(9) },

  controls:       {
    backgroundColor: PANEL,
    borderTopWidth: 1, borderTopColor: BORDER,
    paddingTop: norm(10), paddingHorizontal: norm(14),
    gap: norm(7),
  },
  magieRow:       { flexDirection: "row", gap: norm(5) },
  defRow:         { flexDirection: "row", gap: norm(7) },
  btn:            {
    flex: 1, paddingVertical: norm(12), borderRadius: norm(7),
    alignItems: "center", justifyContent: "center", borderWidth: 1,
  },
  btnDis:         { opacity: 0.28 },
  btnMagia:       { backgroundColor: BLUE  + "18", borderColor: BLUE },
  btnAtk:         { backgroundColor: RED   + "18", borderColor: RED },
  btnSch:         { backgroundColor: GREEN + "18", borderColor: GREEN },
  btnPar:         { backgroundColor: ORANGE + "18", borderColor: ORANGE },
  btnTxt:         { color: "#FFF", fontWeight: "900", fontSize: norm(10), letterSpacing: 1 },
  btnSub:         { color: "#888", fontSize: norm(8), marginTop: norm(1) },
  btnFuga:        { alignItems: "center", paddingVertical: norm(5) },
  btnFugaTxt:     { color: "#3A3A3A", fontWeight: "700", fontSize: norm(9) },

  overlay:        {
    flex: 1, backgroundColor: "rgba(0,0,0,0.90)",
    justifyContent: "center", alignItems: "center", padding: norm(20),
  },
  modalBox:       {
    backgroundColor: "#111", borderRadius: norm(14),
    borderWidth: 1, borderColor: BORDER,
    padding: norm(24), width: "100%", maxWidth: 360, gap: norm(14),
  },
  modalTitle:     {
    fontSize: norm(24), fontWeight: "900",
    textAlign: "center", letterSpacing: 3,
  },
  modalDivider:   { height: 1, backgroundColor: BORDER },
  lootTable:      { gap: norm(10) },
  btnTorna:       {
    backgroundColor: GOLD + "20", borderRadius: norm(8),
    borderWidth: 1, borderColor: GOLD,
    paddingVertical: norm(14), alignItems: "center", marginTop: norm(4),
  },
  btnTornaTxt:    { color: GOLD, fontWeight: "900", fontSize: norm(13), letterSpacing: 2 },
});
