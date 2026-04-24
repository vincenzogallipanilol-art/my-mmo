import { Tabs } from "expo-router";
import { Platform, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import Colors from "@/constants/colors";
import HeaderRPG from "@/components/HeaderRPG";

type TabIconProps = { color: string; size: number };

const TAB_BAR_HEIGHT = Platform.OS === "web" ? 84 : 64;

export default function TabLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: Colors.nero }}>
      <HeaderRPG />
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
            tabBarIcon: ({ color, size }: TabIconProps) => (
              <Ionicons name="home" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="Mappa"
          options={{
            title: "Mappa",
            tabBarIcon: ({ color, size }: TabIconProps) => (
              <Ionicons name="map" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="Battaglia"
          options={{
            title: "Battaglia",
            tabBarIcon: ({ color, size }: TabIconProps) => (
              <Ionicons name="flash" size={size} color={color} />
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
        <Tabs.Screen
          name="Store"
          options={{
            title: "Store",
            tabBarIcon: ({ color, size }: TabIconProps) => (
              <Ionicons name="bag" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="index"
          options={{ href: null }}
        />
      </Tabs>
    </View>
  );
}
