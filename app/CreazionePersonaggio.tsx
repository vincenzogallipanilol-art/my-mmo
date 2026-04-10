import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  Platform,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  PixelRatio,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { normalizzaRecordDatabase } from "@/src/Logica/Caricatori/LoaderCSV";

// --- IMPORT LOGICA E COMPONENTI ---
import { RuotaDestino } from "@/src/Componenti/Ruote";
import { caricaFileDatabase } from "@/src/Logica/Caricatori/LoaderCSV";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const norm = (size: number) => {
  const scale = SCREEN_WIDTH / 375;
  return Math.round(PixelRatio.roundToNearestPixel(size * scale));
};

const GOLD = '#D4AF37';
const BG_DARK = '#0A0A0A';

type Step = "razza" | "archetipo" | "nome";

export default function CreazionePersonaggio() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState<Step>("razza");
  const [nome, setNome] = useState("");
  const [razza, setRazza] = useState<any>(null);
  const [archetipo, setArchetipo] = useState<any>(null);
  // Solo per testare se la ruota gira
  const [listaRazze, setListaRazze] = useState<any[]>([
    { id: 1, nome: "Umano", hp: 100, vig: 50, man: 50, for: 10, int: 10, vel: 10, res: 10, luk: 10 },
    { id: 2, nome: "Elfo", hp: 80, vig: 40, man: 80, for: 5, int: 15, vel: 12, res: 8, luk: 12 }
  ]);
  const [listaArchetipi, setListaArchetipi] = useState<any[]>([]);
  const [tentativiRimanenti, setTentativiRimanenti] = useState(3);

  useEffect(() => {
    async function init() {
      try {
        console.log("Avvio caricamento database...");
        const r = await caricaFileDatabase("assets/database/Razze.csv");
        const a = await caricaFileDatabase("assets/database/Archetipi.csv");

        const razze = r.length > 0 ? r : [
          { id: 1, nome: "Umano", hp: 100, vig: 50, man: 50, for: 10, int: 10, vel: 10, res: 10, luk: 10, tipo: "razza" },
          { id: 2, nome: "Elfo", hp: 80, vig: 40, man: 80, for: 5, int: 15, vel: 12, res: 8, luk: 12, tipo: "razza" }
        ].map(normalizzaRecordDatabase);
        const archetipi = a.length > 0 ? a : [
          { id: 1, nome: "Guerriero", for: 4, int: 0, vel: 1, res: 3, luk: 0, tipo: "archetipo" },
          { id: 2, nome: "Mago", for: 0, int: 5, vel: 1, res: 1, luk: 2, tipo: "archetipo" }
        ].map(normalizzaRecordDatabase);

        console.log("RAZZE CARICATE:", razze.length);
        setListaRazze(razze);
        setListaArchetipi(archetipi);
      } catch (e) {
        console.error("Errore caricamento:", e);
        setListaRazze([
          normalizzaRecordDatabase({ id: 1, nome: "Umano", hp: 100, vig: 50, man: 50, for: 10, int: 10, vel: 10, res: 10, luk: 10, tipo: "razza" }),
          normalizzaRecordDatabase({ id: 2, nome: "Elfo", hp: 80, vig: 40, man: 80, for: 5, int: 15, vel: 12, res: 8, luk: 12, tipo: "razza" }),
        ]);
        setListaArchetipi([
          normalizzaRecordDatabase({ id: 1, nome: "Guerriero", for: 4, int: 0, vel: 1, res: 3, luk: 0, tipo: "archetipo" }),
          normalizzaRecordDatabase({ id: 2, nome: "Mago", for: 0, int: 5, vel: 1, res: 1, luk: 2, tipo: "archetipo" }),
        ]);
      }
    }
    init();
  }, []);

  useEffect(() => {
    setTentativiRimanenti(3);
  }, [step]);

  const handleConfermaRuota = (opzione: any) => {
    if (!opzione) return;
    if (step === "razza") {
      setRazza(opzione);
      setStep("archetipo");
    } else if (step === "archetipo") {
      setArchetipo(opzione);
      setStep("nome");
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <SafeAreaView style={{ flex: 1, paddingTop: insets.top }}>
        <View style={styles.header}>
          <Pressable onPress={() => step === "razza" ? router.back() : setStep("razza")}>
            <Ionicons name="chevron-back" size={norm(24)} color={GOLD} />
          </Pressable>
          <Text style={styles.titoloHeader}>{step.toUpperCase()}</Text>
          <View style={{ width: norm(24) }} />
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          {step === "nome" ? (
            <View style={styles.nomeSection}>
              <Text style={styles.label}>DAI UN NOME AL TUO DESTINO</Text>
              <TextInput
                style={styles.input}
                value={nome}
                onChangeText={setNome}
                placeholder="NOME EROE..."
                placeholderTextColor={GOLD + "40"}
                autoCapitalize="uppercase"
                maxLength={16}
              />
              <Pressable 
                style={[styles.btnMain, nome.length < 2 && { opacity: 0.5 }]}
                onPress={() => alert("Avventura Iniziata!")}
                disabled={nome.length < 2}
              >
                <Text style={styles.btnMainTxt}>INIZIA AVVENTURA</Text>
              </Pressable>
            </View>
          ) : (
            <RuotaDestino 
              idFase={step}
              opzioni={step === "razza" ? listaRazze : listaArchetipi}
              titoloRuota={step === "razza" ? "Estrai Razza" : "Estrai Archetipo"}
              giriRimasti={tentativiRimanenti}
              onSpin={() => setTentativiRimanenti(prev => prev - 1)} 
              onRisultato={() => {}}
              onConferma={handleConfermaRuota}
            />
          )}
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG_DARK },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: norm(20), alignItems: 'center' },
  titoloHeader: { color: GOLD, fontSize: norm(18), fontWeight: 'bold', letterSpacing: 2 },
  content: { paddingHorizontal: 0 },
  nomeSection: { width: '100%', paddingHorizontal: norm(20), gap: norm(20), marginTop: norm(40) },
  label: { color: GOLD, textAlign: 'center', letterSpacing: 2, fontSize: norm(14) },
  input: {
    backgroundColor: '#0F0F0F',
    height: norm(60),
    borderRadius: 4,
    borderWidth: 1,
    borderColor: GOLD + '40',
    color: '#FFF',
    fontSize: norm(22),
    textAlign: 'center',
    fontWeight: 'bold'
  },
  btnMain: { backgroundColor: GOLD, height: norm(55), justifyContent: 'center', alignItems: 'center', borderRadius: 4, marginTop: norm(20) },
  btnMainTxt: { color: '#000', fontWeight: 'bold', fontSize: norm(16), letterSpacing: 1 },
});