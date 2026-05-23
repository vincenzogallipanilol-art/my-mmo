import { Tabs, usePathname, Redirect } from "expo-router";
import { Platform, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import HeaderRPG from "@/components/Condivisi/HeaderRPG";

type TabIconProps = { color: string; size: number; focused: boolean };

// Oro ambrato coerente con il nuovo stile della Header
const GOLD = "#E6A15C";
const INACTIVE_COLOR = "#52526B";

// Altezza della bottom bar in base alla piattaforma
const TAB_BAR_HEIGHT = Platform.OS === "web" ? 84 : 64;

export default function TabLayout() {
  const pathname = usePathname();

  // Reindirizza alla Home se si accede alla root del menu senza tab specificato
  if (pathname === "/menu-principale" || pathname === "/menu-principale/") {
    return <Redirect href="/menu-principale/Home" />;
  }

  // Nascondi la barra di navigazione SOLO in battaglia
  const isBattaglia = pathname === "/menu-principale/Battaglia";

  return (
    <View style={{ flex: 1, backgroundColor: "#0D0D11" }}>
      {/* Header RPG fisso e visibile in tutto il cluster del menu principale */}
      <HeaderRPG />

      <Tabs
        screenOptions={{
          tabBarActiveTintColor: GOLD,
          tabBarInactiveTintColor: INACTIVE_COLOR,
          headerShown: false,
          tabBarStyle: {
            backgroundColor: "#111116",
            borderTopColor: "rgba(230,161,92,0.12)",
            borderTopWidth: 1,
            height: TAB_BAR_HEIGHT,
            paddingBottom: Platform.OS === "web" ? 34 : 8,
            paddingTop: 8,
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
        />

        {/* Tab Missioni */}
        <Tabs.Screen
          name="Missioni"
          options={{
            title: "Missioni",
            tabBarIcon: ({ color, size, focused }: TabIconProps) => (
              <Ionicons name={focused ? "journal" : "journal-outline"} size={size} color={color} />
            ),
          }}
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
        />

        {/* Tab World */}
        <Tabs.Screen
          name="World"
          options={{
            title: "World",
            tabBarIcon: ({ color, size, focused }: TabIconProps) => (
              <Ionicons name={focused ? "globe" : "globe-outline"} size={size} color={color} />
            ),
          }}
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
        />

        {/* Schermate nascoste dalla bottom bar */}
        <Tabs.Screen name="Mappa"     options={{ href: null }} />
        <Tabs.Screen name="Battaglia" options={{ href: null }} />
      </Tabs>
    </View>
  );
}