import { Tabs, usePathname } from "expo-router";
import { Platform, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import HeaderRPG from "@/components/Condivisi/HeaderRPG";

type TabIconProps = { color: string; size: number };

const GOLD = "#D4AF37";
const TAB_BAR_HEIGHT = Platform.OS === "web" ? 84 : 64;

export default function TabLayout() {
  const pathname = usePathname();
  const showHeader = pathname === "/menu-principale/Home";

  return (
    <View style={{ flex: 1, backgroundColor: "#0A0A0A" }}>
      {/* L'HeaderRPG rimane se vuoi mantenere le stats, 
          ma il tasto impostazioni ora sarà gestito internamente alla Home */}
      {showHeader && <HeaderRPG />}
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: GOLD,
          tabBarInactiveTintColor: "#555",
          headerShown: false,
          tabBarStyle: {
            backgroundColor: "#0D0D0D",
            borderTopColor: "rgba(212,175,55,0.2)",
            borderTopWidth: StyleSheet.hairlineWidth,
            height: TAB_BAR_HEIGHT,
            paddingBottom: Platform.OS === "web" ? 34 : 8,
            paddingTop: 8,
          },
          tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
        }}
      >
        <Tabs.Screen
          name="Store"
          options={{
            title: "Store",
            tabBarIcon: ({ color, size }: TabIconProps) => (
              <Ionicons name="bag-handle" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="Missioni"
          options={{
            title: "Missioni",
            tabBarIcon: ({ color, size }: TabIconProps) => (
              <Ionicons name="list" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="Home"
          options={{
            title: "Home",
            tabBarIcon: ({ color, size }: TabIconProps) => (
              <Ionicons name="home" size={size + 4} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="Borsa"
          options={{
            title: "Borsa",
            tabBarIcon: ({ color, size }: TabIconProps) => (
              <Ionicons name="bag" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="Eroe"
          options={{
            title: "Eroe",
            tabBarIcon: ({ color, size }: TabIconProps) => (
              <Ionicons name="person" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen name="index"     options={{ href: null }} />
        <Tabs.Screen name="Mappa"     options={{ href: null }} />
        <Tabs.Screen name="Battaglia" options={{ href: null, tabBarStyle: { display: "none" } }} />
      </Tabs>
    </View>
  );
}
