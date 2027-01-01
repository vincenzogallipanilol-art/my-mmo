import React, { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { Campo, Pulsante, Tendina, css, s } from "@/components/Admin/Moduli";
import { eliminaCasa, salvaCasa, salvaPersonaggioNpc, type Modulo } from "@/lib/admin";
import { regioneAlPunto } from "@/lib/data/alyseum";
import { TIPI_CASA, type Casa, type TipoCasa } from "@/lib/data/Case";
import { casellaPostazione, citta, impedimento, larga, raggiungibile } from "@/lib/game/citta";
import { figura } from "@/lib/game/figure";
import { INSEDIAMENTI, UNITA, type Insediamento } from "@/lib/game/rilievo";
import { GESTI, borgoDi } from "@/lib/game/routine";
import { STILI } from "@/lib/game/stili";
import { P } from "@/src/theme";

const LATO = 60, PX = 14;        // caselle della pianta e pixel di ognuna
const GRANDEZZE = ["villaggio", "città", "capitale"];
const COLORI: Record<string, string> = { casa: "#8A6A48", castello: "#6B6F86", tempio: "#8C86B8", bancarella: "#B98A3C", mura: "#55525E", torre: "#55525E", monumento: "#9AA0A8" };

type Bozza = Omit<Casa, "id"> & { id: string | null };
type Props = { elenco: Casa[]; cambiaElenco: (nuove: Casa[]) => void; tutti: Modulo[]; setTutti: React.Dispatch<React.SetStateAction<Modulo[]>> };

const chiaveDi = (e: Insediamento) => `${e.x},${e.y}`;
const regioneDi = (e: Insediamento) => regioneAlPunto(e.x / UNITA, e.y / UNITA)?.nome ?? "Terre Selvagge";

// Prepara una casa nuova, ancora da collocare
const nuovaBozza = (da: Partial<Bozza> = {}): Bozza => ({ nome: "", tipo: "casa", c: -1, r: -1, grande: false, tinta: 0, stile: null, ...da, id: null });

// Disegna la pianta di un abitato con la casa che si sta collocando
function disegnaPianta(tela: HTMLCanvasElement, e: Insediamento, bozza: Bozza, valida: boolean) {
  const ctx = tela.getContext("2d")!, q = citta(e), c0 = e.x - LATO / 2, r0 = e.y - LATO / 2;
  // Colora un rettangolo di caselle
  const riempi = (colore: string, c: number, r: number, largo = 1, alto = 1) => { ctx.fillStyle = colore; ctx.fillRect((c - c0) * PX, (r - r0) * PX, largo * PX, alto * PX); };
  for (let r = 0; r < LATO; r++) for (let c = 0; c < LATO; c++) riempi(["#33402E", "#7D7364", "#1C1D24"][q.vie[r * LATO + c]], c0 + c, r0 + r);
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  for (let i = 0; i <= LATO; i++) { ctx.beginPath(); ctx.moveTo(i * PX, 0); ctx.lineTo(i * PX, LATO * PX); ctx.moveTo(0, i * PX); ctx.lineTo(LATO * PX, i * PX); ctx.stroke(); }
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  // Disegna una casa del pannello: muri, facciata più chiara, posto di lavoro e nome
  const casa = (k: Bozza, colore: string, chiaro: string) => {
    riempi(colore, k.c, k.r - 1, larga(k), 2);
    riempi(chiaro, k.c, k.r + 0.75, larga(k), 0.25);
    if (TIPI_CASA[k.tipo].postazione !== null) riempi(chiaro, casellaPostazione(k as Casa) + 0.2, k.r + 1.2, 0.6, 0.6);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(k.nome || TIPI_CASA[k.tipo].nome, (k.c - c0 + larga(k) / 2) * PX, (k.r - r0 + 0.3) * PX);
  };
  for (const o of q.edifici) if (!o.casa) riempi(COLORI[o.tipo] ?? "#5E6B4C", o.c + 0.08, o.r - o.fondo + 1.08, o.largo - 0.16, o.fondo - 0.16);
  for (const o of q.edifici) if (o.casa && o.casa !== bozza.id && o.tipo === "casa") casa({ ...o, id: o.casa, nome: o.nome ?? "", tipo: "casa", grande: o.largo === 5, tinta: 0, stile: null }, "#3E6E9E", "#A9D0F0");
  if (bozza.c >= 0) casa(bozza, valida ? "#3E8E4E" : "#A83A34", valida ? "#A8E8B0" : "#F0A8A0");
}

// Sezione del pannello per creare le case, collocarle negli abitati e dire chi ci vive e chi ci lavora
export function PannelloCase({ elenco, cambiaElenco, tutti, setTutti }: Props) {
  const { width } = useWindowDimensions(), largo = width >= 1000;
  const regioni = useMemo(() => [...new Set(INSEDIAMENTI.map(regioneDi))].sort(), []);
  const [regione, setRegione] = useState(() => (regioni.includes("Mythalia") ? "Mythalia" : regioni[0]));
  const borghi = useMemo(() => INSEDIAMENTI.filter((e) => regioneDi(e) === regione).sort((a, b) => b.grandezza - a.grandezza || a.nome.localeCompare(b.nome)), [regione]);
  const [borgo, setBorgo] = useState<Insediamento>(() => borghi[0]);
  const [bozza, setBozza] = useState<Bozza>(nuovaBozza);
  const [modificata, setModificata] = useState(false);
  const [inAttesa, setInAttesa] = useState<(() => void) | null>(null); // cosa fare dopo aver scartato le modifiche
  const [daEliminare, setDaEliminare] = useState(false);
  const [lavorando, setLavorando] = useState(false);
  const [esito, setEsito] = useState<{ testo: string; buono: boolean } | null>(null);
  const pianta = useRef<HTMLCanvasElement>(null), foto = useRef<HTMLCanvasElement>(null);

  const problema = bozza.c < 0 ? "Tocca la pianta per scegliere dove metterla." : impedimento(borgo, citta(borgo), { ...bozza, id: bozza.id ?? "" }) ?? (raggiungibile(borgo, citta(borgo), bozza as Casa) ? null : "Da qui non si arriva alla piazza a piedi.");
  const pronta = !!bozza.nome.trim() && !problema && !lavorando;
  const stile = bozza.stile ?? citta(borgo).stile;

  // Cambia uno o più campi della casa
  function cambia(u: Partial<Bozza>) {
    setBozza((k) => ({ ...k, ...u }));
    setModificata(true);
    setEsito(null);
  }

  // Mostra un'altra casa, o una nuova, e l'abitato in cui si trova
  function mostra(k: Bozza, dove: Insediamento = borgo) {
    setRegione(regioneDi(dove));
    setBorgo(dove);
    setBozza(k);
    setModificata(false);
    setInAttesa(null);
    setDaEliminare(false);
    setEsito(null);
  }

  // Esegue subito un'azione, oppure prima chiede cosa fare delle modifiche non salvate
  const conCautela = (azione: () => void) => (modificata ? setInAttesa(() => azione) : azione());

  // Colloca la casa nella casella toccata, oppure apre la casa che c'è già
  function tocca(e: React.MouseEvent<HTMLCanvasElement>) {
    const q = e.currentTarget.getBoundingClientRect(), c = borgo.x - LATO / 2 + Math.floor(((e.clientX - q.left) / q.width) * LATO), r = borgo.y - LATO / 2 + Math.floor(((e.clientY - q.top) / q.height) * LATO);
    const altra = elenco.find((k) => k.id !== bozza.id && c >= k.c && c < k.c + larga(k) && r <= k.r && r > k.r - 2);
    if (altra) conCautela(() => mostra(altra));
    else cambia({ c: c - (larga(bozza) >> 1), r });
  }

  // Esegue un salvataggio, con l'avviso di come è andato
  async function esegui(azione: () => Promise<string>) {
    setLavorando(true);
    try {
      setEsito({ testo: await azione(), buono: true });
    } catch (e) {
      console.error("Casa non salvata:", e);
      setEsito({ testo: "Non salvato. Controlla la connessione e riprova.", buono: false });
    }
    setLavorando(false);
  }

  // Salva la casa aperta
  const salva = () => esegui(async () => {
    const { id, ...dati } = bozza, casa: Casa = { ...dati, nome: dati.nome.trim(), id: await salvaCasa(id, dati) };
    cambiaElenco([...elenco.filter((k) => k.id !== casa.id), casa]);
    mostra(casa);
    return `${casa.nome} salvata (${casa.id})`;
  });

  // Elimina la casa aperta e la toglie a chi la usava
  const elimina = () => esegui(async () => {
    const id = bozza.id!;
    await eliminaCasa(id);
    setTutti((prima) => prima.map((p) => ({ ...p, casa: p.casa === id ? "" : p.casa, lavoro: p.lavoro === id ? "" : p.lavoro, routine: p.routine.filter((q) => q.dove !== id) })));
    cambiaElenco(elenco.filter((k) => k.id !== id));
    mostra(nuovaBozza());
    return `${bozza.nome} eliminata`;
  });

  // Dà o toglie questa casa a un personaggio, come abitazione o come lavoro
  const assegna = (idNpc: string, campo: "casa" | "lavoro", valore: string) => esegui(async () => {
    const p = { ...tutti.find((q) => q.id === idNpc)!, [campo]: valore };
    await salvaPersonaggioNpc(p);
    setTutti((prima) => prima.map((q) => (q.id === idNpc ? p : q)));
    return `${p.nome} aggiornato`;
  });

  // Ridisegna la pianta e l'anteprima quando cambia qualcosa
  useEffect(() => { if (pianta.current) disegnaPianta(pianta.current, borgo, bozza, !problema); }, [borgo, bozza, elenco, problema]);
  useEffect(() => {
    const tela = foto.current, ctx = tela?.getContext("2d");
    if (!tela || !ctx) return;
    ctx.clearRect(0, 0, tela.width, tela.height);
    // Appoggia una figura del gioco con i piedi in un punto
    const metti = (f: ReturnType<typeof figura>, x: number, y: number) => {
      const q = document.createElement("canvas"), dati = new ImageData(f.w, f.h);
      new Uint32Array(dati.data.buffer).set(f.px);
      q.width = f.w; q.height = f.h;
      q.getContext("2d")!.putImageData(dati, 0, 0);
      ctx.drawImage(q, x - f.ax, y - f.ay);
    };
    const { postazione } = TIPI_CASA[bozza.tipo], base = tela.height - 80, x0 = tela.width / 2 - (larga(bozza) / 2) * 56;
    metti(figura("casa", stile * 4 + (bozza.grande ? 2 : 0) + bozza.tinta), tela.width / 2, base);
    if (postazione !== null) metti(figura("postazione", postazione), x0 + (casellaPostazione({ ...bozza, c: 0 } as Casa) + 0.5) * 56, base + 56);
  }, [bozza.tipo, bozza.grande, bozza.tinta, stile]);

  // Avvisa se si chiude la pagina con una casa non salvata
  useEffect(() => {
    const chiusura = (e: BeforeUnloadEvent) => { if (modificata) e.preventDefault(); };
    window.addEventListener("beforeunload", chiusura);
    return () => window.removeEventListener("beforeunload", chiusura);
  });

  // Elenco di chi abita o lavora qui, con la tendina per aggiungere qualcuno
  const gente = (campo: "casa" | "lavoro", titolo: string) => {
    const qui = tutti.filter((p) => p[campo] === bozza.id);
    return (
      <View style={{ gap: 6 }}>
        <Tendina nome={titolo} valore="" vuoto={lavorando ? "Salvataggio…" : "Aggiungi un personaggio"} voci={tutti.filter((p) => p.id && p[campo] !== bozza.id).sort((a, b) => a.nome.localeCompare(b.nome)).map((p) => ({ id: p.id!, nome: `${p.nome} (${p.ruolo})` }))} onCambia={(id) => id && !lavorando && assegna(id, campo, bozza.id!)} />
        <View style={s.servizi}>
          {qui.map((p) => (
            <TouchableOpacity key={p.id} style={[s.servizio, s.servizioAttivo]} disabled={lavorando} onPress={() => assegna(p.id!, campo, "")} accessibilityRole="button" accessibilityLabel={`Togli ${p.nome}`}>
              <Text style={[s.testo, { color: P.GOLD_LT }]}>{p.nome}  ✕</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  return (
    <View style={s.schermo}>
      <View style={s.barra}>
        <Text style={[s.titolo, { flexGrow: 1 }]} numberOfLines={1}>{bozza.id ? `${bozza.nome || "Senza nome"} (${bozza.id})` : "Nuova casa"}</Text>
        <Pulsante testo="Nuova" onPress={() => conCautela(() => mostra(nuovaBozza()))} />
        {bozza.id && <Pulsante testo="Elimina" onPress={() => setDaEliminare(true)} spento={lavorando} />}
        <Pulsante testo={lavorando ? "Salvataggio…" : "Salva"} onPress={salva} spento={!pronta} pieno />
      </View>
      {(inAttesa || daEliminare) && (
        <View style={s.barra}>
          <Text style={[s.testo, { flexGrow: 1 }]}>{inAttesa ? "Hai modifiche non salvate." : `Eliminare ${bozza.nome}? Chi ci abita o ci lavora resta senza.`}</Text>
          <Pulsante testo="Resta qui" onPress={() => { setInAttesa(null); setDaEliminare(false); }} />
          <Pulsante testo={inAttesa ? "Scarta le modifiche" : "Elimina"} onPress={inAttesa ?? elimina} />
        </View>
      )}
      {esito && <Text style={[s.esito, { color: esito.buono ? "#7FCB86" : "#F08A7E" }]} accessibilityLiveRegion="polite">{esito.testo}</Text>}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.contenuto, largo && { flexDirection: "row", gap: 28 }]} keyboardShouldPersistTaps="handled">
        <View style={[s.gruppo, largo && { flex: 1, maxWidth: 760 }]}>
          <div style={css.campi}>
            <Tendina nome="Regione" valore={regione} voci={regioni.map((r) => ({ id: r, nome: r }))} onCambia={(r) => { setRegione(r); const [primo] = INSEDIAMENTI.filter((e) => regioneDi(e) === r).sort((a, b) => b.grandezza - a.grandezza); setBorgo(primo); if (bozza.c >= 0) cambia({ c: -1, r: -1 }); }} />
            <Tendina nome="Abitato" valore={chiaveDi(borgo)} voci={borghi.map((e) => ({ id: chiaveDi(e), nome: `${e.nome} (${GRANDEZZE[e.grandezza]})` }))} onCambia={(k) => { setBorgo(borghi.find((e) => chiaveDi(e) === k)!); if (bozza.c >= 0) cambia({ c: -1, r: -1 }); }} />
          </div>
          <Text style={problema ? s.errore : [s.testo, { color: "#7FCB86" }]}>{problema ?? "Il posto va bene."}</Text>
          <canvas ref={pianta} width={LATO * PX} height={LATO * PX} onClick={tocca} role="img" aria-label={`Pianta di ${borgo.nome}`} style={{ width: "100%", borderRadius: 8, cursor: "crosshair" }} />
          <Text style={s.nota}>Grigio chiaro: strade e piazza. Marrone: case già presenti, che lasciano il posto alla tua. Blu: le altre case create da te. Il riquadro chiaro è dove si lavora.</Text>
        </View>
        <View style={[s.gruppo, largo && { width: 340 }]}>
          <View style={s.cornice}><canvas ref={foto} width={330} height={400} style={{ width: 215, height: 260 }} /></View>
          <Campo nome="Nome" valore={bozza.nome} onCambia={(nome) => cambia({ nome })} />
          <div style={css.campi}>
            <Tendina nome="Tipo" valore={bozza.tipo} voci={Object.entries(TIPI_CASA).map(([id, t]) => ({ id, nome: t.nome }))} onCambia={(tipo) => cambia({ tipo: tipo as TipoCasa })} />
            <Tendina nome="Misura" valore={bozza.grande ? "1" : "0"} voci={[{ id: "0", nome: "Piccola" }, { id: "1", nome: "Grande" }]} onCambia={(v) => cambia({ grande: v === "1" })} />
            <Tendina nome="Tetto" valore={String(bozza.tinta)} voci={[{ id: "0", nome: "Primo colore" }, { id: "1", nome: "Secondo colore" }]} onCambia={(v) => cambia({ tinta: v === "1" ? 1 : 0 })} />
            <Tendina nome="Stile" valore={bozza.stile === null ? "" : String(bozza.stile)} vuoto="Quello dell'abitato" voci={STILI.map((q, i) => ({ id: String(i), nome: q.nome }))} onCambia={(v) => cambia({ stile: v === "" ? null : Number(v) })} />
          </div>
          {TIPI_CASA[bozza.tipo].postazione !== null && <Text style={s.nota}>{`Chi ci lavora: ${GESTI[TIPI_CASA[bozza.tipo].gesto].toLowerCase()}.`}</Text>}
          {bozza.id ? <>{gente("casa", "Chi ci abita")}{gente("lavoro", "Chi ci lavora")}</> : <Text style={s.nota}>Dopo averla salvata puoi scegliere chi ci abita e chi ci lavora.</Text>}
          <Text style={s.sezioneTitolo}>Case create ({elenco.length})</Text>
          {[...elenco].sort((a, b) => a.nome.localeCompare(b.nome)).map((k) => (
            <TouchableOpacity key={k.id} style={[s.voce, k.id === bozza.id && s.voceAperta]} onPress={() => conCautela(() => mostra(k, borgoDi(k) ?? borgo))} accessibilityRole="button">
              <Text style={s.voceNome}>{k.nome}</Text>
              <Text style={s.nota}>{[TIPI_CASA[k.tipo].nome, borgoDi(k)?.nome].filter(Boolean).join(" · ")}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
