import React, { useState, useEffect, useMemo, useRef } from 'react';
import { View, StyleSheet, Animated, Text, Easing } from 'react-native';
import { router } from "expo-router";
import { P } from "@/src/theme";
import { precarica, useNuvole } from "@/components/UI/Nuvole";
import { MAPPA_IMG } from "@/lib/data/alyseum";
import { CanvasWrapper } from "@/components/Condivisi/CanvasWrapper";
import { UpBar } from "@/components/UI/UpBar";
import { useAuth } from "@/contexts/AuthContext";
import { useSistemaGioco } from "@/hooks/useSistemaGioco";
import { getLuogoById, fetchMappaFromSupabase } from "@/lib/data/Mappa";
import { fetchNpcsFromSupabase } from "@/lib/data/Npc";
import { SPECIE } from "@/lib/data/aspetto";
import { ritrattoPng } from "@/lib/game/ritratto";

const { GOLD } = P;

// Schermata principale: mondo di gioco e stato dell'eroe
export default function Home() {
  const { personaggio } = useAuth();
  const viaggia = useNuvole();
  useSistemaGioco();

  const [itemsLoaded, setItemsLoaded] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const [notifica, setNotifica] = useState<{ visibile: boolean, testo: string }>({ visibile: false, testo: '' });
  const animNotifica = useRef(new Animated.Value(-100)).current;

  // Carica luoghi e personaggi del mondo all'apertura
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

  // Disegna la figura dell'eroe con razza e aspetto scelti alla creazione
  const ritratto = useMemo(() => {
    const specie = p ? SPECIE[p.id_razza] : undefined;
    return specie ? ritrattoPng(specie, p?.aspetto ?? {}) : null;
  }, [p?.id_razza, JSON.stringify(p?.aspetto)]);

  // Mostra il premio trovato camminando
  function faiUnPasso() {
    const loot = "🪙 10 Oro trovato!";
    setNotifica({ visibile: true, testo: loot });

    Animated.sequence([
      Animated.timing(animNotifica, { toValue: 50, duration: 300, easing: Easing.out(Easing.back()), useNativeDriver: true }),
      Animated.delay(2000),
      Animated.timing(animNotifica, { toValue: -100, duration: 300, useNativeDriver: true })
    ]).start(({ finished }) => { if (finished) setNotifica({ visibile: false, testo: '' }); });
  }

  // Sale tra le nuvole fino alla mappa del mondo
  function apriMappa() {
    viaggia("su", () => router.push("/menu-principale/Mappa"), MAPPA_IMG);
  }

  if (!p || !itemsLoaded) return <View style={s.container} />;

  return (
    <View style={s.canvasContainer}>
      <CanvasWrapper onPasso={faiUnPasso} ritratto={ritratto} />
      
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
});
