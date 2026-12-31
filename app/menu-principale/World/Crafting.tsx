import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import {
  checkMateriali, doveSiTrova, esperienzaPotenzia, esperienzaRicetta, fetchRecipesFromSupabase, livelloArtigiano, potenzia, potenziabili,
  prepara, puoCraftare, puoPotenziare, ricettaSbloccata, volteMassime, LIVELLO_ARTIGIANO_MAX,
  type Banco, type Materiale, type Potenziabile, type Recipe,
} from "@/lib/data/crafting";
import { fetchItemsFromSupabase, getItemById, type Item } from "@/lib/data/items";
import type { Personaggio } from "@/lib/personaggi";
import { bancoPng } from "@/lib/game/iconeOggetti";
import { formatBonus, formatFull } from "@/components/Condivisi/Formulario";
import { ConfirmPopUp, InfoPopUp } from "@/components/Condivisi/Pop-Up";
import { Griglia, Intestazione } from "@/components/UI/Adattivi";
import { IconaValuta } from "@/components/UI/IconaValuta";
import { Barra, Bottone, IconaOggetto, Immagine, M, Pannello, Schede, Scelta } from "@/components/UI/Pannelli";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";

type Scheda = Banco | "potenzia";
type CatFilter = "Tutti" | Recipe["categoria"];
type Avviso = { titolo: string; testo: string; item?: Item };

const LATO_ICONA = norm(24);
const SCHEDE: { id: Scheda; nome: string; icona: React.ReactNode }[] = [
  { id: "fucina",       nome: "Fucina",       icona: <Immagine png={bancoPng("fucina")} lato={LATO_ICONA} /> },
  { id: "alchimia",     nome: "Alchimia",     icona: <Immagine png={bancoPng("alchimia")} lato={LATO_ICONA} /> },
  { id: "raffinazione", nome: "Raffinazione", icona: <Immagine png={bancoPng("raffinazione")} lato={LATO_ICONA} /> },
  { id: "potenzia",     nome: "Potenzia",     icona: <Immagine png={bancoPng("potenzia")} lato={LATO_ICONA} /> },
];
const VERBO: Record<Banco, string> = { fucina: "Forgia", alchimia: "Prepara", raffinazione: "Raffina" };
const CATEGORIE: CatFilter[] = ["Tutti", "Arma", "Armatura", "Gioiello", "Consumabile", "Materiale"];

// Riga dei materiali e dell'argento richiesti: toccando un materiale si legge dove si trova
function Richiesti({ p, materiali, costo, volte = 1, onDove }: { p: Personaggio; materiali: Materiale[]; costo: number; volte?: number; onDove: (id: string) => void }) {
  return (
    <View style={s.richiesti}>
      {checkMateriali(p.inventario ?? [], { materiali }, volte).map((m) => {
        const item = getItemById(m.item_id), nome = item?.nome ?? m.item_id;
        return (
          <Pressable key={m.item_id} style={[s.materiale, { borderColor: m.ok ? M.VERDE : M.ROSSO }]} onPress={() => onDove(m.item_id)} accessibilityRole="button" accessibilityLabel={`${nome}: ne hai ${m.disponibili} su ${m.richiesti}. Tocca per sapere dove si trova`}>
            {item && <IconaOggetto item={item} lato={norm(28)} />}
            <View style={s.cresce}>
              <Text style={s.materialeNome} numberOfLines={2}>{nome}</Text>
              <Text style={[s.quantita, { color: m.ok ? M.VERDE : M.ROSSO }]}>{m.disponibili}/{m.richiesti}</Text>
            </View>
          </Pressable>
        );
      })}
      <View style={s.costo} accessible accessibilityLabel={`Costa ${costo * volte} monete d'argento`}>
        <IconaValuta valuta="argento" lato={norm(16)} />
        <Text style={[s.quantita, { color: p.argento >= costo * volte ? P.TEXT : M.ROSSO }]}>{formatFull(costo * volte)}</Text>
      </View>
    </View>
  );
}

// Scheda di una ricetta: cosa si ottiene, cosa serve, quante volte prepararla
function SchedaRicetta({ p, recipe, occupato, onPrepara, onDove }: { p: Personaggio; recipe: Recipe; occupato: boolean; onPrepara: (volte: number) => void; onDove: (id: string) => void }) {
  const [scelte, setScelte] = useState(1);
  const item = getItemById(recipe.item_risultato), aperta = ricettaSbloccata(p, recipe);
  const massimo = aperta ? volteMassime(p.inventario ?? [], recipe, p.argento) : 0;
  const volte = Math.max(1, Math.min(scelte, massimo)), pronta = aperta && puoCraftare(p.inventario ?? [], recipe, p.argento, volte);
  const pezzi = recipe.quantita_risultato * volte;
  const manca = [
    p.livello < recipe.livello_min && `livello ${recipe.livello_min}`,
    livelloArtigiano(p.esperienza_artigiano).livello < recipe.livello_artigiano && `artigiano di livello ${recipe.livello_artigiano}`,
  ].filter(Boolean).join(" e ");
  return (
    <Pannello colore={pronta ? P.GOLD : M.SPENTO}>
      <View style={[s.testa, !aperta && s.chiusa]}>
        {item && <IconaOggetto item={item} lato={norm(48)} />}
        <View style={s.cresce}>
          <Text style={s.nome}>{recipe.nome_risultato}{recipe.quantita_risultato > 1 ? ` x${recipe.quantita_risultato}` : ""}</Text>
          <Text style={s.nota}>{recipe.descrizione || (item && (item.categoria === "COLLEZIONABILE" ? item.descrizione : formatBonus(item)))}</Text>
        </View>
      </View>
      <Richiesti p={p} materiali={recipe.materiali} costo={recipe.costo_forge_argento} volte={volte} onDove={onDove} />
      {!aperta ? <Text style={s.manca}>Serve {manca}</Text> : (
        <View style={s.azioni}>
          {massimo > 1 && (
            <View style={s.passi}>
              <Scelta testo="−" descrizione="Uno in meno" attivo={false} onPress={() => setScelte(Math.max(1, volte - 1))} />
              <Text style={s.volte} accessibilityLabel={`Preparazioni: ${volte}`}>{volte}</Text>
              <Scelta testo="+" descrizione="Uno in più" attivo={false} onPress={() => setScelte(Math.min(massimo, volte + 1))} />
              <Scelta testo="Max" descrizione={`Il massimo: ${massimo}`} attivo={volte === massimo} onPress={() => setScelte(massimo)} />
            </View>
          )}
          <Bottone testo={pronta ? `${VERBO[recipe.banco]}${pezzi > 1 ? ` x${pezzi}` : ""}` : p.argento < recipe.costo_forge_argento && massimo === 0 && checkMateriali(p.inventario ?? [], recipe).every((m) => m.ok) ? "Argento insufficiente" : "Materiali mancanti"} spento={!pronta || occupato} onPress={() => { setScelte(1); onPrepara(volte); }} />
        </View>
      )}
    </Pannello>
  );
}

// Scheda di un oggetto da potenziare: com'è, come diventa e cosa serve
function SchedaPotenzia({ p, q, occupato, onPotenzia, onDove }: { p: Personaggio; q: Potenziabile; occupato: boolean; onPotenzia: () => void; onDove: (id: string) => void }) {
  const livello = p.livello >= q.a.livello_min, pronta = puoPotenziare(p, q);
  return (
    <Pannello colore={pronta ? M.VIOLA : M.SPENTO}>
      <View style={s.testa}>
        <IconaOggetto item={q.da} lato={norm(42)} />
        <Text style={s.freccia}>→</Text>
        <IconaOggetto item={q.a} lato={norm(42)} />
        <View style={s.cresce}>
          <Text style={s.nota}>{q.da.nome}{q.slot ? " (indossato)" : ""}</Text>
          <Text style={s.nome}>{q.a.nome}</Text>
        </View>
      </View>
      <Text style={s.nota}>Ora {formatBonus(q.da)}{"\n"}<Text style={{ color: M.VERDE, fontWeight: "700" }}>Dopo {formatBonus(q.a)}</Text></Text>
      <Richiesti p={p} materiali={q.materiali} costo={q.costo} onDove={onDove} />
      {!livello ? <Text style={s.manca}>Serve livello {q.a.livello_min}</Text>
        : <Bottone testo={pronta ? "Potenzia" : p.argento < q.costo ? "Argento insufficiente" : "Materiali mancanti"} colore={M.VIOLA} spento={!pronta || occupato} onPress={onPotenzia} />}
    </Pannello>
  );
}

// Fucina di una città: tre banchi per preparare oggetti e uno per potenziarli
export default function Crafting() {
  const { personaggio, aggiornaStat } = useAuth();
  const { citta } = useLocalSearchParams<{ citta?: string }>();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [scheda, setScheda]   = useState<Scheda>("fucina");
  const [catFilt, setCatFilt] = useState<CatFilter>("Tutti");
  const [soloPronte, setSoloPronte] = useState(false);
  const [occupato, setOccupato] = useState(false);
  const [avviso, setAvviso] = useState<Avviso | null>(null);
  const [daPotenziare, setDaPotenziare] = useState<Potenziabile | null>(null); // in attesa di conferma
  const inUso = useRef(false); // evita che un doppio tocco consumi due volte i materiali

  // Carica ricette e oggetti
  function carica() {
    setLoading(true);
    Promise.all([fetchRecipesFromSupabase(), fetchItemsFromSupabase()]).then(([r]) => setRecipes(r)).finally(() => setLoading(false));
  }
  useEffect(carica, []);

  if (!personaggio) return null;
  const p = personaggio, artigiano = livelloArtigiano(p.esperienza_artigiano);

  // Cambia banco e toglie il filtro di categoria, che vale solo per quello di prima
  function cambiaScheda(id: Scheda) {
    setScheda(id);
    setCatFilt("Tutti");
  }

  // Mostra come procurarsi un materiale
  function dove(id: string) {
    const item = getItemById(id);
    setAvviso({ titolo: item?.nome ?? id, testo: doveSiTrova(id), item });
  }

  // Salva il risultato di un lavoro e lo racconta; dice anche se l'artigiano è salito di livello
  async function salva(modifiche: Partial<Personaggio> | null, titolo: string, testo: string, item?: Item) {
    if (!modifiche || inUso.current) return;
    inUso.current = true;
    setOccupato(true);
    try {
      await aggiornaStat(modifiche);
      const nuovo = livelloArtigiano(modifiche.esperienza_artigiano).livello;
      setAvviso({ titolo, testo: testo + (nuovo > artigiano.livello ? `\nOra sei un artigiano di livello ${nuovo}!` : ""), item });
    } catch {
      setAvviso({ titolo: "Lavoro non salvato", testo: "Connessione assente: riprova." });
    }
    inUso.current = false;
    setOccupato(false);
  }

  // Prepara una ricetta il numero di volte scelto
  function crafta(recipe: Recipe, volte: number) {
    const pezzi = recipe.quantita_risultato * volte;
    salva(prepara(p, recipe, volte), "Fatto!", `${recipe.nome_risultato}${pezzi > 1 ? ` x${pezzi}` : ""} nello zaino.\nEsperienza artigiano +${esperienzaRicetta(recipe) * volte}`, getItemById(recipe.item_risultato));
  }

  // Potenzia l'oggetto scelto, dopo la conferma
  function confermaPotenzia() {
    if (!daPotenziare) return;
    const q = daPotenziare;
    setDaPotenziare(null);
    salva(potenzia(p, q), "Potenziato!", `${q.da.nome} è diventato ${q.a.nome}.\nEsperienza artigiano +${esperienzaPotenzia(q)}`, q.a);
  }

  const delBanco = recipes.filter((r) => r.banco === scheda);
  const categorie = CATEGORIE.filter((c) => c === "Tutti" || delBanco.some((r) => r.categoria === c));
  const lista = delBanco.filter((r) => (catFilt === "Tutti" || r.categoria === catFilt) && (!soloPronte || (ricettaSbloccata(p, r) && puoCraftare(p.inventario ?? [], r, p.argento))));
  const oggetti = scheda === "potenzia" && !loading ? potenziabili(p).filter((q) => !soloPronte || puoPotenziare(p, q)) : [];
  const vuoto = scheda === "potenzia" ? oggetti.length === 0 : lista.length === 0;

  return (
    <View style={s.container}>
      <Intestazione style={s.header}>
        <Text style={s.titolo} accessibilityRole="header">{citta ? `Fucina di ${citta}` : "Fucina"}</Text>
        <View style={s.argento}>
          <IconaValuta valuta="argento" lato={norm(16)} />
          <Text style={s.quantita}>{formatFull(p.argento)}</Text>
        </View>
      </Intestazione>
      <Schede voci={SCHEDE} attiva={scheda} cambia={cambiaScheda} />

      {loading ? (
        <View style={s.centro}><ActivityIndicator color={P.GOLD} /><Text style={s.nota}>Accendo il fuoco</Text></View>
      ) : (
        <ScrollView key={scheda} contentContainerStyle={s.lista} showsVerticalScrollIndicator={false}>
          {artigiano.livello < LIVELLO_ARTIGIANO_MAX
            ? <Barra nome={`Artigiano, livello ${artigiano.livello}`} val={artigiano.fatti} max={artigiano.servono} colore={P.GOLD_LT} />
            : <Text style={s.massimo}>Artigiano, livello {artigiano.livello}: il massimo</Text>}
          <View style={s.filtri}>
            <Scelta testo="Posso farlo ora" attivo={soloPronte} onPress={() => setSoloPronte(!soloPronte)} />
            {categorie.length > 2 && categorie.map((c) => <Scelta key={c} testo={c} attivo={catFilt === c} onPress={() => setCatFilt(c)} />)}
          </View>

          {vuoto && (
            <View style={s.centro}>
              <Text style={s.vuoto}>{soloPronte ? "Per ora non hai ciò che serve." : scheda === "potenzia" ? "Non hai oggetti da potenziare." : "Nessuna ricetta disponibile."}</Text>
              {recipes.length === 0 && scheda !== "potenzia" && <Bottone testo="Riprova" stile={s.riprova} onPress={carica} />}
            </View>
          )}
          <Griglia>
            {scheda === "potenzia"
              ? oggetti.map((q) => <SchedaPotenzia key={`${q.slot ?? q.idx}-${q.da.id}`} p={p} q={q} occupato={occupato} onPotenzia={() => setDaPotenziare(q)} onDove={dove} />)
              : lista.map((r) => <SchedaRicetta key={r.id} p={p} recipe={r} occupato={occupato} onPrepara={(volte) => crafta(r, volte)} onDove={dove} />)}
          </Griglia>
        </ScrollView>
      )}

      <InfoPopUp visible={!!avviso} titolo={avviso?.titolo ?? ""} descrizione={avviso?.testo ?? ""} item={avviso?.item} onClose={() => setAvviso(null)} />
      <ConfirmPopUp
        visible={!!daPotenziare}
        titolo="Vuoi potenziarlo?"
        corpo={daPotenziare ? `${daPotenziare.da.nome} diventa ${daPotenziare.a.nome}. Costa ${formatFull(daPotenziare.costo)} argento e i materiali indicati. Non si può tornare indietro.` : ""}
        labelConferma="Potenzia"
        colorConferma={M.VIOLA}
        onConferma={confermaPotenzia}
        onAnnulla={() => setDaPotenziare(null)}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: M.FONDO },
  header:    { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: norm(10), paddingHorizontal: norm(14), paddingVertical: norm(6) },
  titolo:    { flexShrink: 1, color: P.GOLD_LT, fontSize: norm(18), fontWeight: "900" },
  argento:   { flexDirection: "row", alignItems: "center", gap: norm(5) },
  lista:     { padding: norm(12), paddingBottom: norm(40), gap: norm(12) },
  filtri:    { flexDirection: "row", flexWrap: "wrap", gap: norm(6) },
  centro:    { alignItems: "center", gap: norm(12), paddingVertical: norm(28) },
  vuoto:     { color: P.TEXT, fontSize: norm(14), textAlign: "center" },
  riprova:   { flexGrow: 0, minWidth: norm(140) },
  massimo:   { color: P.GOLD_LT, fontSize: norm(12), fontWeight: "800" },

  testa:     { flexDirection: "row", alignItems: "center", gap: norm(10) },
  chiusa:    { opacity: 0.55 },
  cresce:    { flex: 1 },
  nome:      { color: P.TEXT, fontSize: norm(14.5), fontWeight: "800" },
  nota:      { color: M.NOTA, fontSize: norm(12), lineHeight: norm(17) },
  freccia:   { color: M.VIOLA, fontSize: norm(18), fontWeight: "900" },
  manca:     { color: M.GIALLO, fontSize: norm(12.5), fontWeight: "700" },

  richiesti: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: norm(6) },
  materiale: { flexGrow: 1, flexBasis: "46%", minHeight: 44, flexDirection: "row", alignItems: "center", gap: norm(7), padding: norm(5), borderWidth: 1, borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.05)" },
  materialeNome: { color: P.TEXT, fontSize: norm(11.5), fontWeight: "600" },
  quantita:  { color: P.TEXT, fontSize: norm(13), fontWeight: "800" },
  costo:     { minHeight: 44, flexDirection: "row", alignItems: "center", gap: norm(5), paddingHorizontal: norm(6) },
  azioni:    { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: norm(8) },
  passi:     { flexDirection: "row", alignItems: "center", gap: norm(6) },
  volte:     { minWidth: norm(24), color: P.TEXT, fontSize: norm(15), fontWeight: "900", textAlign: "center" },
});
