import React, { useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Campo, Pulsante, Sezione, Tendina, css, s, type Voce } from "@/components/Admin/Moduli";
import type { Modulo } from "@/lib/admin";
import { TIPI_CASA, type Casa } from "@/lib/data/Case";
import { ITEMS } from "@/lib/data/items";
import { COSE, GESTI, borgoDi, inOre, oraDelGioco, passoAlle, routineTipica, type Cosa, type Passo } from "@/lib/game/routine";
import { P } from "@/src/theme";

// Trasforma un'ora del gioco in testo, "08:30"
const orario = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;

// Parte della scheda personaggio che gli dà vita: dove abita e lavora, cosa fa durante il giorno, cosa vende e compra
export function RoutineNpc({ modulo, cambia, elencoCase }: { modulo: Modulo; cambia: (u: Partial<Modulo>) => void; elencoCase: Casa[] }) {
  const [oggetto, setOggetto] = useState("");
  const [ora, setOra] = useState(oraDelGioco);
  useEffect(() => { const t = setInterval(() => setOra(oraDelGioco()), 1000); return () => clearInterval(t); }, []);

  const case_: Voce[] = useMemo(() => elencoCase.map((k) => ({ id: k.id, nome: `${k.nome} (${[TIPI_CASA[k.tipo].nome, borgoDi(k)?.nome].filter(Boolean).join(", ")})` })).sort((a, b) => a.nome.localeCompare(b.nome)), [elencoCase]);
  const casa = elencoCase.find((k) => k.id === modulo.casa), lavoro = elencoCase.find((k) => k.id === modulo.lavoro);
  const lontane = casa && lavoro && borgoDi(casa) !== borgoDi(lavoro), vive = !!(casa || lavoro || modulo.routine.length);
  const tipica = routineTipica({ ruolo: modulo.ruolo, orario: modulo.orario_attivita, casa: modulo.casa || undefined, lavoro: modulo.lavoro || undefined });
  const adesso = vive ? passoAlle(modulo.routine.length ? modulo.routine : tipica, ora) : undefined;
  const perNome = useMemo(() => new Map(ITEMS.map((i) => [`${i.nome} (${i.id})`, i])), [ITEMS]);
  const categorie = useMemo(() => [...new Set(ITEMS.map((i) => i.categoria.toUpperCase().trim()).filter(Boolean))].sort(), [ITEMS]);
  const nomeCasa = (id?: string) => elencoCase.find((k) => k.id === id)?.nome ?? "";

  // Modifica un momento della giornata
  const cambiaPasso = (i: number, u: Partial<Passo>) => cambia({ routine: modulo.routine.map((q, j) => (j === i ? { ...q, ...u } : q)) });

  // Aggiunge un momento tre ore dopo l'ultimo
  const aggiungi = () => {
    const ultimo = modulo.routine[modulo.routine.length - 1];
    cambia({ routine: [...modulo.routine, { da: ultimo ? orario(((inOre(ultimo.da) ?? 0) + 3) % 24) : "08:00", fa: "lavoro" }] });
  };

  // Aggiunge alla merce l'oggetto scelto, appena il testo corrisponde a uno dell'elenco
  function scegli(v: string) {
    const item = perNome.get(v);
    setOggetto(item ? "" : v);
    if (item && !modulo.vende.includes(item.id)) cambia({ vende: [...modulo.vende, item.id] });
  }

  return (
    <Sezione titolo="Casa, lavoro e giornata" aperta>
      <div style={css.campi}>
        <Tendina nome="Abita in" valore={modulo.casa} vuoto="Nessuna casa" voci={case_} onCambia={(v) => cambia({ casa: v })} />
        <Tendina nome="Lavora in" valore={modulo.lavoro} vuoto="Nessun posto di lavoro" voci={case_} onCambia={(v) => cambia({ lavoro: v })} />
        <Tendina nome="Cosa fa al lavoro" valore={modulo.gesto} vuoto={lavoro ? `${GESTI[TIPI_CASA[lavoro.tipo].gesto]} (dal posto)` : "Dipende dal posto"} voci={Object.entries(GESTI).map(([id, nome]) => ({ id, nome }))} onCambia={(gesto) => cambia({ gesto })} />
      </div>
      {!elencoCase.length && <Text style={s.nota}>Le case si creano nella scheda Case, in alto.</Text>}
      {lontane && <Text style={s.errore}>Casa e lavoro sono in due abitati diversi: a casa non ci tornerà.</Text>}

      <Text style={s.nota}>{`Nel gioco sono le ${orario(ora)}${adesso ? `: ${COSE[adesso.fa].toLowerCase()}${adesso.dove ? ` (${nomeCasa(adesso.dove)})` : ""}` : ""}. Un giorno dura 24 minuti.`}</Text>
      {modulo.routine.map((q, i) => (
        <View key={i} style={s.riga}>
          <label style={{ ...css.etichetta, width: 130 }}>
            Dalle
            <input aria-label={`Ora del momento ${i + 1}`} type="time" style={css.campo} value={q.da} onChange={(e) => e.target.value && cambiaPasso(i, { da: e.target.value })} />
          </label>
          <View style={{ flexGrow: 1, flexBasis: 150 }}><Tendina nome="Cosa fa" valore={q.fa} voci={Object.entries(COSE).map(([id, nome]) => ({ id, nome }))} onCambia={(fa) => cambiaPasso(i, { fa: fa as Cosa, dove: undefined })} /></View>
          {q.fa === "visita" && <View style={{ flexGrow: 1, flexBasis: 150 }}><Tendina nome="Dove" valore={q.dove ?? ""} vuoto="Da scegliere" voci={case_} onCambia={(dove) => cambiaPasso(i, { dove })} /></View>}
          <Pulsante testo="Togli" onPress={() => cambia({ routine: modulo.routine.filter((_, j) => j !== i) })} />
        </View>
      ))}
      {!modulo.routine.length && <Text style={s.testo}>{vive ? `Giornata tipica: ${tipica.map((q) => `${q.da} ${COSE[q.fa].toLowerCase()}${q.dove ? ` (${nomeCasa(q.dove)})` : ""}`).join(", ")}.` : "Senza casa, lavoro o giornata resta fermo al suo posto."}</Text>}
      <View style={s.servizi}>
        <Pulsante testo="Aggiungi un momento" onPress={aggiungi} />
        <Pulsante testo="Scrivi la giornata tipica" onPress={() => cambia({ routine: tipica })} />
        {!!modulo.routine.length && <Pulsante testo="Svuota" onPress={() => cambia({ routine: [] })} />}
      </View>

      <Campo nome="Vende (scrivi il nome di un oggetto e sceglilo)" valore={oggetto} voci={[...perNome.keys()]} onCambia={scegli} />
      {!!modulo.vende.length && (
        <View style={s.servizi}>
          {modulo.vende.map((id) => (
            <TouchableOpacity key={id} style={[s.servizio, s.servizioAttivo]} accessibilityRole="button" accessibilityLabel={`Togli ${ITEMS.find((i) => i.id === id)?.nome ?? id}`} onPress={() => cambia({ vende: modulo.vende.filter((x) => x !== id) })}>
              <Text style={[s.testo, { color: P.GOLD_LT }]}>{ITEMS.find((i) => i.id === id)?.nome ?? id}  ✕</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      <Text style={s.nota}>Compra dai giocatori</Text>
      <View style={s.servizi}>
        {categorie.map((v) => {
          const attivo = modulo.compra.includes(v);
          return (
            <TouchableOpacity key={v} style={[s.servizio, attivo && s.servizioAttivo]} accessibilityRole="checkbox" accessibilityState={{ checked: attivo }} onPress={() => cambia({ compra: attivo ? modulo.compra.filter((x) => x !== v) : [...modulo.compra, v] })}>
              <Text style={[s.testo, attivo && { color: P.GOLD_LT }]}>{v[0] + v.slice(1).toLowerCase()}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </Sezione>
  );
}
