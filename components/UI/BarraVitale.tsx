import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { norm, useOrizzontale } from "@/src/schermo";
import { formatNum } from "@/components/Condivisi/Formulario";

type Props = { nome: string; icona: React.ComponentProps<typeof Ionicons>["name"]; val: number; max: number; perc: number; color: string };

const LARGA = 14.4, ALTA = 60, ALTA_ORIZZONTALE = 47; // misure della provetta; in orizzontale c'è meno altezza
const BORDO = 4;                                      // altezza dell'imboccatura
const VETRO = 1.2;                                    // spessore del vetro
const BOLLE = [[0.34, 0.2, 0.9], [0.66, 0.38, 1.2], [0.4, 0.56, 0.8]]; // posizione nel liquido e raggio

// Provetta di vita, vigore o mana: il liquido scende con il valore; sotto, il valore sopra e il massimo sotto una linea
export function BarraVitale({ nome, icona, val, max, perc, color }: Props) {
  const alta = useOrizzontale() ? ALTA_ORIZZONTALE : ALTA, raggio = LARGA / 2 - 1;
  // Contorno interno del vetro, con il fondo tondo
  const sagoma = `M1 ${BORDO - 1}V${alta - 1 - raggio}A${raggio} ${raggio} 0 0 0 ${LARGA - 1} ${alta - 1 - raggio}V${BORDO - 1}Z`;
  const pieno = Math.max(0, Math.min(100, perc)) / 100, cima = BORDO + 2, livello = alta - 1 - (alta - 1 - cima) * pieno, liquido = alta - livello;
  return (
    <View style={s.colonna} accessible accessibilityLabel={`${nome}: ${Math.round(val)} su ${max}`}>
      <View>
        <Svg width={norm(LARGA)} height={norm(alta)} viewBox={`0 0 ${LARGA} ${alta}`}>
          <Defs><ClipPath id={`provetta-${nome}`}><Path d={sagoma} /></ClipPath></Defs>
          <Path d={sagoma} fill="#0B0F16" fillOpacity={0.62} />
          {pieno > 0 && (
            <G clipPath={`url(#provetta-${nome})`}>
              <Rect x={0} y={livello} width={LARGA} height={liquido} fill={color} />
              {/* Il velo scurisce il liquido del 15% */}
              <Rect x={0} y={livello} width={LARGA} height={liquido} fill="#000" fillOpacity={0.15} />
              <Rect x={LARGA - 4.4} y={livello} width={4.4} height={liquido} fill="#000" fillOpacity={0.2} />
              {liquido > 16 && BOLLE.map(([x, y, r]) => <Circle key={x} cx={LARGA * x} cy={livello + liquido * y} r={r} fill="#FFF" fillOpacity={0.4} />)}
              <Ellipse cx={LARGA / 2} cy={livello} rx={LARGA / 2 - 1} ry={1.5} fill={color} />
              <Ellipse cx={LARGA / 2} cy={livello} rx={LARGA / 2 - 1} ry={1.5} fill="#FFF" fillOpacity={0.32} />
            </G>
          )}
          <Path d={sagoma} fill="none" stroke="#DCE9F2" strokeOpacity={0.75} strokeWidth={VETRO} />
          {/* Riflesso sul vetro e imboccatura */}
          <Path d={`M3.6 ${BORDO + 4}V${alta - 13}`} stroke="#FFF" strokeOpacity={0.55} strokeWidth={1.3} strokeLinecap="round" />
          <Rect x={0.5} y={0.5} width={LARGA - 1} height={BORDO - 1} rx={1.5} fill="#AFC3D2" fillOpacity={0.9} stroke="#EAF3F9" strokeWidth={0.7} />
        </Svg>
        <Ionicons name={icona} size={norm(8.5)} color="#FFFFFF" style={s.icona} />
      </View>
      <View style={s.numeri}>
        <Text style={s.testo} numberOfLines={1}>{formatNum(val)}</Text>
        <View style={s.linea} />
        <Text style={s.testo} numberOfLines={1}>{formatNum(max)}</Text>
      </View>
    </View>
  );
}

const ombra = { textShadowColor: "#000", textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } };
const s = StyleSheet.create({
  colonna: { alignItems: "center", minWidth: norm(24) },
  icona:   { position: "absolute", alignSelf: "center", bottom: norm(3.5), ...ombra },
  numeri:  { alignItems: "center", marginTop: 1 },
  linea:   { alignSelf: "stretch", minWidth: norm(14), height: 1.5, backgroundColor: "#FFFFFF" },
  testo:   { color: "#FFFFFF", fontSize: norm(10), lineHeight: norm(11.5), fontWeight: "800", ...ombra },
});
