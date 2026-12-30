import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Text, Easing } from 'react-native';
import { router } from "expo-router";
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";
import { precarica, useNuvole } from "@/components/UI/Nuvole";
import { MAPPA_IMG } from "@/lib/data/alyseum";
import { CanvasWrapper } from "@/components/Condivisi/CanvasWrapper";
import { UpBar } from "@/components/UI/UpBar";
import { BottomBar } from "@/components/UI/BottomBar";
import { useAuth } from "@/contexts/AuthContext";
import { useSistemaGioco } from "@/hooks/useSistemaGioco";
import { getLuogoById, fetchMappaFromSupabase } from "@/lib/data/Mappa";
import { getNpcByLuogo, fetchNpcsFromSupabase } from "@/lib/data/Npc";

const { GOLD } = P;

// Schermata principale: mondo, stato dell'eroe e personaggi della zona
export default function Home() {
  const orizzontale = useOrizzontale();
  const { personaggio } = useAuth();
  const viaggia = useNuvole();
  useSistemaGioco();

  const [itemsLoaded, setItemsLoaded] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [npcSel, setNpcSel] = useState(null);

  const [notifica, setNotifica] = useState<{ visibile: boolean, testo: string }>({ visibile: false, testo: '' });
  const animNotifica = useRef(new Animated.Value(-100)).current;

  useEffect(() => {
    (async () => {
      await Promise.all([
        fetchMappaFromSupabase(),
        fetchNpcsFromSupabase(),
      ]);
      setItemsLoaded(true);
      precarica(MAPPA_IMG);
    })();
  }, []);

  const p = personaggio;
  const idLuogo = p?.loc_attuale ?? "Loc_0002";
  const luogo = getLuogoById(idLuogo);
  const npcTutti = getNpcByLuogo(idLuogo);

  function faiUnPasso() {
    const loot = "🪙 10 Oro trovato!";
    setNotifica({ visibile: true, testo: loot });

    Animated.sequence([
      Animated.timing(animNotifica, { toValue: 50, duration: 300, easing: Easing.out(Easing.back()), useNativeDriver: true }),
      Animated.delay(2000),
      Animated.timing(animNotifica, { toValue: -100, duration: 300, useNativeDriver: true })
    ]).start(() => setNotifica({ visibile: false, testo: '' }));
  }

  // Sale tra le nuvole fino alla mappa del mondo
  function apriMappa() {
    viaggia("su", () => router.push("/menu-principale/Mappa"), MAPPA_IMG);
  }

  if (!p || !itemsLoaded) return <View style={s.container} />;

  return (
    <View style={s.canvasContainer}>
      <CanvasWrapper onPasso={faiUnPasso} />
      
      {/* Notifica Pop-up a discesa tipo cellulare */}
      {notifica.visibile && (
        <Animated.View style={[s.notifica, { transform: [{ translateY: animNotifica }] }]}>
          <Text style={s.notificaTxt}>{notifica.testo}</Text>
        </Animated.View>
      )}

      <UpBar 
        personaggio={p} 
        luogo={luogo} 
        isSafeZone={luogo?.safe_zone ?? false} 
        setShowMappa={apriMappa} 
        setShowInfo={setShowInfo} 
        statTotali={null} 
        hpPerc={0} 
        vigPerc={0} 
        manaPerc={0} 
      />

      {/* Stories attaccate alla BottomBar */}
      <View style={[s.bottomContainer, orizzontale && { left: norm(132) }]}>
        <BottomBar 
          npcTutti={npcTutti} 
          setNpcSel={setNpcSel} 
          STORY_COLORS={[]} 
          faiUnPasso={faiUnPasso}
          tickAttivo={false} 
          morto={false} 
          pulseAnim={new Animated.Value(1)} 
          barWidth="0%" 
          mostraPulsantePasso={false}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0b0b0e" },
  canvasContainer: { flex: 1 },
  notifica: { 
    position: 'absolute', 
    top: 0, 
    left: 20, 
    right: 20, 
    backgroundColor: 'rgba(10,10,15,0.95)', 
    padding: 15, 
    borderRadius: 12, 
    alignItems: 'center', 
    zIndex: 9999, 
    borderWidth: 1, 
    borderColor: GOLD,
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
  },
  notificaTxt: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  }
});
