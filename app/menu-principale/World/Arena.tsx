import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams, type Href } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { iniziaDuello, leggiArena, type Sfidante, type StatoArena } from "@/lib/arena";
import { SPECIE } from "@/lib/data/aspetto";
import { PASSO_PREMIO_BOSS, getCreaturaBoss, premioBoss, sortegiaCreatura, type CreaturaBattaglia } from "@/lib/data/Creature";
import { TIER_TORNEI, creaTabellone, getTierById, type TierTorneo } from "@/lib/data/tornei";
import type { Personaggio } from "@/lib/personaggi";
import { calcolaStatTotali } from "@/components/Condivisi/Formulario";
import { ConfirmPopUp, InfoPopUp } from "@/components/Condivisi/Pop-Up";
import { Griglia } from "@/components/UI/Adattivi";
import { FiguraAvversario } from "@/components/UI/FiguraAvversario";
import { IconaValuta, type Valuta } from "@/components/UI/IconaValuta";
import { Barra, Bottone, Disegno, M, Pannello, Schede } from "@/components/UI/Pannelli";
import { RitrattoPersonaggio } from "@/components/UI/RitrattoPersonaggio";
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";

type Scheda = "nemico" | "tornei" | "boss" | "pvp";
type Somme = Partial<Record<Valuta, number>>;
type Avviso = { titolo: string; testo: string; emoji: string };
// Ciò che ogni scheda riceve dall'Arena: personaggio, salvataggio, avvisi e partenza di uno scontro
type Comune = {
  p: Personaggio;
  salva: (modifiche: Partial<Personaggio>) => Promise<boolean>;
  avvisa: (a: Avviso) => void;
  combatti: (parametri: Record<string, string>) => void;
};

const VALUTE: Valuta[] = ["argento", "oro", "diamanti"];
const ICONE: { id: Scheda; nome: string; icona: React.ReactNode }[] = [
  { id: "nemico", nome: "Nemico", icona: <Disegno icona="attacca" lato={norm(22)} /> },
  { id: "tornei", nome: "Tornei", icona: <Ionicons name="trophy" size={norm(20)} color={P.GOLD_LT} /> },
  { id: "boss", nome: "Boss", icona: <Ionicons name="skull" size={norm(20)} color={M.ROSSO} /> },
  { id: "pvp", nome: "PvP", icona: <Ionicons name="people" size={norm(20)} color={M.BLU} /> },
];

// Quota di un torneo, valuta per valuta
function quotaDi(t: TierTorneo): Somme {
  return { argento: t.quota_argento, oro: t.quota_oro, diamanti: t.quota_diamanti };
}

// Premio di un torneo, valuta per valuta
function premioDi(t: TierTorneo): Somme {
  return { argento: t.premio_argento, oro: t.premio_oro, diamanti: t.premio_diamanti };
}

// Scrive una somma a parole, per esempio "8 oro e 5 diamanti"
function aParole(somme: Somme): string {
  return VALUTE.filter((v) => somme[v]).map((v) => `${somme[v]} ${v}`).join(" e ") || "gratis";
}

// Monete in riga con le loro icone; "Gratis" se non c'è niente da pagare
function Monete({ nome, somme }: { nome: string; somme: Somme }) {
  const voci = VALUTE.filter((v) => somme[v]);
  return (
    <View style={s.riga} accessible accessibilityLabel={`${nome}: ${aParole(somme)}`}>
      <Text style={s.nota}>{nome}</Text>
      {voci.length ? voci.map((v) => (
        <View key={v} style={s.moneta}><Text style={s.valore}>{somme[v]}</Text><IconaValuta valuta={v} lato={norm(14)} /></View>
      )) : <Text style={s.valore}>Gratis</Text>}
    </View>
  );
}

// Le statistiche di un avversario che contano in battaglia
function Numeri({ c }: { c: CreaturaBattaglia }) {
  return (
    <View style={s.numeri}>
      {([["HP", c.hp_max, M.ROSSO], ["FOR", c.forza, M.GIALLO], ["COS", c.costituzione, "#C3CBD8"], ["VEL", c.velocita, M.VERDE]] as const).map(([sigla, valore, colore]) => (
        <View key={sigla} style={s.numero}>
          <Text style={[s.sigla, { color: colore }]}>{sigla}</Text>
          <Text style={s.valore}>{valore}</Text>
        </View>
      ))}
    </View>
  );
}

// Il proprio eroe: ritratto, vita, vigore e risultati ottenuti finora
function Eroe({ p, titolo }: { p: Personaggio; titolo?: string }) {
  const stat = calcolaStatTotali(p);
  return (
    <Pannello titolo={titolo}>
      <View style={s.eroe}>
        <View style={s.cornice}>
          <RitrattoPersonaggio specie={SPECIE[p.id_razza] ?? "umano"} aspetto={p.aspetto ?? {}} altezza={norm(92)} nome={p.nome} zoom={1.3} />
        </View>
        <View style={s.cresce}>
          <Text style={s.nome} numberOfLines={1}>{p.nome} <Text style={s.nota}>Lv {p.livello}</Text></Text>
          <Barra nome="Vita" val={p.hp ?? 0} max={stat.hp_max} colore={M.ROSSO} />
          <Barra nome="Vigore" val={p.vigore ?? 0} max={stat.vigore_max} colore={M.VERDE} />
        </View>
      </View>
      <View style={s.numeri}>
        {([["Tornei vinti", p.tornei_vinti ?? 0], ["Nemici battuti", p.npc_uccisi ?? 0], ["Livello boss", Math.max(1, p.boss_livello ?? 1)]] as const).map(([nome, valore]) => (
          <View key={nome} style={s.numero} accessible accessibilityLabel={`${nome}: ${valore}`}>
            <Text style={s.record}>{valore}</Text>
            <Text style={s.piccola}>{nome}</Text>
          </View>
        ))}
      </View>
      {(p.hp ?? 0) <= 0 && <Text style={s.allarme}>Non hai più vita: bevi una pozione o riposa prima di combattere.</Text>}
    </Pannello>
  );
}

// ── Nemico casuale ────────────────────────────────────────────

// Mostra il nemico sorteggiato nella zona: si affronta o se ne chiede un altro
function SchedaNemico({ p, combatti }: Comune) {
  const orizzontale = useOrizzontale();
  const [creatura, setCreatura] = useState(() => sortegiaCreatura(p.loc_attuale));

  // Sorteggia finché non esce un nemico diverso da quello mostrato
  function cambia() {
    for (let i = 0; i < 12; i++) {
      const altra = sortegiaCreatura(p.loc_attuale);
      if (altra && altra.nome !== creatura?.nome) return setCreatura(altra);
    }
  }

  if (!creatura) return <Pannello titolo="Nemico casuale"><Text style={s.testo}>Nessun nemico in questa zona. Spostati in un altro luogo.</Text></Pannello>;
  return (
    <Pannello titolo={creatura.nome} destra="Nemico casuale">
      <View style={s.centro}><FiguraAvversario creatura={creatura} alto={norm(orizzontale ? 100 : 150)} largo={norm(190)} /></View>
      <Numeri c={creatura} />
      <View style={s.bottoni}>
        <Bottone testo="Cambia" colore={M.SPENTO} onPress={cambia} />
        <Bottone testo="Combatti" colore={M.ROSSO} spento={(p.hp ?? 0) <= 0} onPress={() => combatti({ nome: creatura.nome })} />
      </View>
    </Pannello>
  );
}

// ── Tornei ────────────────────────────────────────────────────

// Tabellone del torneo in corso: avversari battuti, quello di adesso e quelli che restano
function Tabellone({ avversari, turno, finito }: { avversari: string[]; turno: number; finito: boolean }) {
  return (
    <View style={s.tabellone}>
      {avversari.map((nome, i) => {
        const battuto = finito || i < turno - 1, adesso = !finito && i === turno - 1;
        const colore = battuto ? M.VERDE : adesso ? P.GOLD_LT : M.SPENTO, stato = battuto ? "Battuto" : i === avversari.length - 1 ? "Finale" : `Turno ${i + 1}`;
        return (
          <View key={i} style={[s.casella, { borderColor: colore }]} accessible accessibilityLabel={`${stato}: ${nome}`}>
            <View style={battuto && s.sbiadito}><FiguraAvversario creatura={{ nome }} alto={norm(58)} largo={norm(76)} /></View>
            <Text style={s.piccola} numberOfLines={2}>{nome}</Text>
            <Text style={[s.piccola, { color: battuto || adesso ? colore : M.NOTA, fontWeight: "800" }]}>{stato}</Text>
          </View>
        );
      })}
    </View>
  );
}

// Torneo in corso e le cinque categorie a cui iscriversi
function SchedaTornei({ p, salva, avvisa, combatti }: Comune) {
  const [daPagare, setDaPagare] = useState<TierTorneo | null>(null);
  const [abbandono, setAbbandono] = useState(false);
  const occupato = useRef(false);
  const torneo = p.torneo_attivo?.prize_riscosso ? null : p.torneo_attivo, attivo = torneo ? getTierById(torneo.tier_id) : undefined;
  // I tornei cominciati prima del tabellone non hanno avversari salvati: si sorteggiano adesso
  const avversari = useMemo(() => torneo?.avversari ?? (attivo ? creaTabellone(attivo) : []), [torneo?.avversari, attivo]);

  // Esegue un'azione alla volta, così un doppio tocco non paga o non ritira due volte
  async function unaVolta(azione: () => Promise<void>) {
    if (occupato.current) return;
    occupato.current = true;
    try { await azione(); } finally { occupato.current = false; }
  }

  // Controlla i fondi, poi chiede conferma se c'è una quota da pagare
  function scegli(tier: TierTorneo) {
    const quota = quotaDi(tier);
    if (VALUTE.some((v) => (p[v] ?? 0) < (quota[v] ?? 0))) return avvisa({ emoji: "🪙", titolo: "Fondi insufficienti", testo: `Per iscriverti servono ${aParole(quota)}.` });
    if (VALUTE.some((v) => quota[v])) setDaPagare(tier); else iscrivi(tier);
  }

  // Paga la quota e sorteggia il tabellone
  function iscrivi(tier: TierTorneo) {
    setDaPagare(null);
    return unaVolta(() => salva({
      argento: p.argento - tier.quota_argento, oro: p.oro - tier.quota_oro, diamanti: p.diamanti - tier.quota_diamanti,
      torneo_attivo: { tier_id: tier.id, round_corrente: 1, rounds_totali: tier.rounds, completato: false, prize_riscosso: false, avversari: creaTabellone(tier) },
    }).then(() => {}));
  }

  // Combatte il turno di adesso contro l'avversario del tabellone
  function combattiTurno() {
    if (!torneo) return;
    return unaVolta(async () => {
      if (!torneo.avversari && !(await salva({ torneo_attivo: { ...torneo, avversari } }))) return;
      combatti({ nome: avversari[torneo.round_corrente - 1], torneo: "true" });
    });
  }

  // Aggiunge il premio e chiude il torneo in un solo salvataggio
  function ritira(tier: TierTorneo) {
    return unaVolta(async () => {
      const fatto = await salva({ argento: p.argento + tier.premio_argento, oro: p.oro + tier.premio_oro, diamanti: p.diamanti + tier.premio_diamanti, torneo_attivo: null });
      if (fatto) avvisa({ emoji: tier.emoji, titolo: "Premio ritirato", testo: `Hai ricevuto ${aParole(premioDi(tier))}.` });
    });
  }

  // Lascia il torneo in corso, dopo la conferma
  function abbandona() {
    setAbbandono(false);
    return unaVolta(() => salva({ torneo_attivo: null }).then(() => {}));
  }

  return (
    <>
      {torneo && attivo && (
        <Pannello titolo={`${attivo.emoji} ${attivo.nome}`} destra={torneo.completato ? "Vinto" : `Turno ${torneo.round_corrente} di ${torneo.rounds_totali}`} colore={attivo.colore}>
          <Tabellone avversari={avversari} turno={torneo.round_corrente} finito={torneo.completato} />
          <Monete nome="Premio" somme={premioDi(attivo)} />
          {torneo.completato
            ? <Bottone testo="Ritira il premio" colore={M.VERDE} onPress={() => ritira(attivo)} />
            : (
              <View style={s.bottoni}>
                <Bottone testo="Abbandona" colore={M.SPENTO} onPress={() => setAbbandono(true)} />
                <Bottone testo={torneo.round_corrente === torneo.rounds_totali ? "Combatti la finale" : `Combatti il turno ${torneo.round_corrente}`} colore={M.ROSSO} spento={(p.hp ?? 0) <= 0} onPress={combattiTurno} />
              </View>
            )}
        </Pannello>
      )}
      <Griglia>
        {TIER_TORNEI.map((t) => {
          const chiuso = p.livello < t.livello_min, inCorso = attivo?.id === t.id;
          return (
            <Pannello key={t.id} titolo={`${t.emoji} ${t.nome}`} destra={`${t.rounds} turni`} colore={chiuso ? M.SPENTO : t.colore}>
              <View style={s.eroe}>
                <FiguraAvversario creatura={{ nome: t.campione }} alto={norm(64)} largo={norm(76)} />
                <View style={s.cresce}>
                  <Text style={s.testo}>{t.descrizione}</Text>
                  <Monete nome="Quota" somme={quotaDi(t)} />
                  <Monete nome="Premio" somme={premioDi(t)} />
                </View>
              </View>
              <Bottone testo={chiuso ? `Dal livello ${t.livello_min}` : inCorso ? "In corso" : torneo ? "Finisci prima quello in corso" : "Iscriviti"} colore={t.colore} spento={chiuso || !!torneo} onPress={() => scegli(t)} />
            </Pannello>
          );
        })}
      </Griglia>
      <ConfirmPopUp visible={!!daPagare} titolo={daPagare?.nome ?? ""} corpo={daPagare ? `L'iscrizione costa ${aParole(quotaDi(daPagare))}. Se perdi un turno il torneo finisce e la quota non torna.` : ""} labelConferma="Iscriviti" colorConferma={P.GOLD} onConferma={() => daPagare && iscrivi(daPagare)} onAnnulla={() => setDaPagare(null)} />
      <ConfirmPopUp visible={abbandono} titolo="Abbandonare il torneo?" corpo="Perdi i turni già vinti e la quota pagata." labelConferma="Abbandona" labelAnnulla="Resta" onConferma={abbandona} onAnnulla={() => setAbbandono(false)} />
    </>
  );
}

// ── Boss ──────────────────────────────────────────────────────

// Boss del livello raggiunto, con il prossimo premio speciale
function SchedaBoss({ p, combatti }: Comune) {
  const orizzontale = useOrizzontale();
  const lv = Math.max(1, p.boss_livello ?? 1), boss = useMemo(() => getCreaturaBoss(lv), [lv]);
  const traguardo = Math.ceil(lv / PASSO_PREMIO_BOSS) * PASSO_PREMIO_BOSS;
  return (
    <Pannello titolo={boss.nome.replace(/ Boss Lv\.\d+$/, "")} destra={`Boss livello ${lv}`} colore={M.ROSSO}>
      <View style={s.centro}><FiguraAvversario creatura={boss} alto={norm(orizzontale ? 100 : 170)} largo={norm(210)} /></View>
      <Numeri c={boss} />
      <Monete nome={traguardo === lv ? "Premio speciale di questo boss" : `Premio speciale al livello ${traguardo}`} somme={premioBoss(traguardo) ?? {}} />
      <Bottone testo="Affronta il boss" colore={M.ROSSO} spento={(p.hp ?? 0) <= 0} onPress={() => combatti({ boss: "true", boss_lv: String(lv) })} />
    </Pannello>
  );
}

// ── PvP ───────────────────────────────────────────────────────

// Duelli contro la copia di altri giocatori, con i propri punti e la classifica
function SchedaPvp({ p, avvisa, combatti }: Comune) {
  const [stato, setStato] = useState<StatoArena | null>(null);
  const [errore, setErrore] = useState(false);
  const [parte, setParte] = useState(false); // true mentre si apre un duello

  // Legge punti, classifica e avversari ogni volta che si torna qui, anche dopo un duello
  const carica = useCallback(() => {
    setErrore(false);
    leggiArena(p.id).then(setStato).catch((e) => { console.error("Arena non letta:", e); setErrore(true); });
  }, [p.id]);
  useFocusEffect(carica);

  // Apre il duello sul server e passa alla battaglia
  async function sfida(chi: Sfidante) {
    if (parte) return;
    setParte(true);
    try { combatti({ pvp: await iniziaDuello(p.id, chi) }); } catch (e) {
      console.error("Duello non iniziato:", e);
      avvisa({ emoji: "🤺", titolo: "Duello non iniziato", testo: "Controlla la connessione e riprova." });
    } finally { setParte(false); }
  }

  if (errore) return <Pannello titolo="Duelli"><Text style={s.testo}>I duelli non sono raggiungibili in questo momento.</Text><Bottone testo="Riprova" onPress={carica} /></Pannello>;
  if (!stato) return <Pannello titolo="Duelli"><ActivityIndicator color={P.GOLD} accessibilityLabel="Caricamento" /></Pannello>;
  const { io, classifica, avversari } = stato;
  return (
    <>
      <Pannello titolo={`${io.punti} punti`} destra={io.posto ? `${io.posto}° posto` : "Nessun duello"}>
        <Text style={s.testo}>Vittorie {io.vittorie}, sconfitte {io.sconfitte}. Affronti la copia di un altro giocatore, guidata dal gioco. Se fuggi o lasci il duello a metà lo perdi.</Text>
      </Pannello>
      <Pannello titolo="Avversari">
        {!avversari.length && <Text style={s.testo}>Non ci sono ancora altri giocatori da sfidare.</Text>}
        {avversari.map((a) => (
          <View key={a.id} style={s.sfidante}>
            <FiguraAvversario creatura={a.creatura} alto={norm(74)} largo={norm(62)} />
            <View style={s.cresce}>
              <Text style={s.nome} numberOfLines={1}>{a.creatura.nome}</Text>
              <Text style={s.nota}>{[a.nome_razza, `Lv ${a.livello}`, `${a.punti} punti`].filter(Boolean).join(", ")}</Text>
            </View>
            <Bottone testo="Sfida" colore={M.BLU} stile={s.sfida} spento={parte || (p.hp ?? 0) <= 0} onPress={() => sfida(a)} />
          </View>
        ))}
      </Pannello>
      <Pannello titolo="Classifica">
        {!classifica.length && <Text style={s.testo}>Nessuno ha ancora combattuto: il primo posto è libero.</Text>}
        {classifica.map((r) => (
          <View key={r.id} style={[s.posto, r.id === p.id && s.mio]} accessible accessibilityLabel={`${r.posto}° ${r.nome}, livello ${r.livello}, ${r.punti} punti`}>
            <Text style={[s.valore, s.numeroPosto, r.posto <= 3 && { color: P.GOLD_LT }]}>{r.posto}°</Text>
            <Text style={[s.testo, s.cresce]} numberOfLines={1}>{r.nome} <Text style={s.nota}>Lv {r.livello}</Text></Text>
            <Text style={s.valore}>{r.punti}</Text>
          </View>
        ))}
      </Pannello>
    </>
  );
}

// ── Schermata ─────────────────────────────────────────────────

// Arena: nemico casuale, tornei, boss e duelli. In orizzontale l'eroe sta a sinistra e la scheda scelta a destra
export default function Arena() {
  const orizzontale = useOrizzontale();
  const { personaggio: p, aggiornaStat } = useAuth();
  const { citta, scheda: richiesta } = useLocalSearchParams<{ citta?: string; scheda?: string }>();
  const [scheda, setScheda] = useState<Scheda>(ICONE.find((v) => v.id === richiesta)?.id ?? (p?.torneo_attivo ? "tornei" : "nemico"));
  const [avviso, setAvviso] = useState<Avviso | null>(null);

  // Dopo uno scontro la battaglia indica su quale scheda tornare
  useEffect(() => {
    const voce = ICONE.find((v) => v.id === richiesta);
    if (voce) setScheda(voce.id);
  }, [richiesta]);

  if (!p) return null;

  // Salva e, se la connessione manca, lo dice; restituisce se è riuscito
  async function salva(modifiche: Partial<Personaggio>): Promise<boolean> {
    try { await aggiornaStat(modifiche); return true; } catch (e) {
      console.error("Arena non salvata:", e);
      setAvviso({ emoji: "📡", titolo: "Connessione assente", testo: "La modifica non è stata salvata. Riprova." });
      return false;
    }
  }

  // Apre la battaglia ricordando la città, per tornare qui alla fine
  function combatti(parametri: Record<string, string>) {
    router.push({ pathname: "/menu-principale/Battaglia", params: { ...parametri, arena: citta ?? "" } } as Href);
  }

  const titolo = citta ? `Arena di ${citta}` : "Arena";
  const comune: Comune = { p, salva, avvisa: setAvviso, combatti };
  const contenuto = scheda === "nemico" ? <SchedaNemico {...comune} /> : scheda === "tornei" ? <SchedaTornei {...comune} /> : scheda === "boss" ? <SchedaBoss {...comune} /> : <SchedaPvp {...comune} />;
  return (
    <View style={s.schermata}>
      {!orizzontale && <Text style={s.titolo} accessibilityRole="header">{titolo}</Text>}
      <Schede voci={ICONE} attiva={scheda} cambia={setScheda} />
      {orizzontale ? (
        <View style={s.affiancate}>
          <ScrollView style={s.sinistra} contentContainerStyle={s.pagina} showsVerticalScrollIndicator={false}><Eroe p={p} titolo={titolo} /></ScrollView>
          <ScrollView key={scheda} style={s.cresce} contentContainerStyle={s.pagina} showsVerticalScrollIndicator={false}>{contenuto}</ScrollView>
        </View>
      ) : (
        <ScrollView key={scheda} contentContainerStyle={s.pagina} showsVerticalScrollIndicator={false}><Eroe p={p} />{contenuto}</ScrollView>
      )}
      <InfoPopUp visible={!!avviso} titolo={avviso?.titolo ?? ""} descrizione={avviso?.testo ?? ""} emoji={avviso?.emoji} onClose={() => setAvviso(null)} />
    </View>
  );
}

const s = StyleSheet.create({
  schermata:  { flex: 1, backgroundColor: M.FONDO },
  titolo:     { paddingHorizontal: norm(14), paddingBottom: norm(6), backgroundColor: P.BG, color: P.GOLD_LT, fontSize: norm(18), fontWeight: "900" },
  affiancate: { flex: 1, flexDirection: "row" },
  sinistra:   { flexGrow: 0, flexShrink: 0, width: "36%" },
  pagina:     { padding: norm(12), paddingBottom: norm(32), gap: norm(12) },
  cresce:     { flex: 1, gap: norm(4) },
  centro:     { alignItems: "center" },
  eroe:       { flexDirection: "row", alignItems: "center", gap: norm(12) },
  cornice:    { alignItems: "center", overflow: "hidden", width: norm(78), borderWidth: 2, borderColor: M.SPENTO, borderRadius: norm(8), backgroundColor: "#000" },
  nome:       { color: P.TEXT, fontSize: norm(14), fontWeight: "800" },
  testo:      { color: P.TEXT, fontSize: norm(12.5), lineHeight: norm(18) },
  nota:       { color: M.NOTA, fontSize: norm(12), fontWeight: "600" },
  piccola:    { color: M.NOTA, fontSize: norm(11), fontWeight: "600", textAlign: "center" },
  allarme:    { color: M.ROSSO, fontSize: norm(12.5), fontWeight: "700" },
  numeri:     { flexDirection: "row", gap: norm(6) },
  numero:     { flex: 1, alignItems: "center", paddingVertical: norm(5), borderWidth: 1, borderColor: M.SPENTO, borderRadius: norm(6), backgroundColor: "rgba(255,255,255,0.04)" },
  sigla:      { fontSize: norm(11), fontWeight: "800" },
  valore:     { color: P.TEXT, fontSize: norm(13), fontWeight: "800" },
  record:     { color: P.GOLD_LT, fontSize: norm(17), fontWeight: "900" },
  riga:       { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: norm(8) },
  moneta:     { flexDirection: "row", alignItems: "center", gap: norm(4) },
  bottoni:    { flexDirection: "row", gap: norm(8) },
  tabellone:  { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: norm(6) },
  casella:    { width: norm(92), alignItems: "center", justifyContent: "space-between", padding: norm(5), gap: norm(2), borderWidth: 2, borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.04)" },
  sbiadito:   { opacity: 0.4 },
  sfidante:   { flexDirection: "row", alignItems: "center", gap: norm(10), paddingVertical: norm(4), borderTopWidth: 1, borderTopColor: M.SPENTO + "66" },
  sfida:      { flexGrow: 0 },
  posto:      { flexDirection: "row", alignItems: "center", gap: norm(8), minHeight: norm(32), paddingHorizontal: norm(6), borderRadius: norm(6) },
  numeroPosto: { width: norm(32) },
  mio:        { backgroundColor: P.GOLD + "2E" },
});
