import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Dimensions, PixelRatio, TouchableOpacity, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const scale = SCREEN_WIDTH / 375;
const norm = (size: number) => Math.round(PixelRatio.roundToNearestPixel(size * scale));

const GOLD = '#D4AF37';
const GOLD_DARK = '#AA8A2E';
const BG_DARK = '#0A0A0A';
const CARD_BG = '#0F0F0F';

export default function SchermataIniziale() {
  const router = useRouter();
  const [modalVisibile, setModalVisibile] = useState(false);

  // Animazioni
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 1000, useNativeDriver: true })
    ]).start();
  }, []);

  // Simulazione dati personaggi (Sostituiremo con il database vero)
  const personaggiSalvati = [
    { id: 1, nome: 'Alaric', livello: 12, classe: 'Guerriero' },
    { id: 2, nome: 'Elowen', livello: 8, classe: 'Maga Nera' },
    { id: 3, nome: null }, // Slot vuoto
  ];

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

      {/* 🏛️ INTESTAZIONE */}
      <View style={styles.header}>
        <Text style={styles.titleGioco} adjustsFontSizeToFit numberOfLines={1}>MY MMO</Text>
        <View style={styles.divisore} />
        <Text style={styles.sottotitolo}>Il Destino Ti Attende</Text>
      </View>

      {/* ⚔️ GRIGLIA CARATTERISTICHE */}
      <View style={styles.griglia}>
        {[
          { icona: 'planet-outline', testo: 'ESPLORA' },
          { icona: 'skull-outline', testo: 'BOSS' },
          { icona: 'shield-half-outline', testo: 'ARENA' },
          { icona: 'trending-up-outline', testo: 'LIVELLO' },
          { icona: 'cart-outline', testo: 'MERCATO' },
          { icona: 'hammer-outline', testo: 'CRAFTING' },
        ].map((item, i) => (
          <View key={i} style={styles.quadrato}>
            <Ionicons name={item.icona as any} size={norm(24)} color={GOLD} />
            <Text style={styles.testoQuadrato}>{item.testo}</Text>
          </View>
        ))}
      </View>

      {/* 🕹️ AREA PULSANTI */}
      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [styles.pulsanteInizia, pressed && { transform: [{ scale: 0.97 }] }]}
          onPress={() => router.push('/CreazionePersonaggio')}
        >
          <Text style={styles.testoPulsante}>INIZIA AVVENTURA</Text>
          <Ionicons name="add-circle-outline" size={norm(20)} color="#000" />
        </Pressable>

        {/* NUOVO TASTO CARICA PARTITA */}
        <Pressable
          style={({ pressed }) => [styles.pulsanteCarica, pressed && { backgroundColor: '#1A1A1A' }]}
          onPress={() => setModalVisibile(true)}
        >
          <Text style={styles.testoPulsanteOro}>CARICA PARTITA</Text>
          <Ionicons name="folder-open-outline" size={norm(20)} color={GOLD} />
        </Pressable>

        <TouchableOpacity style={styles.pulsanteLogin} onPress={() => router.push('/Login')}>
          <Text style={styles.testoLogin}>GESTISCI ACCOUNT</Text>
        </TouchableOpacity>
      </View>

      {/* 📜 POPUP SCELTA PERSONAGGIO */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisibile}
        onRequestClose={() => setModalVisibile(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>SCEGLI PERSONAGGIO</Text>
            <View style={[styles.divisore, { width: '100%', marginBottom: 20 }]} />

            {personaggiSalvati.map((p, index) => (
              <TouchableOpacity 
                key={index} 
                style={styles.slotPersonaggio}
                onPress={() => {
                  if(p.nome) alert(`Caricamento di ${p.nome}...`);
                  setModalVisibile(false);
                }}
              >
                {p.nome ? (
                  <View style={styles.infoPersonaggio}>
                    <View>
                      <Text style={styles.nomePersonaggio}>{p.nome.toUpperCase()}</Text>
                      <Text style={styles.classePersonaggio}>{p.classe} • Liv. {p.livello}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={GOLD} />
                  </View>
                ) : (
                  <Text style={styles.slotVuoto}>SLOT VUOTO</Text>
                )}
              </TouchableOpacity>
            ))}

            <TouchableOpacity 
              style={styles.chiudiModal} 
              onPress={() => setModalVisibile(false)}
            >
              <Text style={styles.testoChiudi}>ANNULLA</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Text style={styles.version}>v 0.1 ALPHA</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_DARK,
    paddingHorizontal: '8%',
    paddingTop: norm(60),
    paddingBottom: norm(20),
  },
  header: { alignItems: 'center', marginBottom: norm(60),marginTop: norm(20) },
  titleGioco: { fontSize: norm(48), fontWeight: '900', color: GOLD, letterSpacing: norm(4), textAlign: 'center' },
  divisore: { height: 1, width: '40%', backgroundColor: GOLD, marginVertical: norm(15), opacity: 0.4 },
  sottotitolo: { fontSize: norm(12), color: '#888', letterSpacing: 2, textTransform: 'uppercase' },
  
  griglia: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center', // Centriamo i quadrati ora che sono più piccoli
    gap: norm(10),            // Spazio ridotto tra i quadrati
    marginTop: norm(0),
    marginBottom: norm(20),
  },
  quadrato: {
    width: '41%',             // <--- Ridotto da 47% a 40% (lascia più vuoto ai lati)
    aspectRatio: 1.2,           // Torniamo a un quadrato perfetto 1:1
    backgroundColor: CARD_BG,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: GOLD + '15',
    alignItems: 'center',
    justifyContent: 'center',
    padding: norm(5),         // Spazio interno minimo
  },
  testoQuadrato: {
    fontSize: norm(7),        // <--- Testo ancora più piccolo e minimale
    color: GOLD,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
    marginTop: norm(4),
  },
  footer: { flex: 1, justifyContent: 'flex-end', gap: 12 },
  pulsanteInizia: {
    backgroundColor: GOLD, height: norm(55), flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', borderRadius: 2, gap: 10, borderBottomWidth: 4, borderBottomColor: GOLD_DARK,
  },
  pulsanteCarica: {
    backgroundColor: 'transparent', height: norm(55), flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', borderRadius: 2, gap: 10, borderWidth: 1, borderColor: GOLD,
  },
  testoPulsante: { fontWeight: 'bold', fontSize: norm(14), color: '#000', letterSpacing: 1 },
  testoPulsanteOro: { fontWeight: 'bold', fontSize: norm(14), color: GOLD, letterSpacing: 1 },
  pulsanteLogin: { alignItems: 'center', padding: 10 },
  testoLogin: { color: '#555', fontSize: norm(11), textDecorationLine: 'underline' },
  version: { textAlign: 'center', color: '#222', fontSize: 10, marginTop: 20 },

  // STILI MODAL
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: '#0F0F0F', borderRadius: 4, padding: 25, borderWidth: 1, borderColor: GOLD + '40' },
  modalTitle: { color: GOLD, fontSize: 18, fontWeight: 'bold', textAlign: 'center', letterSpacing: 2 },
  slotPersonaggio: {
    width: '100%', padding: 15, backgroundColor: '#151515', marginBottom: 10, borderRadius: 2,
    borderWidth: 1, borderColor: '#333', justifyContent: 'center'
  },
  infoPersonaggio: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nomePersonaggio: { color: GOLD, fontWeight: 'bold', fontSize: 16 },
  classePersonaggio: { color: '#888', fontSize: 12 },
  slotVuoto: { color: '#444', textAlign: 'center', fontStyle: 'italic' },
  chiudiModal: { marginTop: 15, alignItems: 'center' },
  testoChiudi: { color: '#666', fontSize: 14, letterSpacing: 1 }
});