import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { norm } from "@/src/schermo";
import { Griglia, Intestazione } from "@/components/UI/Adattivi";

// Rimosso l'import di HeaderRPG poiché viene ora gestito dal TabLayout globale


// Funzione di normalizzazione dimensioni in base alla larghezza dello schermo

// Palette colori coerente con il resto dell'app
const BG     = "#0A0A0A";
const GOLD   = "#D4AF37";
const PLAT   = "#C0C0C0";
const DIM    = "#666";
const PANEL  = "#111111";
const BORDER = "rgba(212,175,55,0.15)";

// Tipo che descrive una singola attività del mondo
type WorldActivity = {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  route: string;
};

// Lista di tutte le attività disponibili nel mondo
const ATTIVITA: WorldActivity[] = [
  {
    id: "arena",
    title: "Arene di Battaglia",
    subtitle: "PvP, PvE casuale e Tornei a premi",
    icon: "⚔️",
    route: "/menu-principale/World/Arena",
  },
  {
    id: "lavoro",
    title: "Lavoro",
    subtitle: "Lavori attivi e passivi AFK per guadagnare",
    icon: "💼",
    route: "/menu-principale/World/Lavoro",
  },
  {
    id: "farming",
    title: "Farming & Raccolta",
    subtitle: "Raccogli erbe, minerali e risorse AFK",
    icon: "🌿",
    route: "/menu-principale/World/Farming",
  },
  {
    id: "crafting",
    title: "Forgia & Crafting",
    subtitle: "Crea e potenzia il tuo equipaggiamento",
    icon: "🔥",
    route: "/menu-principale/World/Crafting",
  },
  {
    id: "finanza",
    title: "Finanza",
    subtitle: "Investimenti, fondi, banca e gestione capitali",
    icon: "📈",
    route: "/menu-principale/World/Finanza",
  },
  {
    id: "gilde",
    title: "Gilde",
    subtitle: "Scegli la tua gilda e ottieni bonus permanenti",
    icon: "🏰",
    route: "/menu-principale/World/Gilde",
  },
];

// Schermata Attività: si apre dalle Missioni e porta a tutte le attività del mondo
export default function World() {
  return (
    <View style={s.container}>
      {/* Rimosso l'HeaderRPG locale da qui: l'header adesso è ereditato dal layout padre */}

      {/* Intestazione della schermata con titolo e sottotitolo */}
      <Intestazione style={s.header}>
        <Text style={s.title}>🌍 Attività</Text>
        <Text style={s.subtitle}>Arene, lavoro, raccolta, forgia, finanza e gilde</Text>
      </Intestazione>

      {/* Lista scrollabile delle attività */}
      <ScrollView
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Griglia>
        {ATTIVITA.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={s.card}
            activeOpacity={0.7}
            onPress={() => router.push(item.route as any)}
          >
            {/* Contenitore icona emoji a sinistra */}
            <View style={s.iconContainer}>
              <Text style={s.iconEmoji}>{item.icon}</Text>
            </View>

            {/* Testi centrali: titolo e descrizione attività */}
            <View style={s.textContainer}>
              <Text style={s.cardTitle}>{item.title}</Text>
              <Text style={s.cardSubtitle}>{item.subtitle}</Text>
            </View>

            {/* Freccia di navigazione a destra */}
            <Ionicons name="chevron-forward" size={norm(16)} color={GOLD} style={s.arrow} />
          </TouchableOpacity>
        ))}
        </Griglia>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  // Contenitore principale con sfondo scuro
  container: {
    flex: 1,
    backgroundColor: BG,
  },

  // Header interno con titolo schermata, uguale a Quest
  header: {
    padding: norm(16),
    backgroundColor: PANEL,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },

  // Titolo principale in oro
  title: {
    color: GOLD,
    fontSize: norm(18),
    fontWeight: "900",
    letterSpacing: 1,
  },

  // Sottotitolo descrittivo in grigio
  subtitle: {
    color: DIM,
    fontSize: norm(11),
    marginTop: 2,
  },

  // Contenuto interno dello ScrollView con gap tra le card
  scrollContent: {
    padding: norm(12),
    gap: norm(10),
    paddingBottom: norm(40),
  },

  // Card singola attività con bordo dorato sottile
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: PANEL,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    padding: norm(14),
  },

  // Box quadrato per l'emoji con sfondo leggermente più chiaro
  iconContainer: {
    width: norm(40),
    height: norm(40),
    borderRadius: 8,
    backgroundColor: "#161616",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.03)",
  },

  // Dimensione dell'emoji icona
  iconEmoji: {
    fontSize: norm(20),
  },

  // Contenitore testi con flex per occupare lo spazio disponibile
  textContainer: {
    flex: 1,
    marginLeft: norm(14),
    justifyContent: "center",
  },

  // Titolo della card in bianco platino
  cardTitle: {
    color: PLAT,
    fontSize: norm(13),
    fontWeight: "700",
    letterSpacing: 0.5,
  },

  // Sottotitolo descrittivo in grigio
  cardSubtitle: {
    color: DIM,
    fontSize: norm(10),
    marginTop: norm(2),
  },

  // Freccia destra con leggera trasparenza
  arrow: {
    opacity: 0.8,
    marginLeft: norm(8),
  },
});