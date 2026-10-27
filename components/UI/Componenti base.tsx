/**
 * Componenti base.tsx
 * ─────────────────────────────────────────────────────────────
 * Bottoni, input e utility UI centralizzati.
 * Importare da qui invece di ridefinire stili locali in ogni schermata.
 * ─────────────────────────────────────────────────────────────
 */

import React from "react";
import {
  TouchableOpacity,
  Text,
  TextInput,
  View,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
  PixelRatio,
} from "react-native";
import type { TextInputProps, TouchableOpacityProps } from "react-native";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

// Palette — allineata a theme.ts
const PANEL  = "#111111";
const GOLD   = "#D4AF37";
const BORDER = "rgba(212,175,55,0.25)";
const TEXT   = "#F5F5F5";
const DIM    = "#666666";
const ROSSO  = "#E74C3C";
const VERDE  = "#27AE60";

// ─────────────────────────────────────────────
// RPGButton — bottone standard dark fantasy
// ─────────────────────────────────────────────

type ButtonVariant = "primary" | "danger" | "ghost" | "success";
type ButtonSize    = "sm" | "md" | "lg";

interface RPGButtonProps extends Omit<TouchableOpacityProps, "style"> {
  label: string;
  variant?: ButtonVariant;
  /** Mostra uno spinner al posto del testo */
  loading?: boolean;
  size?: ButtonSize;
}

const VARIANT_COLORS: Record<ButtonVariant, { border: string; text: string; bg: string }> = {
  primary: { border: GOLD,  text: GOLD,  bg: GOLD  + "18" },
  danger:  { border: ROSSO, text: ROSSO, bg: ROSSO + "14" },
  ghost:   { border: DIM,   text: DIM,   bg: "transparent" },
  success: { border: VERDE, text: VERDE, bg: VERDE + "14" },
};

const SIZE_STYLE: Record<ButtonSize, { py: number; px: number; fs: number }> = {
  sm: { py: norm(6),  px: norm(12), fs: norm(10) },
  md: { py: norm(10), px: norm(16), fs: norm(12) },
  lg: { py: norm(14), px: norm(20), fs: norm(14) },
};

export function RPGButton({
  label,
  variant = "primary",
  loading = false,
  size = "md",
  disabled,
  ...rest
}: RPGButtonProps) {
  const c  = VARIANT_COLORS[variant];
  const sp = SIZE_STYLE[size];
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      {...rest}
      disabled={isDisabled}
      activeOpacity={0.7}
      style={[
        btn.base,
        {
          borderColor:       c.border,
          backgroundColor:   c.bg,
          paddingVertical:   sp.py,
          paddingHorizontal: sp.px,
          opacity:           isDisabled ? 0.45 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={c.text} />
      ) : (
        <Text style={[btn.label, { color: c.text, fontSize: sp.fs }]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

const btn = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderRadius: norm(8),
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  label: {
    fontWeight: "900",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
});

// ─────────────────────────────────────────────
// RPGInput — campo di testo dark fantasy
// ─────────────────────────────────────────────

interface RPGInputProps extends TextInputProps {
  /** Etichetta sopra il campo (uppercase automatico) */
  label?: string;
  /** Testo di errore sotto il campo */
  error?: string;
}

export function RPGInput({ label, error, style, ...rest }: RPGInputProps) {
  return (
    <View style={inp.container}>
      {label ? <Text style={inp.label}>{label.toUpperCase()}</Text> : null}
      <TextInput
        {...rest}
        placeholderTextColor={DIM}
        style={[inp.input, error ? inp.inputError : {}, style]}
      />
      {error ? <Text style={inp.error}>{error}</Text> : null}
    </View>
  );
}

const inp = StyleSheet.create({
  container: { gap: norm(4) },
  label: {
    color:         DIM,
    fontSize:      norm(9),
    fontWeight:    "800",
    letterSpacing: 1,
  },
  input: {
    backgroundColor:   PANEL,
    borderWidth:       1,
    borderColor:       BORDER,
    borderRadius:      norm(8),
    color:             TEXT,
    fontSize:          norm(13),
    paddingVertical:   norm(10),
    paddingHorizontal: norm(14),
  },
  inputError: { borderColor: ROSSO },
  error: {
    color:      ROSSO,
    fontSize:   norm(10),
    fontWeight: "600",
  },
});

// ─────────────────────────────────────────────
// RPGDivider — separatore stilizzato con etichetta opzionale
// ─────────────────────────────────────────────

export function RPGDivider({ label }: { label?: string }) {
  if (!label) return <View style={div.line} />;
  return (
    <View style={div.row}>
      <View style={div.lineFlex} />
      <Text style={div.txt}>{label.toUpperCase()}</Text>
      <View style={div.lineFlex} />
    </View>
  );
}

const div = StyleSheet.create({
  line:     { height: 1, backgroundColor: BORDER, marginVertical: norm(8) },
  row:      { flexDirection: "row", alignItems: "center", gap: norm(8), marginVertical: norm(8) },
  lineFlex: { flex: 1, height: 1, backgroundColor: BORDER },
  txt:      { color: DIM, fontSize: norm(9), fontWeight: "800", letterSpacing: 1 },
});

// ─────────────────────────────────────────────
// RPGBadge — etichetta colorata (tipo/rarità/stato)
// ─────────────────────────────────────────────

interface RPGBadgeProps {
  label: string;
  colore?: string;
}

export function RPGBadge({ label, colore = GOLD }: RPGBadgeProps) {
  return (
    <View style={[badge.container, { borderColor: colore }]}>
      <Text style={[badge.txt, { color: colore }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

const badge = StyleSheet.create({
  container: {
    paddingHorizontal: norm(8),
    paddingVertical:   norm(3),
    borderRadius:      norm(6),
    borderWidth:       1,
  },
  txt: {
    fontSize:      norm(9),
    fontWeight:    "800",
    letterSpacing: 0.5,
  },
});

// ─────────────────────────────────────────────
// RPGSectionLabel — etichetta di sezione uppercase
// ─────────────────────────────────────────────

export function RPGSectionLabel({ label }: { label: string }) {
  return <Text style={sec.label}>{label.toUpperCase()}</Text>;
}

const sec = StyleSheet.create({
  label: {
    color:         DIM,
    fontSize:      norm(9),
    fontWeight:    "800",
    letterSpacing: 1.5,
    marginBottom:  norm(6),
  },
});