import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { norm } from "@/src/schermo";
import { formatNum } from "./Formulario";


// Contatore rotondo: valore attuale, massimo e anello che si svuota in proporzione
export function CerchioStat({ label, val, max, perc, color }: { label: string; val: number; max: number; perc: number; color: string }) {
  const size = norm(52);
  const strokeWidth = norm(4);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.max(0, Math.min(100, perc)) / 100) * circumference;

  return (
    <View style={styles.container}>
      <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color + "33"}
            strokeWidth={strokeWidth}
            fill="rgba(0,0,0,0.6)"
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </Svg>
        <Text style={styles.valTxt}>{formatNum(val)}</Text>
        <Text style={styles.maxTxt}>/{formatNum(max)}</Text>
      </View>
      <Text style={[styles.label, { color: color + "CC" }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 4 },
  valTxt: { fontSize: norm(12), lineHeight: norm(14), fontWeight: 'bold', color: '#fff' },
  maxTxt: { fontSize: norm(9), lineHeight: norm(11), fontWeight: '600', color: '#B8B8C8' },
  label: { fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },
});
