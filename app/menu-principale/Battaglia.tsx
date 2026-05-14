import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Modal,
  Dimensions, PixelRatio, Platform, Animated, Vibration,
  type DimensionValue,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { checkLevelUp, type Personaggio } from "@/lib/firestore";
import { getCreaturaByNome } from "@/lib/data/creature";
import { ITEMS } from "@/lib/data/items";

const { width: W, height: H } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

// Colori principali della schermata battaglia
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

// Costo in mana per usare un'abilità magica
const COSTO_MANA = 20;

// ── Genera 3 dadi casuali ordinati dal più alto al più basso ──
function rollDice(): number[] {
  return Array.from({ length: 3 }, () => Math.floor(Math.random() * 6) + 1).sort((a, b) => b - a);
}

// ── Confronta i dadi attaccante vs difensore e conta le vittorie ──
function compareDice(atk: number[], def: number[]): { winsAtk: number; winsDef: number } {
  let winsAtk = 0, winsDef = 0;
  for (let i = 0; i < 3; i++) {
    if (atk[i] > def[i]) winsAtk++;
    else winsDef++;
  }
  return { winsAtk, winsDef };
}

// Tipo che indica la fase corrente della battaglia
type Fase   = "attacco" | "difesa";
// Tipo che indica l'esito finale dello scontro
type Esito  = "vinto"   | "perso"  | null;

// Struttura del bottino ottenuto alla fine della battaglia
type LootVittoria = {
  exp: number;
  argento: number;
  oro: number;
  diamanti: number;
  item_id: string | null;
};

// ── Genera il loot in base alla fortuna del nemico vs giocatore ──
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

// ── Pausa asincrona in millisecondi ──
function delay(ms: number): Promise<void> {
  return new Promise(res => setTimeout(res, ms));
}

export default function Battaglia() {
  const insets = useSafeAreaInsets();
  const { personaggio, aggiornaStat } = useAuth();
  const { nome } = useLocalSearchParams<{ nome: string }>();

  // Recupera i dati della creatura dal nome passato come parametro
  const creatura = getCreaturaByNome(nome ?? "");

  // ── Stato HP e vigore del nemico ──
  const [nemicoHp,      setNemicoHp]      = useState(creatura.hp_max);
  const [nemicoVigore,  setNemicoVigore]  = useState(creatura.vigore_max);

  // ── Stato della battaglia ──
  const [fase,          setFase]          = useState<Fase>("attacco");
  const [log,           setLog]           = useState<string[]>(["Lo scontro ha inizio!"]);
  const [esito,         setEsito]         = useState<Esito>(null);
  const [loot,          setLoot]          = useState<LootVittoria | null>(null);

  // ── Stato dei dadi lanciati ──
  const [playerDice,    setPlayerDice]    = useState([0, 0, 0]);
  const [enemyDice,     setEnemyDice]     = useState([0, 0, 0]);
  // Quanti dadi sono stati rivelati finora (animazione progressiva)
  const [revealed,      setRevealed]      = useState(0);
  // Numero ciclato casuale mentre i dadi "girano"
  const [spinDice,      setSpinDice]      = useState([0, 0, 0]);
  const [animating,     setAnimating]     = useState(false);

  // ── Abilità: usabile una sola volta per scontro ──
  const [abilitaUsata,  setAbilitaUsata]  = useState(false);

  // ── Pop-up informativo sulle abilità (hold) ──
  const [infoVisible,   setInfoVisible]   = useState(false);
  const [infoData,      setInfoData]      = useState({ titolo: "", descrizione: "" });

  // ── Animazione shake del nemico quando subisce danno ──
  const shakeNemico  = useRef(new Animated.Value(0)).current;
  // ── Animazione shake del giocatore quando subisce danno ──
  const shakePlayer  = useRef(new Animated.Value(0)).current;
  // ── Testo danno flottante sopra il nemico ──
  const [floatDanno,  setFloatDanno]  = useState<string | null>(null);
  const floatOpacity  = useRef(new Animated.Value(0)).current;
  const floatTranslateY = useRef(new Animated.Value(0)).current;
  // ── Testo danno flottante sopra il giocatore ──
  const [floatDannoP, setFloatDannoP] = useState<string | null>(null);
  const floatOpacityP = useRef(new Animated.Value(0)).current;
  const floatTranslateYP = useRef(new Animated.Value(0)).current;

  // Contatore totale danni inflitti (usato per exp parziale in caso di sconfitta)
  const dannoTot    = useRef(0);
  // Ref dell'HP nemico (per evitare stale closures nelle funzioni async)
  const nemicoHpRef = useRef(creatura.hp_max);

  const p = personaggio;

  // ── Al mount: determina chi attacca per primo in base alla velocità ──
  useEffect(() => {
    if (!p) return;
    if (creatura.velocita > p.vel) {
      setFase("difesa");
      addLog(`⚡ Il nemico attacca per primo (VEL ${creatura.velocita} vs ${p.vel})!`);
    } else {
      addLog(`⚔️ Inizi tu (VEL ${p.vel} vs ${creatura.velocita}). Attacca!`);
    }
  }, []);

  // ── Aggiunge un messaggio al log (massimo 4 righe) ──
  function addLog(msg: string) {
    setLog(prev => [msg, ...prev].slice(0, 4));
  }

  if (!p) return <View style={s.container} />;

  // ── Aggiunge un item all'inventario del giocatore ──
  function addItem(itemId: string) {
    const inv = [...p!.inventario];
    const idx = inv.findIndex(x => x.id_item === itemId);
    if (idx >= 0) inv[idx] = { ...inv[idx], quantita: inv[idx].quantita + 1 };
    else inv.push({ id_item: itemId, quantita: 1, assicurato: false });
    return inv;
  }

  // ── Conta le pozioni di un tipo nell'inventario ──
  function contaPozioni(tipo: "hp" | "vig" | "mana"): number {
    if (!p) return 0;
    const idMap: Record<"hp" | "vig" | "mana", string> = {
      hp:   "itm_02",
      vig:  "itm_14",
      mana: "itm_03",
    };
    const slot = p.inventario.find(s => s.id_item === idMap[tipo]);
    return slot?.quantita ?? 0;
  }

  // ── Riproduce animazione shake su un avatar ──
  function triggerShake(anim: Animated.Value) {
    Animated.sequence([
      Animated.timing(anim, { toValue: 8, duration: 40, useNativeDriver: false }),
      Animated.timing(anim, { toValue: -8, duration: 40, useNativeDriver: false }),
      Animated.timing(anim, { toValue: 6, duration: 40, useNativeDriver: false }),
      Animated.timing(anim, { toValue: -6, duration: 40, useNativeDriver: false }),
      Animated.timing(anim, { toValue: 0, duration: 40, useNativeDriver: false }),
    ]).start();
  }

  // ── Mostra il numero di danno flottante sopra il nemico ──
  function triggerFloatDanno(danno: number, isCritico: boolean) {
    const testo = isCritico ? `💥 -${danno}!` : `-${danno}`;
    setFloatDanno(testo);
    floatOpacity.setValue(1);
    floatTranslateY.setValue(0);
    Animated.parallel([
      Animated.timing(floatOpacity, { toValue: 0, duration: 900, useNativeDriver: false }),
      Animated.timing(floatTranslateY, { toValue: -norm(40), duration: 900, useNativeDriver: false }),
    ]).start(() => setFloatDanno(null));
  }

  // ── Mostra il numero di danno flottante sopra il giocatore ──
  function triggerFloatDannoPlayer(danno: number, isCritico: boolean) {
    const testo = isCritico ? `💥 -${danno}!` : `-${danno}`;
    setFloatDannoP(testo);
    floatOpacityP.setValue(1);
    floatTranslateYP.setValue(0);
    Animated.parallel([
      Animated.timing(floatOpacityP, { toValue: 0, duration: 900, useNativeDriver: false }),
      Animated.timing(floatTranslateYP, { toValue: -norm(40), duration: 900, useNativeDriver: false }),
    ]).start(() => setFloatDannoP(null));
  }

  // ── Animazione dei dadi: effetto "spin" rapido prima della rivelazione ──
  async function animaDadi(pl: number[], en: number[]): Promise<void> {
    setPlayerDice(pl);
    setEnemyDice(en);
    setRevealed(0);
    setAnimating(true);

    // Cicla numeri casuali per dare effetto di lancio
    const spinInterval = setInterval(() => {
      setSpinDice([
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ]);
    }, 60);

    await delay(400);
    clearInterval(spinInterval);

    // Rivela i dadi uno alla volta con delay ridotto
    setRevealed(1);
    await delay(170);
    setRevealed(2);
    await delay(170);
    setRevealed(3);
    await delay(400);
    setAnimating(false);
  }

  // ── Apre il pop-up informativo per un'abilità (onLongPress) ──
  function mostraInfo(titolo: string, descrizione: string) {
    setInfoData({ titolo, descrizione });
    setInfoVisible(true);
  }

  // ── Usa una pozione dall'inventario durante la battaglia ──
  // Usare una pozione consuma il turno di attacco (passa a difesa)
  async function usaPozione(tipo: "hp" | "vig" | "mana") {
    if (animating || !p) return;
    const idMap: Record<"hp" | "vig" | "mana", string> = {
      hp:   "itm_02",
      vig:  "itm_14",
      mana: "itm_03",
    };
    const itemId = idMap[tipo];
    const slotIdx = p.inventario.findIndex(s => s.id_item === itemId);
    if (slotIdx < 0 || p.inventario[slotIdx].quantita <= 0) {
      addLog(`⚠️ Nessuna pozione ${tipo === "hp" ? "HP" : tipo === "vig" ? "Vigore" : "Mana"} disponibile!`);
      return;
    }
    const item = ITEMS.find(i => i.id === itemId);
    if (!item) return;

    // Rimuove una unità dall'inventario
    const newInv = [...p.inventario];
    const slot = newInv[slotIdx];
    if (slot.quantita <= 1) newInv.splice(slotIdx, 1);
    else newInv[slotIdx] = { ...slot, quantita: slot.quantita - 1 };

    // Calcola i nuovi valori in base al tipo di pozione
    const updates: Partial<Personaggio> = { inventario: newInv };
    if (tipo === "hp"   && item.cura_hp)         updates.hp     = Math.min(p.hp + item.cura_hp, p.hp_max);
    if (tipo === "vig"  && item.recupero_vigore)  updates.vigore = Math.min(p.vigore + item.recupero_vigore, p.vigore_max);
    if (tipo === "mana" && item.recupero_mana)    updates.mana   = Math.min(p.mana + item.recupero_mana, p.mana_max);

    await aggiornaStat(updates);

    const labelMap = { hp: `🧪 HP +${item.cura_hp}`, vig: `⚡ Vigore +${item.recupero_vigore}`, mana: `🔮 Mana +${item.recupero_mana}` };
    addLog(`${labelMap[tipo]} — Turno perso!`);

    // Usare la pozione fa perdere il turno: passa alla difesa
    setFase("difesa");
  }

  // ── Gestisce l'attacco fisico o l'uso di un'abilità ──
  async function attacca(tipo: "fisico" | 0 | 1 | 2) {
    if (animating || !p) return;
    const isAbilita = tipo !== "fisico";

    // Blocca le magie se il mana è esaurito
    if (isAbilita && p.mana < COSTO_MANA) {
      addLog("💧 Mana insufficiente!");
      return;
    }

    const pl = rollDice();
    const en = rollDice();
    await animaDadi(pl, en);

    const { winsAtk, winsDef } = compareDice(pl, en);
    const forzaBase = isAbilita ? p.int : p.for;
    const dannoBase = Math.max(0, (forzaBase * winsAtk) - (creatura.costituzione * winsDef));

    let dannoFinale = dannoBase;
    let vigoreLoss  = 0;
    let isCritico   = false;

    // Colpo critico: solo se vigore > 0 e si vincono tutti e 3 i dadi
    if (winsAtk === 3 && p.vigore > 0) {
      isCritico   = true;
      dannoFinale = Math.floor(dannoBase * 1.25);
      addLog(`⚡ CRITICO! 3/3 dadi. Danni: ${dannoFinale}!`);
    } else if (winsAtk === 3 && p.vigore <= 0) {
      // Niente critico senza vigore
      addLog(`⚔️ 3/3 dadi ma vigore 0 — niente critico! Danni: ${dannoFinale}.`);
    } else {
      vigoreLoss = dannoFinale * (3 - winsAtk);
      addLog(`⚔️ ${winsAtk}/3 dadi. Danni: ${dannoFinale}. Vigore -${vigoreLoss}.`);
    }

    // Shake del nemico e danno flottante
    triggerShake(shakeNemico);
    triggerFloatDanno(dannoFinale, isCritico);

    const nuovoVigore = Math.max(0, p.vigore - vigoreLoss);
    const nuovoMana   = isAbilita ? Math.max(0, p.mana - COSTO_MANA) : p.mana;

    const nuovoHpNem = Math.max(0, nemicoHpRef.current - dannoFinale);
    nemicoHpRef.current = nuovoHpNem;
    setNemicoHp(nuovoHpNem);
    setNemicoVigore(prev => Math.max(0, prev - Math.floor(vigoreLoss * 0.4)));
    dannoTot.current += dannoFinale;

    // ── Vittoria: nemico a 0 HP ──
    if (nuovoHpNem <= 0) {
      const lootGen = generaLoot(creatura.luk, p.luk, creatura.loot_id, creatura.exp);
      const stato   = checkLevelUp({ ...p, exp: p.exp + lootGen.exp });
      const invFin  = lootGen.item_id ? addItem(lootGen.item_id) : p.inventario;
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

  // ── Gestisce la fase di difesa (schivare o parare) ──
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
    const isCriticoNemico = winsEn === 3 && nemicoVigore > 0;

    // Se il nemico fa critico, vibra il telefono
    if (isCriticoNemico) {
      Vibration.vibrate(200);
    }

    // Shake del giocatore e danno flottante sul giocatore
    triggerShake(shakePlayer);
    triggerFloatDannoPlayer(dannoSubito, isCriticoNemico);

    addLog(`🛡️ ${tipo === "schivare" ? "Schivata" : "Parata"}: ${winsPl}/3 vinti. HP -${dannoSubito}. VIG -${vigoreLoss}.`);

    const nuovoHp     = Math.max(0, p.hp - dannoSubito);
    const nuovoVigore = Math.max(0, p.vigore - vigoreLoss);

    // ── Sconfitta: giocatore a 0 HP ──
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

  // ── Tenta la fuga: ha successo se fortuna >= fortuna creatura ──
  async function fuggi() {
    if (animating || !p) return;
    if (p.luk >= creatura.luk) {
      addLog("🏃 Sei riuscito a fuggire!");
      setTimeout(() => router.replace("/menu-principale/Home"), 1200);
    } else {
      const danno    = 5;
      const nuovoHp  = Math.max(0, p.hp - danno);
      await aggiornaStat({ hp: nuovoHp });
      addLog(`🏃 Fuga fallita! -${danno} HP.`);
      if (nuovoHp <= 0) {
        const stato = checkLevelUp({ ...p, exp: p.exp });
        await aggiornaStat({ ...stato, hp: 0 });
        setLoot({ exp: 0, argento: 0, oro: 0, diamanti: 0, item_id: null });
        setEsito("perso");
      }
    }
  }

  // Calcola il padding top e bottom in base alla piattaforma
  const top = Platform.OS === "web" ? 67 : insets.top;
  const bot = Platform.OS === "web" ? 34 : insets.bottom;

  // ── Restituisce il colore del dado in base al risultato ──
  const diceColor = (i: number, isPlayer: boolean): string => {
    if (i >= revealed) return DIM;
    const playerWins = playerDice[i] > enemyDice[i];
    if (isPlayer) return playerWins ? GREEN : RED;
    return playerWins ? RED : GREEN;
  };

  // ── Restituisce il numero visualizzato nel dado ──
  const diceVal = (i: number, isPlayer: boolean): string => {
    if (i >= revealed) {
      // Durante lo spin mostra un numero casuale
      if (animating) return String(spinDice[i] ?? "?");
      return "?";
    }
    return isPlayer ? String(playerDice[i]) : String(enemyDice[i]);
  };

  // Descrizioni delle abilità razziali per il pop-up informativo
  const abilitaDescrizioni = [
    "Prima abilità razziale passiva. Attiva un attacco speciale basato sulle statistiche della tua razza.",
    "Seconda abilità razziale. Effetto potenziato rispetto alla prima abilità.",
    "Terza abilità razziale. La più potente, riservata ai momenti decisivi.",
  ];

  return (
    <View style={[s.container, { paddingTop: top }]}>

      {/* ══ BARRE STATS ══ */}
      <View style={s.statsHeader}>

        {/* Blocco stats giocatore (sinistra) */}
        <View style={s.statBlock}>
          <Text style={s.charName} numberOfLines={1}>{p.nome.toUpperCase()}</Text>
          <StatBar label="HP"  val={p.hp}     max={p.hp_max}                    color={RED}    />
          <StatBar label="VIG" val={p.vigore}  max={p.vigore_max}                color={ORANGE} />
          <StatBar label="MP"  val={p.mana}    max={Math.max(1, p.mana_max)}     color={BLUE}   />
        </View>

        {/* Separatore centrale VS */}
        <View style={s.statSep}>
          <Text style={s.statSepTxt}>VS</Text>
        </View>

        {/* Blocco stats nemico (destra) */}
        <View style={[s.statBlock, s.statBlockRight]}>
          <Text style={[s.charName, { textAlign: "right" }]} numberOfLines={1}>{creatura.nome.toUpperCase()}</Text>
          <StatBar label="HP"  val={nemicoHp}      max={creatura.hp_max}                    color={RED}    right />
          <StatBar label="VIG" val={nemicoVigore}   max={creatura.vigore_max}                color={ORANGE} right />
          <StatBar label="MP"  val={creatura.mana_max} max={Math.max(1, creatura.mana_max)} color={BLUE}   right />
        </View>
      </View>

      {/* ══ ARENA CON DADI INTEGRATI ══ */}
      <View style={s.arena}>

        {/* Colonna giocatore: avatar + dadi */}
        <View style={s.charBox}>
          {/* Danno flottante sopra il giocatore */}
          {floatDannoP && (
            <Animated.Text style={[s.floatText, { color: RED, opacity: floatOpacityP, transform: [{ translateY: floatTranslateYP }] }]}>
              {floatDannoP}
            </Animated.Text>
          )}
          {/* Avatar del giocatore con effetto shake */}
          <Animated.Text style={[s.avatar, { transform: [{ translateX: shakePlayer }] }]}>🛡️</Animated.Text>
          <View style={s.platform} />
          {/* Dadi del giocatore sotto l'avatar */}
          <View style={s.diceRow}>
            {[0, 1, 2].map(i => (
              <View key={i} style={[s.die, { borderColor: diceColor(i, true) }]}>
                <Text style={[s.dieNum, { color: i < revealed ? diceColor(i, true) : (animating ? GOLD : "#333") }]}>
                  {diceVal(i, true)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Centro arena: badge fase */}
        <View style={s.arenaCenter}>
          <View style={[s.faseBadge, fase === "difesa" && s.faseDifesa]}>
            <Text style={s.faseTxt}>{fase === "attacco" ? "⚔ ATK" : "🛡 DEF"}</Text>
          </View>
        </View>

        {/* Colonna nemico: avatar + dadi */}
        <View style={s.charBox}>
          {/* Danno flottante sopra il nemico */}
          {floatDanno && (
            <Animated.Text style={[s.floatText, { color: GOLD, opacity: floatOpacity, transform: [{ translateY: floatTranslateY }] }]}>
              {floatDanno}
            </Animated.Text>
          )}
          {/* Avatar del nemico con effetto shake */}
          <Animated.Text style={[s.avatar, { transform: [{ translateX: shakeNemico }] }]}>
            {creatura.emoji}
          </Animated.Text>
          <View style={s.platform} />
          {/* Dadi del nemico sotto l'avatar */}
          <View style={s.diceRow}>
            {[0, 1, 2].map(i => (
              <View key={i} style={[s.die, { borderColor: diceColor(i, false) }]}>
                <Text style={[s.dieNum, { color: i < revealed ? diceColor(i, false) : (animating ? GOLD : "#333") }]}>
                  {diceVal(i, false)}
                </Text>
              </View>
            ))}
          </View>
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
            {/* Riga abilità: un solo uso per scontro, tieni premuto per info */}
            <View style={s.magieRow}>
              {(p.abilita ?? ["Abilità I", "Abilità II", "Abilità III"]).map((nomeAb, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[
                    s.btn, s.btnMagia,
                    // Disabilita se: animating, abilità già usata, o mana 0
                    (animating || abilitaUsata || p.mana < COSTO_MANA) && s.btnDis,
                  ]}
                  onPress={() => {
                    if (!abilitaUsata && !animating && p.mana >= COSTO_MANA) {
                      attacca(idx as 0 | 1 | 2);
                      setAbilitaUsata(true);
                    }
                  }}
                  onLongPress={() => mostraInfo(
                    nomeAb || `Abilità ${idx + 1}`,
                    abilitaDescrizioni[idx] ?? "Abilità speciale della tua razza."
                  )}
                  disabled={animating || abilitaUsata || p.mana < COSTO_MANA}
                >
                  <Text style={s.btnTxt} numberOfLines={1}>{nomeAb || `AB ${idx + 1}`}</Text>
                  <Text style={s.btnSub}>
                    {abilitaUsata ? "USATA" : p.mana < COSTO_MANA ? "NO MP" : `–${COSTO_MANA} MP`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Pulsante attacco fisico */}
            <TouchableOpacity
              style={[s.btn, s.btnAtk, animating && s.btnDis]}
              onPress={() => attacca("fisico")}
              disabled={animating}
            >
              <Text style={s.btnTxt}>⚔  ATTACCA</Text>
            </TouchableOpacity>

            {/* Slot pozioni (HP / Vigore / Mana) — usare consuma il turno */}
            <View style={s.itemsRow}>
              {(["hp", "vig", "mana"] as const).map((tipo) => {
                const emojiMap = { hp: "🧪", vig: "⚡", mana: "🔮" };
                const qty = contaPozioni(tipo);
                return (
                  <TouchableOpacity
                    key={tipo}
                    style={[s.itemBtn, qty === 0 && { opacity: 0.3 }]}
                    onPress={() => usaPozione(tipo)}
                    disabled={animating || qty === 0}
                  >
                    <Text style={{ fontSize: norm(22) }}>{emojiMap[tipo]}</Text>
                    {/* Badge quantità in alto a destra */}
                    <View style={s.itemQty}>
                      <Text style={s.itemQtyTxt}>{qty}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        ) : (
          /* ── Fase difesa: schivare o parare ── */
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

        {/* Pulsante fuga sempre visibile */}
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
                <LootRow emoji="⭐" label="EXP guadagnata"  value={`+${loot.exp}`}       color={GOLD}      />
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
              onPress={() => {
                setEsito(null);
                setLoot(null);
                router.replace("/menu-principale/Home");
              }}
            >
              <Text style={s.btnTornaTxt}>TORNA ALLA MAPPA</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══ MODAL POP-UP INFO ABILITÀ (hold sul pulsante) ══ */}
      <Modal visible={infoVisible} transparent animationType="fade">
        <TouchableOpacity
          style={s.overlayInfo}
          activeOpacity={1}
          onPress={() => setInfoVisible(false)}
        >
          <View style={s.modalBoxInfo}>
            <Text style={s.infoTitle}>{infoData.titolo}</Text>
            <View style={s.modalDivider} />
            <Text style={s.infoDesc}>{infoData.descrizione}</Text>
            <Text style={s.infoChiudi}>Tocca ovunque per chiudere</Text>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// ── Componente barra statistica con valore numerico ──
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

// ── Componente riga del riepilogo bottino ──
function LootRow({ emoji, label, value, color }: { emoji: string; label: string; value: string; color: string }) {
  return (
    <View style={lr.row}>
      <Text style={lr.emoji}>{emoji}</Text>
      <Text style={lr.label}>{label}</Text>
      <Text style={[lr.value, { color }]}>{value}</Text>
    </View>
  );
}

/* ─── Stili barra statistiche ─────────────────────── */
const sb = StyleSheet.create({
  // Riga con barra, numero e label
  row:      { flexDirection: "row", alignItems: "center", gap: norm(4), marginBottom: norm(3) },
  // Versione speculare per il nemico (destra)
  rowRight: { flexDirection: "row-reverse" },
  // Sfondo grigio scuro della barra
  track:    { flex: 1, height: norm(5), backgroundColor: "#1E1E1E", borderRadius: norm(3), overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: "#333" },
  // Riempimento colorato della barra
  fill:     { height: "100%", borderRadius: norm(3) },
  // Numero a destra/sinistra della barra
  num:      { fontSize: norm(8), fontWeight: "800", width: norm(22), textAlign: "right" },
  // Etichetta (HP / VIG / MP)
  lbl:      { fontSize: norm(7), color: DIM, fontWeight: "700", width: norm(20), letterSpacing: 0.5 },
});

/* ─── Stili riga loot ────────────────────────────── */
const lr = StyleSheet.create({
  // Riga singola del bottino
  row:   { flexDirection: "row", alignItems: "center", gap: norm(8) },
  // Emoji dell'oggetto
  emoji: { fontSize: norm(18), width: norm(26) },
  // Nome dell'oggetto/risorsa
  label: { flex: 1, color: "#AAA", fontSize: norm(12), fontWeight: "600" },
  // Valore numerico colorato
  value: { fontSize: norm(13), fontWeight: "900" },
});

/* ─── Stili principali ───────────────────────────── */
const s = StyleSheet.create({
  // Contenitore radice della schermata, occupa tutto lo schermo
  container: {
    flex: 1,
    backgroundColor: BG,
  },

  // Header con le barre HP/VIG/MP di entrambi i combattenti
  statsHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: PANEL,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingHorizontal: norm(15),
    paddingVertical: norm(12),
    gap: norm(8),
  },

  // Colonna stats per un singolo combattente
  statBlock: {
    flex: 1,
    gap: norm(3),
  },

  // Variante destra (nemico) — identica, ma le barre sono speculari
  statBlockRight: {},

  // Separatore "VS" centrale tra le due colonne
  statSep: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: norm(28),
  },

  // Testo "VS"
  statSepTxt: {
    color: BORDER,
    fontSize: norm(18),
    fontWeight: "900",
    letterSpacing: 1,
  },

  // Nome del combattente sopra le barre
  charName: {
    color: GOLD,
    fontSize: norm(13),
    fontWeight: "900",
    letterSpacing: 0.9,
    marginBottom: norm(4),
  },

  // Zona centrale dell'arena con i due avatar e i loro dadi
  arena: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: norm(10),
  },

  // Colonna di un singolo combattente: avatar + piattaforma + dadi
  charBox: {
    alignItems: "center",
    gap: norm(6),
  },

  // Emoji grande del combattente
  avatar: {
    fontSize: norm(52),
  },

  // Ombra ovale sotto l'avatar
  platform: {
    width: norm(25),
    height: norm(4),
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: norm(50),
    marginTop: -norm(4),
    transform: [{ scaleX: 2.2 }],
  },

  // Riga con i 3 dadi sotto l'avatar
  diceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: norm(4),
  },

  // Singolo dado
  die: {
    width: norm(28),
    height: norm(28),
    borderWidth: 2,
    borderRadius: norm(6),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#111",
  },

  // Numero dentro il dado
  dieNum: {
    fontSize: norm(13),
    fontWeight: "900",
  },

  // Centro arena: solo il badge della fase
  arenaCenter: {
    alignSelf: "flex-start",
    alignItems: "center",
    paddingTop: norm(10),
  },

  // Badge "ATTACCO" / "DIFESA"
  faseBadge: {
    paddingHorizontal: norm(8),
    paddingVertical: norm(4),
    borderRadius: norm(20),
    borderWidth: 1,
    borderColor: RED,
    backgroundColor: RED + "1A",
  },

  // Variante verde per la fase difesa
  faseDifesa: {
    borderColor: GREEN,
    backgroundColor: GREEN + "1A",
  },

  // Testo dentro il badge fase
  faseTxt: {
    color: "#FFF",
    fontSize: norm(8),
    fontWeight: "900",
    letterSpacing: 2,
  },

  // Danno flottante che sale sopra l'avatar colpito
  floatText: {
    position: "absolute",
    top: -norm(10),
    fontSize: norm(16),
    fontWeight: "900",
    zIndex: 10,
  },

  // Box messaggi log battaglia
  logBox: {
    marginHorizontal: norm(14),
    marginVertical: norm(6),
    backgroundColor: PANEL2,
    borderRadius: norm(8),
    borderWidth: 1,
    borderColor: BORDER,
    padding: norm(8),
    gap: norm(2),
    minHeight: norm(36),
  },

  // Messaggio di log corrente
  logTxt: {
    color: GOLD,
    fontSize: norm(10),
    fontWeight: "700",
    textAlign: "center",
  },

  // Messaggi di log precedenti (sfumati)
  logOld: {
    opacity: 0.35,
    fontSize: norm(9),
  },

  // Pannello comandi in basso
  controls: {
    backgroundColor: PANEL,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: norm(8),
    paddingHorizontal: norm(14),
    gap: norm(6),
  },

  // Riga abilità magiche (3 pulsanti)
  magieRow: {
    flexDirection: "row",
    gap: norm(5),
  },

  // Riga difesa (schivare / parare)
  defRow: {
    flexDirection: "row",
    gap: norm(7),
  },

  // Stile base dei pulsanti d'azione
  btn: {
    flex: 1,
    paddingVertical: norm(10),
    borderRadius: norm(7),
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },

  // Stato disabilitato dei pulsanti
  btnDis: {
    opacity: 0.28,
  },

  // Variante abilità/magia (blu)
  btnMagia: {
    backgroundColor: BLUE + "18",
    borderColor: BLUE,
  },

  // Variante attacco fisico (rosso)
  btnAtk: {
    backgroundColor: RED + "18",
    borderColor: RED,
  },

  // Variante schivata (verde)
  btnSch: {
    backgroundColor: GREEN + "18",
    borderColor: GREEN,
  },

  // Variante parata (arancione)
  btnPar: {
    backgroundColor: ORANGE + "18",
    borderColor: ORANGE,
  },

  // Testo dentro i pulsanti d'azione
  btnTxt: {
    color: "#FFF",
    fontWeight: "900",
    fontSize: norm(10),
    letterSpacing: 1,
  },

  // Sottotitolo nei pulsanti (costo mana / stato)
  btnSub: {
    color: "#888",
    fontSize: norm(8),
    marginTop: norm(1),
  },

  // Riga degli slot pozioni sotto il pulsante attacco
  itemsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: norm(16),
    paddingTop: norm(6),
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.05)",
  },

  // Singolo slot pozione
  itemBtn: {
    width: norm(46),
    height: norm(46),
    backgroundColor: PANEL2,
    borderRadius: norm(10),
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },

  // Badge con la quantità in alto a destra dello slot
  itemQty: {
    position: "absolute",
    top: -norm(5),
    right: -norm(5),
    backgroundColor: GOLD,
    borderRadius: norm(8),
    paddingHorizontal: norm(4),
    paddingVertical: norm(1),
    minWidth: norm(14),
    alignItems: "center",
  },

  // Numero dentro il badge quantità
  itemQtyTxt: {
    color: "#000",
    fontSize: norm(9),
    fontWeight: "900",
  },

  // Pulsante fuga (discreto, in fondo)
  btnFuga: {
    alignItems: "center",
    paddingVertical: norm(4),
  },

  // Testo pulsante fuga
  btnFugaTxt: {
    color: "#3A3A3A",
    fontWeight: "700",
    fontSize: norm(9),
  },

  // Overlay scuro per i modal
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.90)",
    justifyContent: "center",
    alignItems: "center",
    padding: norm(20),
  },

  // Overlay per il pop-up info abilità (cliccabile per chiudere)
  overlayInfo: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: norm(30),
  },

  // Box modal fine partita
  modalBox: {
    backgroundColor: "#111",
    borderRadius: norm(14),
    borderWidth: 1,
    borderColor: BORDER,
    padding: norm(24),
    width: "100%",
    maxWidth: 360,
    gap: norm(14),
  },

  // Box pop-up info abilità
  modalBoxInfo: {
    backgroundColor: "#1A1A1A",
    padding: norm(20),
    borderRadius: norm(14),
    borderWidth: 1,
    borderColor: GOLD,
    width: "100%",
    alignItems: "center",
    gap: norm(10),
  },

  // Titolo nel pop-up info
  infoTitle: {
    color: GOLD,
    fontSize: norm(16),
    fontWeight: "900",
    letterSpacing: 1,
    textAlign: "center",
  },

  // Descrizione nel pop-up info
  infoDesc: {
    color: "#CCC",
    fontSize: norm(12),
    textAlign: "center",
    lineHeight: norm(18),
  },

  // Hint "tocca per chiudere"
  infoChiudi: {
    color: DIM,
    fontSize: norm(10),
    fontStyle: "italic",
    marginTop: norm(4),
  },

  // Titolo modale vittoria/sconfitta
  modalTitle: {
    fontSize: norm(24),
    fontWeight: "900",
    textAlign: "center",
    letterSpacing: 3,
  },

  // Linea divisoria nel modal
  modalDivider: {
    height: 1,
    backgroundColor: BORDER,
  },

  // Lista degli oggetti/risorse ottenute
  lootTable: {
    gap: norm(10),
  },

  // Pulsante di ritorno alla mappa
  btnTorna: {
    backgroundColor: GOLD + "20",
    borderRadius: norm(8),
    borderWidth: 1,
    borderColor: GOLD,
    paddingVertical: norm(14),
    alignItems: "center",
    marginTop: norm(4),
  },

  // Testo del pulsante di ritorno
  btnTornaTxt: {
    color: GOLD,
    fontWeight: "900",
    fontSize: norm(13),
    letterSpacing: 2,
  },
});