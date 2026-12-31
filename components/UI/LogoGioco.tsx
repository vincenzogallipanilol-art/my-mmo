import React from "react";
import { Image } from "react-native";

// Logo di Alyseum: la A con Solis sopra e Lunera sotto, nel cerchio dei 12 segni zodiacali
export function LogoGioco({ lato = 200 }: { lato?: number }) {
  return (
    <Image
      source={require("../../attached_assets/icona/logo.png")}
      style={{ width: lato, height: lato }}
      resizeMode="contain"
      accessibilityLabel="Logo di Alyseum"
    />
  );
}
