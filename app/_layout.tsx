import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { router, Stack, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { Asset } from "expo-asset";
import React, { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";

SplashScreen.preventAutoHideAsync();

function GatewayNavigation() {
  const { utente, caricando, personaggioAttivo } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (caricando) return;

    const inMenu = segments[0] === "menu-principale";
    const inSelezione = segments[0] === "SelezionePersonaggio";
    const inCreazione = segments[0] === "CreazionePersonaggio";
    const inLogin = segments[0] === "Login";

    if (!utente) {
      if (!inLogin) router.replace("/Login");
    } else if (!personaggioAttivo) {
      if (!inSelezione && !inCreazione) router.replace("/SelezionePersonaggio");
    } else {
      if (
        inLogin ||
        inSelezione ||
        inCreazione ||
        segments[0] === "index" ||
        !segments[0]
      ) {
        router.replace("/menu-principale/Home");
      }
    }
  }, [utente, caricando, personaggioAttivo, segments]);

  return null;
}

function RootLayoutNav() {
  return (
    <>
      <GatewayNavigation />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="Login" />
        <Stack.Screen name="SelezionePersonaggio" />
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

  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    async function loadAssets() {
      try {
  // Usiamo Asset.fromModule per avere un controllo maggiore
        const imageAsset = Asset.fromModule(require("../attached_assets/Login.png"));
        await imageAsset.downloadAsync(); // Forza il download/caricamento completo
      } catch (e) {
        console.warn(e);
      } finally {
        setImageLoaded(true);
      }
    }
    loadAssets();
  }, []);

  useEffect(() => {
    // Nascondi lo splash screen solo quando sia i font che l'immagine sono pronti
    if ((fontsLoaded || fontError) && imageLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, imageLoaded]);

  if ((!fontsLoaded && !fontError) || !imageLoaded) {
    return null;
  }

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardProvider>
          <AuthProvider>
            <RootLayoutNav />
          </AuthProvider>
        </KeyboardProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}