import React, { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { P } from "@/src/theme";
import { creaCodiceRecupero, haCodiceRecupero } from "@/lib/sociale";
import { supabase } from "@/lib/supabase";

// Avviso con il codice che serve a cambiare la password se la si dimentica; non compare a chi entra con Google
export function CodiceRecupero() {
  const [stato, setStato] = useState<"nascosto" | "manca" | "presente">("nascosto");
  const [aperto, setAperto] = useState(false);
  const [codice, setCodice] = useState<string | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [copiato, setCopiato] = useState(false);
  const [creando, setCreando] = useState(false);

  // Controlla se l'account usa la password e se ha già un codice
  useEffect(() => {
    let attivo = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user.app_metadata?.provider === "google") return;
      const presente = await haCodiceRecupero();
      if (attivo) setStato(presente ? "presente" : "manca");
    })();
    return () => { attivo = false; };
  }, []);

  // Chiede un codice nuovo e lo mostra
  async function crea() {
    setCreando(true); setErrore(null); setCopiato(false);
    try { setCodice(await creaCodiceRecupero()); setStato("presente"); }
    catch { setErrore("Codice non creato, riprova."); }
    finally { setCreando(false); }
  }

  // Copia il codice negli appunti
  async function copia() {
    try { await navigator.clipboard.writeText(codice!); setCopiato(true); }
    catch { setErrore("Copia non riuscita: scrivilo a mano."); }
  }

  // Chiude la finestra e dimentica il codice mostrato
  function chiudi() { setAperto(false); setCodice(null); setErrore(null); }

  if (stato === "nascosto") return null;
  return (
    <>
      <Pressable onPress={() => setAperto(true)} style={[s.riga, stato === "manca" && s.rigaManca]} accessibilityRole="button">
        <Text style={[s.rigaTxt, stato === "manca" && { color: P.GOLD_LT }]}>
          {stato === "manca" ? "🔑 Crea il codice per recuperare la password" : "🔑 Codice di recupero"}
        </Text>
      </Pressable>
      <Modal visible={aperto} transparent animationType="fade" onRequestClose={chiudi}>
        <View style={s.velo}>
          <View style={s.finestra}>
            <Text style={s.titolo}>Codice di recupero</Text>
            <Text style={s.testo}>
              {codice ? "Salvalo adesso: non verrà più mostrato. Vale una volta sola."
                : stato === "presente" ? "Hai già un codice. Se ne crei uno nuovo, quello vecchio non vale più."
                : "Se dimentichi la password, con questo codice ne scegli una nuova."}
            </Text>
            {codice && <Text style={s.codice} selectable>{codice}</Text>}
            {errore && <Text style={s.errore}>{errore}</Text>}
            {!codice && <Pressable style={s.pieno} onPress={crea} disabled={creando}>{creando ? <ActivityIndicator color="#000" /> : <Text style={s.pienoTxt}>Crea codice</Text>}</Pressable>}
            {codice && Platform.OS === "web" && <Pressable style={s.pieno} onPress={copia}><Text style={s.pienoTxt}>{copiato ? "Copiato" : "Copia codice"}</Text></Pressable>}
            <Pressable style={s.vuoto} onPress={chiudi}><Text style={s.vuotoTxt}>{codice ? "L'ho salvato" : "Annulla"}</Text></Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  riga:      { minHeight: 40, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", alignSelf: "center" },
  rigaManca: { borderWidth: 1, borderColor: P.GOLD, borderRadius: 6, backgroundColor: "rgba(5,5,8,0.8)" },
  rigaTxt:   { color: "#B8B0A2", fontSize: 13 },
  velo:      { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", alignItems: "center", justifyContent: "center", padding: 20 },
  finestra:  { width: "100%", maxWidth: 380, backgroundColor: P.PANEL, borderWidth: 1, borderColor: P.GOLD, borderRadius: 10, padding: 20, gap: 14 },
  titolo:    { color: P.GOLD_LT, fontSize: 20, fontWeight: "700" },
  testo:     { color: P.TEXT, fontSize: 14, lineHeight: 20 },
  codice:    { color: "#FFFFFF", fontSize: 18, fontWeight: "700", textAlign: "center", paddingVertical: 12, backgroundColor: "#000", borderRadius: 6 },
  errore:    { color: "#F87171", fontSize: 13 },
  pieno:     { minHeight: 46, backgroundColor: P.GOLD, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  pienoTxt:  { color: "#000", fontSize: 15, fontWeight: "700" },
  vuoto:     { minHeight: 44, alignItems: "center", justifyContent: "center" },
  vuotoTxt:  { color: P.TEXT, fontSize: 14 },
});
