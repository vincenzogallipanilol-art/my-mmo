import React, { useState, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { TIER_TORNEI, getTierById, type TierTorneo } from "@/lib/data/tornei";
import { sortegiaCreatura } from "@/lib/data/Creature";
import { RAZZE, type Razza } from "@/lib/data/razze";
import { ITEMS } from "@/lib/data/items";
import { norm } from "@/src/schermo";
import { Griglia, Intestazione } from "@/components/UI/Adattivi";


const BG      = "#050508";
const GOLD    = "#C9A84C";
const GOLD_LT = "#E8C97A";
const BORDER  = "rgba(201,168,76,0.18)";
const BORDER2 = "rgba(201,168,76,0.08)";
const TEXT    = "#EDE8DC";
const DIM     = "#4A4540";
const DIM2    = "#6B6560";
const PANEL   = "#0A0A0E";
const RED     = "#D63A3A";
const GREEN   = "#2ECC71";

type Modalita = "pvp" | "pve" | "torneo" | "boss";

// ─────────────────────────────────────────────────────────────
// Helpers display
// ─────────────────────────────────────────────────────────────
function quotaLabel(t: TierTorneo): string {
  if (t.quota_diamanti > 0) return `💎 ${t.quota_diamanti}`;
  if (t.quota_oro > 0)      return `${t.quota_oro} Au`;
  if (t.quota_argento > 0)  return `${t.quota_argento} Ag`;
  return "Gratis";
}

function premioLabel(t: TierTorneo): string {
  const parts: string[] = [];
  if (t.premio_diamanti > 0) parts.push(`💎 ${t.premio_diamanti}`);
  if (t.premio_oro > 0)      parts.push(`${t.premio_oro} Au`);
  if (t.premio_argento > 0)  parts.push(`${t.premio_argento} Ag`);
  return parts.join("  ");
}

function puoPagareQuota(pg: any, t: TierTorneo): boolean {
  if (t.quota_diamanti > 0 && pg.diamanti < t.quota_diamanti) return false;
  if (t.quota_oro > 0      && pg.oro      < t.quota_oro)      return false;
  if (t.quota_argento > 0  && pg.argento  < t.quota_argento)  return false;
  return true;
}

// ─────────────────────────────────────────────────────────────
// Schermata principale
// ─────────────────────────────────────────────────────────────
export default function Arena() {
  const { personaggio, aggiornaStat } = useAuth();
  const [modalita, setModalita] = useState<Modalita | null>(null);

  if (!personaggio) return null;
  const pg = personaggio;

  // ── PvE casuale ──────────────────────────────────────────
  function avviaPvE() {
    const creatura = sortegiaCreatura(pg.loc_attuale);
    if (!creatura) {
      Alert.alert("Nessun nemico", "Non ci sono nemici in questa zona. Spostati in un altro luogo.");
      return;
    }
    router.push(`/menu-principale/Battaglia?nome=${encodeURIComponent(creatura.nome)}`);
  }

  // ── Torneo: iscrizione ────────────────────────────────────
  async function iscriviTorneo(tier: TierTorneo) {
    if (pg.livello < tier.livello_min) {
      Alert.alert("Livello insufficiente", `Devi essere almeno livello ${tier.livello_min}.`);
      return;
    }
    if (!puoPagareQuota(pg, tier)) {
      Alert.alert("Fondi insufficienti", `Non hai abbastanza risorse per la quota d'iscrizione.`);
      return;
    }
    if (pg.torneo_attivo) {
      Alert.alert("Torneo in corso", "Completa o abbandona il torneo attuale prima di iscriverti a un nuovo.");
      return;
    }
    // Fix RN Web: niente Alert con onPress, iscrizione diretta
    const updates: any = {
      torneo_attivo: {
        tier_id:        tier.id,
        round_corrente: 1,
        rounds_totali:  tier.rounds,
        completato:     false,
        prize_riscosso: false,
      },
    };
    if (tier.quota_argento > 0)  updates.argento  = pg.argento  - tier.quota_argento;
    if (tier.quota_oro > 0)      updates.oro      = pg.oro      - tier.quota_oro;
    if (tier.quota_diamanti > 0) updates.diamanti = pg.diamanti - tier.quota_diamanti;
    await aggiornaStat(updates);
    Alert.alert(`${tier.emoji} ${tier.nome}`, `Iscritto! ${tier.rounds} turni. Premio: ${premioLabel(tier)}`);
  }

  // ── Torneo: combatti turno ────────────────────────────────
  function combattiTurno() {
    if (!pg.torneo_attivo) return;
    const tier = getTierById(pg.torneo_attivo.tier_id);
    if (!tier) return;
    const creatura = sortegiaCreatura(tier.luogo_nemici);
    if (!creatura) {
      Alert.alert("Errore", "Nessun nemico trovato per questo tier.");
      return;
    }
    router.push(`/menu-principale/Battaglia?nome=${encodeURIComponent(creatura.nome)}&torneo=true`);
  }

  // ── Torneo: ritira premio ─────────────────────────────────
  async function ritiraPremio() {
    if (!pg.torneo_attivo?.completato || pg.torneo_attivo.prize_riscosso) return;
    const tier = getTierById(pg.torneo_attivo.tier_id);
    if (!tier) return;

    const updates: any = {
      torneo_attivo: { ...pg.torneo_attivo, prize_riscosso: true },
    };
    if (tier.premio_argento > 0)  updates.argento  = pg.argento  + tier.premio_argento;
    if (tier.premio_oro > 0)      updates.oro      = pg.oro      + tier.premio_oro;
    if (tier.premio_diamanti > 0) updates.diamanti = pg.diamanti + tier.premio_diamanti;

    await aggiornaStat(updates);
    setTimeout(() => aggiornaStat({ torneo_attivo: null }), 500);

    Alert.alert("🏆 Premio riscosso!", `${premioLabel(tier)} aggiunti al tuo inventario.`);
  }

  // ── Abbandona torneo ──────────────────────────────────────
  async function abbandonaTorneo() {
    // Fix RN Web: azione diretta senza Alert con bottoni
    await aggiornaStat({ torneo_attivo: null });
    Alert.alert("Torneo abbandonato", "Hai abbandonato il torneo.");
  }

  const torneo = pg.torneo_attivo;
  const tierAttivo = torneo ? getTierById(torneo.tier_id) : null;

  // ── Boss: genera boss dal livello corrente ────────────────
  const bossLivello = (pg as any).boss_livello ?? 1;

  function generaBoss(lv: number): { razza: Razza; nome: string; stats: Record<string, number> } | null {
    if (RAZZE.length === 0) return null;
    // Seed deterministico: boss_livello → sempre stessa razza per quel livello
    const idx = (lv * 7 + 13) % RAZZE.length;
    const razza = RAZZE[idx];
    const scala = 1 + (lv - 1) * 0.18;
    return {
      razza,
      nome: `${razza.nome} Boss Lv.${lv}`,
      stats: {
        hp:     Math.round((razza.hp     || 50) * scala),
        for:    Math.round((razza.for    || 5)  * scala),
        int:    Math.round((razza.int    || 5)  * scala),
        vel:    Math.round((razza.vel    || 5)  * scala),
        cos:    Math.round((razza.cos    || 5)  * scala),
        luk:    Math.round((razza.luk    || 3)  * scala),
      },
    };
  }

  const boss = generaBoss(bossLivello);

  function getEquipBossLabel(lv: number): string {
    if (lv <= 5)  return "Equipaggiamento base (Lv 1-5)";
    if (lv <= 15) return "Equipaggiamento comune (Lv 6-15)";
    if (lv <= 30) return "Equipaggiamento insolito (Lv 16-30)";
    if (lv <= 50) return "Equipaggiamento raro (Lv 31-50)";
    return "Equipaggiamento epico (Lv 51+)";
  }

  function avviaFightBoss() {
    if (!boss) { Alert.alert("Errore", "Nessun boss disponibile."); return; }
    router.push(
      `/menu-principale/Battaglia?nome=${encodeURIComponent(boss.nome)}&boss=true&boss_lv=${bossLivello}`
    );
  }

  return (
    <View style={s.container}>
      {/* Header */}
      <Intestazione style={s.header}>
        <Text style={s.headerTitle}>⚔️ Arene di Battaglia</Text>
        <Text style={s.headerSub}>Scegli la tua modalità di combattimento</Text>
      </Intestazione>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* ── TORNEO ATTIVO ── */}
        {torneo && tierAttivo && (
          <View style={[s.torneoAttivoBox, { borderColor: tierAttivo.colore + "66" }]}>
            <View style={s.torneoAttivoHeader}>
              <Text style={s.torneoAttivoTitolo}>{tierAttivo.emoji} {tierAttivo.nome}</Text>
              <Text style={[s.torneoAttivoRound, { color: tierAttivo.colore }]}>
                Turno {Math.min(torneo.round_corrente, torneo.rounds_totali)}/{torneo.rounds_totali}
              </Text>
            </View>

            {/* Barra round */}
            <View style={s.roundTrack}>
              {Array.from({ length: torneo.rounds_totali }).map((_, i) => (
                <View
                  key={i}
                  style={[
                    s.roundDot,
                    i < torneo.round_corrente - 1 && { backgroundColor: GREEN },
                    i === torneo.round_corrente - 1 && !torneo.completato && { backgroundColor: tierAttivo.colore },
                    torneo.completato && { backgroundColor: GREEN },
                  ]}
                />
              ))}
            </View>

            {torneo.completato && !torneo.prize_riscosso ? (
              <TouchableOpacity style={[s.btnPremio, { borderColor: GREEN }]} onPress={ritiraPremio}>
                <Ionicons name="trophy" size={norm(14)} color={GREEN} />
                <Text style={[s.btnPremioTxt, { color: GREEN }]}>RITIRA PREMIO — {premioLabel(tierAttivo)}</Text>
              </TouchableOpacity>
            ) : torneo.completato ? (
              <Text style={{ color: DIM2, fontSize: norm(11), textAlign: "center" }}>Premio già riscosso ✓</Text>
            ) : (
              <TouchableOpacity style={[s.btnCombatti, { borderColor: tierAttivo.colore }]} onPress={combattiTurno}>
                <Ionicons name="flash" size={norm(14)} color={tierAttivo.colore} />
                <Text style={[s.btnCombattiTxt, { color: tierAttivo.colore }]}>
                  COMBATTI TURNO {torneo.round_corrente}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={s.btnAbbandona} onPress={abbandonaTorneo}>
              <Text style={s.btnAbbandonaTxt}>Abbandona torneo</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── MODALITÀ ── */}
        <Text style={s.sectionLabel}>MODALITÀ</Text>

        {/* PvP — locked */}
        <View style={[s.modeCard, s.modeCardLocked]}>
          <View style={s.modeIcon}><Text style={s.modeEmoji}>🤺</Text></View>
          <View style={s.modeText}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: norm(6) }}>
              <Text style={[s.modeTitle, { color: DIM2 }]}>Combattimento PvP</Text>
              <View style={s.wip}><Text style={s.wipTxt}>IN SVILUPPO</Text></View>
            </View>
            <Text style={s.modeSub}>Sfida altri giocatori in duelli diretti</Text>
          </View>
          <Ionicons name="lock-closed" size={norm(16)} color={DIM} />
        </View>

        {/* PvE */}
        <TouchableOpacity style={s.modeCard} onPress={avviaPvE} activeOpacity={0.75}>
          <View style={[s.modeIcon, { backgroundColor: RED + "18" }]}>
            <Text style={s.modeEmoji}>👾</Text>
          </View>
          <View style={s.modeText}>
            <Text style={s.modeTitle}>Combattimento PvE</Text>
            <Text style={s.modeSub}>Affronta un nemico casuale della tua zona</Text>
          </View>
          <Ionicons name="chevron-forward" size={norm(16)} color={GOLD} />
        </TouchableOpacity>

        {/* Boss */}
        <TouchableOpacity
          style={s.modeCard}
          onPress={() => setModalita(modalita === "boss" ? null : "boss")}
          activeOpacity={0.75}
        >
          <View style={[s.modeIcon, { backgroundColor: "#8B000022" }]}>
            <Text style={s.modeEmoji}>💀</Text>
          </View>
          <View style={s.modeText}>
            <Text style={s.modeTitle}>Boss Progressivo</Text>
            <Text style={s.modeSub}>Affronta boss sempre più forti — Lv {bossLivello} attuale</Text>
          </View>
          <Ionicons
            name={modalita === "boss" ? "chevron-up" : "chevron-down"}
            size={norm(16)}
            color="#CC4444"
          />
        </TouchableOpacity>

        {/* Boss panel */}
        {modalita === "boss" && boss && (
          <View style={s.bossPanel}>
            <View style={s.bossHeader}>
              <Text style={s.bossEmoji}>{boss.razza.emoji || "💀"}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.bossNome}>{boss.nome}</Text>
                <Text style={s.bossRazza}>{boss.razza.nome} · {boss.razza.tipo}</Text>
              </View>
              <View style={s.bossLvBadge}>
                <Text style={s.bossLvTxt}>LV {bossLivello}</Text>
              </View>
            </View>

            <View style={s.bossStats}>
              <View style={s.bossStat}><Text style={s.bossStatLbl}>HP</Text><Text style={s.bossStatVal}>{boss.stats.hp}</Text></View>
              <View style={s.bossStat}><Text style={s.bossStatLbl}>FOR</Text><Text style={s.bossStatVal}>{boss.stats.for}</Text></View>
              <View style={s.bossStat}><Text style={s.bossStatLbl}>INT</Text><Text style={s.bossStatVal}>{boss.stats.int}</Text></View>
              <View style={s.bossStat}><Text style={s.bossStatLbl}>VEL</Text><Text style={s.bossStatVal}>{boss.stats.vel}</Text></View>
              <View style={s.bossStat}><Text style={s.bossStatLbl}>COS</Text><Text style={s.bossStatVal}>{boss.stats.cos}</Text></View>
            </View>

            <Text style={s.bossEquipLabel}>{getEquipBossLabel(bossLivello)}</Text>

            <TouchableOpacity style={s.bossBtn} onPress={avviaFightBoss} activeOpacity={0.8}>
              <Ionicons name="skull" size={norm(14)} color="#FF4444" />
              <Text style={s.bossBtnTxt}>AFFRONTA IL BOSS</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Tornei */}
        <TouchableOpacity
          style={s.modeCard}
          onPress={() => setModalita(modalita === "torneo" ? null : "torneo")}
          activeOpacity={0.75}
        >
          <View style={[s.modeIcon, { backgroundColor: GOLD + "18" }]}>
            <Text style={s.modeEmoji}>🏆</Text>
          </View>
          <View style={s.modeText}>
            <Text style={s.modeTitle}>Tornei PvE</Text>
            <Text style={s.modeSub}>5 categorie con quote e premi scalati</Text>
          </View>
          <Ionicons
            name={modalita === "torneo" ? "chevron-up" : "chevron-down"}
            size={norm(16)}
            color={GOLD}
          />
        </TouchableOpacity>

        {/* Lista tier tornei */}
        {modalita === "torneo" && (
          <View style={s.tierList}>
            <Griglia>
            {TIER_TORNEI.map((tier) => {
              const locked = pg.livello < tier.livello_min;
              const attivo = torneo?.tier_id === tier.id;
              return (
                <TouchableOpacity
                  key={tier.id}
                  style={[s.tierCard, { borderColor: attivo ? tier.colore : tier.colore + "33" }, locked && s.tierLocked]}
                  onPress={() => !locked && !torneo && iscriviTorneo(tier)}
                  activeOpacity={locked ? 1 : 0.75}
                >
                  <Text style={[s.tierEmoji]}>{tier.emoji}</Text>
                  <View style={s.tierInfo}>
                    <Text style={[s.tierNome, { color: locked ? DIM2 : tier.colore }]}>{tier.nome}</Text>
                    <Text style={s.tierDesc}>{tier.descrizione}</Text>
                    <View style={s.tierStats}>
                      <Text style={s.tierStat}>🔄 {tier.rounds} turni</Text>
                      <Text style={s.tierStat}>🎟️ {quotaLabel(tier)}</Text>
                      <Text style={s.tierStat}>🏅 {premioLabel(tier)}</Text>
                    </View>
                  </View>
                  {locked && (
                    <View style={s.tierLockBadge}>
                      <Ionicons name="lock-closed" size={norm(12)} color={DIM2} />
                      <Text style={s.tierLockTxt}>Lv {tier.livello_min}</Text>
                    </View>
                  )}
                  {attivo && (
                    <View style={[s.tierActiveBadge, { backgroundColor: tier.colore + "22", borderColor: tier.colore }]}>
                      <Text style={[s.tierActiveTxt, { color: tier.colore }]}>ATTIVO</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
            </Griglia>
          </View>
        )}

      </ScrollView>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────
// STILI
// ─────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  header:      { paddingHorizontal: norm(16), paddingTop: norm(14), paddingBottom: norm(10) },
  headerTitle: { color: GOLD_LT, fontSize: norm(18), fontWeight: "900", letterSpacing: 1 },
  headerSub:   { color: DIM2, fontSize: norm(11), marginTop: norm(2) },

  scroll: { paddingHorizontal: norm(12), paddingBottom: norm(40), gap: norm(10) },

  sectionLabel: { color: DIM2, fontSize: norm(9), fontWeight: "800", letterSpacing: 1.5, marginTop: norm(4) },

  // Torneo attivo box
  torneoAttivoBox:    { backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, padding: norm(14), gap: norm(10) },
  torneoAttivoHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  torneoAttivoTitolo: { color: TEXT, fontSize: norm(13), fontWeight: "800" },
  torneoAttivoRound:  { fontSize: norm(12), fontWeight: "900" },
  roundTrack:         { flexDirection: "row", flexWrap: "wrap", gap: norm(4) },
  roundDot:           { width: norm(10), height: norm(10), borderRadius: norm(5), backgroundColor: DIM },
  btnCombatti:        { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: norm(6), paddingVertical: norm(10), borderRadius: norm(10), borderWidth: 1 },
  btnCombattiTxt:     { fontSize: norm(12), fontWeight: "900", letterSpacing: 1 },
  btnPremio:          { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: norm(6), paddingVertical: norm(10), borderRadius: norm(10), borderWidth: 1 },
  btnPremioTxt:       { fontSize: norm(12), fontWeight: "900", letterSpacing: 1 },
  btnAbbandona:       { alignItems: "center", paddingVertical: norm(6) },
  btnAbbandonaTxt:    { color: DIM2, fontSize: norm(10) },

  // Modalità card
  modeCard:       { flexDirection: "row", alignItems: "center", backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, borderColor: BORDER, padding: norm(14), gap: norm(12) },
  modeCardLocked: { opacity: 0.5 },
  modeIcon:       { width: norm(44), height: norm(44), borderRadius: norm(10), backgroundColor: PANEL, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: BORDER2 },
  modeEmoji:      { fontSize: norm(22) },
  modeText:       { flex: 1 },
  modeTitle:      { color: TEXT, fontSize: norm(13), fontWeight: "800" },
  modeSub:        { color: DIM2, fontSize: norm(11), marginTop: norm(2) },
  wip:            { backgroundColor: RED + "22", paddingHorizontal: norm(6), paddingVertical: norm(2), borderRadius: norm(4), borderWidth: 1, borderColor: RED + "44" },
  wipTxt:         { color: RED, fontSize: norm(8), fontWeight: "800", letterSpacing: 0.5 },

  // Boss panel
  bossPanel:      { backgroundColor: "#0E0508", borderRadius: norm(12), borderWidth: 1, borderColor: "#8B000066", padding: norm(14), gap: norm(10) },
  bossHeader:     { flexDirection: "row", alignItems: "center", gap: norm(10) },
  bossEmoji:      { fontSize: norm(32) },
  bossNome:       { color: "#FF6666", fontSize: norm(13), fontWeight: "900" },
  bossRazza:      { color: DIM2, fontSize: norm(10), marginTop: 1 },
  bossLvBadge:    { backgroundColor: "#8B000033", borderRadius: norm(6), paddingHorizontal: norm(8), paddingVertical: norm(4), borderWidth: 1, borderColor: "#8B0000" },
  bossLvTxt:      { color: "#FF6666", fontSize: norm(11), fontWeight: "900", letterSpacing: 0.5 },
  bossStats:      { flexDirection: "row", flexWrap: "wrap", gap: norm(6) },
  bossStat:       { backgroundColor: "#1A0505", borderRadius: norm(6), paddingHorizontal: norm(8), paddingVertical: norm(4), alignItems: "center", minWidth: norm(44) },
  bossStatLbl:    { color: DIM2, fontSize: norm(8), fontWeight: "700", letterSpacing: 0.5 },
  bossStatVal:    { color: TEXT, fontSize: norm(12), fontWeight: "800" },
  bossEquipLabel: { color: "#8B5050", fontSize: norm(10), fontWeight: "600", textAlign: "center" },
  bossBtn:        { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: norm(8), paddingVertical: norm(12), borderRadius: norm(10), borderWidth: 1, borderColor: "#8B0000", backgroundColor: "#1A0505" },
  bossBtnTxt:     { color: "#FF4444", fontSize: norm(13), fontWeight: "900", letterSpacing: 1 },

  // Tier tornei
  tierList:       { gap: norm(8), paddingLeft: norm(4) },
  tierCard:       { flexDirection: "row", alignItems: "flex-start", backgroundColor: "#0C0C12", borderRadius: norm(10), borderWidth: 1, padding: norm(12), gap: norm(10) },
  tierLocked:     { opacity: 0.45 },
  tierEmoji:      { fontSize: norm(28), lineHeight: norm(34) },
  tierInfo:       { flex: 1, gap: norm(4) },
  tierNome:       { fontSize: norm(13), fontWeight: "800" },
  tierDesc:       { color: DIM2, fontSize: norm(10) },
  tierStats:      { flexDirection: "row", flexWrap: "wrap", gap: norm(8), marginTop: norm(2) },
  tierStat:       { color: DIM2, fontSize: norm(10) },
  tierLockBadge:  { flexDirection: "row", alignItems: "center", gap: norm(3), paddingTop: norm(2) },
  tierLockTxt:    { color: DIM2, fontSize: norm(10) },
  tierActiveBadge:{ paddingHorizontal: norm(6), paddingVertical: norm(3), borderRadius: norm(6), borderWidth: 1 },
  tierActiveTxt:  { fontSize: norm(9), fontWeight: "800", letterSpacing: 0.5 },
});