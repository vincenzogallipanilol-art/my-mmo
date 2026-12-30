import React, { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useOrizzontale } from "@/src/schermo";

const GOLD = "#D4AF37";

type Dispositivo = "chrome-android" | "altro-android" | "iphone" | "computer";

// Dice se il gioco è già aperto come app installata
function giaInstallata(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as any).standalone === true
  );
}

// Riconosce il tipo di telefono e se il link è aperto in Chrome o dentro un'altra app
function dispositivo(): Dispositivo {
  const ua = window.navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return "iphone";
  if (!/Android/i.test(ua)) return "computer";
  const altro = /; wv\)|FBAN|FBAV|Instagram|Firefox|SamsungBrowser|EdgA|OPR\//i.test(ua);
  return altro || !/Chrome\//i.test(ua) ? "altro-android" : "chrome-android";
}

// Riapre lo stesso indirizzo in Chrome su Android
function apriInChrome() {
  const { host, pathname } = window.location;
  window.location.href = `intent://${host}${pathname}#Intent;scheme=https;package=com.android.chrome;end`;
}

// Pulsante in alto a destra (a sinistra in orizzontale) che installa il gioco; sparisce quando l'app è installata
export function BottoneInstalla() {
  const orizzontale = useOrizzontale();
  const [visibile, setVisibile] = useState(false);
  const [pronta, setPronta] = useState(false);
  const [aperto, setAperto] = useState(false);
  const [fatta, setFatta] = useState(false);

  // Segue l'invito di Chrome, che arriva solo dopo un tocco e circa 30 secondi sulla pagina
  useEffect(() => {
    if (Platform.OS !== "web" || giaInstallata()) return;
    setVisibile(true);
    // Aggiorna il pulsante quando Chrome rende disponibile l'installazione
    const arrivato = () => setPronta(!!(window as any).__invitoInstallazione);
    // Conferma l'installazione riuscita
    const installata = () => { setFatta(true); setAperto(true); };
    arrivato();
    window.addEventListener("invito-installazione", arrivato);
    window.addEventListener("appinstalled", installata);
    return () => {
      window.removeEventListener("invito-installazione", arrivato);
      window.removeEventListener("appinstalled", installata);
    };
  }, []);

  // Apre la finestra di installazione di Chrome, oppure spiega cosa manca
  async function installa() {
    const invito = (window as any).__invitoInstallazione;
    if (!invito) { setAperto((a) => !a); return; }
    (window as any).__invitoInstallazione = null;
    setPronta(false);
    setAperto(false);
    try {
      await invito.prompt();
    } catch {
      setAperto(true);
    }
  }

  if (!visibile) return null;
  const tipo = dispositivo();

  return (
    <View style={[s.angolo, orizzontale && { alignItems: "flex-start" }]} pointerEvents="box-none">
      {!fatta && (
        <Pressable style={[s.btn, pronta && s.btnPronto]} onPress={installa} accessibilityRole="button" accessibilityLabel="Installa l'app">
          <Ionicons name="download-outline" size={18} color={pronta ? "#120E05" : GOLD} />
          <Text style={[s.btnTxt, pronta && { color: "#120E05" }]}>Installa</Text>
        </Pressable>
      )}
      {aperto && (
        <View style={s.riquadro}>
          {fatta ? (
            <Text style={s.testo}>App installata: la trovi tra le app del telefono.</Text>
          ) : pronta ? (
            <Text style={s.testo}>È pronta: tocca di nuovo Installa.</Text>
          ) : tipo === "altro-android" ? (
            <>
              <Text style={s.testo}>Da qui non si può installare. Apri il gioco in Chrome.</Text>
              <Pressable style={s.azione} onPress={apriInChrome} accessibilityRole="button">
                <Text style={s.azioneTxt}>Apri in Chrome</Text>
              </Pressable>
            </>
          ) : tipo === "iphone" ? (
            <Text style={s.testo}>In Safari tocca Condividi, poi "Aggiungi alla schermata Home".</Text>
          ) : (
            <>
              <Text style={s.testo}>
                Chrome la sblocca dopo circa 30 secondi. Resta su questa pagina: quando il pulsante diventa dorato, toccalo.
              </Text>
              {tipo === "chrome-android" && (
                <Text style={s.nota}>
                  Per non aspettare: menu ⋮ di Chrome, poi "Aggiungi a schermata Home" e "Installa". In una scheda in incognito non è possibile.
                </Text>
              )}
            </>
          )}
          <Pressable style={s.chiudi} onPress={() => setAperto(false)} accessibilityRole="button">
            <Text style={s.chiudiTxt}>Chiudi</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  angolo:    { position: "absolute", top: 12, right: 12, left: 12, zIndex: 50, alignItems: "flex-end", gap: 8 },
  btn:       { flexDirection: "row", alignItems: "center", gap: 6, height: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: GOLD, backgroundColor: "rgba(5,5,8,0.85)" },
  btnPronto: { backgroundColor: GOLD },
  btnTxt:    { color: GOLD, fontSize: 14, fontWeight: "700" },
  riquadro:  { width: "100%", maxWidth: 320, padding: 14, gap: 10, borderRadius: 10, backgroundColor: "#0A0A0E", borderWidth: 1, borderColor: "rgba(212,175,55,0.4)" },
  testo:     { color: "#EDE8DC", fontSize: 14, lineHeight: 20 },
  nota:      { color: "#A89F8B", fontSize: 13, lineHeight: 19 },
  azione:    { height: 44, borderRadius: 6, backgroundColor: GOLD, alignItems: "center", justifyContent: "center" },
  azioneTxt: { color: "#120E05", fontSize: 14, fontWeight: "700" },
  chiudi:    { alignSelf: "flex-end", minHeight: 32, justifyContent: "center", paddingHorizontal: 8 },
  chiudiTxt: { color: GOLD, fontSize: 13 },
});
