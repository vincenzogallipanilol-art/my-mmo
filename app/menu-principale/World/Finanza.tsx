import React, { useState, useMemo } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Modal, TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import type { Investimento } from "@/lib/personaggi";
import {
  TASSI_FISSI, TASSI_VAR_RANGE, PERIODI, type Periodo,
  sorteggiaTassoVariabile, calcolaRendimento,
  scadenzaInvestimento, isScaduto, tempoRimasto,
} from "@/lib/data/finanza";
import { formatNum, formatFull } from "@/components/Condivisi/Formulario";
import { ARGENTO_PER_ORO } from "@/lib/personaggi";
import { norm, useOrizzontale } from "@/src/schermo";
import { DueColonne, FinestraScorrevole } from "@/components/UI/Adattivi";


const BG      = "#0A0A0A";
const PANEL   = "#111111";
const PANEL2  = "#161616";
const GOLD    = "#D4AF37";
const GOLD_LT = "#F0D060";
const BORDER  = "rgba(212,175,55,0.25)";
const TEXT    = "#F5F5F5";
const DIM     = "#666";
const DIM2    = "#999";
const VERDE   = "#27AE60";
const VERDE_LT= "#2ECC71";
const ROSSO   = "#E74C3C";
const DIAM    = "#4FC3F7";
const VIOLA   = "#9B59B6";

type Tab = "investimenti" | "banca" | "borsa";

// ── Genera un ID univoco leggero ───────────────────────────────
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export default function Finanza() {
  const orizzontale = useOrizzontale();
  const { personaggio, aggiornaStat } = useAuth();
  const [tab, setTab]                 = useState<Tab>("investimenti");
  const [showNuovo, setShowNuovo]     = useState(false);
  const [tipoFondo, setTipoFondo]     = useState<"fisso" | "variabile">("fisso");
  const [valuta, setValuta]           = useState<"oro" | "diamanti">("oro");
  const [periodo, setPeriodo]         = useState<Periodo>(15);
  const [importoInput, setImportoInput] = useState("");
  const [salvando, setSalvando]       = useState(false);

  // Banca
  const [showDeposita, setShowDeposita] = useState(false);
  const [showPreleva,  setShowPreleva]  = useState(false);
  const [bancaInput,   setBancaInput]   = useState("");
  const [bancaValuta,  setBancaValuta]  = useState<"argento" | "oro" | "diamanti">("argento");

  if (!personaggio) return null;
  const p = personaggio;

  const investimenti: Investimento[] = p.investimenti ?? [];
  const bancaArgento  = p.banca_argento  ?? 0;
  const bancaOro      = p.banca_oro      ?? 0;
  const bancaDiamanti = p.banca_diamanti ?? 0;

  // p.oro/p.argento/p.diamanti sono già ridotti quando si apre un investimento
  // o si deposita in banca → nessuna doppia sottrazione
  const argentoLibero = p.argento   ?? 0;
  const oroLibero     = p.oro       ?? 0;
  const diamLiberi    = p.diamanti  ?? 0;

  // Solo per display "bloccato in investimenti" (informativo, non sottratto dal saldo)
  function investimentiBloccati(v: "oro" | "diamanti"): number {
    return investimenti
      .filter(i => i.valuta === v && !i.ritirato)
      .reduce((s, i) => s + i.importo, 0);
  }

  // ── Investimento attivo selezionato per il dettaglio ──────
  const [selInv, setSelInv] = useState<Investimento | null>(null);

  // ── Preview tasso nel form ────────────────────────────────
  const tassoPreview = useMemo(() => {
    if (tipoFondo === "fisso") return TASSI_FISSI[periodo];
    const [min, max] = TASSI_VAR_RANGE[periodo];
    return `${min}–${max}`;
  }, [tipoFondo, periodo]);

  const importoNum = parseInt(importoInput, 10) || 0;
  const rendimentoPreview = tipoFondo === "fisso"
    ? calcolaRendimento(importoNum, TASSI_FISSI[periodo])
    : null; // variabile non si può prevedere

  // ── APRI INVESTIMENTO ─────────────────────────────────────
  async function apriInvestimento() {
    if (importoNum <= 0) { Alert.alert("Importo non valido"); return; }
    const disponibile = valuta === "oro" ? oroLibero : diamLiberi;
    if (importoNum > disponibile) {
      Alert.alert("Fondi insufficienti", `Hai solo ${formatFull(disponibile)} ${valuta === "oro" ? "Oro" : "💎"} disponibili.`);
      return;
    }
    setSalvando(true);
    try {
      const tasso = tipoFondo === "fisso"
        ? TASSI_FISSI[periodo]
        : sorteggiaTassoVariabile(periodo);

      const nuovoInv: Investimento = {
        id: genId(),
        tipo: tipoFondo,
        valuta,
        importo: importoNum,
        tasso_perc: tasso,
        periodo_giorni: periodo,
        started_at: Date.now(),
        completato: false,
        ritirato: false,
      };

      const nuovaLista = [...investimenti, nuovoInv];
      const updates: any = { investimenti: nuovaLista };
      // I fondi vengono "bloccati" — non si sottraggono dal saldo visibile,
      // ma vengono tracciati come investimenti. La sottrazione avviene al ritiro
      // (dove si restituisce importo + rendimento). Per bloccarli subito:
      if (valuta === "oro") {
        updates.oro = (p.oro ?? 0) - importoNum;
      } else {
        updates.diamanti = (p.diamanti ?? 0) - importoNum;
      }

      await aggiornaStat(updates);
      setImportoInput("");
      setShowNuovo(false);
      Alert.alert(
        "✅ Investimento aperto",
        `${formatFull(importoNum)} ${valuta === "oro" ? "Oro" : "💎"} investiti.\n` +
        `Tasso: ${tasso}% · Scadenza: ${periodo} giorni`
      );
    } catch { Alert.alert("Errore", "Transazione fallita."); }
    finally { setSalvando(false); }
  }

  // ── RITIRA INVESTIMENTO ───────────────────────────────────
  async function ritiraInvestimento(inv: Investimento) {
    if (!isScaduto(inv.started_at, inv.periodo_giorni)) {
      Alert.alert("Non ancora scaduto", `Scade tra: ${tempoRimasto(inv.started_at, inv.periodo_giorni)}`);
      return;
    }
    const rendimento = calcolaRendimento(inv.importo, inv.tasso_perc);
    const totale     = inv.importo + rendimento;
    setSalvando(true);
    try {
      const nuovaLista = investimenti.map(i =>
        i.id === inv.id ? { ...i, completato: true, ritirato: true } : i
      );
      const updates: any = { investimenti: nuovaLista };
      if (inv.valuta === "oro")      updates.oro      = (p.oro      ?? 0) + totale;
      else                           updates.diamanti  = (p.diamanti ?? 0) + totale;
      await aggiornaStat(updates);
      setSelInv(null);
      Alert.alert("💰 Ritiro completato", `Hai ricevuto:\n${formatFull(inv.importo)} + ${formatFull(rendimento)} = ${formatFull(totale)} ${inv.valuta === "oro" ? "Oro" : "💎"}`);
    } catch { Alert.alert("Errore", "Ritiro fallito."); }
    finally { setSalvando(false); }
  }

  // ── DEPOSITA IN BANCA ─────────────────────────────────────
  async function depositaBanca() {
    const val = parseInt(bancaInput, 10);
    if (!val || val <= 0) { Alert.alert("Importo non valido"); return; }
    const disponibile = bancaValuta === "argento" ? argentoLibero
                      : bancaValuta === "oro"     ? oroLibero
                      : diamLiberi;
    if (val > disponibile) {
      Alert.alert("Fondi insufficienti", `Hai solo ${formatFull(disponibile)} disponibili.`);
      return;
    }
    try {
      const updates: any = {};
      if (bancaValuta === "argento") {
        updates.argento       = argentoLibero - val;
        updates.banca_argento = bancaArgento + val;
      } else if (bancaValuta === "oro") {
        updates.oro      = oroLibero - val;
        updates.banca_oro = bancaOro + val;
      } else {
        updates.diamanti      = diamLiberi - val;
        updates.banca_diamanti = bancaDiamanti + val;
      }
      await aggiornaStat(updates);
      setBancaInput("");
      setShowDeposita(false);
      const icon = bancaValuta === "argento" ? "🥈" : bancaValuta === "oro" ? "🪙" : "💎";
      Alert.alert("🏦 Deposito effettuato", `${formatFull(val)} ${icon} depositati in banca.`);
    } catch { Alert.alert("Errore operazione bancaria."); }
  }

  // ── PRELEVA DALLA BANCA ───────────────────────────────────
  async function prelevaBanca() {
    const val = parseInt(bancaInput, 10);
    if (!val || val <= 0) { Alert.alert("Importo non valido"); return; }
    const inBanca = bancaValuta === "argento" ? bancaArgento
                  : bancaValuta === "oro"     ? bancaOro
                  : bancaDiamanti;
    if (val > inBanca) {
      Alert.alert("Saldo insufficiente", `Hai ${formatFull(inBanca)} in banca.`);
      return;
    }
    try {
      const updates: any = {};
      if (bancaValuta === "argento") {
        updates.argento       = argentoLibero + val;
        updates.banca_argento = bancaArgento - val;
      } else if (bancaValuta === "oro") {
        updates.oro      = oroLibero + val;
        updates.banca_oro = bancaOro - val;
      } else {
        updates.diamanti      = diamLiberi + val;
        updates.banca_diamanti = bancaDiamanti - val;
      }
      await aggiornaStat(updates);
      setBancaInput("");
      setShowPreleva(false);
      const icon = bancaValuta === "argento" ? "🥈" : bancaValuta === "oro" ? "🪙" : "💎";
      Alert.alert("✅ Prelievo completato", `${formatFull(val)} ${icon} ritirati dalla banca.`);
    } catch { Alert.alert("Errore operazione bancaria."); }
  }

  // ── Investimenti attivi / storici ─────────────────────────
  const attivi    = investimenti.filter(i => !i.ritirato);
  const completati = investimenti.filter(i => i.ritirato);

  return (
    <View style={s.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: norm(40) }} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={[s.header, orizzontale && { paddingVertical: norm(4) }]}>
          <View>
            <Text style={s.headerTitle}>📈 Finanza</Text>
            <Text style={s.headerSub}>Investimenti · Banca · Gestione capitali</Text>
          </View>
          <View style={s.saldi}>
            <View style={s.saldoChip}>
              <Text style={s.saldoIcon}>🥈</Text>
              <Text style={s.saldoVal}>{formatNum(argentoLibero)}</Text>
            </View>
            <View style={s.saldoChip}>
              <Text style={s.saldoIcon}>🪙</Text>
              <Text style={[s.saldoVal, { color: GOLD_LT }]}>{formatNum(oroLibero)}</Text>
            </View>
            <View style={s.saldoChip}>
              <Text style={s.saldoIcon}>💎</Text>
              <Text style={[s.saldoVal, { color: DIAM }]}>{formatNum(diamLiberi)}</Text>
            </View>
          </View>
        </View>

        {/* Tabs */}
        <View style={s.tabRow}>
          {([["investimenti", "📈 Fondi"], ["banca", "🏦 Banca"], ["borsa", "📊 Borsa"]] as const).map(([t, label]) => (
            <TouchableOpacity key={t} style={[s.tabBtn, tab === t && s.tabBtnActive]} onPress={() => setTab(t)}>
              <Text style={[s.tabTxt, tab === t && s.tabTxtActive]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── TAB INVESTIMENTI ── */}
        {tab === "investimenti" && (
          <View style={s.section}>

            {/* Riepilogo bloccato */}
            {(investimentiBloccati("oro") > 0 || investimentiBloccati("diamanti") > 0) && (
              <View style={s.bloccatoBox}>
                <Ionicons name="lock-closed" size={norm(12)} color={GOLD} />
                <Text style={s.bloccatoTxt}>
                  Bloccato: {investimentiBloccati("oro") > 0 ? `${formatNum(investimentiBloccati("oro"))} 🪙 ` : ""}
                  {investimentiBloccati("diamanti") > 0 ? `${formatNum(investimentiBloccati("diamanti"))} 💎` : ""}
                </Text>
              </View>
            )}

            {/* Pulsante nuovo */}
            <TouchableOpacity style={s.btnNuovo} onPress={() => setShowNuovo(true)} activeOpacity={0.8}>
              <Ionicons name="add-circle" size={norm(16)} color={GOLD} />
              <Text style={s.btnNuovoTxt}>APRI NUOVO FONDO</Text>
            </TouchableOpacity>

            {/* Tassi di riferimento */}
            <Text style={s.sectionLabel}>TASSI DI RIFERIMENTO</Text>
            <View style={s.tassiGrid}>
              {PERIODI.map(gg => (
                <View key={gg} style={s.tassoCard}>
                  <Text style={s.tassoGg}>{gg}gg</Text>
                  <View style={s.tassoRow}>
                    <Text style={[s.tassoVal, { color: VERDE_LT }]}>Fisso {TASSI_FISSI[gg]}%</Text>
                  </View>
                  <View style={s.tassoRow}>
                    <Text style={[s.tassoVal, { color: VIOLA }]}>
                      Var {TASSI_VAR_RANGE[gg][0]}–{TASSI_VAR_RANGE[gg][1]}%
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Investimenti attivi */}
            {attivi.length > 0 && (
              <>
                <Text style={s.sectionLabel}>POSIZIONI APERTE</Text>
                {attivi.map(inv => {
                  const scaduto = isScaduto(inv.started_at, inv.periodo_giorni);
                  const rc = inv.valuta === "oro" ? GOLD : DIAM;
                  const rend = calcolaRendimento(inv.importo, inv.tasso_perc);
                  return (
                    <TouchableOpacity
                      key={inv.id}
                      style={[s.invCard, { borderColor: scaduto ? VERDE_LT + "88" : rc + "44" }]}
                      onPress={() => setSelInv(inv)}
                      activeOpacity={0.8}
                    >
                      <View style={s.invTop}>
                        <View style={[s.invBadge, { backgroundColor: inv.tipo === "fisso" ? VERDE + "22" : VIOLA + "22" }]}>
                          <Text style={[s.invBadgeTxt, { color: inv.tipo === "fisso" ? VERDE_LT : VIOLA }]}>
                            {inv.tipo === "fisso" ? "FISSO" : "VAR"}
                          </Text>
                        </View>
                        <Text style={s.invPeriodo}>{inv.periodo_giorni}gg</Text>
                        {scaduto && (
                          <View style={s.invProntoChip}>
                            <Text style={s.invProntoTxt}>✓ PRONTO</Text>
                          </View>
                        )}
                      </View>
                      <View style={s.invBody}>
                        <View style={{ flex: 1 }}>
                          <Text style={[s.invImporto, { color: rc }]}>
                            {formatNum(inv.importo)} {inv.valuta === "oro" ? "🪙" : "💎"}
                          </Text>
                          <Text style={s.invTasso}>Tasso: {inv.tasso_perc}% → +{formatNum(rend)}</Text>
                        </View>
                        <View style={{ alignItems: "flex-end" }}>
                          <Text style={s.invTempoLabel}>Scadenza</Text>
                          <Text style={[s.invTempo, { color: scaduto ? VERDE_LT : DIM2 }]}>
                            {scaduto ? "🟢 Ritira!" : tempoRimasto(inv.started_at, inv.periodo_giorni)}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}

            {attivi.length === 0 && (
              <View style={s.emptyBox}>
                <Text style={s.emptyIcon}>📊</Text>
                <Text style={s.emptyTxt}>Nessuna posizione aperta</Text>
                <Text style={s.emptySub}>Apri un fondo per far lavorare i tuoi capitali</Text>
              </View>
            )}
          </View>
        )}

        {/* ── TAB BANCA ── */}
        {tab === "banca" && (
          <View style={s.section}>

            <View style={s.bancaInfo}>
              <Ionicons name="information-circle-outline" size={norm(13)} color={DIM2} />
              <Text style={s.bancaInfoTxt}>
                I fondi in banca sono utilizzabili nel Mercato ma non direttamente con gli NPC. Per usarli con i mercanti devi prima prelevarli.
              </Text>
            </View>

            {/* Saldi banca */}
            <View style={s.bancaSaldi}>
              <View style={s.bancaSaldoCard}>
                <Text style={s.bancaSaldoIcon}>🥈</Text>
                <Text style={s.bancaSaldoBig}>{formatNum(bancaArgento)}</Text>
                <Text style={s.bancaSaldoLabel}>Argento</Text>
              </View>
              <View style={s.bancaSaldoCard}>
                <Text style={s.bancaSaldoIcon}>🪙</Text>
                <Text style={[s.bancaSaldoBig, { color: GOLD_LT }]}>{formatNum(bancaOro)}</Text>
                <Text style={s.bancaSaldoLabel}>Oro</Text>
              </View>
              <View style={s.bancaSaldoCard}>
                <Text style={s.bancaSaldoIcon}>💎</Text>
                <Text style={[s.bancaSaldoBig, { color: DIAM }]}>{formatNum(bancaDiamanti)}</Text>
                <Text style={s.bancaSaldoLabel}>Diamanti</Text>
              </View>
            </View>

            {/* Valuta selector */}
            <Text style={s.sectionLabel}>VALUTA</Text>
            <View style={s.valutaToggle}>
              {(["argento", "oro", "diamanti"] as const).map(v => (
                <TouchableOpacity
                  key={v}
                  style={[s.valutaBtn, bancaValuta === v && s.valutaBtnActive]}
                  onPress={() => setBancaValuta(v)}
                >
                  <Text style={[s.valutaBtnTxt, bancaValuta === v && { color: GOLD_LT }]}>
                    {v === "argento" ? "🥈" : v === "oro" ? "🪙" : "💎"}
                    {" "}{v.charAt(0).toUpperCase() + v.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Azioni */}
            <View style={s.bancaAzioni}>
              <TouchableOpacity style={[s.bancaBtn, { borderColor: VERDE + "55" }]} onPress={() => { setBancaInput(""); setShowDeposita(true); }}>
                <Ionicons name="arrow-down-circle" size={norm(18)} color={VERDE_LT} />
                <Text style={[s.bancaBtnTxt, { color: VERDE_LT }]}>DEPOSITA</Text>
                <Text style={s.bancaBtnSub}>
                  Disponibile: {formatNum(bancaValuta === "argento" ? argentoLibero : bancaValuta === "oro" ? oroLibero : diamLiberi)}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.bancaBtn, { borderColor: GOLD + "55" }]} onPress={() => { setBancaInput(""); setShowPreleva(true); }}>
                <Ionicons name="arrow-up-circle" size={norm(18)} color={GOLD_LT} />
                <Text style={[s.bancaBtnTxt, { color: GOLD_LT }]}>PRELEVA</Text>
                <Text style={s.bancaBtnSub}>
                  In banca: {formatNum(bancaValuta === "argento" ? bancaArgento : bancaValuta === "oro" ? bancaOro : bancaDiamanti)}
                </Text>
              </TouchableOpacity>
            </View>

          </View>
        )}

        {/* ── TAB BORSA ── */}
        {tab === "borsa" && (
          <View style={s.section}>
            <View style={{ alignItems: "center", paddingVertical: norm(60), gap: norm(14) }}>
              <Text style={{ fontSize: norm(48) }}>📊</Text>
              <Text style={{ color: GOLD_LT, fontSize: norm(15), fontWeight: "900", letterSpacing: 1.5 }}>BORSA VALORI</Text>
              <Text style={{ color: DIM2, fontSize: norm(11), textAlign: "center", lineHeight: norm(18), paddingHorizontal: norm(20) }}>
                Le quotazioni di mercato e il trading di asset saranno disponibili in un prossimo aggiornamento.
              </Text>
              <View style={{ backgroundColor: GOLD + "18", borderRadius: norm(10), borderWidth: 1, borderColor: GOLD + "44", paddingVertical: norm(10), paddingHorizontal: norm(20), marginTop: norm(6) }}>
                <Text style={{ color: GOLD, fontSize: norm(11), fontWeight: "900", letterSpacing: 1 }}>🚧 WORK IN PROGRESS</Text>
              </View>
            </View>
          </View>
        )}

      </ScrollView>

      {/* ════ MODAL NUOVO INVESTIMENTO ════ */}
      <Modal visible={showNuovo} transparent animationType="slide" onRequestClose={() => setShowNuovo(false)}>
        <View style={m.overlay}>
          <FinestraScorrevole larga>
          <View style={m.box}>
            <View style={m.hdr}>
              <Text style={m.title}>📈 NUOVO FONDO</Text>
              <TouchableOpacity onPress={() => setShowNuovo(false)}>
                <Ionicons name="close" size={norm(20)} color={DIM2} />
              </TouchableOpacity>
            </View>

            <DueColonne>
            <>
            {/* Tipo fondo */}
            <Text style={m.label}>TIPO</Text>
            <View style={m.toggleRow}>
              {(["fisso", "variabile"] as const).map(t => (
                <TouchableOpacity
                  key={t}
                  style={[m.toggleBtn, tipoFondo === t && m.toggleActive]}
                  onPress={() => setTipoFondo(t)}
                >
                  <Text style={[m.toggleTxt, tipoFondo === t && { color: GOLD_LT }]}>
                    {t === "fisso" ? "🔒 Fisso" : "📊 Variabile"}
                  </Text>
                  <Text style={m.toggleSub}>
                    {t === "fisso" ? "Rendimento garantito" : "Rendimento casuale"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Valuta */}
            <Text style={m.label}>VALUTA</Text>
            <View style={m.toggleRow}>
              {(["oro", "diamanti"] as const).map(v => (
                <TouchableOpacity
                  key={v}
                  style={[m.toggleBtn, valuta === v && m.toggleActive]}
                  onPress={() => setValuta(v)}
                >
                  <Text style={[m.toggleTxt, valuta === v && { color: GOLD_LT }]}>
                    {v === "oro" ? "🪙 Oro" : "💎 Diamanti"}
                  </Text>
                  <Text style={m.toggleSub}>
                    Disponibile: {formatNum(v === "oro" ? oroLibero : diamLiberi)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Periodo */}
            <Text style={m.label}>DURATA</Text>
            <View style={m.periodoRow}>
              {PERIODI.map(gg => (
                <TouchableOpacity
                  key={gg}
                  style={[m.periodoBtn, periodo === gg && m.periodoBtnActive]}
                  onPress={() => setPeriodo(gg)}
                >
                  <Text style={[m.periodoBtnTxt, periodo === gg && { color: GOLD_LT }]}>{gg}gg</Text>
                  <Text style={[m.periodoTasso, { color: tipoFondo === "fisso" ? VERDE_LT : VIOLA }]}>
                    {tipoFondo === "fisso"
                      ? `+${TASSI_FISSI[gg]}%`
                      : `${TASSI_VAR_RANGE[gg][0]}–${TASSI_VAR_RANGE[gg][1]}%`
                    }
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            </>
            <>
            {/* Importo */}
            <Text style={m.label}>IMPORTO</Text>
            <View style={m.inputRow}>
              <TextInput
                style={m.input}
                placeholder={`min. 1 ${valuta === "oro" ? "Oro" : "💎"}`}
                placeholderTextColor={DIM}
                keyboardType="numeric"
                value={importoInput}
                onChangeText={setImportoInput}
              />
              <TouchableOpacity
                style={m.maxBtn}
                onPress={() => setImportoInput(String(valuta === "oro" ? oroLibero : diamLiberi))}
              >
                <Text style={m.maxBtnTxt}>MAX</Text>
              </TouchableOpacity>
            </View>

            {/* Preview rendimento */}
            <View style={m.previewBox}>
              <Text style={m.previewLabel}>Rendimento stimato:</Text>
              <Text style={m.previewVal}>
                {importoNum > 0
                  ? tipoFondo === "fisso"
                    ? `+${formatFull(rendimentoPreview ?? 0)} (${TASSI_FISSI[periodo]}%)`
                    : `+${formatFull(calcolaRendimento(importoNum, TASSI_VAR_RANGE[periodo][0]))}–${formatFull(calcolaRendimento(importoNum, TASSI_VAR_RANGE[periodo][1]))}`
                  : "—"
                }
              </Text>
              {importoNum > 0 && (
                <Text style={m.previewTotale}>
                  Totale al ritiro: {tipoFondo === "fisso"
                    ? formatFull(importoNum + (rendimentoPreview ?? 0))
                    : `${formatFull(importoNum + calcolaRendimento(importoNum, TASSI_VAR_RANGE[periodo][0]))}–${formatFull(importoNum + calcolaRendimento(importoNum, TASSI_VAR_RANGE[periodo][1]))}`
                  }
                </Text>
              )}
            </View>

            <TouchableOpacity
              style={[m.btnConf, (salvando || importoNum <= 0) && { opacity: 0.4 }]}
              onPress={apriInvestimento}
              disabled={salvando || importoNum <= 0}
            >
              <Text style={m.btnConfTxt}>
                {salvando ? "Apertura…" : `⚡ APRI FONDO — ${periodo} giorni`}
              </Text>
            </TouchableOpacity>
            </>
            </DueColonne>
          </View>
          </FinestraScorrevole>
        </View>
      </Modal>

      {/* ════ MODAL DETTAGLIO INVESTIMENTO ════ */}
      <Modal visible={!!selInv} transparent animationType="fade" onRequestClose={() => setSelInv(null)}>
        <View style={m.overlay}>
          <FinestraScorrevole>
          {selInv && (() => {
            const scaduto = isScaduto(selInv.started_at, selInv.periodo_giorni);
            const rend    = calcolaRendimento(selInv.importo, selInv.tasso_perc);
            const rc      = selInv.valuta === "oro" ? GOLD : DIAM;
            return (
              <View style={m.box}>
                <View style={m.hdr}>
                  <Text style={m.title}>📋 DETTAGLIO FONDO</Text>
                  <TouchableOpacity onPress={() => setSelInv(null)}>
                    <Ionicons name="close" size={norm(20)} color={DIM2} />
                  </TouchableOpacity>
                </View>
                <View style={m.detailRow}><Text style={m.detailLabel}>Tipo</Text><Text style={m.detailVal}>{selInv.tipo === "fisso" ? "🔒 Fisso" : "📊 Variabile"}</Text></View>
                <View style={m.detailRow}><Text style={m.detailLabel}>Valuta</Text><Text style={m.detailVal}>{selInv.valuta === "oro" ? "🪙 Oro" : "💎 Diamanti"}</Text></View>
                <View style={m.detailRow}><Text style={m.detailLabel}>Importo</Text><Text style={[m.detailVal, { color: rc }]}>{formatFull(selInv.importo)}</Text></View>
                <View style={m.detailRow}><Text style={m.detailLabel}>Tasso</Text><Text style={[m.detailVal, { color: VERDE_LT }]}>{selInv.tasso_perc}%</Text></View>
                <View style={m.detailRow}><Text style={m.detailLabel}>Rendimento</Text><Text style={[m.detailVal, { color: VERDE_LT }]}>+{formatFull(rend)}</Text></View>
                <View style={m.detailRow}><Text style={m.detailLabel}>Totale ritiro</Text><Text style={[m.detailVal, { color: GOLD_LT }]}>{formatFull(selInv.importo + rend)}</Text></View>
                <View style={m.detailRow}><Text style={m.detailLabel}>Durata</Text><Text style={m.detailVal}>{selInv.periodo_giorni} giorni</Text></View>
                <View style={m.detailRow}>
                  <Text style={m.detailLabel}>Scadenza</Text>
                  <Text style={[m.detailVal, { color: scaduto ? VERDE_LT : DIM2 }]}>
                    {scaduto ? "🟢 Pronto" : tempoRimasto(selInv.started_at, selInv.periodo_giorni)}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[m.btnConf, !scaduto && { opacity: 0.4 }, { marginTop: norm(16) }]}
                  onPress={() => ritiraInvestimento(selInv)}
                  disabled={!scaduto || salvando}
                >
                  <Text style={m.btnConfTxt}>
                    {!scaduto ? `⏳ Ritira tra ${tempoRimasto(selInv.started_at, selInv.periodo_giorni)}` : "💰 RITIRA ORA"}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })()}
          </FinestraScorrevole>
        </View>
      </Modal>

      {/* ════ MODAL DEPOSITA ════ */}
      <Modal visible={showDeposita} transparent animationType="slide" onRequestClose={() => setShowDeposita(false)}>
        <View style={m.overlay}>
          <FinestraScorrevole>
          <View style={m.box}>
            <View style={m.hdr}>
              <Text style={m.title}>🏦 DEPOSITA</Text>
              <TouchableOpacity onPress={() => setShowDeposita(false)}>
                <Ionicons name="close" size={norm(20)} color={DIM2} />
              </TouchableOpacity>
            </View>
            <Text style={m.subNote}>
              Disponibile:{" "}
              {formatFull(bancaValuta === "argento" ? argentoLibero : bancaValuta === "oro" ? oroLibero : diamLiberi)}{" "}
              {bancaValuta === "argento" ? "🥈" : bancaValuta === "oro" ? "🪙" : "💎"}
            </Text>
            <TextInput
              style={m.input}
              placeholder="Importo da depositare"
              placeholderTextColor={DIM}
              keyboardType="numeric"
              value={bancaInput}
              onChangeText={setBancaInput}
            />
            <TouchableOpacity style={m.btnConf} onPress={depositaBanca}>
              <Text style={m.btnConfTxt}>⬇️ DEPOSITA</Text>
            </TouchableOpacity>
          </View>
          </FinestraScorrevole>
        </View>
      </Modal>

      {/* ════ MODAL PRELEVA ════ */}
      <Modal visible={showPreleva} transparent animationType="slide" onRequestClose={() => setShowPreleva(false)}>
        <View style={m.overlay}>
          <FinestraScorrevole>
          <View style={m.box}>
            <View style={m.hdr}>
              <Text style={m.title}>🏦 PRELEVA</Text>
              <TouchableOpacity onPress={() => setShowPreleva(false)}>
                <Ionicons name="close" size={norm(20)} color={DIM2} />
              </TouchableOpacity>
            </View>
            <Text style={m.subNote}>
              In banca:{" "}
              {formatFull(bancaValuta === "argento" ? bancaArgento : bancaValuta === "oro" ? bancaOro : bancaDiamanti)}{" "}
              {bancaValuta === "argento" ? "🥈" : bancaValuta === "oro" ? "🪙" : "💎"}
            </Text>
            <TextInput
              style={m.input}
              placeholder="Importo da prelevare"
              placeholderTextColor={DIM}
              keyboardType="numeric"
              value={bancaInput}
              onChangeText={setBancaInput}
            />
            <TouchableOpacity style={m.btnConf} onPress={prelevaBanca}>
              <Text style={m.btnConfTxt}>⬆️ PRELEVA</Text>
            </TouchableOpacity>
          </View>
          </FinestraScorrevole>
        </View>
      </Modal>

    </View>
  );
}

const s = StyleSheet.create({
  container:      { flex: 1, backgroundColor: BG },
  header:         { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: norm(16), paddingBottom: norm(10) },
  headerTitle:    { color: GOLD_LT, fontSize: norm(16), fontWeight: "900", letterSpacing: 1 },
  headerSub:      { color: DIM2, fontSize: norm(10), marginTop: 2 },
  saldi:          { flexDirection: "row", gap: norm(6) },
  saldoChip:      { alignItems: "center", backgroundColor: PANEL2, borderRadius: norm(8), paddingHorizontal: norm(8), paddingVertical: norm(4), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)" },
  saldoIcon:      { fontSize: norm(12) },
  saldoVal:       { color: TEXT, fontSize: norm(9), fontWeight: "800" },
  tabRow:         { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)", marginBottom: norm(8) },
  tabBtn:         { flex: 1, paddingVertical: norm(11), alignItems: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabBtnActive:   { borderBottomColor: GOLD },
  tabTxt:         { color: DIM2, fontSize: norm(11), fontWeight: "800", letterSpacing: 0.5 },
  tabTxtActive:   { color: GOLD_LT },
  section:        { paddingHorizontal: norm(14), gap: norm(10) },
  sectionLabel:   { color: DIM, fontSize: norm(8), fontWeight: "900", letterSpacing: 2, marginTop: norm(10), marginBottom: norm(4) },
  bloccatoBox:    { flexDirection: "row", alignItems: "center", gap: norm(6), backgroundColor: GOLD + "12", borderRadius: norm(8), borderWidth: 1, borderColor: GOLD + "40", padding: norm(10) },
  bloccatoTxt:    { color: GOLD, fontSize: norm(10), fontWeight: "700" },
  btnNuovo:       { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: norm(8), backgroundColor: GOLD + "18", borderRadius: norm(12), borderWidth: 1, borderColor: GOLD + "55", paddingVertical: norm(14) },
  btnNuovoTxt:    { color: GOLD_LT, fontSize: norm(12), fontWeight: "900", letterSpacing: 1 },
  tassiGrid:      { flexDirection: "row", gap: norm(8) },
  tassoCard:      { flex: 1, backgroundColor: PANEL, borderRadius: norm(10), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", padding: norm(10), alignItems: "center", gap: norm(4) },
  tassoGg:        { color: GOLD_LT, fontSize: norm(13), fontWeight: "900" },
  tassoRow:       { alignItems: "center" },
  tassoVal:       { fontSize: norm(9), fontWeight: "700" },
  invCard:        { backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, padding: norm(14), gap: norm(8) },
  invTop:         { flexDirection: "row", alignItems: "center", gap: norm(8) },
  invBadge:       { borderRadius: norm(6), paddingHorizontal: norm(8), paddingVertical: norm(3) },
  invBadgeTxt:    { fontSize: norm(8), fontWeight: "900", letterSpacing: 1 },
  invPeriodo:     { color: DIM2, fontSize: norm(10), fontWeight: "700" },
  invProntoChip:  { marginLeft: "auto", backgroundColor: VERDE + "22", borderRadius: norm(8), paddingHorizontal: norm(8), paddingVertical: norm(3), borderWidth: 1, borderColor: VERDE + "55" },
  invProntoTxt:   { color: VERDE_LT, fontSize: norm(8), fontWeight: "900" },
  invBody:        { flexDirection: "row", alignItems: "center" },
  invImporto:     { fontSize: norm(14), fontWeight: "900" },
  invTasso:       { color: DIM2, fontSize: norm(9), marginTop: 2 },
  invTempoLabel:  { color: DIM2, fontSize: norm(8), fontWeight: "700" },
  invTempo:       { fontSize: norm(12), fontWeight: "900" },
  emptyBox:       { alignItems: "center", paddingVertical: norm(40), gap: norm(8) },
  emptyIcon:      { fontSize: norm(36) },
  emptyTxt:       { color: DIM2, fontSize: norm(13), fontWeight: "700" },
  emptySub:       { color: DIM, fontSize: norm(11), textAlign: "center" },
  bancaInfo:      { flexDirection: "row", alignItems: "flex-start", gap: norm(8), backgroundColor: "#1A1A2A", borderRadius: norm(10), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", padding: norm(12) },
  bancaInfoTxt:   { flex: 1, color: DIM2, fontSize: norm(10), lineHeight: norm(16) },
  bancaSaldi:     { flexDirection: "row", gap: norm(10) },
  bancaSaldoCard: { flex: 1, backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, borderColor: BORDER, padding: norm(14), alignItems: "center", gap: norm(4) },
  bancaSaldoIcon: { fontSize: norm(24) },
  bancaSaldoBig:  { color: TEXT, fontSize: norm(18), fontWeight: "900" },
  bancaSaldoLabel:{ color: DIM2, fontSize: norm(9), fontWeight: "700" },
  valutaToggle:   { flexDirection: "row", gap: norm(8) },
  valutaBtn:      { flex: 1, backgroundColor: PANEL, borderRadius: norm(10), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", paddingVertical: norm(10), alignItems: "center" },
  valutaBtnActive:{ borderColor: GOLD + "55", backgroundColor: GOLD + "12" },
  valutaBtnTxt:   { color: DIM2, fontSize: norm(11), fontWeight: "700" },
  bancaAzioni:    { flexDirection: "row", gap: norm(10) },
  bancaBtn:       { flex: 1, backgroundColor: PANEL, borderRadius: norm(12), borderWidth: 1, paddingVertical: norm(16), alignItems: "center", gap: norm(6) },
  bancaBtnTxt:    { fontSize: norm(11), fontWeight: "900", letterSpacing: 0.5 },
  bancaBtnSub:    { color: DIM2, fontSize: norm(9) },
});

const m = StyleSheet.create({
  overlay:      { flex: 1, backgroundColor: "rgba(0,0,0,0.88)", justifyContent: "center", padding: norm(16) },
  box:          { backgroundColor: PANEL, borderRadius: norm(16), borderWidth: 1, borderColor: BORDER, padding: norm(20), gap: norm(12) },
  hdr:          { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title:        { color: GOLD_LT, fontSize: norm(15), fontWeight: "900", letterSpacing: 1 },
  label:        { color: DIM2, fontSize: norm(9), fontWeight: "900", letterSpacing: 1.5 },
  subNote:      { color: DIM2, fontSize: norm(11), textAlign: "center" },
  toggleRow:    { flexDirection: "row", gap: norm(8) },
  toggleBtn:    { flex: 1, backgroundColor: PANEL2, borderRadius: norm(10), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", padding: norm(12), alignItems: "center", gap: norm(4) },
  toggleActive: { borderColor: GOLD + "55", backgroundColor: GOLD + "12" },
  toggleTxt:    { color: DIM2, fontSize: norm(11), fontWeight: "800" },
  toggleSub:    { color: DIM, fontSize: norm(8) },
  periodoRow:   { flexDirection: "row", gap: norm(6) },
  periodoBtn:   { flex: 1, backgroundColor: PANEL2, borderRadius: norm(8), borderWidth: 1, borderColor: "rgba(255,255,255,0.06)", paddingVertical: norm(8), alignItems: "center", gap: norm(3) },
  periodoBtnActive: { borderColor: GOLD + "55", backgroundColor: GOLD + "12" },
  periodoBtnTxt:{ color: DIM2, fontSize: norm(11), fontWeight: "800" },
  periodoTasso: { fontSize: norm(8), fontWeight: "700" },
  inputRow:     { flexDirection: "row", gap: norm(8), alignItems: "center" },
  input:        { flex: 1, minWidth: 0, backgroundColor: "#000", borderRadius: norm(8), borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", color: TEXT, fontSize: norm(14), paddingVertical: norm(10), paddingHorizontal: norm(12) },
  maxBtn:       { backgroundColor: GOLD + "22", borderRadius: norm(8), borderWidth: 1, borderColor: GOLD + "55", paddingHorizontal: norm(12), paddingVertical: norm(10) },
  maxBtnTxt:    { color: GOLD_LT, fontSize: norm(10), fontWeight: "900" },
  previewBox:   { backgroundColor: "#000", borderRadius: norm(10), borderWidth: 1, borderColor: VERDE + "33", padding: norm(12), gap: norm(4) },
  previewLabel: { color: DIM2, fontSize: norm(9), fontWeight: "800", letterSpacing: 0.8 },
  previewVal:   { color: VERDE_LT, fontSize: norm(14), fontWeight: "900" },
  previewTotale:{ color: GOLD_LT, fontSize: norm(11), fontWeight: "700" },
  btnConf:      { backgroundColor: GOLD + "22", borderRadius: norm(10), borderWidth: 1, borderColor: GOLD + "66", paddingVertical: norm(14), alignItems: "center" },
  btnConfTxt:   { color: GOLD_LT, fontSize: norm(13), fontWeight: "900", letterSpacing: 0.5 },
  detailRow:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: norm(6), borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.04)" },
  detailLabel:  { color: DIM2, fontSize: norm(10), fontWeight: "700" },
  detailVal:    { color: TEXT, fontSize: norm(12), fontWeight: "700" },
});
