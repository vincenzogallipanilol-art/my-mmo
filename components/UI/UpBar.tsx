import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ValutaBox } from './ValutaBox';
import { BarraVitale } from './BarraVitale';
import { ALTEZZA_BUSSOLA, LARGHEZZA_BUSSOLA } from './Bussola';
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";

const { GOLD_LT, ROSSO, ROSSO_LT } = P;

// Barre verticali di vita, vigore e mana, una accanto all'altra; lasciano passare il tocco
export function BarreVitali({ personaggio, statTotali, hpPerc, vigPerc, manaPerc }: any) {
  return (
    <View style={styles.barre} pointerEvents="none">
      <BarraVitale nome="Vita" icona="heart" val={personaggio.hp ?? 0} max={statTotali.hp_max} perc={hpPerc} color={hpPerc < 25 ? ROSSO_LT : ROSSO} />
      <BarraVitale nome="Vigore" icona="flash" val={personaggio.vigore ?? 0} max={statTotali.vigore_max} perc={vigPerc} color="#2E8B4F" />
      <BarraVitale nome="Mana" icona="water" val={personaggio.mana ?? 0} max={statTotali.mana_max} perc={manaPerc} color="#2F6FB5" />
    </View>
  );
}

// Valute a destra: sotto la bussola in verticale, accanto in orizzontale; lasciano passare il tocco
export function UpBar({ personaggio }: any) {
  const orizzontale = useOrizzontale();
  return (
    <View style={[styles.valute, orizzontale && styles.valuteOrizzontale]} pointerEvents="none">
      <ValutaBox valuta="argento" val={personaggio.argento ?? 0} color="#E4E4EA" />
      <ValutaBox valuta="oro" val={personaggio.oro ?? 0} color={GOLD_LT} />
      <ValutaBox valuta="diamanti" val={personaggio.diamanti ?? 0} color="#7FD6FF" />
    </View>
  );
}

const styles = StyleSheet.create({
  barre: { flexDirection: 'row', gap: norm(2) },
  valuteOrizzontale: { top: norm(8), right: LARGHEZZA_BUSSOLA + norm(18) },
  valute: { position: 'absolute', zIndex: 10, top: ALTEZZA_BUSSOLA + norm(14), right: norm(10), gap: norm(5), alignItems: 'flex-end' },
});
