import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { SceltaAspetto } from "@/components/Admin/SceltaAspetto";
import { RitrattoPersonaggio } from "@/components/UI/RitrattoPersonaggio";
import {
  FAZIONI, STATISTICHE, TIPI, completaDaLavoro, doppione, leggiPersonaggi, moduloVuoto, nomeNelleMissioni, ricordaPannello, salvaPersonaggioNpc, sonoAdmin,
  type CampoRiservato, type Modulo,
} from "@/lib/admin";
import { SPECIE, aspettoCompleto } from "@/lib/data/aspetto";
import { LUOGHI, fetchMappaFromSupabase } from "@/lib/data/Mappa";
import { RAZZE, fetchRazzeFromSupabase } from "@/lib/data/razze";
import { aspettoGenerico, semeDi, sessoDi, specieDi } from "@/lib/game/abitanti";
import { P } from "@/src/theme";

const TENUE = "#B5AC9C";
const RAZZE_NPC = [...Object.keys(SPECIE), "Razza_06"]; // le 12 giocabili più i Mezzo-Elfi, che esistono solo come NPC
const ORARI = ["Sempre", "06:00 / 18:00", "18:00 / 06:00"];
const RISERVATI: [CampoRiservato, string, number][] = [
  ["storia", "Storia", 5], ["personalita", "Personalità", 3], ["descrizione_aspetto", "Descrizione dell'aspetto", 3], ["relazioni", "Relazioni", 3],
  ["segreti", "Segreti", 4], ["simbolo", "Cosa rappresenta", 2], ["note", "Note", 3], ["stato", "Stato di lavorazione", 1],
];

type Stato = "attesa" | "fuori" | "negato" | "errore" | "dentro";
type Voce = { id: string; nome: string };

// Dà un seme casuale per un aspetto nuovo
const semeNuovo = () => Math.floor(Math.random() * 0xffffffff);

// Pulsante del pannello
function Pulsante({ testo, onPress, pieno = false, spento = false }: { testo: string; onPress: () => void; pieno?: boolean; spento?: boolean }) {
  return (
    <TouchableOpacity style={[s.pulsante, pieno && s.pieno, spento && { opacity: 0.45 }]} onPress={onPress} disabled={spento} accessibilityRole="button">
      <Text style={[s.pulsanteTesto, pieno && { color: P.BG }]}>{testo}</Text>
    </TouchableOpacity>
  );
}

// Campo di testo con etichetta; con "righe" diventa un riquadro, con "voci" suggerisce mentre si scrive
function Campo({ nome, valore, onCambia, onEsci, righe, voci, numerico }: { nome: string; valore: string; onCambia: (v: string) => void; onEsci?: () => void; righe?: number; voci?: string[]; numerico?: boolean }) {
  const elenco = voci ? `voci-${nome}` : undefined;
  return (
    <label style={css.etichetta}>
      {nome}
      {righe ? <textarea aria-label={nome} style={css.campo} rows={righe} value={valore} onChange={(e) => onCambia(e.target.value)} />
        : <input aria-label={nome} style={css.campo} value={valore} list={elenco} inputMode={numerico ? "numeric" : undefined} autoComplete="off" onBlur={onEsci} onChange={(e) => onCambia(numerico ? e.target.value.replace(/\D/g, "") : e.target.value)} />}
      {voci && <datalist id={elenco}>{voci.map((v) => <option key={v} value={v} />)}</datalist>}
    </label>
  );
}

// Menu a tendina con etichetta; mostra anche un valore che non è nell'elenco, per non perderlo
function Tendina({ nome, valore, voci, vuoto, onCambia }: { nome: string; valore: string; voci: Voce[]; vuoto?: string; onCambia: (v: string) => void }) {
  return (
    <label style={css.etichetta}>
      {nome}
      <select aria-label={nome} style={css.campo} value={valore} onChange={(e) => onCambia(e.target.value)}>
        {vuoto !== undefined && <option value="">{vuoto}</option>}
        {valore && !voci.some((v) => v.id === valore) && <option value={valore}>{valore}</option>}
        {voci.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
      </select>
    </label>
  );
}

// Sezione che si apre e si chiude
function Sezione({ titolo, aperta = false, children }: { titolo: string; aperta?: boolean; children: React.ReactNode }) {
  const [vista, setVista] = useState(aperta);
  return (
    <View style={s.sezione}>
      <TouchableOpacity onPress={() => setVista(!vista)} style={s.sezioneTesta} accessibilityRole="button" accessibilityState={{ expanded: vista }}>
        <Text style={s.sezioneTitolo}>{titolo}</Text>
        <Text style={s.sezioneTitolo}>{vista ? "−" : "+"}</Text>
      </TouchableOpacity>
      {vista && children}
    </View>
  );
}

// Pagina che spiega perché il pannello non si apre, con il pulsante per rimediare
function Avviso({ testo, pulsante, onPress }: { testo: string; pulsante?: string; onPress?: () => void }) {
  return (
    <View style={[s.schermo, s.centro]}>
      <Text style={s.titolo}>Pannello personaggi</Text>
      <Text style={s.testo}>{testo}</Text>
      {pulsante && onPress && <Pulsante testo={pulsante} onPress={onPress} pieno />}
    </View>
  );
}

// Controlla chi è entrato e apre il pannello solo agli amministratori
export default function Admin() {
  const { utente, caricando, signOut } = useAuth();
  const [stato, setStato] = useState<Stato>("attesa");
  const [tutti, setTutti] = useState<Modulo[]>([]);

  // Verifica l'accesso e carica personaggi, luoghi e razze
  async function apri() {
    setStato("attesa");
    try {
      if (!(await sonoAdmin())) return setStato("negato");
      const [personaggi] = await Promise.all([leggiPersonaggi(), fetchMappaFromSupabase(), fetchRazzeFromSupabase()]);
      setTutti(personaggi);
      setStato("dentro");
    } catch (e) {
      console.error("Pannello non caricato:", e);
      setStato("errore");
    }
  }
  useEffect(() => {
    if (caricando) return;
    if (utente) apri();
    else setStato("fuori");
  }, [utente?.uid, caricando]);

  // Porta alla schermata di accesso, da cui poi si torna qui
  async function accedi() {
    if (utente) await signOut();
    ricordaPannello();
    router.replace("/Auth/Login");
  }

  if (Platform.OS !== "web") return <Avviso testo="Il pannello si apre solo dal browser." />;
  if (stato === "fuori") return <Avviso testo="Accedi con l'account da amministratore." pulsante="Accedi" onPress={accedi} />;
  if (stato === "negato") return <Avviso testo="Questo account non è amministratore." pulsante="Cambia account" onPress={accedi} />;
  if (stato === "errore") return <Avviso testo="Personaggi non caricati. Controlla la connessione." pulsante="Riprova" onPress={apri} />;
  if (stato === "attesa") return <View style={[s.schermo, s.centro]}><ActivityIndicator size="large" color={P.GOLD} /></View>;
  return <Pannello tutti={tutti} setTutti={setTutti} />;
}

// Il pannello: elenco dei personaggi, scheda da compilare e ritratto
function Pannello({ tutti, setTutti }: { tutti: Modulo[]; setTutti: React.Dispatch<React.SetStateAction<Modulo[]>> }) {
  const { width } = useWindowDimensions();
  const largo = width >= 1000;
  const [modulo, setModulo] = useState<Modulo>(moduloVuoto);
  const [seme, setSeme] = useState(semeNuovo);
  const [modificato, setModificato] = useState(false);
  const [inAttesa, setInAttesa] = useState<(() => void) | null>(null); // cosa fare dopo aver scartato le modifiche
  const [salvando, setSalvando] = useState(false);
  const [esito, setEsito] = useState<{ testo: string; buono: boolean } | null>(null);
  const [cerca, setCerca] = useState("");
  const [filtroLuogo, setFiltroLuogo] = useState("");
  const [vista, setVista] = useState<"elenco" | "scheda">("scheda"); // su schermi stretti se ne vede una alla volta

  const luoghi = useMemo(() => [...LUOGHI].sort((a, b) => a.nome.localeCompare(b.nome)), []);
  const razze = useMemo(() => RAZZE_NPC.flatMap((id) => RAZZE.find((r) => r.id === id) ?? []), []);
  const nomeLuogo = (id: string) => luoghi.find((l) => l.id === id)?.nome ?? id;
  const lavori = useMemo(() => [...new Set(tutti.map((p) => p.ruolo).filter(Boolean))].sort(), [tutti]);
  const servizi = useMemo(() => [...new Set(tutti.flatMap((p) => p.servizi))].sort(), [tutti]);
  const trovati = useMemo(() => {
    const parole = cerca.toLowerCase().split(/\s+/).filter(Boolean);
    return tutti.filter((p) => (!filtroLuogo || p.id_luogo_attuale === filtroLuogo) && parole.every((x) => `${p.nome} ${p.ruolo} ${razze.find((r) => r.id === p.id_razza)?.nome ?? ""} ${p.id}`.toLowerCase().includes(x)))
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }, [tutti, cerca, filtroLuogo]);

  const daDisegnare = { id: modulo.id ?? "", nome: modulo.nome, ruolo: modulo.ruolo, id_razza: modulo.id_razza, sesso: modulo.sesso };
  const specie = specieDi(modulo.id_razza);
  const aspetto = useMemo(() => {
    const generico = aspettoGenerico(daDisegnare, seme);
    return modulo.aspetto ? aspettoCompleto(specie, { ...generico, ...modulo.aspetto }) : generico;
  }, [modulo.nome, modulo.ruolo, modulo.id_razza, modulo.sesso, modulo.aspetto, seme]);
  const uguale = doppione(modulo, tutti), missioni = nomeNelleMissioni(modulo.id);
  const pronto = !!modulo.nome.trim() && !!modulo.ruolo.trim() && !salvando;

  // Cambia uno o più campi della scheda
  function cambia(u: Partial<Modulo>) {
    setModulo((m) => ({ ...m, ...u }));
    setModificato(true);
    setEsito(null);
  }

  // Mette nel modulo un'altra scheda
  function mostra(m: Modulo, semeScheda: number) {
    setModulo(m);
    setSeme(semeScheda);
    setModificato(false);
    setInAttesa(null);
    setEsito(null);
    setVista("scheda");
  }

  // Esegue subito un'azione, oppure prima chiede cosa fare delle modifiche non salvate
  const conCautela = (azione: () => void) => (modificato ? setInAttesa(() => azione) : azione());

  // Apre un personaggio esistente
  const apri = (p: Modulo) => conCautela(() => mostra(p, semeDi(p.id!)));
  // Comincia un personaggio nuovo, tenendo luogo, razza e fazione dell'ultimo
  const nuovo = (da: Modulo = modulo) => mostra(moduloVuoto({ id_luogo_attuale: da.id_luogo_attuale, id_razza: da.id_razza, id_fazione: da.id_fazione }), semeNuovo());

  // Copia la scheda aperta in un personaggio nuovo, con un altro aspetto
  const duplica = () => conCautela(() => {
    mostra({ ...modulo, id: null, nome: "", titolo: "", aspetto: null }, semeNuovo());
    setModificato(true);
  });

  // Dà un altro aspetto casuale adatto a razza e lavoro
  function casuale() {
    const altro = semeNuovo();
    setSeme(altro);
    cambia({ aspetto: modulo.id ? aspettoGenerico(daDisegnare, altro) : null });
  }

  // Salva la scheda; con "ancora" passa subito a un personaggio nuovo
  async function salva(ancora: boolean) {
    if (!pronto) return;
    setSalvando(true);
    try {
      // Un personaggio nuovo conserva l'aspetto visto qui; uno esistente mai toccato resta generico
      const daSalvare = { ...modulo, aspetto: modulo.id ? modulo.aspetto : aspetto };
      const salvato = { ...daSalvare, id: await salvaPersonaggioNpc(daSalvare) };
      setTutti((prima) => (modulo.id ? prima.map((p) => (p.id === salvato.id ? salvato : p)) : [...prima, salvato]));
      if (ancora) nuovo(salvato);
      else mostra(salvato, seme);
      setEsito({ testo: `${salvato.nome} salvato (${salvato.id})`, buono: true });
    } catch (e) {
      console.error("Personaggio non salvato:", e);
      setEsito({ testo: "Non salvato. Controlla la connessione e riprova.", buono: false });
    }
    setSalvando(false);
  }

  // Con Ctrl+Invio salva e passa al prossimo; avvisa se si chiude la pagina con modifiche non salvate
  useEffect(() => {
    const tasto = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key !== "Enter") return;
      // Il pulsante selezionato non deve ricevere lo stesso Invio
      e.preventDefault();
      e.stopPropagation();
      if (!inAttesa && !e.repeat) salva(true);
    };
    const chiusura = (e: BeforeUnloadEvent) => { if (modificato) e.preventDefault(); };
    window.addEventListener("keydown", tasto, true);
    window.addEventListener("beforeunload", chiusura);
    return () => { window.removeEventListener("keydown", tasto, true); window.removeEventListener("beforeunload", chiusura); };
  });

  const elenco = (
    <View style={[s.colonna, largo && s.lato]}>
      <Campo nome="Cerca per nome, lavoro o razza" valore={cerca} onCambia={setCerca} />
      <Tendina nome="Luogo" valore={filtroLuogo} vuoto="Tutti i luoghi" voci={luoghi} onCambia={setFiltroLuogo} />
      <Text style={s.nota}>{trovati.length} di {tutti.length} personaggi</Text>
      <ScrollView style={{ flex: 1 }}>
        {trovati.map((p) => (
          <TouchableOpacity key={p.id} style={[s.voce, p.id === modulo.id && s.voceAperta]} onPress={() => apri(p)} accessibilityRole="button">
            <Text style={s.voceNome}>{p.nome}</Text>
            <Text style={s.nota}>{[p.ruolo, nomeLuogo(p.id_luogo_attuale), nomeNelleMissioni(p.id) && "missioni", !p.visibile && "nascosto"].filter(Boolean).join(" · ")}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const ritratto = (
    <View style={s.gruppo}>
      <View style={s.cornice}><RitrattoPersonaggio specie={specie} aspetto={aspetto} altezza={largo ? 300 : 150} nome={modulo.nome || "Personaggio nuovo"} /></View>
      <Pulsante testo="Aspetto casuale" onPress={casuale} />
      <Sezione titolo="Personalizza l'aspetto">
        <SceltaAspetto specie={specie} aspetto={aspetto} onCambia={(a) => cambia({ aspetto: a })} />
      </Sezione>
    </View>
  );

  const scheda = (
    <View style={s.gruppo}>
      <div style={css.campi}>
        <Campo nome="Nome" valore={modulo.nome} onCambia={(nome) => cambia({ nome })} />
        <Campo nome="Lavoro" valore={modulo.ruolo} voci={lavori} onCambia={(ruolo) => cambia({ ruolo })} onEsci={() => setModulo((m) => completaDaLavoro(m, tutti))} />
        <Tendina nome="Razza" valore={modulo.id_razza} voci={razze} onCambia={(id_razza) => cambia({ id_razza, aspetto: null })} />
        <Tendina nome="Sesso" valore={modulo.sesso} vuoto={`${sessoDi({ ...daDisegnare, sesso: "" }) === "femmina" ? "Femmina" : "Maschio"} (dal nome)`} voci={[{ id: "maschio", nome: "Maschio" }, { id: "femmina", nome: "Femmina" }]} onCambia={(sesso) => cambia({ sesso, aspetto: null })} />
        <Tendina nome="Luogo" valore={modulo.id_luogo_attuale} voci={luoghi} onCambia={(id_luogo_attuale) => cambia({ id_luogo_attuale })} />
        <Tendina nome="Fazione" valore={modulo.id_fazione} vuoto="Nessuna" voci={Object.entries(FAZIONI).map(([id, nome]) => ({ id, nome }))} onCambia={(id_fazione) => cambia({ id_fazione })} />
      </div>
      {uguale && <Text style={s.errore}>Esiste già un personaggio con questo nome: {uguale}</Text>}
      {missioni && <Text style={s.nota}>Legato alle missioni come {missioni}</Text>}
      <Campo nome="Frase quando gli si parla" valore={modulo.descrizione_social} righe={2} onCambia={(descrizione_social) => cambia({ descrizione_social })} />
      <div style={css.campi}>
        <Tendina nome="Interazione" valore={modulo.tipo_interazione} vuoto="Da scegliere" voci={TIPI.map((t) => ({ id: t, nome: t }))} onCambia={(tipo_interazione) => cambia({ tipo_interazione })} />
        <Campo nome="Orario" valore={modulo.orario_attivita} voci={ORARI} onCambia={(orario_attivita) => cambia({ orario_attivita })} />
        <Campo nome="Oro disponibile" valore={modulo.budget_oro} onCambia={(budget_oro) => cambia({ budget_oro })} />
        <Campo nome="Titolo" valore={modulo.titolo} onCambia={(titolo) => cambia({ titolo })} />
      </div>
      <View style={{ gap: 6 }}>
        <Text style={s.nota}>Servizi</Text>
        <View style={s.servizi}>
          {servizi.map((v) => {
            const attivo = modulo.servizi.includes(v);
            return (
              <TouchableOpacity key={v} style={[s.servizio, attivo && s.servizioAttivo]} accessibilityRole="checkbox" accessibilityState={{ checked: attivo }} onPress={() => cambia({ servizi: attivo ? modulo.servizi.filter((x) => x !== v) : [...modulo.servizi, v] })}>
                <Text style={[s.testo, attivo && { color: P.GOLD_LT }]}>{v}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
      <label style={css.spunta}>
        <input type="checkbox" checked={modulo.visibile} onChange={(e) => cambia({ visibile: e.target.checked })} style={{ width: 20, height: 20, accentColor: P.GOLD }} />
        Visibile nel gioco
      </label>
      <Sezione titolo="Livello e statistiche">
        <div style={css.campi}>
          <Campo nome="Classe" valore={modulo.classe} onCambia={(classe) => cambia({ classe })} />
          <Campo nome="Rarità" valore={modulo.rarita} onCambia={(rarita) => cambia({ rarita })} />
          <Campo nome="Livello" valore={modulo.livello} numerico onCambia={(livello) => cambia({ livello })} />
          {STATISTICHE.map((k) => <Campo key={k} nome={k} valore={modulo.statistiche[k] ?? ""} numerico onCambia={(v) => cambia({ statistiche: { ...modulo.statistiche, [k]: v } })} />)}
        </div>
      </Sezione>
      <Sezione titolo="Storia e segreti (i giocatori non li vedono)">
        {RISERVATI.map(([k, nome, righe]) => <Campo key={k} nome={nome} righe={righe} valore={modulo.riservati[k]} onCambia={(v) => cambia({ riservati: { ...modulo.riservati, [k]: v } })} />)}
      </Sezione>
    </View>
  );

  return (
    <View style={s.schermo}>
      <View style={s.barra}>
        <Text style={[s.titolo, { flexGrow: 1 }]} numberOfLines={1}>{modulo.id ? `${modulo.nome || "Senza nome"} (${modulo.id})` : "Nuovo personaggio"}</Text>
        {!largo && <Pulsante testo={vista === "elenco" ? "Scheda" : "Elenco"} onPress={() => setVista(vista === "elenco" ? "scheda" : "elenco")} />}
        <Pulsante testo="Nuovo" onPress={() => conCautela(() => nuovo())} />
        {modulo.id && <Pulsante testo="Duplica" onPress={duplica} />}
        <Pulsante testo={salvando ? "Salvataggio…" : "Salva"} onPress={() => salva(false)} spento={!pronto} />
        <Pulsante testo="Salva e nuovo" onPress={() => salva(true)} spento={!pronto} pieno />
      </View>
      {inAttesa && (
        <View style={s.barra}>
          <Text style={[s.testo, { flexGrow: 1 }]}>Hai modifiche non salvate.</Text>
          <Pulsante testo="Resta qui" onPress={() => setInAttesa(null)} />
          <Pulsante testo="Scarta le modifiche" onPress={inAttesa} />
        </View>
      )}
      {esito && <Text style={[s.esito, { color: esito.buono ? "#7FCB86" : "#F08A7E" }]} accessibilityLiveRegion="polite">{esito.testo}</Text>}
      <View style={s.corpo}>
        {(largo || vista === "elenco") && elenco}
        {(largo || vista === "scheda") && (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.contenuto, largo && s.affiancati]} keyboardShouldPersistTaps="handled">
            {!largo && ritratto}
            <View style={largo && { flex: 1 }}>{scheda}</View>
            {largo && <View style={{ width: 320 }}>{ritratto}</View>}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

// Stili dei campi HTML, che non passano da StyleSheet
const css: Record<string, React.CSSProperties> = {
  campi:     { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 150px), 1fr))", gap: 12 },
  etichetta: { display: "flex", flexDirection: "column", gap: 4, minWidth: 0, color: TENUE, fontSize: 13, fontFamily: "system-ui, sans-serif" },
  campo:     { boxSizing: "border-box", width: "100%", minHeight: 40, padding: "8px 10px", borderRadius: 6, border: "1px solid #4A4236", background: "#141217", color: P.TEXT, fontSize: 16, fontFamily: "inherit", colorScheme: "dark", resize: "vertical" },
  spunta:    { display: "flex", alignItems: "center", gap: 8, minHeight: 40, color: P.TEXT, fontSize: 15, fontFamily: "system-ui, sans-serif", cursor: "pointer" },
};

const s = StyleSheet.create({
  schermo:       { flex: 1, backgroundColor: P.BG },
  centro:        { alignItems: "center", justifyContent: "center", gap: 16, padding: 24 },
  titolo:        { color: P.GOLD_LT, fontSize: 18, fontWeight: "700", flexShrink: 1 },
  testo:         { color: P.TEXT, fontSize: 14 },
  nota:          { color: TENUE, fontSize: 13 },
  errore:        { color: "#F08A7E", fontSize: 14 },
  esito:         { paddingHorizontal: 16, paddingVertical: 8, fontSize: 14 },
  barra:         { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: P.BORDER, backgroundColor: P.PANEL },
  corpo:         { flex: 1, flexDirection: "row", minHeight: 0 },
  colonna:       { flex: 1, padding: 16, gap: 10 },
  lato:          { flexGrow: 0, flexShrink: 0, flexBasis: 300, borderRightWidth: 1, borderRightColor: P.BORDER },
  contenuto:     { padding: 16, gap: 20, paddingBottom: 60 },
  affiancati:    { flexDirection: "row", gap: 28, maxWidth: 1200 },
  gruppo:        { gap: 14 },
  cornice:       { alignItems: "center", paddingVertical: 10, borderRadius: 8, backgroundColor: "#141217" },
  pulsante:      { minHeight: 40, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", borderRadius: 6, borderWidth: 1, borderColor: P.GOLD },
  pieno:         { backgroundColor: P.GOLD },
  pulsanteTesto: { color: P.GOLD_LT, fontSize: 14, fontWeight: "700" },
  voce:          { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 6, gap: 2 },
  voceAperta:    { backgroundColor: "rgba(201,168,76,0.14)" },
  voceNome:      { color: P.TEXT, fontSize: 15, fontWeight: "600" },
  servizi:       { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  servizio:      { minHeight: 34, paddingHorizontal: 12, justifyContent: "center", borderRadius: 17, borderWidth: 1, borderColor: "#4A4236" },
  servizioAttivo: { borderColor: P.GOLD_LT, backgroundColor: "rgba(201,168,76,0.14)" },
  sezione:       { gap: 12, borderTopWidth: 1, borderTopColor: P.BORDER },
  sezioneTesta:  { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 44 },
  sezioneTitolo: { color: P.GOLD_LT, fontSize: 15, fontWeight: "700" },
});
