import React from "react";
import Svg, { Defs, G, LinearGradient, Path, Stop, Rect, Circle } from "react-native-svg";

// ─────────────────────────────────────────────────────────────
// ICONE DISEGNATE — non usano il carattere delle icone, quindi si vedono sempre, anche al primo avvio
// ─────────────────────────────────────────────────────────────

// Freccia verso il basso con il vassoio: installa l'app
export function IconaInstalla({ size = 18, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 3v12M7 10.5l5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

// Logo G di Google nei quattro colori ufficiali
export function LogoGoogle({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

// Spada del logo del gioco, la stessa dell'icona dell'app
export function SpadaLogo({ altezza = 120 }: { altezza?: number }) {
  return (
    <Svg width={altezza * 0.42} height={altezza} viewBox="194 114 124 310">
      <Defs>
        <LinearGradient id="oroLogo" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F6DE9A" /><Stop offset="0.5" stopColor="#D4AF37" /><Stop offset="1" stopColor="#8F6A1E" />
        </LinearGradient>
      </Defs>
      <G stroke="#120e0a" strokeWidth={5} strokeLinejoin="round">
        <Path d="M242 236h14v182l-14-34z" fill="#F3EEDF" />
        <Path d="M256 236h14v148l-14 34z" fill="#A89F8B" />
        <Path d="M206 214h100l8 12-8 12H206l-8-12z" fill="url(#oroLogo)" />
        <Rect x={248} y={150} width={16} height={64} fill="#6B2A1E" />
        <Circle cx={256} cy={138} r={17} fill="url(#oroLogo)" />
      </G>
      <Circle cx={256} cy={138} r={7} fill="#C0392B" />
    </Svg>
  );
}
