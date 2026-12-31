import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Ionicons } from "@expo/vector-icons";
import Head from "expo-router/head";
import { router, Stack, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { Asset } from "expo-asset";
import React, { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { tornaAlPannello } from "@/lib/admin";
import { togliSchermataAvvio } from "@/lib/avvio";
import { useMantieniRotazione } from "@/src/rotazione";

SplashScreen.preventAutoHideAsync();

// Porta il giocatore alla schermata giusta in base ad accesso ed eroe scelto
function GatewayNavigation() {
  const { utente, caricando, personaggioAttivo } = useAuth();
  const pathname = usePathname();

  useEffect(() => {
    if (caricando) return;

    const inMenu = pathname.startsWith("/menu-principale");
    const inSelezione = pathname.startsWith("/Auth/SelezionePersonaggio");
    const inCreazione = pathname.startsWith("/Auth/CreazionePersonaggio");
    const inLogin = pathname.startsWith("/Auth/Login");
    const inIndex = pathname === "/" || pathname === "/index";

    // Il pannello admin sta fuori dal gioco e controlla da solo chi può entrare
    if (pathname.startsWith("/admin")) return;
    // Chi arriva dal pannello per accedere ci torna appena entrato
    if (utente && tornaAlPannello()) { router.replace("/admin"); return; }

    if (!utente) {
      if (!inLogin) router.replace("/Auth/Login");
    } else if (!personaggioAttivo) {
      if (!inSelezione && !inCreazione) router.replace("/Auth/SelezionePersonaggio");
    } else {
      if (inLogin || inSelezione || inCreazione || inIndex) {
        router.replace("/menu-principale/Home");
      }
    }
  }, [utente, caricando, personaggioAttivo, pathname]);

  // Tiene il logo di avvio finché non è aperta la prima schermata vera, così non si vede mai il nero
  useEffect(() => {
    if (caricando || pathname === "/" || pathname === "/index") return;
    togliSchermataAvvio();
  }, [caricando, pathname]);

  return null;
}

// Elenco delle schermate principali
function RootLayoutNav() {
  return (
    <>
      <GatewayNavigation />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="Auth/Login" />
        <Stack.Screen name="Auth/SelezionePersonaggio" />
        <Stack.Screen name="Auth/CreazionePersonaggio" />
        <Stack.Screen name="menu-principale" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="+not-found" />
      </Stack>
    </>
  );
}

// Avvio del gioco: carica caratteri e immagini, poi mostra le schermate
export default function RootLayout() {
  useMantieniRotazione();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useFonts(Ionicons.font); // icone scaricate subito, senza far aspettare l'avvio

  const [imageLoaded, setImageLoaded] = useState(false);

  // Scarica lo sfondo prima di mostrare le schermate
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    // Scarica l'immagine e segnala quando è pronta, anche se fallisce
    async function loadAssets() {
      try {
        const imageAsset = Asset.fromModule(require("../attached_assets/Login.png"));
        await imageAsset.downloadAsync();
      } catch (e) {
        console.warn(e);
      } finally {
        setImageLoaded(true);
        clearTimeout(timeoutId);
      }
    }
    loadAssets();
    // Fallback di sicurezza: non bloccare mai l'app se l'asset fallisce
    timeoutId = setTimeout(() => setImageLoaded(true), 3000);
    return () => clearTimeout(timeoutId);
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
        <AuthProvider>
          <Head><title>Alyseum</title></Head>
          <RootLayoutNav />
        </AuthProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}