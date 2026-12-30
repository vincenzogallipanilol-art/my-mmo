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
import { ITEMS, fetchItemsFromSupabase, getCategoriaIcon } from "@/lib/data/items";
import { PASSI_PER_TIRO, tiraDrop, type Drop } from "@/lib/data/drop";
import { fetchMappaFromSupabase, getLuogoById } from "@/lib/data/Mappa";
import { aggiungiItem, calcolaPercVitale, calcolaStatTotali, checkLevelUp } from "@/components/Condivisi/Formulario";
import { fetchNpcsFromSupabase } from "@/lib/data/Npc";
import { SPECIE } from "@/lib/data/aspetto";
import { luogoAlPunto, piazzaDelLuogo } from "@/lib/game/mondo";
import { UNITA } from "@/lib/game/rilievo";

const { GOLD } = P;

const ATTESA_SALVATAGGIO = 1500; // millisecondi: i drop si salvano a gruppi, non uno per uno
const ATTESA_POSIZIONE = 15000;  // millisecondi tra un salvataggio e l'altro della posizione, mentre si cammina
const NIENTE: Drop = { exp: 0, argento: 0, oro: 0, oggetti: [] };

// Scrive in una riga quello che è stato trovato; vuoto se non c'è niente
function descriviDrop(d: Drop): string {
  const nomi = d.oggetti.map((id) => ITEMS.find((i) => i.id === id)).map((i) => i && `${getCategoriaIcon(i.categoria)} ${i.nome}`);
  return [d.argento && `🥈 ${d.argento} Argento`, d.oro && `🪙 ${d.oro} Oro`, d.exp && `✨ ${d.exp} EXP`, ...nomi].filter(Boolean).join("  ");
}

// Schermata principale: mondo di gioco e stato dell'eroe
export default function Home() {
  const { personaggio, aggiornaStat } = useAuth();
  const aSchermo = usePathname() === "/menu-principale/Home";
  const viaggia = useNuvole();
  useSistemaGioco();

  const [itemsLoaded, setItemsLoaded] = useState(false);
  const [raccolto, setRaccolto] = useState(NIENTE); // già trovato, non ancora salvato
  const raccoltoRef = useRef(NIENTE);               // stesso valore, sempre aggiornato: evita di salvarlo due volte
  const passiRef = useRef(0);                       // passi fatti dall'ultimo tiro

  const doveRef = useRef<{ loc_attuale: string; posizione: { x: number; y: number } } | null>(null); // dove si trova l'eroe adesso
  const [luogoQui, setLuogoQui] = useState<string | null>(null); // luogo attuale, aggiornato prima del salvataggio
  const daSpostare = useRef(false);                 // true se la posizione è cambiata dopo l'ultimo salvataggio
  const candidatoRef = useRef<string | null>(null); // luogo appena raggiunto, da confermare: evita i rimbalzi sui confini

  const [notifica, setNotifica] = useState<{ visibile: boolean, testo: string }>({ visibile: false, testo: '' });
  const animNotifica = useRef(new Animated.Value(-100)).current;

  // Carica oggetti, luoghi e personaggi del mondo all'apertura: servono per i drop e per i massimi di HP, vigore e mana
  useEffect(() => {
    (async () => {
      await Promise.all([
        fetchItemsFromSupabase(),
        fetchMappaFromSupabase(),
        fetchNpcsFromSupabase(),
      ]);
      setItemsLoaded(true);
      precarica(MAPPA_IMG);
    })();
  }, []);

  const p = personaggio;

  // Salva quello che è stato raccolto e dove si trova l'eroe, partendo dai valori più recenti del personaggio
  const salva = useRef(async () => {});
  salva.current = async () => {
    const r = raccoltoRef.current;
    if (!p || (r === NIENTE && !daSpostare.current)) return;
    const dove = doveRef.current ?? {};
    daSpostare.current = false;
    if (r === NIENTE) {
      await aggiornaStat(dove).catch((e) => { daSpostare.current = true; console.error("Posizione non salvata:", e); });
      return;
    }
    raccoltoRef.current = NIENTE;
    setRaccolto(NIENTE);
    const stato = checkLevelUp({ ...p, exp: (p.exp ?? 0) + r.exp });
    if ((stato.livello ?? p.livello) > p.livello) annuncia(`🎉 Livello ${stato.livello}!`);
    try {
      await aggiornaStat({
        ...stato,
        ...dove,
        argento: (p.argento ?? 0) + r.argento,
        oro: (p.oro ?? 0) + r.oro,
        ...(r.oggetti.length > 0 ? { inventario: r.oggetti.reduce(aggiungiItem, p.inventario ?? []) } : {}),
      });
    } catch (e) {
      console.error("Drop non salvati:", e);
    }
  };

  // Salva a intervalli mentre c'è qualcosa da salvare
  const daSalvare = raccolto !== NIENTE;
  useEffect(() => {
    if (!daSalvare) return;
    const timer = setInterval(() => salva.current(), ATTESA_SALVATAGGIO);
    return () => clearInterval(timer);
  }, [daSalvare]);

  // Salva ogni tanto la posizione mentre si cammina
  useEffect(() => {
    const timer = setInterval(() => { if (daSpostare.current) salva.current(); }, ATTESA_POSIZIONE);
    return () => clearInterval(timer);
  }, []);

  // Salva subito quando si cambia schermata o si mette il gioco in secondo piano
  useEffect(() => {
    if (!aSchermo) salva.current();
    const ascolto = AppState.addEventListener("change", (stato) => { if (stato !== "active") salva.current(); });
    return () => ascolto.remove();
  }, [aSchermo]);

  // Punto da cui si riparte: l'ultimo salvato, o la piazza principale del luogo attuale
  const partenza = useMemo(() => {
    if (!p) return { x: 0, y: 0 };
    return p.posizione ? { x: p.posizione.x * UNITA, y: p.posizione.y * UNITA } : piazzaDelLuogo(p.loc_attuale);
  }, [p?.id]);

  // Cambiando personaggio dimentica dov'era quello di prima
  useEffect(() => {
    doveRef.current = null;
    daSpostare.current = false;
    setLuogoQui(null);
  }, [p?.id]);

  // Segue l'eroe sulla mappa: quando entra in un altro territorio cambiano luogo in alto e drop
  function segui({ x, y }: { x: number; y: number }) {
    if (!p) return;
    const qui = doveRef.current?.loc_attuale ?? p.loc_attuale, nuovo = luogoAlPunto(x, y) ?? qui;
    const cambiato = nuovo !== qui && candidatoRef.current === nuovo;
    candidatoRef.current = nuovo;
    const posizione = { x: Math.round((x / UNITA) * 1000) / 1000, y: Math.round((y / UNITA) * 1000) / 1000 }, prima = doveRef.current?.posizione ?? p.posizione;
    doveRef.current = { loc_attuale: cambiato ? nuovo : qui, posizione };
    if (cambiato || prima?.x !== posizione.x || prima?.y !== posizione.y) daSpostare.current = true;
    if (!cambiato) return;
    setLuogoQui(nuovo);
    salva.current();
  }

  // Conta i passi e ogni 5 tira i dadi dei drop; non vale mentre è aperta un'altra schermata
  function faiUnPasso() {
    if (!aSchermo || !p) return;
    passiRef.current += 1;
    if (passiRef.current < PASSI_PER_TIRO) return;
    passiRef.current = 0;

    const luogo = doveRef.current?.loc_attuale ?? p.loc_attuale;
    const drop = tiraDrop(luogo, getLuogoById(luogo), p.livello ?? 1);
    const testo = descriviDrop(drop);
    if (!testo) return;
    const r = raccoltoRef.current;
    raccoltoRef.current = { exp: r.exp + drop.exp, argento: r.argento + drop.argento, oro: r.oro + drop.oro, oggetti: [...r.oggetti, ...drop.oggetti] };
    setRaccolto(raccoltoRef.current);
    annuncia(testo);
  }

  // Fa scendere dall'alto un avviso, che si richiude da solo
  function annuncia(testo: string) {
    setNotifica({ visibile: true, testo });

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
      <CanvasWrapper key={p.id} onPasso={faiUnPasso} onPosizione={segui} partenza={partenza} specie={SPECIE[p.id_razza]} aspetto={p.aspetto} />
      
      {/* Notifica Pop-up a discesa tipo cellulare */}
      {notifica.visibile && (
        <Animated.View style={[s.notifica, { transform: [{ translateY: animNotifica }] }]}>
          <Text style={s.notificaTxt}>{notifica.testo}</Text>
        </Animated.View>
      )}

      <UpBar 
        personaggio={{ ...p, loc_attuale: luogoQui ?? p.loc_attuale, argento: (p.argento ?? 0) + raccolto.argento, oro: (p.oro ?? 0) + raccolto.oro }} 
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
