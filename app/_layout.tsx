import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClientProvider } from "@tanstack/react-query";
import { router, Stack, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { queryClient } from "@/lib/query-client";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";

SplashScreen.preventAutoHideAsync();

function GatewayNavigation() {
  const { utente, caricando, haPersonaggio } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (caricando) return;

    const inMenu = segments[0] === "menu-principale";
    const inCreazione = segments[0] === "CreazionePersonaggio";
    const inLogin = segments[0] === "Login";

    if (!utente) {
      if (!inLogin) router.replace("/Login");
    } else if (!haPersonaggio) {
      if (!inCreazione) router.replace("/CreazionePersonaggio");
    } else {
      if (inLogin || inCreazione || segments[0] === "index" || !segments[0]) {
        router.replace("/menu-principale/Home");
      }
    }
  }, [utente, caricando, haPersonaggio, segments]);

  return null;
}

function RootLayoutNav() {
  return (
    <>
      <GatewayNavigation />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="Login" />
        <Stack.Screen name="CreazionePersonaggio" />
        <Stack.Screen name="menu-principale" />
        <Stack.Screen name="+not-found" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <KeyboardProvider>
            <AuthProvider>
              <RootLayoutNav />
            </AuthProvider>
          </KeyboardProvider>
        </GestureHandlerRootView>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
