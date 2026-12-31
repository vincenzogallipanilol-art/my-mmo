import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Griglia, Intestazione } from "@/components/UI/Adattivi";
import { EsitoLavoro, RigaCompenso } from "@/components/UI/EsitoLavoro";
import { Barra, Bottone, M, Pannello, Schede } from "@/components/UI/Pannelli";
import { useAuth } from "@/contexts/AuthContext";
import { fetchItemsFromSupabase } from "@/lib/data/items";
import { GRADI, LAVORI, getLavoroById, type Lavoro, type TipoLavoro } from "@/lib/data/lavori";
import {
  SOGLIA_PROVA, bonusProva, chiudiTurno, gradoDi, incarichiDi, iniziaTurno, lavoriQui, mancano, pagaDi,
  regioneDellaCitta, riscuotiIncarico, turnoInCorso, type Incarico, type Riepilogo,
} from "@/lib/logic/lavori";
import type { Personaggio, Turno } from "@/lib/personaggi";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";

type Sezione = TipoLavoro | "incarichi";
const TIPI: TipoLavoro[] = ["attivo", "passivo"];
const ERRORE = "Salvataggio non riuscito. Controlla la connessione e riprova.";

// Scrive una durata in minuti, per esempio "45 min" o "1 h 30 min"
function scriviDurata(minuti: number): string {
  const ore = Math.floor(minuti / 60), resto = minuti % 60;
  return [ore ? `${ore} h` : "", resto ? `${resto} min` : ""].filter(Boolean).join(" ");
}

// Scrive il tempo che manca, per esempio "04:09" o "1:20:00"
function scriviTimer(ms: number): string {
  const t = Math.ceil(ms / 1000), due = (n: number) => String(n).padStart(2, "0"), ore = Math.floor(t / 3600);
  return `${ore ? `${ore}:` : ""}${due(Math.floor((t % 3600) / 60))}:${due(t % 60)}`;
}

// Dà l'ora attuale e la aggiorna ogni secondo finché serve
function useAdesso(attivo: boolean): number {
  const [adesso, setAdesso] = useState(Date.now());
  useEffect(() => {
    if (!attivo) return;
    setAdesso(Date.now());
    const id = setInterval(() => setAdesso(Date.now()), 1000);
    return () => clearInterval(id);
  }, [attivo]);
  return adesso;
}

// Turno in corso: tempo che manca e, alla fine, pulsante per ritirare il compenso
function TurnoInCorso({ turno, tipo, occupato, onRitira }: { turno: Turno; tipo: TipoLavoro; occupato: boolean; onRitira: () => void }) {
  const adesso = useAdesso(true), lavoro = getLavoroById(turno.lavoro_id);
  if (!lavoro) return null;
  const resta = mancano(turno, adesso), totale = turno.durata_minuti * 60000, finito = resta <= 0;
  return (
    <Pannello titolo={`${lavoro.emoji} ${lavoro.nome}`} destra={finito ? "Finito" : scriviTimer(resta)} colore={finito ? M.VERDE : M.BLU}>
      <View style={s.canale} accessible accessibilityLabel={`Turno fatto al ${Math.round((1 - resta / totale) * 100)} per cento`}>
        <View style={{ height: "100%", width: `${(1 - resta / totale) * 100}%`, backgroundColor: finito ? M.VERDE : M.BLU }} />
      </View>
      {finito
        ? <Bottone testo={tipo === "attivo" ? "Tira il dado e ritira la paga" : "Ritira il compenso"} colore={M.VERDE} spento={occupato} onPress={onRitira} />
        : <Text style={s.nota}>{turno.citta ? `Preso a ${turno.citta}. ` : ""}Puoi uscire e continuare a giocare: la paga si ritira a qualsiasi bacheca.</Text>}
    </Pannello>
  );
}

// Lavoro offerto da questa bacheca, con paga del proprio grado e pulsante per iniziare
function SchedaLavoro({ p, lavoro, inCorso, occupato, onInizia }: { p: Personaggio; lavoro: Lavoro; inCorso: boolean; occupato: boolean; onInizia: () => void }) {
  const chiuso = p.livello < lavoro.livello_min, grado = gradoDi(p, lavoro), successivo = GRADI[grado.indice + 1];
  return (
    <Pannello titolo={`${lavoro.emoji} ${lavoro.nome}`} destra={scriviDurata(lavoro.durata_minuti)} colore={chiuso ? M.SPENTO : P.GOLD} stile={s.scheda}>
      <Text style={s.testo}>{lavoro.descrizione}</Text>
      <RigaCompenso paga={pagaDi(p, lavoro)} exp={lavoro.exp} />
      {lavoro.stat && <Text style={s.nota}>🎲 Prova di {lavoro.stat.toUpperCase()}: dado +{bonusProva(p, lavoro)}, serve {SOGLIA_PROVA}</Text>}
      <View style={s.fondo}>
        {grado.prossimo !== null
          ? <Barra nome={`${grado.nome}${grado.bonus ? ` (+${grado.bonus}%)` : ""}, poi ${successivo.nome}`} val={grado.turni} max={grado.prossimo} colore={P.GOLD_LT} />
          : <Text style={s.maestro}>{grado.nome} (+{grado.bonus}%), {grado.turni} turni</Text>}
        <Bottone testo={chiuso ? `Dal livello ${lavoro.livello_min}` : inCorso ? "Finisci prima il turno in corso" : "Inizia il turno"} spento={chiuso || inCorso || occupato} colore={chiuso || inCorso ? M.SPENTO : P.GOLD} stile={s.bottone} onPress={onInizia} />
      </View>
    </Pannello>
  );
}

// Lavori che qui non ci sono, con le regioni in cui trovarli
function Altrove({ p, lavori }: { p: Personaggio; lavori: Lavoro[] }) {
  if (!lavori.length) return null;
  return (
    <Pannello titolo="In altre regioni" colore={M.SPENTO}>
      {lavori.map((l) => (
        <View key={l.id} style={s.altrove}>
          <Text style={s.emoji}>{l.emoji}</Text>
          <View style={s.cresce}>
            <Text style={s.testoForte}>{l.nome}{p.livello < l.livello_min ? `, dal livello ${l.livello_min}` : ""}</Text>
            <Text style={s.nota}>Vai a: {l.regioni.join(", ")}</Text>
          </View>
        </View>
      ))}
    </Pannello>
  );
}

// Incarico del giorno, con i progressi e il premio
function SchedaIncarico({ incarico, occupato, onRiscuoti }: { incarico: Incarico; occupato: boolean; onRiscuoti: () => void }) {
  const { testo, fatti, quanti, premio, exp, riscosso } = incarico, pronto = fatti >= quanti && !riscosso;
  return (
    <Pannello titolo={testo} destra={riscosso ? <Ionicons name="checkmark-circle" size={norm(20)} color={M.VERDE} /> : undefined} colore={pronto ? M.VERDE : riscosso ? M.SPENTO : P.GOLD} stile={s.scheda}>
      <Barra nome="Progresso" val={fatti} max={quanti} colore={M.VERDE} />
      <RigaCompenso paga={premio} exp={exp} />
      <View style={s.fondo}>
        <Bottone testo={riscosso ? "Già riscosso" : pronto ? "Riscuoti il premio" : "Da completare"} colore={pronto ? M.VERDE : M.SPENTO} spento={!pronto || occupato} stile={s.bottone} onPress={onRiscuoti} />
      </View>
    </Pannello>
  );
}

// Bacheca dei lavori di una città: turni brevi, turni lunghi e incarichi del giorno
export default function BachecaLavori() {
  const { personaggio: p, aggiornaStat } = useAuth();
  const { citta } = useLocalSearchParams<{ citta?: string }>();
  const regione = useMemo(() => regioneDellaCitta(citta), [citta]);
  const [sezione, setSezione] = useState<Sezione>("attivo");
  const [pronti, setPronti] = useState(false);
  const [occupato, setOccupato] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  const [esito, setEsito] = useState<Riepilogo | null>(null);
  const salvando = useRef(false);

  // Gli oggetti servono per sapere quali materiali si possono dare come paga
  useEffect(() => { fetchItemsFromSupabase().finally(() => setPronti(true)); }, []);

  if (!p || !pronti) return <View style={[s.pagina, s.centro]}><ActivityIndicator color={P.GOLD} /></View>;

  // Salva le modifiche una volta sola, anche con un doppio tocco; dice se è andata bene
  async function salva(modifiche: Partial<Personaggio> | null | undefined): Promise<boolean> {
    if (!modifiche || salvando.current) return false;
    salvando.current = true; setOccupato(true); setErrore(null);
    try { await aggiornaStat(modifiche); return true; }
    catch { setErrore(ERRORE); return false; }
    finally { salvando.current = false; setOccupato(false); }
  }

  // Chiude un turno finito e, se il salvataggio riesce, mostra com'è andata
  async function ritira(tipo: TipoLavoro) {
    if (salvando.current) return;
    const fine = chiudiTurno(p!, tipo);
    if (fine && await salva(fine.modifiche)) setEsito(fine.riepilogo);
  }

  const inCorso = TIPI.flatMap((tipo) => { const turno = turnoInCorso(p, tipo); return turno ? [{ tipo, turno }] : []; });
  const incarichi = citta && regione ? incarichiDi(p, citta, regione) : [];
  const qui = sezione === "incarichi" ? [] : lavoriQui(regione, sezione);
  const icona = (nome: "flash" | "hourglass" | "calendar", id: Sezione) => <Ionicons name={nome} size={norm(18)} color={sezione === id ? P.GOLD_LT : M.NOTA} />;

  return (
    <View style={s.pagina}>
      <Intestazione style={s.testata}>
        <Text style={s.titolo} accessibilityRole="header">Bacheca dei lavori</Text>
        <Text style={s.nota}>{regione ? (citta === regione ? citta : `${citta}, ${regione}`) : "Raggiungi la bacheca di una città per prendere un lavoro"}</Text>
      </Intestazione>
      <Schede<Sezione>
        voci={[
          { id: "attivo", nome: "Brevi", icona: icona("flash", "attivo") },
          { id: "passivo", nome: "Lunghi", icona: icona("hourglass", "passivo") },
          { id: "incarichi", nome: "Incarichi", icona: icona("calendar", "incarichi") },
        ]}
        attiva={sezione} cambia={setSezione}
      />
      <ScrollView contentContainerStyle={s.elenco} showsVerticalScrollIndicator={false}>
        {!!errore && <Text style={s.errore} accessibilityRole="alert">{errore}</Text>}
        {inCorso.length > 0 && (
          <Griglia>
            {inCorso.map(({ tipo, turno }) => <TurnoInCorso key={`${tipo} ${turno.started_at}`} turno={turno} tipo={tipo} occupato={occupato} onRitira={() => ritira(tipo)} />)}
          </Griglia>
        )}
        {sezione === "incarichi" ? (
          <>
            <Text style={s.nota}>{incarichi.length ? `Incarichi di oggi a ${citta}: contano solo i turni presi qui. Domani cambiano.` : "Gli incarichi del giorno si leggono sulla bacheca di una città."}</Text>
            <Griglia>{incarichi.map((i) => <SchedaIncarico key={i.numero} incarico={i} occupato={occupato} onRiscuoti={() => salva(riscuotiIncarico(p, citta!, i))} />)}</Griglia>
          </>
        ) : (
          <>
            <Griglia>{qui.map((l) => <SchedaLavoro key={l.id} p={p} lavoro={l} inCorso={!!turnoInCorso(p, sezione)} occupato={occupato} onInizia={() => salva(iniziaTurno(p, l, citta!))} />)}</Griglia>
            <Altrove p={p} lavori={LAVORI.filter((l) => l.tipo === sezione && !qui.includes(l))} />
          </>
        )}
      </ScrollView>
      {esito && <EsitoLavoro esito={esito} onClose={() => setEsito(null)} />}
    </View>
  );
}

const s = StyleSheet.create({
  pagina:     { flex: 1, backgroundColor: M.FONDO },
  centro:     { alignItems: "center", justifyContent: "center" },
  testata:    { paddingHorizontal: norm(14), paddingBottom: norm(8) },
  titolo:     { color: P.GOLD_LT, fontSize: norm(18), fontWeight: "800" },
  elenco:     { padding: norm(12), paddingBottom: norm(40), gap: norm(12) },
  scheda:     { flex: 1 },
  fondo:      { marginTop: "auto", gap: norm(10) },
  bottone:    { flexGrow: 0 },
  testo:      { color: P.TEXT, fontSize: norm(13), lineHeight: norm(18) },
  testoForte: { color: P.TEXT, fontSize: norm(13), fontWeight: "700" },
  nota:       { color: M.NOTA, fontSize: norm(12), lineHeight: norm(17) },
  maestro:    { color: P.GOLD_LT, fontSize: norm(12), fontWeight: "800" },
  errore:     { color: M.ROSSO, fontSize: norm(13), fontWeight: "700" },
  canale:     { height: norm(10), borderWidth: 1, borderColor: M.SPENTO, borderRadius: norm(3), backgroundColor: "#000", overflow: "hidden" },
  altrove:    { flexDirection: "row", alignItems: "center", gap: norm(10) },
  emoji:      { fontSize: norm(20) },
  cresce:     { flex: 1 },
});
