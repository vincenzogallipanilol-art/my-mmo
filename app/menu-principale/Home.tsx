import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AppState, View, StyleSheet, Animated, Text, Easing } from 'react-native';
import { router, usePathname } from "expo-router";
import { P } from "@/src/theme";
import { precarica, useNuvole } from "@/components/UI/Nuvole";
import { MAPPA_IMG } from "@/lib/data/alyseum";
import { CanvasWrapper } from "@/components/Condivisi/CanvasWrapper";
import { UpBar } from "@/components/UI/UpBar";
import { useAuth } from "@/contexts/AuthContext";
import { useSistemaGioco } from "@/hooks/useSistemaGioco";
import { fetchItemsFromSupabase } from "@/lib/data/items";
import { calcolaPercVitale, calcolaStatTotali } from "@/components/Condivisi/Formulario";
import { fetchNpcsFromSupabase } from "@/lib/data/Npc";
import { SPECIE } from "@/lib/data/aspetto";
import { ritrattoPng } from "@/lib/game/ritratto";

const { GOLD } = P;

const ORO_PER_PASSO = 1;        // monete trovate ogni due caselle percorse (provvisorio, in attesa dei drop)
const ATTESA_SALVATAGGIO = 1500; // millisecondi: l'oro raccolto si salva a gruppi, non a ogni passo

// Schermata principale: mondo di gioco e stato dell'eroe
export default function Home() {
  const { personaggio, aggiornaStat } = useAuth();
  const aSchermo = usePathname() === "/menu-principale/Home";
  const viaggia = useNuvole();
  useSistemaGioco();

  const [itemsLoaded, setItemsLoaded] = useState(false);
  const [oroRaccolto, setOroRaccolto] = useState(0); // già a schermo, non ancora salvato
  const oroRef = useRef(0);                          // stesso valore, sempre aggiornato: evita di salvarlo due volte

  const [notifica, setNotifica] = useState<{ visibile: boolean, testo: string }>({ visibile: false, testo: '' });
  const animNotifica = useRef(new Animated.Value(-100)).current;

  // Carica oggetti e personaggi del mondo all'apertura: gli oggetti servono per i massimi di HP, vigore e mana
  useEffect(() => {
    (async () => {
      await Promise.all([
        fetchItemsFromSupabase(),
        fetchNpcsFromSupabase(),
      ]);
      setItemsLoaded(true);
      precarica(MAPPA_IMG);
    })();
  }, []);

  const p = personaggio;

  // Salva l'oro raccolto sommandolo a quello più recente del personaggio
  const salvaOro = useRef(async () => {});
  salvaOro.current = async () => {
    const raccolto = oroRef.current;
    if (!p || raccolto === 0) return;
    oroRef.current = 0;
    setOroRaccolto(0);
    try {
      await aggiornaStat({ oro: (p.oro ?? 0) + raccolto });
    } catch (e) {
      console.error("Oro raccolto non salvato:", e);
    }
  };

  // Salva a intervalli mentre c'è oro da salvare
  const daSalvare = oroRaccolto > 0;
  useEffect(() => {
    if (!daSalvare) return;
    const timer = setInterval(() => salvaOro.current(), ATTESA_SALVATAGGIO);
    return () => clearInterval(timer);
  }, [daSalvare]);

  // Salva subito quando si cambia schermata o si mette il gioco in secondo piano
  useEffect(() => {
    if (!aSchermo) salvaOro.current();
    const ascolto = AppState.addEventListener("change", (stato) => { if (stato !== "active") salvaOro.current(); });
    return () => ascolto.remove();
  }, [aSchermo]);

  // Disegna la figura dell'eroe con razza e aspetto scelti alla creazione
  const ritratto = useMemo(() => {
    const specie = p ? SPECIE[p.id_razza] : undefined;
    return specie ? ritrattoPng(specie, p?.aspetto ?? {}) : null;
  }, [p?.id_razza, JSON.stringify(p?.aspetto)]);

  // Aggiunge l'oro trovato camminando e lo annuncia; non vale mentre è aperta un'altra schermata
  function faiUnPasso() {
    if (!aSchermo) return;
    oroRef.current += ORO_PER_PASSO;
    setOroRaccolto(oroRef.current);
    const loot = `🪙 ${ORO_PER_PASSO} Oro trovato!`;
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

  const statTotali = calcolaStatTotali(p);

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
        personaggio={{ ...p, oro: (p.oro ?? 0) + oroRaccolto }} 
        setShowMappa={apriMappa} 
        statTotali={statTotali} 
        hpPerc={calcolaPercVitale(p.hp ?? 0, statTotali.hp_max)} 
        vigPerc={calcolaPercVitale(p.vigore ?? 0, statTotali.vigore_max)} 
        manaPerc={calcolaPercVitale(p.mana ?? 0, statTotali.mana_max)} 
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
