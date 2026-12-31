import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";
import type { Personaggio } from "@/lib/personaggi";
import { SPECIE } from "@/lib/data/aspetto";
import { fetchAbilitaFromSupabase, getAbilitaById, getAbilitaNome } from "@/lib/data/abilita";
import { ELEMENTO_POPOLO, popoloDi } from "@/lib/data/popoli";
import { popoloComplementare, segnoDi, stelleAccese } from "@/lib/data/zodiaco";
import { BONUS_AFFINITA, BONUS_STAGIONE, bonusSegno } from "@/lib/logic/zodiaco";
import { COSTO_MANA_ABILITA } from "@/components/Condivisi/Formulario";
import { FinestraScorrevole } from "@/components/UI/Adattivi";
import { Costellazione } from "@/components/UI/Costellazione";

const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

// Scrive un giorno dell'anno, per esempio "19 febbraio"
function giorno([m, g]: [number, number]): string {
  return `${g} ${MESI[m - 1]}`;
}

// Segno zodiacale nella schermata Eroe: simbolo, abilità, stelle accese e bonus di EXP; toccandolo si apre la scheda completa
export function PannelloSegno({ personaggio: p }: { personaggio: Personaggio }) {
  const [aperto, setAperto] = useState(false);
  const [, setPronte] = useState(false);
  const popolo = popoloDi(SPECIE[p.id_razza]), segno = segnoDi(popolo?.segno);

  // Carica nomi e descrizioni delle abilità
  useEffect(() => { fetchAbilitaFromSupabase().then(() => setPronte(true)); }, []);

  if (!popolo || !segno) return null;
  const { accese } = stelleAccese(segno, p.livello), abilita = getAbilitaNome(p.abilita?.[0] ?? ""), bonus = bonusSegno(p.id_razza).totale;
  return (
    <>
      <Pressable style={s.segno} onPress={() => setAperto(true)} accessibilityRole="button" accessibilityLabel={`${popolo.segno}, abilità ${abilita}. Apri la scheda del segno`}>
        <Text style={[s.simbolo, { color: ELEMENTO_POPOLO[popolo.elemento].colore }]}>{popolo.simbolo}</Text>
        <View style={s.scritte}>
          <Text style={s.abilita} numberOfLines={1}>{popolo.segno}: {abilita}</Text>
          <Text style={s.sotto} numberOfLines={1}>{COSTO_MANA_ABILITA} mana   ★ {accese}/{segno.cielo.stelle.length}{bonus ? `   +${bonus}% EXP` : ""}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={P.GOLD_LT} />
      </Pressable>
      {aperto && <Scheda p={p} chiudi={() => setAperto(false)} />}
    </>
  );
}

// Una riga della scheda: icona, titolo e spiegazione; "attivo" la accende
function Voce({ icona, titolo, testo, attivo = false }: { icona: React.ComponentProps<typeof Ionicons>["name"]; titolo: string; testo: string; attivo?: boolean }) {
  return (
    <View style={s.voce}>
      <Ionicons name={icona} size={19} color={attivo ? "#7FCB86" : P.GOLD_LT} />
      <View style={{ flex: 1 }}>
        <Text style={[s.voceTit, attivo && { color: "#7FCB86" }]}>{titolo}</Text>
        <Text style={s.voceTxt}>{testo}</Text>
      </View>
    </View>
  );
}

// Scheda del segno: costellazione, abilità, stagione, segno complementare e scia
function Scheda({ p, chiudi }: { p: Personaggio; chiudi: () => void }) {
  const orizzontale = useOrizzontale();
  const popolo = popoloDi(SPECIE[p.id_razza])!, segno = segnoDi(popolo.segno)!, amico = popoloComplementare(popolo);
  const { prossima } = stelleAccese(segno, p.livello), bonus = bonusSegno(p.id_razza), porta = !!p.aspetto?.accessorio && p.aspetto.accessorio !== "nessuno";
  return (
    <Modal visible transparent animationType="fade" onRequestClose={chiudi}>
      <View style={s.velo}>
        <FinestraScorrevole larga>
          <View style={s.finestra}>
            <View style={s.testa}>
              <Text style={[s.titolo, { color: ELEMENTO_POPOLO[popolo.elemento].colore }]}>{popolo.simbolo} {popolo.segno}</Text>
              <Text style={s.elemento}>{popolo.nome}, {popolo.elemento}</Text>
              <Pressable style={s.chiudi} onPress={chiudi} accessibilityRole="button" accessibilityLabel="Chiudi la scheda del segno"><Ionicons name="close" size={24} color={P.TEXT} /></Pressable>
            </View>
            <View style={orizzontale ? s.affiancati : { gap: 12 }}>
              <View style={s.cielo}>
                <Costellazione segno={segno} livello={p.livello} lato={norm(190)} />
                <Text style={s.stelle}>{prossima ? `La prossima stella si accende al livello ${prossima}` : "Costellazione completa"}</Text>
              </View>
              <View style={[{ gap: 10 }, orizzontale && { flex: 1 }]}>
                {(p.abilita ?? []).filter(Boolean).map((id) => (
                  <Voce key={id} icona="flash" titolo={getAbilitaNome(id)} testo={getAbilitaById(id)?.descrizione || `Si usa in battaglia, costa ${COSTO_MANA_ABILITA} mana`} />
                ))}
                <Voce icona="sunny" attivo={!!bonus.stagione} titolo={bonus.stagione ? `Stagione del segno: +${BONUS_STAGIONE}% EXP` : "Stagione del segno"} testo={`Dal ${giorno(segno.da)} al ${giorno(segno.a)} trovi il ${BONUS_STAGIONE}% di EXP in più camminando e combattendo`} />
                {amico && <Voce icona="people" attivo={!!bonus.affinita} titolo={bonus.affinita ? `Affinità attiva: +${BONUS_AFFINITA}% EXP` : `Affinità con ${amico.segno}`} testo={`Con un giocatore ${amico.segno} ${amico.simbolo} (${amico.nome}) vicino trovi il ${BONUS_AFFINITA}% di EXP in più`} />}
                <Voce icona="sparkles" attivo={porta} titolo={`Effetto: ${segno.scia.nome}`} testo={porta ? "L'accessorio del segno lascia questo effetto mentre cammini" : "Compare camminando se indossi l'accessorio del segno"} />
              </View>
            </View>
          </View>
        </FinestraScorrevole>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  segno:     { flexDirection: "row", alignItems: "center", gap: 7, minHeight: 56, marginBottom: norm(12), paddingHorizontal: norm(12), paddingVertical: norm(8), borderRadius: norm(8), backgroundColor: P.PANEL, borderWidth: 1, borderColor: "rgba(201,168,76,0.4)" },
  simbolo:   { fontSize: norm(21), lineHeight: norm(27) },
  scritte:   { flex: 1 },
  abilita:   { color: P.TEXT, fontSize: norm(12), fontWeight: "700" },
  sotto:     { color: "#D3CCBC", fontSize: norm(10.5), marginTop: 1 },
  velo:      { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "center", padding: 14 },
  finestra:  { width: "100%", backgroundColor: P.PANEL, borderWidth: 1, borderColor: P.GOLD, borderRadius: 10, padding: 16, gap: 12 },
  testa:     { flexDirection: "row", alignItems: "baseline", gap: 10 },
  titolo:    { fontSize: 22, fontWeight: "800" },
  elemento:  { flex: 1, color: "#C9C1B0", fontSize: 14 },
  chiudi:    { width: 40, height: 40, alignItems: "center", justifyContent: "center", alignSelf: "center" },
  affiancati: { flexDirection: "row", alignItems: "flex-start", gap: 16 },
  cielo:     { alignItems: "center", gap: 6, paddingVertical: 10, borderRadius: 8, backgroundColor: "#0D1024" },
  stelle:    { color: "#E9DDB9", fontSize: 13, textAlign: "center", paddingHorizontal: 8 },
  voce:      { flexDirection: "row", gap: 10 },
  voceTit:   { color: P.GOLD_LT, fontSize: 14.5, fontWeight: "700" },
  voceTxt:   { color: P.TEXT, fontSize: 13.5, lineHeight: 18, marginTop: 1 },
});
