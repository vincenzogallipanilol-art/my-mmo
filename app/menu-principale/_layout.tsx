import { Tabs, usePathname, Redirect, router } from "expo-router";
import { Platform, StyleSheet, View, Modal, Text, TouchableOpacity, Pressable, PressableProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import HeaderRPG from "@/components/Condivisi/HeaderRPG";
import { useAuth } from "@/contexts/AuthContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { norm, useOrizzontale } from "@/src/schermo";
import { useModoFoto } from "@/src/modoFoto";
import { Nuvole, useNuvole } from "@/components/UI/Nuvole";
import { MAPPA_IMG } from "@/lib/data/alyseum";
import { FinestraScorrevole } from "@/components/UI/Adattivi";

type TabIconProps = { color: string; size: number; focused: boolean };

// Oro ambrato coerente con il nuovo stile della Header
const GOLD = "#E6A15C";
const INACTIVE_COLOR = "#52526B";

// Larghezza della barra laterale in orizzontale
const TAB_BAR_WIDTH = norm(66);

// Altezza della bottom bar in base alla piattaforma
const TAB_BAR_HEIGHT = Platform.OS === "web" ? 72 : 128;

// Pulsante della barra laterale: senza margini interni, così icona e nome stanno anche su schermi bassi
function VoceLaterale({ href, ref, style, ...props }: PressableProps & { href?: string; ref?: unknown }) {
  return <Pressable {...props} style={[style as object, s.voceLaterale]} />;
}

// Barra in alto e schermate del menu: tasti in basso in verticale, a sinistra in orizzontale
function Schermate() {
  const orizzontale = useOrizzontale();
  const pathname = usePathname();
  const viaggia = useNuvole();

  // Nascondi la barra di navigazione in battaglia e nella modalità foto
  const foto = useModoFoto();
  const isBattaglia = pathname === "/menu-principale/Battaglia" || foto;

  // Sale tra le nuvole fino alla mappa del mondo; se è già aperta non fa nulla
  function apriMappa() {
    if (pathname === "/menu-principale/Mappa") return;
    viaggia("su", () => router.push("/menu-principale/Mappa"), MAPPA_IMG);
  }

  return (
    <>
      {/* Header RPG visibile in tutto il menu principale: nella Home sta trasparente sopra il mondo, accanto ai tasti laterali */}
      {!foto && <HeaderRPG sopraMondo={pathname === "/menu-principale/Home"} sinistra={orizzontale ? TAB_BAR_WIDTH : 0} />}

      <Tabs
        safeAreaInsets={{ left: 0, right: 0 }}
        screenOptions={{
          tabBarActiveTintColor: GOLD,
          tabBarInactiveTintColor: INACTIVE_COLOR,
          headerShown: false,
          tabBarPosition: orizzontale ? "left" : "bottom",
          tabBarVariant: orizzontale ? "material" : "uikit",
          tabBarLabelPosition: orizzontale ? "below-icon" : undefined,
          tabBarItemStyle: orizzontale ? s.voceOrizzontale : undefined,
          tabBarButton: orizzontale ? VoceLaterale : undefined,
          tabBarStyle: orizzontale ? [s.barraOrizzontale, { display: isBattaglia ? "none" : "flex" }] : {
            backgroundColor: "#111116",
            borderTopColor: "rgba(230,161,92,0.12)",
            borderTopWidth: 1,
            height: TAB_BAR_HEIGHT,
            paddingBottom: Platform.OS === "web" ? 10 : 14,
            paddingTop: 6,
            display: isBattaglia ? "none" : "flex",
          },
          tabBarLabelStyle: {
            fontSize: 10,
            fontWeight: "750",
            letterSpacing: 0.3,
            textTransform: "uppercase",
          },
        }}
      >
        {/* Tab Store */}
        <Tabs.Screen
          name="Store"
          options={{
            title: "Store",
            tabBarIcon: ({ color, size, focused }: TabIconProps) => (
              <Ionicons name={focused ? "cart" : "cart-outline"} size={size} color={color} />
            ),
          }}
          listeners={{ tabPress: (e) => { e.preventDefault(); router.replace("/menu-principale/Store"); } }}
        />

        {/* Tab Quest */}
        <Tabs.Screen
          name="Quest"
          options={{
            title: "Quest",
            tabBarIcon: ({ color, size, focused }: TabIconProps) => (
              <Ionicons name={focused ? "journal" : "journal-outline"} size={size} color={color} />
            ),
          }}
          listeners={{ tabPress: (e) => { e.preventDefault(); router.replace("/menu-principale/Quest"); } }}
        />

        {/* Tab Home - centrale e dominante */}
        <Tabs.Screen
          name="Home"
          options={{
            title: "Home",
            tabBarIcon: ({ color, size, focused }: TabIconProps) => (
              <Ionicons name={focused ? "shield" : "shield-outline"} size={size + 2} color={color} />
            ),
          }}
          listeners={{ tabPress: (e) => { e.preventDefault(); router.replace("/menu-principale/Home"); } }}
        />

        {/* Tab Mappa: ci si arriva salendo tra le nuvole */}
        <Tabs.Screen
          name="Mappa"
          options={{
            title: "Mappa",
            tabBarIcon: ({ color, size, focused }: TabIconProps) => (
              <Ionicons name={focused ? "map" : "map-outline"} size={size} color={color} />
            ),
          }}
          listeners={{ tabPress: (e) => { e.preventDefault(); apriMappa(); } }}
        />

        {/* Tab Eroe */}
        <Tabs.Screen
          name="Eroe"
          options={{
            title: "Eroe",
            tabBarIcon: ({ color, size, focused }: TabIconProps) => (
              <Ionicons name={focused ? "person" : "person-outline"} size={size} color={color} />
            ),
          }}
          listeners={{ tabPress: (e) => { e.preventDefault(); router.replace("/menu-principale/Eroe"); } }}
        />

        {/* Schermate nascoste dalla bottom bar */}
        <Tabs.Screen name="World"      options={{ href: null }} />
        <Tabs.Screen name="Sottomappa" options={{ href: null }} />
        <Tabs.Screen name="Battaglia"  options={{ href: null }} />
      </Tabs>
    </>
  );
}

// Struttura del menu: avviso del livello 10, nuvole e schermate
export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { personaggio } = useAuth();
  const [showLv10Modal, setShowLv10Modal] = useState(false);
  const prevLivelloRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!personaggio) return;
    const prev = prevLivelloRef.current;
    prevLivelloRef.current = personaggio.livello;
    // Mostra il popup solo quando si SALE al lv10 per la prima volta (elemento_a ancora null)
    if (prev !== undefined && prev < 10 && personaggio.livello >= 10 && !personaggio.elemento_a) {
      setShowLv10Modal(true);
    }
  }, [personaggio?.livello, personaggio?.elemento_a]);

  // Reindirizza alla Home se si accede alla root del menu senza tab specificato
  if (pathname === "/menu-principale" || pathname === "/menu-principale/") {
    return <Redirect href="/menu-principale/Home" />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#0D0D11", paddingLeft: insets.left, paddingRight: insets.right }}>
      {/* ── MODAL GLOBALE LIVELLO 10 ── */}
      <Modal visible={showLv10Modal} transparent animationType="fade">
        <View style={lv10.overlay}>
          <FinestraScorrevole>
          <View style={lv10.box}>
            <Text style={lv10.emoji}>🎉</Text>
            <Text style={lv10.title}>LIVELLO 10!</Text>
            <Text style={lv10.sub}>Complimenti! Hai sbloccato gli Elementi.{"\n"}Scegli il tuo primo elemento primario.</Text>
            <TouchableOpacity
              style={lv10.btnPrimary}
              onPress={() => {
                setShowLv10Modal(false);
                router.push("/menu-principale/Eroe");
              }}
            >
              <Text style={lv10.btnPrimaryTxt}>⚡ VAI AGLI ELEMENTI</Text>
            </TouchableOpacity>
            <TouchableOpacity style={lv10.btnSecondary} onPress={() => setShowLv10Modal(false)}>
              <Text style={lv10.btnSecondaryTxt}>Dopo</Text>
            </TouchableOpacity>
          </View>
          </FinestraScorrevole>
        </View>
      </Modal>

      {/* Tutto il menu sta dentro le nuvole, che lo coprono nei passaggi verso la mappa */}
      <Nuvole>
        <Schermate />
      </Nuvole>
    </View>
  );
}

const s = StyleSheet.create({
  barraOrizzontale: { width: TAB_BAR_WIDTH, minWidth: 0, backgroundColor: "#111116", borderRightWidth: 1, borderColor: "rgba(230,161,92,0.12)", paddingTop: 0, paddingBottom: 0, paddingStart: 0, paddingEnd: 0 },
  voceOrizzontale:  { flex: 1, marginVertical: 1, marginHorizontal: norm(4) },
  voceLaterale:     { flex: 1, padding: 0, alignItems: "center", justifyContent: "center" },
});

const lv10 = StyleSheet.create({
  overlay:       { flex: 1, backgroundColor: "rgba(0,0,0,0.88)", justifyContent: "center", alignItems: "center", padding: 24 },
  box:           { backgroundColor: "#0D0D18", borderRadius: 20, borderWidth: 1, borderColor: "#D4AF3766", padding: 28, width: "100%", alignItems: "center", gap: 14 },
  emoji:         { fontSize: 52 },
  title:         { color: "#D4AF37", fontSize: 26, fontWeight: "900", letterSpacing: 2 },
  sub:           { color: "#AAAACC", fontSize: 14, textAlign: "center", lineHeight: 22 },
  btnPrimary:    { backgroundColor: "#D4AF37", borderRadius: 12, paddingVertical: 14, paddingHorizontal: 32, width: "100%", alignItems: "center", marginTop: 4 },
  btnPrimaryTxt: { color: "#000", fontWeight: "900", fontSize: 14, letterSpacing: 1 },
  btnSecondary:  { paddingVertical: 10 },
  btnSecondaryTxt:{ color: "#555566", fontSize: 12, textDecorationLine: "underline" },
});