import React, { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

const GOLD = "#D4AF37";

// Dice se il gioco è già aperto come app installata
function giaInstallata(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as any).standalone === true
  );
}

// Restituisce i passaggi manuali adatti al telefono in uso
function istruzioni(): string {
  const ua = window.navigator.userAgent;
  if (/iPhone|iPad/i.test(ua)) return "In Safari tocca Condividi, poi \"Aggiungi alla schermata Home\".";
  if (/Android/i.test(ua)) {
    return "In Chrome tocca il menu ⋮ in alto a destra, poi \"Installa app\" o \"Aggiungi a schermata Home\". Se nel menu trovi solo \"Apri in Chrome\", tocca prima quello.";
  }
  return "In Chrome usa l'icona di installazione nella barra degli indirizzi.";
}

// Pulsante che installa il gioco sul telefono; sparisce quando l'app è già installata
export function BottoneInstalla() {
  const [visibile, setVisibile] = useState(false);
  const [aiuto, setAiuto] = useState(false);

  // Mostra il pulsante solo nel browser e lo nasconde a installazione avvenuta
  useEffect(() => {
    if (Platform.OS !== "web" || giaInstallata()) return;
    setVisibile(true);
    // Nasconde il pulsante appena il browser conferma l'installazione
    const nascondi = () => setVisibile(false);
    window.addEventListener("appinstalled", nascondi);
    return () => window.removeEventListener("appinstalled", nascondi);
  }, []);

  // Apre la finestra di installazione di Chrome; se non è disponibile mostra i passaggi
  async function installa() {
    const invito = (window as any).__invitoInstallazione;
    if (!invito) { setAiuto(true); return; }
    (window as any).__invitoInstallazione = null;
    try {
      await invito.prompt();
      const scelta = await invito.userChoice;
      if (scelta?.outcome !== "accepted") setAiuto(true);
    } catch {
      setAiuto(true);
    }
  }

  if (!visibile) return null;
  return (
    <View style={s.box}>
      <Pressable style={s.btn} onPress={installa} accessibilityRole="button">
        <Text style={s.btnTxt}>⬇  Installa l'app</Text>
      </Pressable>
      {aiuto && <Text style={s.aiuto}>{istruzioni()}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  box:    { width: "100%", maxWidth: 420, alignSelf: "center", gap: 10 },
  btn:    { height: 48, borderWidth: 1, borderColor: GOLD + "80", backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center" },
  btnTxt: { color: GOLD, fontSize: 14, letterSpacing: 1, fontWeight: "bold" },
  aiuto:  { color: "#DDD", fontSize: 13, lineHeight: 19, textAlign: "center", backgroundColor: "rgba(0,0,0,0.75)", padding: 10 },
});
