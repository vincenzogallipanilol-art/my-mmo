import { Platform } from "react-native";

const SVANISCE = 250; // millisecondi, come la transizione scritta in scripts/pwa-setup.js

// Toglie il logo di avvio inserito nella pagina da scripts/pwa-setup.js, scoprendo la prima schermata del gioco
export function togliSchermataAvvio() {
  if (Platform.OS !== "web") return;
  const avvio = document.getElementById("avvio");
  if (!avvio) return;
  avvio.style.opacity = "0";
  setTimeout(() => avvio.remove(), SVANISCE);
}
