import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ValutaBox } from './ValutaBox';
import { BarraVitale } from './BarraVitale';
import { altezzaAvvisi, SOPRA_AVVISI } from './AvvisiDrop';
import { ALTEZZA_BUSSOLA, LARGHEZZA_BUSSOLA } from './Bussola';
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";

const { GOLD_LT, ROSSO, ROSSO_LT } = P;

// Informazioni sopra il mondo di gioco: stato a sinistra, valute a destra sotto la bussola; lascia passare il tocco
export function UpBar({ personaggio, statTotali, hpPerc, vigPerc, manaPerc }: any) {
  const orizzontale = useOrizzontale();
  return (
    <View style={styles.container} pointerEvents="none">
      {/* Barre vitali, sotto lo spazio degli avvisi */}
      <View style={[styles.statsWrap, orizzontale && styles.statsOrizzontale]} pointerEvents="none">
        <BarraVitale nome="Vita" val={personaggio.hp ?? 0}     max={statTotali.hp_max}     perc={hpPerc}   color={hpPerc < 25 ? ROSSO_LT : ROSSO} />
        <BarraVitale nome="Vigore" val={personaggio.vigore ?? 0}  max={statTotali.vigore_max}  perc={vigPerc}  color="#2E8B4F" />
        <BarraVitale nome="Mana" val={personaggio.mana ?? 0}    max={statTotali.mana_max}    perc={manaPerc} color="#2F6FB5" />
      </View>

      {/* Valute */}
      <View style={[styles.valute, orizzontale && styles.valuteOrizzontale]} pointerEvents="none">
        <ValutaBox emoji="🥈" val={personaggio.argento ?? 0}  nome="argento" color="#E4E4EA" />
        <ValutaBox emoji="🪙" val={personaggio.oro ?? 0}      nome="oro" color={GOLD_LT} />
        <ValutaBox emoji="💎" val={personaggio.diamanti ?? 0} nome="diamanti" color="#7FD6FF" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', top: 0, left: 0, right: 0, padding: norm(10), zIndex: 10 },
  statsWrap: { position: 'absolute', top: SOPRA_AVVISI + altezzaAvvisi(false), left: norm(10), gap: norm(3) },
  statsOrizzontale: { top: SOPRA_AVVISI + altezzaAvvisi(true) },
  valuteOrizzontale: { top: norm(8), right: LARGHEZZA_BUSSOLA + norm(18) },
  valute: { position: 'absolute', top: ALTEZZA_BUSSOLA + norm(14), right: norm(10), gap: norm(5), alignItems: 'flex-end' },
});
