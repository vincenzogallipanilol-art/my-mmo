import React, { useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { FinestraScorrevole } from "@/components/UI/Adattivi";
import { ITEMS, RARITA_COLOR, getIconaItem } from "@/lib/data/items";
import { riempi } from "@/lib/data/bottino";
import type { Drop } from "@/lib/data/drop";
import { EVENTI, ISCRIZIONI, NOME_PROVA, type Effetto, type Prova, type SceltaEvento } from "@/lib/data/scoperte";
import { fermateDa, giaFatta, indicazioni, luoghiInVista, type Scoperta } from "@/lib/game/scoperte";
import { UNITA } from "@/lib/game/rilievo";
import { prezzoCarovana } from "@/lib/logic/viaggio";

const PROVA_BASE = 40, PESO_STAT = 3, PROVA_MIN = 15, PROVA_MAX = 90; // probabilità di una prova: base, punti per statistica, limiti
const VIGORE_GALLERIA = 15;                 // vigore per sgombrare una galleria
const PONTE_BASE = 20, PONTE_CASELLA = 4;   // argento per riparare un ponte: base e per ogni casella
const RIPOSO = 9999;                        // un rifugio riporta vita e vigore al massimo
const EXP_ROVINA = 12, EXP_PANORAMA = 20;

// Ciò che una scoperta cambia nel gioco: ricompensa, argento speso, vita e vigore, viaggio da fare; "entra" fa scendere nella galleria
export type Esito = { premi?: Drop; costo?: number; hp?: number; vigore?: number; vai?: { x: number; y: number }; entra?: boolean; viaggio?: string; fatta?: boolean; panorama?: boolean };
type Statistiche = Record<Prova, number>;
type Props = { scoperta: Scoperta; livello: number; stat: Statistiche; argento: number; vigore: number; compi: (e: Esito) => void; chiudi: () => void };

// Probabilità di riuscire in una prova, in percentuale
function probabilita(prova: Prova, stat: Statistiche): number {
  return Math.round(Math.max(PROVA_MIN, Math.min(PROVA_MAX, PROVA_BASE + stat[prova] * PESO_STAT + (prova === "luk" ? 0 : stat.luk))));
}

// Pulsante di scelta con una nota a destra; spento quando manca qualcosa
function Scelta({ testo, nota, spento, onPress }: { testo: string; nota?: string; spento?: boolean; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [s.scelta, spento && s.spenta, pressed && { opacity: 0.75 }]} onPress={onPress} disabled={spento} accessibilityRole="button">
      <Text style={s.sceltaTxt}>{testo}</Text>
      {!!nota && <Text style={s.nota}>{nota}</Text>}
    </Pressable>
  );
}

// Elenco di ciò che si è guadagnato o perso
function Guadagni({ premi, hp, vigore }: Pick<Esito, "premi" | "hp" | "vigore">) {
  const righe: [string, string][] = [];
  if (premi?.argento) righe.push([`+${premi.argento} argento`, "#C8C8C8"]);
  if (premi?.oro) righe.push([`+${premi.oro} oro`, P.GOLD_LT]);
  if (premi?.exp) righe.push([`+${premi.exp} EXP`, "#B9A5FF"]);
  for (const id of premi?.oggetti ?? []) { const i = ITEMS.find((q) => q.id === id); if (i) righe.push([`${getIconaItem(i)} ${i.nome} (${i.rarita})`, RARITA_COLOR[i.rarita]]); }
  if (hp) righe.push([`${hp > 0 ? "+" : ""}${hp} HP`, hp > 0 ? "#7FCB86" : "#FF9C94"]);
  if (vigore) righe.push([`${vigore > 0 ? "+" : ""}${vigore} vigore`, vigore > 0 ? "#7FCB86" : "#FF9C94"]);
  return <View style={s.guadagni}>{righe.map(([testo, colore]) => <Text key={testo} style={[s.guadagno, { color: colore }]}>{testo}</Text>)}</View>;
}

// Finestra di una scoperta: racconto, scelte e risultato. Vale per rovine, eventi, cerchi di pietre, cartelli, carovane, gallerie e ponti
export function FinestraScoperta({ scoperta: q, livello, stat, argento, vigore, compi, chiudi }: Props) {
  const [fine, setFine] = useState<{ testo: string } & Pick<Esito, "premi" | "hp" | "vigore"> | null>(null);
  const gia = useMemo(() => giaFatta(q), [q.id]);
  const evento = q.tipo === "evento" ? EVENTI[q.indice] : null;

  // Applica un effetto e ne mostra il risultato
  function applica(e: Effetto, costo = 0) {
    const premi = e.premio && riempi(e.premio, livello);
    compi({ premi, costo, hp: e.hp, vigore: e.vigore, fatta: true });
    setFine({ testo: e.testo, premi, hp: e.hp, vigore: e.vigore });
  }

  // Tenta una scelta di un evento: se c'è una prova decide il caso, aiutato dalle statistiche
  function tenta(e: SceltaEvento) {
    applica(!e.prova || !e.male || Math.random() * 100 < probabilita(e.prova, stat) ? e.bene : e.male, e.costo);
  }

  // Fruga tra le rovine
  function esplora() {
    const premi = riempi("medio", livello);
    applicaPremi({ ...premi, exp: premi.exp + EXP_ROVINA }, ISCRIZIONI[q.seme % ISCRIZIONI.length]);
  }

  // Consegna una ricompensa già pronta con il suo racconto
  function applicaPremi(premi: Drop, testo: string) {
    compi({ premi, fatta: true });
    setFine({ testo, premi });
  }

  // Guarda lontano dal cerchio di pietre: la prima volta insegna qualcosa
  function guarda() {
    compi({ premi: gia ? undefined : { exp: EXP_PANORAMA, argento: 0, oro: 0, oggetti: [] }, fatta: true, panorama: true });
    chiudi();
  }

  // Corpo della finestra secondo il tipo di scoperta
  function corpo() {
    if (fine) return <><Text style={s.racconto}>{fine.testo}</Text><Guadagni {...fine} /><Scelta testo="Continua" onPress={chiudi} /></>;
    if (evento) return (
      <>
        <Text style={s.racconto}>{evento.racconto}</Text>
        {evento.scelte.map((e) => <Scelta key={e.testo} testo={e.testo} spento={!!e.costo && argento < e.costo} onPress={() => tenta(e)}
          nota={[e.costo && `${e.costo} argento`, e.prova && `${NOME_PROVA[e.prova]} ${probabilita(e.prova, stat)}%`].filter(Boolean).join(", ") || undefined} />)}
        <Scelta testo="Prosegui per la tua strada" onPress={chiudi} />
      </>
    );
    if (q.tipo === "rovina") return <><Text style={s.racconto}>Pietre che hanno visto regni nascere e cadere. Tra le crepe si intravede un'iscrizione.</Text><Scelta testo="Leggi e fruga tra le macerie" onPress={esplora} /><Scelta testo="Lascia riposare i morti" onPress={chiudi} /></>;
    if (q.tipo === "panorama") {
      const n = luoghiInVista(q).length;
      return <><Text style={s.racconto}>Sette pietre, sette voci che sussurrano la stessa parola. Al centro del cerchio la terra vibra e lo sguardo si allunga oltre l'orizzonte.</Text><Scelta testo="Chiudi gli occhi e guarda lontano" nota={`${n} ${n === 1 ? "luogo" : "luoghi"}`} onPress={guarda} /><Scelta testo="Esci dal cerchio" onPress={chiudi} /></>;
    }
    if (q.tipo === "cartello") return (
      <>
        {indicazioni(q).map((d) => (
          <View key={d.insediamento.x + "," + d.insediamento.y} style={s.riga}>
            <Ionicons name="arrow-up" size={20} color={P.GOLD_LT} style={{ transform: [{ rotate: `${d.gradi}deg` }] }} />
            <Text style={s.luogo} numberOfLines={1}>{d.insediamento.nome}</Text>
            <Text style={s.nota}>{d.passi.toLocaleString("it-IT")} passi</Text>
          </View>
        ))}
        <Scelta testo="Riprendi il cammino" onPress={chiudi} />
      </>
    );
    if (q.tipo === "carovana") return (
      <>
        <Text style={s.racconto}>«Si parte appena sali. Il prezzo dipende dalla strada.» Hai {argento.toLocaleString("it-IT")} argento.</Text>
        {fermateDa(q).map((d) => {
          const prezzo = prezzoCarovana(d.distanza / UNITA), nome = d.insediamento.nome;
          return <Scelta key={d.arrivo.x + "," + d.arrivo.y} testo={`${nome}${d.insediamento.grandezza === 2 ? " (capitale)" : ""}`} nota={`${d.verso}, ${prezzo} argento`} spento={argento < prezzo}
            onPress={() => { compi({ costo: prezzo, vai: d.arrivo, viaggio: `In carovana verso ${nome}` }); chiudi(); }} />;
        })}
        <Scelta testo="Resta qui" onPress={chiudi} />
      </>
    );
    if (q.tipo === "rifugio") return gia ? (
      <><Text style={s.racconto}>«Per oggi hai già dormito al caldo. Domani la zuppa è di nuovo pronta.»</Text><Scelta testo="Rimettiti in cammino" onPress={chiudi} /></>
    ) : (
      <><Text style={s.racconto}>Fuoco acceso, zuppa densa, una coperta che sa di fumo. Fuori il vento gratta alla porta.</Text>
        <Scelta testo="Riposa accanto al fuoco" nota="vita e vigore" onPress={() => { compi({ hp: RIPOSO, vigore: RIPOSO, fatta: true }); setFine({ testo: "Ti svegli leggero. Hai recuperato tutta la vita e tutto il vigore." }); }} />
        <Scelta testo="Rimettiti in cammino" onPress={chiudi} /></>
    );
    if (q.tipo === "galleria") return gia ? (
      <><Text style={s.racconto}>Le torce sono accese. Si sente l'aria dell'altra uscita, e qualcosa che si muove nel mezzo.</Text><Scelta testo="Entra nella galleria" nota="dungeon" onPress={() => { compi({ entra: true, viaggio: q.nome }); chiudi(); }} /><Scelta testo="Resta qui" onPress={chiudi} /></>
    ) : (
      <><Text style={s.racconto}>L'ingresso è franato, ma da dentro arriva un filo d'aria: c'è un'altra uscita.</Text>
        <Scelta testo="Sgombra le macerie" nota={`${VIGORE_GALLERIA} vigore`} spento={vigore < VIGORE_GALLERIA} onPress={() => { compi({ vigore: -VIGORE_GALLERIA, fatta: true }); setFine({ testo: "L'ultima pietra rotola via. Da ora la galleria è aperta da entrambe le parti: dentro però non sei solo.", vigore: -VIGORE_GALLERIA }); }} />
        <Scelta testo="Lascia perdere" onPress={chiudi} /></>
    );
    if (q.tipo === "ponte" && q.sponde) {
      const [a, b] = q.sponde, costo = PONTE_BASE + Math.round(Math.hypot(a.x - b.x, a.y - b.y)) * PONTE_CASELLA;
      return <><Text style={s.racconto}>Restano due pali e qualche asse. Con legno nuovo e corde robuste si potrebbe passare di nuovo.</Text>
        <Scelta testo="Ripara il ponte" nota={`${costo} argento`} spento={argento < costo} onPress={() => { compi({ costo, fatta: true }); setFine({ testo: "Il ponte è di nuovo in piedi e resterà aperto per te." }); }} />
        <Scelta testo="Cerca un guado" onPress={chiudi} /></>;
    }
    return <Scelta testo="Continua" onPress={chiudi} />;
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={chiudi}>
      <View style={s.velo}>
        <FinestraScorrevole>
          <View style={s.finestra}>
            <Text style={s.titolo}>{q.tipo === "carovana" ? `Carovana di ${q.insediamento?.nome}` : q.nome}</Text>
            {corpo()}
          </View>
        </FinestraScorrevole>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  velo:     { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 16 },
  finestra: { width: "100%", maxWidth: 420, backgroundColor: P.PANEL, borderWidth: 1, borderColor: P.GOLD, borderRadius: 10, padding: 18, gap: 10 },
  titolo:   { color: P.GOLD_LT, fontSize: 20, fontWeight: "700" },
  racconto: { color: P.TEXT, fontSize: 15, lineHeight: 21 },
  scelta:   { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: "rgba(201,168,76,0.6)" },
  spenta:   { opacity: 0.4 },
  sceltaTxt:{ flexShrink: 1, color: P.GOLD_LT, fontSize: 15, fontWeight: "600" },
  nota:     { color: "#BDB6A6", fontSize: 13 },
  riga:     { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 34 },
  luogo:    { flex: 1, color: P.TEXT, fontSize: 16, fontWeight: "600" },
  guadagni: { gap: 4 },
  guadagno: { fontSize: 15, fontWeight: "700" },
});
