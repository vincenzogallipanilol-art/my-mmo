import { Tabs } from "expo-router";
import { Platform, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import Colors from "@/constants/colors";

type TabIconProps = { color: string; size: number };

function HomeIcon({ color, size }: TabIconProps) {
  return <Ionicons name="home" size={size} color={color} />;
}
function MappaIcon({ color, size }: TabIconProps) {
  return <Ionicons name="map" size={size} color={color} />;
}
function BattagliaIcon({ color, size }: TabIconProps) {
  return <Ionicons name="flash" size={size} color={color} />;
}
function EroeIcon({ color, size }: TabIconProps) {
  return <Ionicons name="person" size={size} color={color} />;
}
function StoreIcon({ color, size }: TabIconProps) {
  return <Ionicons name="bag" size={size} color={color} />;
}

const TAB_BAR_HEIGHT = Platform.OS === "web" ? 84 : 64;

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.oro,
        tabBarInactiveTintColor: Colors.light.tabIconDefault,
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.grigio,
          borderTopColor: "#2A2A2A",
          borderTopWidth: StyleSheet.hairlineWidth,
          height: TAB_BAR_HEIGHT,
          paddingBottom: Platform.OS === "web" ? 34 : 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="Home"
        options={{
          title: "Home",
          tabBarIcon: HomeIcon,
        }}
      />
      <Tabs.Screen
        name="Mappa"
        options={{
          title: "Mappa",
          tabBarIcon: MappaIcon,
        }}
      />
      <Tabs.Screen
        name="Battaglia"
        options={{
          title: "Battaglia",
          tabBarIcon: BattagliaIcon,
        }}
      />
      <Tabs.Screen
        name="Eroe"
        options={{
          title: "Eroe",
          tabBarIcon: EroeIcon,
        }}
      />
      <Tabs.Screen
        name="Store"
        options={{
          title: "Store",
          tabBarIcon: StoreIcon,
        }}
      />
      <Tabs.Screen
        name="index"
        options={{ href: null }}
      />
    </Tabs>
  );
}
