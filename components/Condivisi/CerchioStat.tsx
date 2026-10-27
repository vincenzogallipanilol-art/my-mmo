import React from 'react';
import { View, Text, StyleSheet, PixelRatio, Dimensions } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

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
            stroke="rgba(0,0,0,0.5)"
            strokeWidth={strokeWidth}
            fill="none"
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
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>
        <Text style={[styles.valTxt]}>{Math.round(val)}</Text>
      </View>
      <Text style={[styles.label, { color: color + "CC" }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 4 },
  valTxt: { fontSize: 10, fontWeight: 'bold', color: '#fff' },
  label: { fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },
});
