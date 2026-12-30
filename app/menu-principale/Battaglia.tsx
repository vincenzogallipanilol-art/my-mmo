import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Modal,
  Platform, Animated, Vibration,
  type DimensionValue,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import type { Personaggio } from "@/lib/personaggi";
import { getCreaturaByNome, getCreaturaBoss } from "@/lib/data/Creature";
import { getElementoById, getMagiaById } from "@/lib/data/elementi";
import { ITEMS } from "@/lib/data/items";
import { QUESTS } from "@/lib/data/Quest";
import { aggiornaProgressoUccisione } from "@/lib/logic/questLogic";
import { InfoPopUp } from "@/components/Condivisi/Pop-Up";
import {
  rollDice,
  compareDice,
  calcolaDannoBase,
  calcolaDannoCritico,
  isCritico,
  calcolaVigoreLoss,
  generaLoot,
  calcolaExpParziale,
  fugaRiuscita,
  DANNO_FUGA_FALLITA,
  aggiungiItem,
  contaItem,
  checkLevelUp,
  coloreBarraHp,
  COSTO_MANA_ABILITA,
  calcolaStatTotali, // <--- IMPORTATA DA FORMULARIO
  type LootVittoria,
} from "@/components/Condivisi/Formulario";
import { norm, useOrizzontale } from "@/src/schermo";
import { FinestraScorrevole } from "@/components/UI/Adattivi";


// ── Palette ──────────────────────────────────────────────
const BG        = "#070709";
const PANEL     = "#0C0C10";
const PANEL2    = "#12121A";
const PANEL3    = "#1A1A26";
const GOLD      = "#E8C84A";
const GOLD_DIM  = "#6B5A1C";
const RED       = "#D63A3A";
const RED_DIM   = "#5C1A1A";
const BLUE      = "#3A7BD5";
const BLUE_DIM  = "#1A2E5C";
const GREEN     = "#2ECC71";
const GREEN_DIM = "#0E4A26";
const ORANGE    = "#E87D2E";
const ORG_DIM   = "#5C3010";
const PURPLE    = "#9B59B6";
const BORDER    = "rgba(232,200,74,0.15)";
const BORDER2   = "rgba(232,200,74,0.08)";
const DIM       = "#444455";
const TEXTMID   = "#888899";

// ── Faces unicode per dadi ──
const DICE_FACES = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

// Mostra popup level-up; a lv10 (primo elemento) aggiunge pulsante "Vai"
function mostraLevelUpBattaglia(newLv: number, haElemento: boolean) {
  const { Alert } = require("react-native");
  setTimeout(() => {
    if (newLv === 10 && !haElemento) {
      Alert.alert(
        "🎉 Level Up! Livello 10!",
        "Complimenti! Ora puoi scegliere il tuo primo Elemento Base! 🔥\n\nVai su Eroe → Elementi per sceglierlo.",
        [
          { text: "Vai agli Elementi", onPress: () => router.push("/menu-principale/Eroe") },
          { text: "Dopo", style: "cancel" },
        ]
      );
    } else {
      Alert.alert("🎉 Level Up!", `Livello ${newLv}!`);
    }
  }, 1500);
}

// Ritarda l'esecuzione di ms millisecondi
function delay(ms: number): Promise<void> {
  return new Promise(res => setTimeout(res, ms));
}

type Fase  = "attacco" | "difesa";
type Esito = "vinto"   | "perso"  | null;

// ── Barra HP/VIG/MP ──────────────────────────────────────
function StatBar({
  label, val, max, color, colorDim, right,
}: { label: string; val: number; max: number; color: string; colorDim: string; right?: boolean }) {
  const pct: DimensionValue = `${Math.min(100, Math.max(0, (val / max) * 100))}%`;
  return (
    <View style={[sb.row, right && sb.rowRight]}>
      {right && <Text style={[sb.num, { color }]}>{val}</Text>}
      <View style={sb.track}>
        <View style={[sb.trackInner, { backgroundColor: colorDim }]} />
        <View
          style={[
            sb.fill,
            { width: pct, backgroundColor: color },
            right && { alignSelf: "flex-end" },
          ]}
        />
        <View style={[sb.shine, right && { alignSelf: "flex-end" }]} />
      </View>
      {!right && <Text style={[sb.num, { color }]}>{val}</Text>}
      <Text style={[sb.lbl, right && { textAlign: "right" }]}>{label}</Text>
    </View>
  );
}

// ── Riga loot ─────────────────────────────────────────────
function LootRow({ emoji, label, value, color }: { emoji: string; label: string; value: string; color: string }) {
  return (
    <View style={lr.row}>
      <View style={[lr.emojiBox, { borderColor: color + "44", backgroundColor: color + "11" }]}>
        <Text style={lr.emoji}>{emoji}</Text>
      </View>
      <Text style={lr.label}>{label}</Text>
      <Text style={[lr.value, { color }]}>{value}</Text>
    </View>
  );
}

// ── Dado singolo ──────────────────────────────────────────
function DieBox({
  value, color, animating, spinning, spinVal,
}: { value: number; color: string; animating: boolean; spinning: boolean; spinVal: number }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!animating) return;
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 1.15, duration: 80, useNativeDriver: false }),
      Animated.timing(scaleAnim, { toValue: 0.9,  duration: 80, useNativeDriver: false }),
      Animated.timing(scaleAnim, { toValue: 1,    duration: 80, useNativeDriver: false }),
    ]).start();
  }, [value, animating]);

  const displayVal = spinning ? spinVal : value;
  const isActive = !spinning && value > 0;

  return (
    <Animated.View style={[
      dc.die,
      isActive && { borderColor: color, shadowColor: color, shadowOpacity: 0.6, shadowRadius: 6, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
      !isActive && { borderColor: DIM },
      { transform: [{ scale: scaleAnim }] },
    ]}>
      <View style={[dc.inner, isActive && { backgroundColor: color + "15" }]}>
        <Text style={[dc.face, { color: isActive ? color : DIM }]}>
          {DICE_FACES[displayVal] ?? "?"}
        </Text>
      </View>
    </Animated.View>
  );
}

// ── Componente principale ─────────────────────────────────
// Schermata di combattimento
export default function Battaglia() {
  const orizzontale = useOrizzontale();
  const insets = useSafeAreaInsets();
  const { personaggio, aggiornaStat } = useAuth();
  const { nome, torneo: torneoParam, boss: bossParam, boss_lv: bossLvParam, scontro } = useLocalSearchParams<{ nome: string; torneo?: string; boss?: string; boss_lv?: string; scontro?: string }>();
  const isTorneo = torneoParam === "true";
  const isBoss   = bossParam   === "true";
  const bossLvCombat = parseInt(bossLvParam ?? "1", 10);

  const creatura = isBoss ? getCreaturaBoss(bossLvCombat) : getCreaturaByNome(nome ?? "");

  const [nemicoHp,      setNemicoHp]      = useState(creatura.hp_max);
  const [nemicoVigore,  setNemicoVigore]  = useState(creatura.vigore_max);
  const [fase,          setFase]          = useState<Fase>("attacco");
  const [log,           setLog]           = useState<string[]>(["Lo scontro ha inizio!"]);
  const [esito,         setEsito]         = useState<Esito>(null);
  const [loot,          setLoot]          = useState<LootVittoria | null>(null);
  const [playerDice,    setPlayerDice]    = useState([0, 0, 0]);
  const [enemyDice,     setEnemyDice]     = useState([0, 0, 0]);
  const [revealed,      setRevealed]      = useState(0);
  const [spinDice,      setSpinDice]      = useState([1, 1, 1]);
  const [animating,     setAnimating]     = useState(false);
  const [abilitaUsata,  setAbilitaUsata]  = useState(false);
  const [abilitaPopup,  setAbilitaPopup]  = useState(false);
  const [magiePopup,    setMagiePopup]    = useState(false);
  const [infoVisible,   setInfoVisible]   = useState(false);
  const [infoData,      setInfoData]      = useState({ titolo: "", descrizione: "" });
  const [turnCount,     setTurnCount]     = useState(0);
  const [autoMode,      setAutoMode]      = useState(false);
  const autoModeRef = useRef(false);

  const shakeNemico        = useRef(new Animated.Value(0)).current;
  const shakePlayer        = useRef(new Animated.Value(0)).current;
  const [floatDanno,  setFloatDanno]  = useState<string | null>(null);
  const floatOpacity        = useRef(new Animated.Value(0)).current;
  const floatTranslateY     = useRef(new Animated.Value(0)).current;
  const [floatDannoP, setFloatDannoP] = useState<string | null>(null);
  const floatOpacityP       = useRef(new Animated.Value(0)).current;
  const floatTranslateYP    = useRef(new Animated.Value(0)).current;

  // Fade delle barre HP nemico e giocatore
  const nemicoHpAnim  = useRef(new Animated.Value(1)).current;
  const playerHpAnim  = useRef(new Animated.Value(1)).current;

  const dannoTot    = useRef(0);
  const nemicoHpRef = useRef(creatura.hp_max);

  const p = personaggio;

  // ── CALCOLO STATISTICHE TOTALI (BASE + EQUIP) ──
  const statTotali = p ? calcolaStatTotali(p) : null;

  // ── Reset completo quando cambia il nemico (nome PvE o livello boss) o inizia un nuovo scontro nel mondo ──
  useEffect(() => {
    nemicoHpRef.current = creatura.hp_max;
    setNemicoHp(creatura.hp_max);
    setNemicoVigore(creatura.vigore_max);
    setFase("attacco");
    setLog(["Lo scontro ha inizio!"]);
    setEsito(null);
    setLoot(null);
    setPlayerDice([0, 0, 0]);
    setEnemyDice([0, 0, 0]);
    setRevealed(0);
    setAnimating(false);
    setAbilitaUsata(false);
    setTurnCount(0);
    dannoTot.current = 0;
  }, [nome, bossLvParam, scontro]);

  // ── All'inizio di ogni scontro: determina chi attacca per primo in base alla velocità ──
  useEffect(() => {
    if (!p || !statTotali) return;
    if (creatura.velocita > statTotali.vel) {
      setFase("difesa");
      addLog(`⚡ Il nemico attacca per primo (VEL ${creatura.velocita} > ${statTotali.vel})!`);
    } else {
      addLog(`⚔️ Inizi tu (VEL ${statTotali.vel} ≥ ${creatura.velocita}). Attacca!`);
    }
  }, [scontro]);

  // Sync ref per evitare stale closure nel loop auto
  useEffect(() => { autoModeRef.current = autoMode; }, [autoMode]);

  // Disattiva auto mode quando la battaglia finisce
  useEffect(() => { if (esito) setAutoMode(false); }, [esito]);

  // Loop auto mode: sceglie l'azione migliore ad ogni cambio di fase
  useEffect(() => {
    if (!autoMode || animating || !!esito || !p || !statTotali) return;
    const t = setTimeout(() => {
      if (!autoModeRef.current) return;
      if (fase === "attacco") {
        const hpPerc = p.hp / (statTotali.hp_max || 1);
        const hpQty  = contaItem(p.inventario, "itm_02");
        if (hpPerc < 0.4 && hpQty > 0) usaPozione("hp");
        else attacca("fisico");
      } else if (fase === "difesa") {
        difendi(statTotali.vel >= creatura.velocita ? "schivare" : "parare");
      }
    }, 700);
    return () => clearTimeout(t);
  }, [autoMode, fase, animating, esito]);

  // Aggiunge un messaggio al log di battaglia (max 4 righe)
  function addLog(msg: string) {
    setLog(prev => [msg, ...prev].slice(0, 4));
  }

  if (!p || !statTotali) return <View style={s.container} />;

  // Conta le pozioni di un tipo specifico nell'inventario — usa contaItem da Formulario
  function contaPozioni(tipo: "hp" | "vig" | "mana"): number {
    const idMap: Record<"hp" | "vig" | "mana", string> = {
      hp:   "itm_02",
      vig:  "itm_14",
      mana: "itm_03",
    };
    return contaItem(p!.inventario, idMap[tipo]);
  }

  // Animazione shake per indicare il colpo ricevuto
  function triggerShake(anim: Animated.Value) {
    Animated.sequence([
      Animated.timing(anim, { toValue: 10,  duration: 35, useNativeDriver: false }),
      Animated.timing(anim, { toValue: -10, duration: 35, useNativeDriver: false }),
      Animated.timing(anim, { toValue: 7,   duration: 35, useNativeDriver: false }),
      Animated.timing(anim, { toValue: -7,  duration: 35, useNativeDriver: false }),
      Animated.timing(anim, { toValue: 4,   duration: 35, useNativeDriver: false }),
      Animated.timing(anim, { toValue: 0,   duration: 35, useNativeDriver: false }),
    ]).start();
  }

  // Animazione pulse sulla barra HP quando viene colpita
  function pulseHpBar(anim: Animated.Value) {
    Animated.sequence([
      Animated.timing(anim, { toValue: 0.4, duration: 80,  useNativeDriver: false }),
      Animated.timing(anim, { toValue: 1,   duration: 300, useNativeDriver: false }),
    ]).start();
  }

  // Mostra il danno flottante sopra il nemico
  function triggerFloatDanno(danno: number, critico: boolean) {
    const testo = critico ? `💥 ${danno}!` : `-${danno}`;
    setFloatDanno(testo);
    floatOpacity.setValue(1);
    floatTranslateY.setValue(0);
    Animated.parallel([
      Animated.timing(floatOpacity,     { toValue: 0,           duration: 1000, useNativeDriver: false }),
      Animated.timing(floatTranslateY,  { toValue: -norm(50),   duration: 1000, useNativeDriver: false }),
    ]).start(() => setFloatDanno(null));
  }

  // Mostra il danno flottante sopra il giocatore
  function triggerFloatDannoPlayer(danno: number, critico: boolean) {
    const testo = critico ? `💥 ${danno}!` : `-${danno}`;
    setFloatDannoP(testo);
    floatOpacityP.setValue(1);
    floatTranslateYP.setValue(0);
    Animated.parallel([
      Animated.timing(floatOpacityP,    { toValue: 0,           duration: 1000, useNativeDriver: false }),
      Animated.timing(floatTranslateYP, { toValue: -norm(50),   duration: 1000, useNativeDriver: false }),
    ]).start(() => setFloatDannoP(null));
  }

  // Anima i dadi con spinning e reveal progressivo
  async function animaDadi(pl: number[], en: number[]): Promise<void> {
    setPlayerDice(pl);
    setEnemyDice(en);
    setRevealed(0);
    setAnimating(true);

    const spinInterval = setInterval(() => {
      setSpinDice([
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ]);
    }, 55);

    await delay(450);
    clearInterval(spinInterval);
    setRevealed(1); await delay(160);
    setRevealed(2); await delay(160);
    setRevealed(3); await delay(350);
    setAnimating(false);
  }

  // Mostra il modal informativo di un'abilità
  function mostraInfo(titolo: string, descrizione: string) {
    setInfoData({ titolo, descrizione });
    setInfoVisible(true);
  }

  // Usa una pozione dall'inventario e passa il turno alla difesa
  async function usaPozione(tipo: "hp" | "vig" | "mana") {
    if (animating || !p || !statTotali) return;
    const idMap: Record<"hp" | "vig" | "mana", string> = {
      hp:   "itm_02",
      vig:  "itm_14",
      mana: "itm_03",
    };
    const itemId  = idMap[tipo];
    const slotIdx = p.inventario.findIndex(s => s.id_item === itemId);
    if (slotIdx < 0 || p.inventario[slotIdx].quantita <= 0) {
      addLog(`⚠️ Nessuna pozione ${tipo === "hp" ? "HP" : tipo === "vig" ? "Vigore" : "Mana"} disponibile!`);
      return;
    }
    const item = ITEMS.find(i => i.id === itemId);
    if (!item) return;

    // Rimuove una unità della pozione dall'inventario
    const newInv  = [...p.inventario];
    const slot    = newInv[slotIdx];
    if (slot.quantita <= 1) newInv.splice(slotIdx, 1);
    else newInv[slotIdx] = { ...slot, quantita: slot.quantita - 1 };

    const updates: Partial<Personaggio> = { inventario: newInv };
    if (tipo === "hp"   && item.cura_hp)      updates.hp     = Math.min(p.hp     + item.cura_hp,          statTotali.hp_max);
    if (tipo === "vig"  && item.recupero_vigore)  updates.vigore = Math.min(p.vigore + item.recupero_vigore,  statTotali.vigore_max);
    if (tipo === "mana" && item.recupero_mana)    updates.mana   = Math.min(p.mana   + item.recupero_mana,    statTotali.mana_max);

    await aggiornaStat(updates);

    const labelMap = { hp: `🧪 HP +${item.cura_hp}`, vig: `⚡ Vigore +${item.recupero_vigore}`, mana: `🔮 Mana +${item.recupero_mana}` };
    addLog(`${labelMap[tipo]} — Turno perso!`);
    setFase("difesa");
  }

  // Esegue un attacco fisico o con abilità — usa formule da Formulario
  async function attacca(tipo: "fisico" | 0 | 1 | 2) {
    if (animating || !p || !statTotali) return;
    const isAbilita = tipo !== "fisico";

    if (isAbilita && p.mana < COSTO_MANA_ABILITA) {
      addLog("💧 Mana insufficiente!");
      return;
    }

    const pl = rollDice();
    const en = rollDice();
    await animaDadi(pl, en);

    const { winsAtk, winsDef } = compareDice(pl, en);
    const forzaBase  = isAbilita ? statTotali.int : statTotali.for; // Usate stats reali
    const dannoBase  = calcolaDannoBase(forzaBase, winsAtk, creatura.costituzione, winsDef);
    // Vigore 0 → niente critico, niente perdita vigore (attacco base semplice)
    const vigoreZero = p.vigore <= 0;
    const critico    = !vigoreZero && isCritico(winsAtk, p.vigore);
    const dannoFin   = critico ? calcolaDannoCritico(dannoBase) : dannoBase;
    const vigoreLoss = (critico || vigoreZero) ? 0 : calcolaVigoreLoss(dannoFin, winsAtk);

    if (critico) {
      addLog(`⚡ CRITICO! 3/3 dadi. Danni: ${dannoFin}!`);
    } else if (vigoreZero) {
      addLog(`⚔️ Vigore esaurito — attacco base! ${winsAtk}/3 dadi. Danni: ${dannoFin}.`);
    } else {
      addLog(`⚔️ ${winsAtk}/3 dadi. Danni: ${dannoFin}. Vigore -${vigoreLoss}.`);
    }

    triggerShake(shakeNemico);
    pulseHpBar(nemicoHpAnim);
    triggerFloatDanno(dannoFin, critico);

    const nuovoVigore = Math.max(0, p.vigore - vigoreLoss);
    const nuovoMana   = isAbilita ? Math.max(0, p.mana - COSTO_MANA_ABILITA) : p.mana;
    const nuovoHpNem  = Math.max(0, nemicoHpRef.current - dannoFin);
    nemicoHpRef.current = nuovoHpNem;
    setNemicoHp(nuovoHpNem);
    setNemicoVigore(prev => Math.max(0, prev - Math.floor(vigoreLoss * 0.4)));
    dannoTot.current += dannoFin;
    setTurnCount(t => t + 1);

    if (nuovoHpNem <= 0) {
      // Vittoria — genera loot e aggiorna lo stato — usa generaLoot e checkLevelUp da Formulario
      const lootGen = generaLoot(creatura.luk, statTotali.luk, p.livello);
      const stato   = checkLevelUp({ ...p, exp: p.exp + lootGen.exp });
      const invFin  = lootGen.item_id ? aggiungiItem(p.inventario, lootGen.item_id) : p.inventario;
      // ── Quest: aggiorna progresso uccisione ──────────────
      const questKillUpdate = aggiornaProgressoUccisione(p, creatura.nome, QUESTS);
      // ── Torneo: incrementa round o segna completato ──────
      let torneoUpdate: any = {};
      if (isTorneo && p.torneo_attivo) {
        const t = p.torneo_attivo;
        const nuovoRound = t.round_corrente + 1;
        if (nuovoRound > t.rounds_totali) {
          torneoUpdate = { torneo_attivo: { ...t, completato: true } };
        } else {
          torneoUpdate = { torneo_attivo: { ...t, round_corrente: nuovoRound } };
        }
      }
      const torneoCompletato = isTorneo && torneoUpdate?.torneo_attivo?.completato === true;
      const bossUpdate = isBoss ? { boss_livello: bossLvCombat + 1 } : {};
      const leveledUp = (stato.livello ?? p.livello) > p.livello;
      await aggiornaStat({
        ...stato,
        inventario:  invFin,
        argento:     p.argento  + lootGen.argento,
        oro:         p.oro      + lootGen.oro,
        diamanti:    p.diamanti + lootGen.diamanti,
        // Se c'è stato level-up, stato già contiene hp/mana/vigore al massimo — non sovrascrivere
        vigore:      leveledUp ? stato.vigore! : nuovoVigore,
        mana:        leveledUp ? stato.mana!   : nuovoMana,
        npc_uccisi:  (p.npc_uccisi ?? 0) + 1,
        ...(torneoCompletato ? { tornei_vinti: (p.tornei_vinti ?? 0) + 1 } : {}),
        ...(questKillUpdate ?? {}),
        ...torneoUpdate,
        ...bossUpdate,
      });
      setLoot(lootGen);
      setEsito("vinto");
      if ((stato.livello ?? p.livello) > p.livello) mostraLevelUpBattaglia(stato.livello ?? p.livello + 1, !!p.elemento_a);
    } else {
      await aggiornaStat({ vigore: nuovoVigore, mana: nuovoMana });
      setFase("difesa");
    }
  }

  // Esegue la fase difensiva: schivata o parata — usa formule da Formulario
  async function difendi(tipo: "schivare" | "parare") {
    if (animating || !p || !statTotali) return;

    const en = rollDice();
    const pl = rollDice();
    await animaDadi(pl, en);

    const { winsAtk: winsEn, winsDef: winsPl } = compareDice(en, pl);

    // Calcola il danno subito in base al tipo di difesa scelto (con stats reali)
    const dannoSubito = tipo === "schivare"
      ? calcolaDannoBase(creatura.velocita, winsEn, statTotali.vel, winsPl)
      : calcolaDannoBase(creatura.forza,    winsEn, statTotali.cos, winsPl);

    const vigoreLoss       = calcolaVigoreLoss(dannoSubito, 3 - winsPl);
    const isCriticoNemico  = winsEn === 3 && nemicoVigore > 0;

    if (isCriticoNemico) Vibration.vibrate(250);

    triggerShake(shakePlayer);
    pulseHpBar(playerHpAnim);
    triggerFloatDannoPlayer(dannoSubito, isCriticoNemico);

    addLog(`🛡️ ${tipo === "schivare" ? "Schivata" : "Parata"}: ${winsPl}/3 vinti. HP -${dannoSubito}. VIG -${vigoreLoss}.`);

    const nuovoHp     = Math.max(0, p.hp     - dannoSubito);
    const nuovoVigore = Math.max(0, p.vigore - vigoreLoss);
    setTurnCount(t => t + 1);

    if (nuovoHp <= 0) {
      // Sconfitta — calcola EXP parziale — usa calcolaExpParziale da Formulario
      const expParziale = calcolaExpParziale(dannoTot.current, creatura.hp_max, p.livello);
      const stato = checkLevelUp({ ...p, exp: p.exp + expParziale });
      // ── Torneo: sconfitta → elimina torneo_attivo ────────
      const torneoSconfittaUpdate = isTorneo ? { torneo_attivo: null } : {};
      await aggiornaStat({ ...stato, hp: 0, vigore: nuovoVigore, morti: (p.morti ?? 0) + 1, ...torneoSconfittaUpdate });
      setLoot({ exp: expParziale, argento: 0, oro: 0, diamanti: 0, item_id: null });
      setEsito("perso");
    } else {
      await aggiornaStat({ hp: nuovoHp, vigore: nuovoVigore });
      setFase("attacco");
    }
  }

  // Tenta la fuga dalla battaglia — usa fugaRiuscita e DANNO_FUGA_FALLITA da Formulario
  async function fuggi() {
    if (animating || !p || !statTotali) return;
    if (fugaRiuscita(statTotali.luk, creatura.luk)) { // Usata luk reale
      addLog("🏃 Sei riuscito a fuggire!");
      setTimeout(() => router.replace("/menu-principale/Home"), 1200);
    } else {
      const nuovoHp = Math.max(0, p.hp - DANNO_FUGA_FALLITA);
      await aggiornaStat({ hp: nuovoHp });
      addLog(`🏃 Fuga fallita! -${DANNO_FUGA_FALLITA} HP.`);
      if (nuovoHp <= 0) {
        const stato = checkLevelUp({ ...p, exp: p.exp });
        await aggiornaStat({ ...stato, hp: 0 });
        setLoot({ exp: 0, argento: 0, oro: 0, diamanti: 0, item_id: null });
        setEsito("perso");
      }
    }
  }

  // Esegue un attacco magico basato sull'elemento equipaggiato — INT come base
  async function usaMagia(magiaId: string) {
    if (animating || !p || !statTotali) return;
    if (p.mana < COSTO_MANA_ABILITA) { addLog("💧 Mana insufficiente!"); return; }

    const sinergia = p.elemento_a ? 1.1 : 1.0;
    const dannoMagia = Math.max(1, Math.floor(statTotali.int * sinergia) - creatura.costituzione);
    const magia = getMagiaById(magiaId);

    triggerShake(shakeNemico);
    pulseHpBar(nemicoHpAnim);
    triggerFloatDanno(dannoMagia, false);
    addLog(`✨ ${magia?.nome ?? "Magia"}! Danno magico: ${dannoMagia}.`);

    const nuovoMana   = Math.max(0, p.mana - COSTO_MANA_ABILITA);
    const nuovoHpNem  = Math.max(0, nemicoHpRef.current - dannoMagia);
    nemicoHpRef.current = nuovoHpNem;
    setNemicoHp(nuovoHpNem);
    dannoTot.current += dannoMagia;
    setTurnCount(t => t + 1);
    setMagiePopup(false);

    if (nuovoHpNem <= 0) {
      const lootGen = generaLoot(creatura.luk, statTotali.luk, p.livello);
      const stato   = checkLevelUp({ ...p, exp: p.exp + lootGen.exp });
      const invFin  = lootGen.item_id ? aggiungiItem(p.inventario, lootGen.item_id) : p.inventario;
      const questKillUpdate = aggiornaProgressoUccisione(p, creatura.nome, QUESTS);
      const bossUpdateM = isBoss ? { boss_livello: bossLvCombat + 1 } : {};
      const leveledUpM = (stato.livello ?? p.livello) > p.livello;
      await aggiornaStat({
        ...stato,
        inventario: invFin,
        argento:    p.argento  + lootGen.argento,
        oro:        p.oro      + lootGen.oro,
        diamanti:   p.diamanti + lootGen.diamanti,
        mana:       leveledUpM ? stato.mana! : nuovoMana,
        npc_uccisi: (p.npc_uccisi ?? 0) + 1,
        ...(questKillUpdate ?? {}),
        ...bossUpdateM,
      });
      setLoot(lootGen);
      setEsito("vinto");
      if ((stato.livello ?? p.livello) > p.livello) mostraLevelUpBattaglia(stato.livello ?? p.livello + 1, !!p.elemento_a);
    } else {
      await aggiornaStat({ mana: nuovoMana });
      setFase("difesa");
    }
  }

  const top = orizzontale ? 0 : Platform.OS === "web" ? 67 : insets.top;
  const bot = orizzontale ? insets.bottom : Platform.OS === "web" ? 34 : insets.bottom;

  // Colore dado in base al risultato del confronto
  const diceColor = (i: number, isPlayer: boolean): string => {
    if (i >= revealed) return DIM;
    const playerWins = playerDice[i] > enemyDice[i];
    if (isPlayer) return playerWins ? GREEN : RED;
    return playerWins ? RED : GREEN;
  };

  // Percentuali HP per le barre — usa coloreBarraHp da Formulario
  const nemicoHpPct = Math.max(0, nemicoHp / creatura.hp_max);
  const playerHpPct = Math.max(0, p.hp / statTotali.hp_max); // Usati hp_max reali

  const abilitaDescrizioni = [
    "Prima abilità razziale passiva. Attiva un attacco speciale basato sulle statistiche della tua razza.",
    "Seconda abilità razziale. Effetto potenziato rispetto alla prima abilità.",
    "Terza abilità razziale. La più potente, riservata ai moments decisivi.",
  ];

  return (
    <View style={[s.container, { paddingTop: top }, orizzontale && { flexDirection: "row" }]}>

      {/* Scontro: a sinistra dei comandi quando il telefono è in orizzontale */}
      <View style={orizzontale ? s.scontroOrizzontale : s.scontro}>

      {/* ══ HEADER STATS ══ */}
      <View style={s.statsHeader}>
        <View style={s.statBlock}>
          <View style={s.nameRow}>
            <View style={[s.levelBadge, { backgroundColor: BLUE + "33", borderColor: BLUE + "66" }]}>
              <Text style={[s.levelTxt, { color: BLUE }]}>Lv{p.livello ?? 1}</Text>
            </View>
            <Text style={s.charName} numberOfLines={1}>{p.nome.toUpperCase()}</Text>
          </View>
          <Animated.View style={{ opacity: playerHpAnim }}>
            <StatBar label="HP"  val={p.hp}     max={statTotali.hp_max}                color={coloreBarraHp(playerHpPct)} colorDim={RED_DIM}   />
          </Animated.View>
          <StatBar label="VIG" val={p.vigore}  max={statTotali.vigore_max}            color={ORANGE} colorDim={ORG_DIM}  />
          <StatBar label="MP"  val={p.mana}    max={Math.max(1, statTotali.mana_max)} color={BLUE}   colorDim={BLUE_DIM} />
        </View>

        <View style={s.statSep}>
          <Text style={s.statSepTxt}>VS</Text>
          <View style={s.turnBadge}>
            <Text style={s.turnTxt}>T{turnCount}</Text>
          </View>
        </View>

        <View style={[s.statBlock, s.statBlockRight]}>
          <View style={[s.nameRow, { justifyContent: "flex-end" }]}>
            <Text style={[s.charName, { textAlign: "right" }]} numberOfLines={1}>{creatura.nome.toUpperCase()}</Text>
            <View style={[s.levelBadge, { backgroundColor: RED + "33", borderColor: RED + "66" }]}>
              <Text style={[s.levelTxt, { color: RED }]}>⚔</Text>
            </View>
          </View>
          <Animated.View style={{ opacity: nemicoHpAnim }}>
            <StatBar label="HP"  val={nemicoHp}      max={creatura.hp_max}                color={coloreBarraHp(nemicoHpPct)} colorDim={RED_DIM}   right />
          </Animated.View>
          <StatBar label="VIG" val={nemicoVigore}   max={creatura.vigore_max}            color={ORANGE} colorDim={ORG_DIM}   right />
          <StatBar label="MP"  val={creatura.mana_max} max={Math.max(1, creatura.mana_max)} color={BLUE} colorDim={BLUE_DIM} right />
        </View>
      </View>

      {/* ══ ARENA ══ */}
      <View style={s.arena}>
        <View style={[s.arenaGlow, { left: "10%", backgroundColor: BLUE + "08" }]} />
        <View style={[s.arenaGlow, { right: "10%", backgroundColor: RED  + "08" }]} />

        {/* Player */}
        <View style={s.charBox}>
          {floatDannoP && (
            <Animated.Text style={[s.floatText, { color: RED, opacity: floatOpacityP, transform: [{ translateY: floatTranslateYP }] }]}>
              {floatDannoP}
            </Animated.Text>
          )}
          <Animated.View style={[s.avatarWrap, { transform: [{ translateX: shakePlayer }], shadowColor: BLUE, shadowOpacity: fase === "difesa" ? 0.7 : 0.2 }]}>
            <Text style={s.avatar}>🛡️</Text>
          </Animated.View>
          <View style={s.platform} />
          <View style={s.diceRow}>
            {[0, 1, 2].map(i => {
              const color  = diceColor(i, true);
              const isRev  = i < revealed;
              const isSpin = animating && !isRev;
              return (
                <DieBox key={i} value={isRev ? playerDice[i] : 0} color={color} animating={isRev} spinning={isSpin} spinVal={spinDice[i] ?? 1} />
              );
            })}
          </View>
        </View>

        {/* Centro: badge fase */}
        <View style={s.arenaCenter}>
          <View style={[s.faseBadge, fase === "attacco" ? { borderColor: RED, backgroundColor: RED + "22" } : { borderColor: GREEN, backgroundColor: GREEN + "22" }]}>
            <Text style={s.faseTxt}>{fase === "attacco" ? "⚔" : "🛡"}</Text>
            <Text style={s.faseLabel}>{fase === "attacco" ? "ATK" : "DEF"}</Text>
          </View>
          <View style={s.vsLine} />
        </View>

        {/* Nemico */}
        <View style={s.charBox}>
          {floatDanno && (
            <Animated.Text style={[s.floatText, { color: GOLD, opacity: floatOpacity, transform: [{ translateY: floatTranslateY }] }]}>
              {floatDanno}
            </Animated.Text>
          )}
          <Animated.View style={[s.avatarWrap, { transform: [{ translateX: shakeNemico }], shadowColor: RED, shadowOpacity: 0.5 }]}>
            <Text style={s.avatar}>{creatura.emoji}</Text>
          </Animated.View>
          <View style={s.platform} />
          <View style={s.diceRow}>
            {[0, 1, 2].map(i => {
              const color  = diceColor(i, false);
              const isRev  = i < revealed;
              const isSpin = animating && !isRev;
              return (
                <DieBox key={i} value={isRev ? enemyDice[i] : 0} color={color} animating={isRev} spinning={isSpin} spinVal={spinDice[i] ?? 1} />
              );
            })}
          </View>
        </View>
      </View>

      {/* ══ LOG ══ */}
      <View style={s.logBox}>
        <View style={s.logDot} />
        {log.slice(0, 2).map((l, i) => (
          <Text key={i} style={[s.logTxt, i > 0 && s.logOld]} numberOfLines={1}>{l}</Text>
        ))}
      </View>

      </View>

      {/* ══ COMANDI ══ */}
      <View style={[s.controls, { paddingBottom: bot + norm(6) }, orizzontale && s.controlsOrizzontale]}>
        {fase === "attacco" ? (
          <>
            {/* 3 Tab Combat: Abilità | Attacca | Magie */}
            <View style={s.combatTabRow}>
              {/* ABILITÀ */}
              <TouchableOpacity
                style={[s.btn, s.btnAbil, (animating || abilitaUsata) && s.btnDis]}
                onPress={() => setAbilitaPopup(true)}
                disabled={animating}
              >
                <Text style={[s.btnTxt, { fontSize: norm(10) }]}>⚡ ABILITÀ</Text>
                <Text style={s.btnSub}>{abilitaUsata ? "USATA" : p.mana < COSTO_MANA_ABILITA ? "NO MP" : `–${COSTO_MANA_ABILITA} MP`}</Text>
              </TouchableOpacity>

              {/* ATTACCA (più largo) */}
              <TouchableOpacity
                style={[s.btn, s.btnAtk, s.btnAtkMain, animating && s.btnDis, autoMode && s.btnAuto]}
                onPress={() => attacca("fisico")}
                onLongPress={() => setAutoMode(v => !v)}
                delayLongPress={600}
                disabled={animating}
              >
                <Text style={s.btnTxt}>{autoMode ? "🤖  AUTO" : "⚔  ATTACCA"}</Text>
                <Text style={s.btnSub}>{autoMode ? "Tieni premuto" : `FOR ${statTotali.for} vs COS ${creatura.costituzione}`}</Text>
              </TouchableOpacity>

              {/* MAGIE */}
              <TouchableOpacity
                style={[s.btn, s.btnMagieTab, (animating || !p.elemento_a) && s.btnDis]}
                onPress={() => setMagiePopup(true)}
                disabled={animating || !p.elemento_a}
              >
                <Text style={[s.btnTxt, { fontSize: norm(10) }]}>✨ MAGIE</Text>
                <Text style={s.btnSub}>{p.elemento_a ? `MP ${p.mana}` : "Nessun elem."}</Text>
              </TouchableOpacity>
            </View>

            {/* Simboli Elemento (sinistra) + Pozioni */}
            <View style={s.itemsRow}>
              <View style={s.elemSymRow}>
                {p.elemento_a && <Text style={s.elemSymTxt}>{getElementoById(p.elemento_a)?.emoji ?? "🔮"}</Text>}
                {p.elemento_b && <Text style={s.elemSymTxt}>{getElementoById(p.elemento_b)?.emoji ?? "🔮"}</Text>}
              </View>
              {(["hp", "vig", "mana"] as const).map((tipo) => {
                const emojiMap  = { hp: "🧪", vig: "⚡", mana: "🔮" };
                const labelMap  = { hp: "HP",  vig: "VIG", mana: "MP" };
                const colorMap  = { hp: RED,   vig: ORANGE, mana: BLUE };
                const qty = contaPozioni(tipo);
                return (
                  <TouchableOpacity
                    key={tipo}
                    style={[s.itemBtn, { borderColor: qty > 0 ? colorMap[tipo] + "55" : BORDER2 }, qty === 0 && { opacity: 0.3 }]}
                    onPress={() => usaPozione(tipo)}
                    disabled={animating || qty === 0}
                  >
                    <Text style={{ fontSize: norm(20) }}>{emojiMap[tipo]}</Text>
                    <Text style={[s.itemLabel, { color: colorMap[tipo] }]}>{labelMap[tipo]}</Text>
                    <View style={[s.itemQty, { backgroundColor: qty > 0 ? colorMap[tipo] : DIM }]}>
                      <Text style={s.itemQtyTxt}>{qty}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        ) : (
          /* Difesa — Mostra VEL e RES Totali */
          <>
            <Text style={s.defTitle}>— SCEGLI LA DIFESA —</Text>
            <View style={s.defRow}>
              <TouchableOpacity style={[s.btn, s.btnSch, animating && s.btnDis]} onPress={() => difendi("schivare")} disabled={animating}>
                <Text style={s.btnTxt}>💨 SCHIVA</Text>
                <Text style={s.btnSub}>VEL {statTotali.vel} vs VEL {creatura.velocita}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.btn, s.btnPar, animating && s.btnDis]} onPress={() => difendi("parare")} disabled={animating}>
                <Text style={s.btnTxt}>🛡 PARA</Text>
                <Text style={s.btnSub}>COS {statTotali.cos} vs FOR {creatura.forza}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Fuga */}
        <TouchableOpacity style={[s.btnFuga, animating && { opacity: 0.2 }]} onPress={fuggi} disabled={animating}>
          <Text style={s.btnFugaTxt}>🏃 TENTA LA FUGA</Text>
        </TouchableOpacity>
      </View>

      {/* ══ MODAL FINE PARTITA ══ */}
      <Modal visible={esito !== null} transparent animationType="fade">
        <View style={s.overlay}>
          <FinestraScorrevole>
          <View style={s.modalBox}>
            <View style={[s.modalBanner, { backgroundColor: esito === "vinto" ? GOLD + "18" : RED + "18", borderBottomColor: esito === "vinto" ? GOLD : RED }]}>
              <Text style={[s.modalTitle, { color: esito === "vinto" ? GOLD : RED }]}>
                {esito === "vinto" ? "🏆  VITTORIA!" : "💀  SCONFITTA"}
              </Text>
              {esito === "vinto" && <Text style={s.modalSub}>{creatura.nome} sconfitto in {turnCount} turni</Text>}
            </View>

            {loot && (
              <View style={s.lootTable}>
                <LootRow emoji="⭐" label="EXP guadagnata"  value={`+${loot.exp}`}       color={GOLD}      />
                {loot.argento  > 0 && <LootRow emoji="🪙" label="Argento"  value={`+${loot.argento}`}  color="#C0C0C0" />}
                {loot.oro      > 0 && <LootRow emoji="💰" label="Oro"      value={`+${loot.oro}`}      color={GOLD}    />}
                {loot.diamanti > 0 && <LootRow emoji="💎" label="Diamanti" value={`+${loot.diamanti}`} color="#74C0FC" />}
                {loot.item_id && (() => {
                  const item = ITEMS.find(x => x.id === loot.item_id);
                  return item ? <LootRow emoji={item.emoji} label={item.nome} value="Trovato!" color={GREEN} /> : null;
                })()}
                {esito === "perso" && (
                  <LootRow emoji="⚔" label="Danni inflitti" value={`${dannoTot.current}/${creatura.hp_max} HP`} color={TEXTMID} />
                )}
              </View>
            )}

            {/* Bottone "Continua" per boss e torneo */}
            {esito === "vinto" && (isBoss || isTorneo) && (
              <TouchableOpacity
                style={[s.btnContinua, { borderColor: GOLD }]}
                onPress={() => {
                  setEsito(null);
                  setLoot(null);
                  if (isBoss) {
                    const nextLv = bossLvCombat + 1;
                    router.replace(`/menu-principale/Battaglia?boss=true&boss_lv=${nextLv}`);
                  } else {
                    // torneo: torna alle arene per combattere il prossimo turno
                    router.replace("/menu-principale/World/Arena");
                  }
                }}
              >
                <Text style={[s.btnContinuaTxt, { color: GOLD }]}>
                  {isBoss ? `⚔️ AFFRONTA BOSS LV.${bossLvCombat + 1}` : "⚔️ PROSSIMO TURNO"}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={s.btnTornaPiccolo}
              onPress={() => {
                setEsito(null);
                setLoot(null);
                if (isTorneo) {
                  router.replace("/menu-principale/World/Arena");
                } else {
                  router.replace("/menu-principale/Home");
                }
              }}
            >
              <Text style={s.btnTornaPiccoloTxt}>
                {isTorneo ? "torna alle arene" : "torna alla mappa"}
              </Text>
            </TouchableOpacity>
          </View>
          </FinestraScorrevole>
        </View>
      </Modal>

      {/* ══ POPUP ABILITÀ ══ */}
      <Modal visible={abilitaPopup} transparent animationType="fade">
        <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={() => setAbilitaPopup(false)}>
          <FinestraScorrevole>
          <TouchableOpacity activeOpacity={1} style={s.abilitaBox}>
            <Text style={s.abilitaTitle}>— ABILITÀ RAZZIALI —</Text>
            {(p.abilita ?? (["Abilità I", "Abilità II", "Abilità III"] as [string,string,string])).map((nomeAb, idx) => {
              const disabled = abilitaUsata || p.mana < COSTO_MANA_ABILITA;
              return (
                <TouchableOpacity
                  key={idx}
                  style={[s.abilitaCard, disabled && { opacity: 0.35 }]}
                  onPress={() => {
                    if (!disabled) {
                      setAbilitaPopup(false);
                      attacca(idx as 0 | 1 | 2);
                      setAbilitaUsata(true);
                    }
                  }}
                  disabled={disabled}
                >
                  <View style={s.abilitaCardHeader}>
                    <Text style={s.abilitaNome}>{nomeAb || `Abilità ${idx + 1}`}</Text>
                    <Text style={s.abilitaCosto}>–{COSTO_MANA_ABILITA} MP</Text>
                  </View>
                  <Text style={s.abilitaDesc}>{abilitaDescrizioni[idx] ?? "Abilità speciale della tua razza."}</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity style={s.abilitaClose} onPress={() => setAbilitaPopup(false)}>
              <Text style={s.abilitaCloseTxt}>CHIUDI</Text>
            </TouchableOpacity>
          </TouchableOpacity>
          </FinestraScorrevole>
        </TouchableOpacity>
      </Modal>

      {/* ══ POPUP MAGIE ══ */}
      <Modal visible={magiePopup} transparent animationType="fade">
        <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={() => setMagiePopup(false)}>
          <FinestraScorrevole>
          <TouchableOpacity activeOpacity={1} style={s.abilitaBox}>
            <Text style={s.abilitaTitle}>— MAGIE ELEMENTALI —</Text>
            {(!p.elementi || p.elementi.length === 0) ? (
              <Text style={s.noMagieText}>Nessun elemento sbloccato.</Text>
            ) : (
              p.elementi.map((slot, idx) => {
                const elem  = getElementoById(slot.elemento_id);
                const magia = elem ? getMagiaById(elem.id_incantesimo) : null;
                if (!elem || !magia) return null;
                const sinergia     = 1.1;
                const dannoPreview = Math.max(1, Math.floor(statTotali.int * sinergia) - creatura.costituzione);
                const disabled     = p.mana < COSTO_MANA_ABILITA;
                return (
                  <TouchableOpacity
                    key={idx}
                    style={[s.abilitaCard, { borderColor: elem.colore + "66" }, disabled && { opacity: 0.35 }]}
                    onPress={() => { if (!disabled) usaMagia(magia.id); }}
                    disabled={disabled}
                  >
                    <View style={s.abilitaCardHeader}>
                      <Text style={s.abilitaNome}>{elem.emoji} {magia.nome}</Text>
                      <Text style={s.abilitaCosto}>–{COSTO_MANA_ABILITA} MP</Text>
                    </View>
                    <Text style={s.abilitaDesc}>Danno magico stimato: ~{dannoPreview}</Text>
                  </TouchableOpacity>
                );
              })
            )}
            <TouchableOpacity style={s.abilitaClose} onPress={() => setMagiePopup(false)}>
              <Text style={s.abilitaCloseTxt}>CHIUDI</Text>
            </TouchableOpacity>
          </TouchableOpacity>
          </FinestraScorrevole>
        </TouchableOpacity>
      </Modal>

      {/* ══ POPUP INFO ABILITÀ — da Pop-Up.tsx ══ */}
      <InfoPopUp
        visible={infoVisible}
        titolo={infoData.titolo}
        descrizione={infoData.descrizione}
        onClose={() => setInfoVisible(false)}
      />
    </View>
  );
}

/* ─── StatBar styles ──────────────────────────────────── */
const sb = StyleSheet.create({
  row:      { flexDirection: "row", alignItems: "center", gap: norm(4), marginBottom: norm(4) },
  rowRight: { flexDirection: "row-reverse" },
  track: { flex: 1, height: norm(6), backgroundColor: "#0A0A0A", borderRadius: norm(3), overflow: "hidden", position: "relative", borderWidth: StyleSheet.hairlineWidth, borderColor: "#2A2A3A" },
  trackInner: { ...StyleSheet.absoluteFillObject, borderRadius: norm(3) },
  fill:  { height: "100%", borderRadius: norm(3), position: "absolute", left: 0, top: 0 },
  shine: { position: "absolute", top: 0, left: 0, right: 0, height: "45%", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: norm(3) },
  num: { fontSize: norm(9), fontWeight: "800", width: norm(24), textAlign: "right" },
  lbl: { fontSize: norm(8), color: DIM, fontWeight: "700", width: norm(22), letterSpacing: 0.3 },
});

/* ─── DieBox styles ───────────────────────────────────── */
const dc = StyleSheet.create({
  die:   { width: norm(30), height: norm(30), borderWidth: 2, borderRadius: norm(7), overflow: "hidden" },
  inner: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0D0D14" },
  face:  { fontSize: norm(17), lineHeight: norm(22) },
});

/* ─── LootRow styles ──────────────────────────────────── */
const lr = StyleSheet.create({
  row:      { flexDirection: "row", alignItems: "center", gap: norm(10) },
  emojiBox: { width: norm(32), height: norm(32), borderRadius: norm(8), borderWidth: 1, alignItems: "center", justifyContent: "center" },
  emoji:    { fontSize: norm(16) },
  label:    { flex: 1, color: TEXTMID, fontSize: norm(12), fontWeight: "600" },
  value:    { fontSize: norm(13), fontWeight: "900" },
});

/* ─── Main styles ─────────────────────────────────────── */
const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  statsHeader: { flexDirection: "row", alignItems: "flex-start", backgroundColor: PANEL, borderBottomWidth: 1, borderBottomColor: BORDER, paddingHorizontal: norm(14), paddingVertical: norm(10), gap: norm(6) },
  statBlock: { flex: 1, gap: norm(2) },
  statBlockRight: {},
  nameRow: { flexDirection: "row", alignItems: "center", gap: norm(5), marginBottom: norm(4) },
  levelBadge: { paddingHorizontal: norm(5), paddingVertical: norm(2), borderRadius: norm(4), borderWidth: 1 },
  levelTxt: { fontSize: norm(8), fontWeight: "900", letterSpacing: 0.5 },
  charName: { flex: 1, color: "#EEE", fontSize: norm(11), fontWeight: "900", letterSpacing: 0.8 },
  statSep: { alignItems: "center", justifyContent: "center", paddingTop: norm(26), gap: norm(4) },
  statSepTxt: { color: BORDER, fontSize: norm(14), fontWeight: "900", letterSpacing: 2 },
  turnBadge: { backgroundColor: PANEL3, borderRadius: norm(4), borderWidth: 1, borderColor: BORDER2, paddingHorizontal: norm(4), paddingVertical: norm(1) },
  turnTxt: { color: DIM, fontSize: norm(7), fontWeight: "800", letterSpacing: 0.5 },
  arena: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-around", paddingHorizontal: norm(8), position: "relative", overflow: "hidden" },
  arenaGlow: { position: "absolute", width: norm(120), height: norm(120), borderRadius: norm(60), top: "30%" },
  charBox: { alignItems: "center", gap: norm(8), zIndex: 1 },
  avatarWrap: { shadowOpacity: 0.5, shadowRadius: norm(18), shadowOffset: { width: 0, height: 0 }, elevation: 10 },
  avatar: { fontSize: norm(56) },
  platform: { width: norm(28), height: norm(3), backgroundColor: "rgba(255,255,255,0.04)", borderRadius: norm(50), marginTop: -norm(6), transform: [{ scaleX: 2.5 }] },
  diceRow: { flexDirection: "row", alignItems: "center", gap: norm(5) },
  arenaCenter: { alignSelf: "stretch", alignItems: "center", justifyContent: "center", gap: norm(8), zIndex: 1 },
  faseBadge: { width: norm(42), height: norm(42), borderRadius: norm(21), borderWidth: 1.5, alignItems: "center", justifyContent: "center", gap: norm(1) },
  faseTxt: { fontSize: norm(14), lineHeight: norm(16) },
  faseLabel: { color: "#FFF", fontSize: norm(7), fontWeight: "900", letterSpacing: 1.5 },
  vsLine: { width: 1, flex: 1, backgroundColor: BORDER2, maxHeight: norm(60) },
  floatText: { position: "absolute", top: -norm(16), fontSize: norm(18), fontWeight: "900", zIndex: 20, textShadowColor: "rgba(0,0,0,0.8)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
  logBox: { marginHorizontal: norm(12), marginVertical: norm(5), backgroundColor: PANEL2, borderRadius: norm(10), borderWidth: 1, borderColor: BORDER, paddingHorizontal: norm(12), paddingVertical: norm(7), gap: norm(2), minHeight: norm(38), flexDirection: "column", position: "relative" },
  logDot: { position: "absolute", left: norm(6), top: norm(10), width: norm(4), height: norm(4), borderRadius: norm(2), backgroundColor: GOLD },
  logTxt: { color: GOLD, fontSize: norm(10), fontWeight: "700", textAlign: "center", letterSpacing: 0.2 },
  logOld: { opacity: 0.3, fontSize: norm(9) },
  controls: { backgroundColor: PANEL, borderTopWidth: 1, borderTopColor: BORDER, paddingTop: norm(8), paddingHorizontal: norm(12), gap: norm(7) },
  scontro:             { flex: 1 },
  scontroOrizzontale:  { flex: 1.25 },
  controlsOrizzontale: { flex: 1, justifyContent: "center", borderTopWidth: 0, borderLeftWidth: 1, borderLeftColor: BORDER },
  magieRow: { flexDirection: "row", gap: norm(5) },
  defRow:   { flexDirection: "row", gap: norm(8) },
  defTitle: { color: DIM, fontSize: norm(8), fontWeight: "800", letterSpacing: 2, textAlign: "center" },
  btn: { flex: 1, paddingVertical: norm(18), borderRadius: norm(8), alignItems: "center", justifyContent: "center", borderWidth: 1, gap: norm(2) },
  btnDis:   { opacity: 0.22 },
  btnMagia: { backgroundColor: BLUE + "15", borderColor: BLUE + "66" },
  btnAtk:   { backgroundColor: RED  + "18", borderColor: RED  + "88" },
  btnAuto:  { backgroundColor: GOLD + "22", borderColor: GOLD + "99" },
  btnSch:   { backgroundColor: GREEN  + "15", borderColor: GREEN  + "77" },
  btnPar:   { backgroundColor: ORANGE + "15", borderColor: ORANGE + "77" },
  btnTxt: { color: "#EEE", fontWeight: "900", fontSize: norm(11), letterSpacing: 0.8 },
  btnSub: { color: "#555566", fontSize: norm(8) },
  itemsRow: { flexDirection: "row", justifyContent: "center", gap: norm(14), paddingTop: norm(4), borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: BORDER2 },
  itemBtn:    { width: norm(52), height: norm(52), backgroundColor: PANEL2, borderRadius: norm(12), borderWidth: 1, alignItems: "center", justifyContent: "center", gap: norm(2) },
  itemLabel:  { fontSize: norm(7), fontWeight: "800", letterSpacing: 0.5 },
  itemQty:    { position: "absolute", top: -norm(4), right: -norm(4), borderRadius: norm(8), paddingHorizontal: norm(4), paddingVertical: norm(1), minWidth: norm(16), alignItems: "center" },
  itemQtyTxt: { color: "#000", fontSize: norm(9), fontWeight: "900" },
  // ── 3-Tab Combat UI ──
  combatTabRow: { flexDirection: "row", gap: norm(6) },
  btnAbil:      { flex: 1, backgroundColor: BLUE   + "18", borderColor: BLUE   + "77" },
  btnAtkMain:   { flex: 1.4 },
  btnMagieTab:  { flex: 1, backgroundColor: PURPLE + "18", borderColor: PURPLE + "77" },
  elemSymRow:   { justifyContent: "center", alignItems: "center", gap: norm(2), paddingRight: norm(2) },
  elemSymTxt:   { fontSize: norm(20) },
  // ── Ability / Magic popups ──
  abilitaBox:       { backgroundColor: PANEL, borderRadius: norm(14), borderWidth: 1, borderColor: BORDER, padding: norm(16), width: "92%", gap: norm(8), alignItems: "stretch" },
  abilitaTitle:     { color: DIM, fontSize: norm(9), fontWeight: "800", letterSpacing: 2, textAlign: "center", marginBottom: norm(2) },
  abilitaCard:      { backgroundColor: PANEL2, borderRadius: norm(10), borderWidth: 1, borderColor: BORDER2, padding: norm(12), gap: norm(5) },
  abilitaCardHeader:{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  abilitaNome:      { color: "#EEE", fontSize: norm(11), fontWeight: "900" },
  abilitaCosto:     { color: BLUE, fontSize: norm(9), fontWeight: "700" },
  abilitaDesc:      { color: TEXTMID, fontSize: norm(10), lineHeight: norm(14) },
  noMagieText:      { color: DIM, fontSize: norm(11), textAlign: "center", paddingVertical: norm(10) },
  abilitaClose:     { paddingVertical: norm(8), alignItems: "center", marginTop: norm(2) },
  abilitaCloseTxt:  { color: DIM, fontSize: norm(9), fontWeight: "800", letterSpacing: 1.5 },
  btnFuga:    { alignItems: "center", paddingVertical: norm(3) },
  btnFugaTxt: { color: "#333344", fontWeight: "700", fontSize: norm(9), letterSpacing: 1 },
  overlay:     { flex: 1, backgroundColor: "rgba(0,0,0,0.92)", justifyContent: "center", alignItems: "center", padding: norm(20) },
  modalBox:    { backgroundColor: "#0E0E16", borderRadius: norm(16), borderWidth: 1, borderColor: BORDER, overflow: "hidden", width: "100%", maxWidth: 380 },
  modalBanner: { paddingVertical: norm(18), paddingHorizontal: norm(20), alignItems: "center", borderBottomWidth: 1, gap: norm(4) },
  modalTitle:  { fontSize: norm(26), fontWeight: "900", letterSpacing: 3 },
  modalSub:    { color: TEXTMID, fontSize: norm(11), fontWeight: "600", letterSpacing: 0.5 },
  modalDivider:{ height: 1, backgroundColor: BORDER, marginVertical: norm(6) },
  lootTable:   { gap: norm(10), padding: norm(20) },
  btnTorna:          { marginHorizontal: norm(20), marginBottom: norm(20), backgroundColor: "transparent", borderRadius: norm(8), borderWidth: 1, paddingVertical: norm(14), alignItems: "center" },
  btnTornaTxt:       { fontWeight: "900", fontSize: norm(13), letterSpacing: 2 },
  btnContinua:       { marginHorizontal: norm(20), marginBottom: norm(10), backgroundColor: GOLD + "18", borderRadius: norm(8), borderWidth: 1, paddingVertical: norm(14), alignItems: "center" },
  btnContinuaTxt:    { fontWeight: "900", fontSize: norm(13), letterSpacing: 1 },
  btnTornaPiccolo:   { marginHorizontal: norm(40), marginBottom: norm(20), paddingVertical: norm(8), alignItems: "center" },
  btnTornaPiccoloTxt:{ color: "#555566", fontWeight: "700", fontSize: norm(10), letterSpacing: 1, textDecorationLine: "underline" },
});