import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ValutaBox } from './ValutaBox';
import { CerchioStat } from '../Condivisi/CerchioStat';
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";

const { GOLD, ROSSO, ROSSO_LT, VERDE_LT } = P;

// Informazioni sopra il mondo di gioco: mappa, stato e valute
export function UpBar({ personaggio, setShowMappa, statTotali, hpPerc, vigPerc, manaPerc }: any) {
  const orizzontale = useOrizzontale();
  return (
    <View style={styles.container}>
      {/* Pulsante mappa */}
      <TouchableOpacity style={[styles.mappaBtn, orizzontale && { top: norm(10) }]} onPress={() => setShowMappa(true)}>
        <Text style={styles.mappaBtnIcon}>🌍</Text>
      </TouchableOpacity>

      {/* Barre vitali */}
      <View style={[styles.statsWrap, orizzontale && styles.statsOrizzontale]} pointerEvents="box-none">
        <CerchioStat label="HP"  val={personaggio.hp ?? 0}     max={statTotali.hp_max}     perc={hpPerc}   color={hpPerc < 25 ? ROSSO_LT : ROSSO} />
        <CerchioStat label="VIG" val={personaggio.vigore ?? 0}  max={statTotali.vigore_max}  perc={vigPerc}  color={VERDE_LT} />
        <CerchioStat label="MAN" val={personaggio.mana ?? 0}    max={statTotali.mana_max}    perc={manaPerc} color="#4A90D9" />
      </View>

      {/* Valute */}
      <View style={[styles.valute, orizzontale && styles.valuteOrizzontale]} pointerEvents="none">
        <ValutaBox emoji="🥈" val={personaggio.argento ?? 0}  color="#C8C8C8" />
        <ValutaBox emoji="🪙" val={personaggio.oro ?? 0}      color={GOLD}    />
        <ValutaBox emoji="💎" val={personaggio.diamanti ?? 0} color="#4FC3F7" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', top: 0, left: 0, right: 0, padding: norm(10), zIndex: 10 },
  mappaBtn: { position: 'absolute', top: norm(40), right: norm(10), backgroundColor: 'rgba(0,0,0,0.6)', padding: norm(10), borderRadius: norm(8) },
  mappaBtnIcon: { fontSize: norm(24) },
  statsWrap: { position: 'absolute', top: norm(40), left: norm(10), gap: norm(10) },
  statsOrizzontale: { top: norm(10), flexDirection: 'row' },
  valuteOrizzontale: { top: norm(10), right: norm(68) },
  valute: { position: 'absolute', top: norm(120), right: norm(10), gap: norm(5), alignItems: 'flex-end' },
});
