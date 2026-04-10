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
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { caricaFileDatabase, normalizzaRecordDatabase } from "@/src/Logica/Caricatori/LoaderCSV";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const norm = (size: number) => {
  const scale = SCREEN_WIDTH / 375;
  return Math.round(PixelRatio.roundToNearestPixel(size * scale));
};
const scaleFont = (size: number) => Math.round((size * SCREEN_WIDTH) / 375);

type Step = "razza" | "archetipo" | "arma" | "potere" | "abilita" | "debolezza" | "nome";

export default function SchermoCreazione() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>("razza");

  // STATI PER I DATI CARICATI DAL CSV
  const [db, setDb] = useState<{ [key: string]: any[] }>({
    razza: [],
    archetipo: [],
    arma: [],
    potere: [],
    abilita: [],
    debolezza: []
  });

  // SCELTE EFFETTUATE
  const [nome, setNome] = useState("");
  const [scelte, setScelte] = useState<any>({
    razza: null,
    archetipo: null,
    arma: null,
    potere: null,
    abilita: null,
    debolezza: null
  });

  const [estratto, setEstratto] = useState<any>(null);
  const [tentativiRimanenti, setTentativiRimanenti] = useState(3);

  // 1. CARICAMENTO DATI ALL'AVVIO
  useEffect(() => {
    async function initDB() {
      const r = await caricaFileDatabase("assets/database/Razze.csv");
      const c = await caricaFileDatabase("assets/database/Classi.csv");
      setDb({ 
        razza: r.length ? r : [
          normalizzaRecordDatabase({ id: 1, nome: "Umano", hp: 100, vig: 50, man: 50, for: 10, int: 10, vel: 10, res: 10, luk: 10, tipo: "razza" }),
        ], 
        archetipo: c.length ? c : [
          normalizzaRecordDatabase({ id: 1, nome: "Guerriero", for: 4, int: 0, vel: 1, res: 3, luk: 0, tipo: "archetipo" }),
        ], 
        arma: [],
        potere: [], 
        abilita: [], 
        debolezza: [] 
      });
    }
    initDB();
  }, []);

  useEffect(() => {
    setTentativiRimanenti(3);
    setEstratto(null);
  }, [step]);

  const handleRisultatoRuota = (opzione: any) => setEstratto(opzione);
  const handleSpin = () => {
    if (tentativiRimanenti > 0) setTentativiRimanenti(prev => prev - 1);
  };

  const handleConfermaRuota = (opzione: any) => {
    if (!opzione) return;
    const nuoveScelte = { ...scelte, [step]: opzione };
    setScelte(nuoveScelte);

    const progressione: Step[] = ["razza", "archetipo", "arma", "potere", "abilita", "debolezza", "nome"];
    const currentIdx = progressione.indexOf(step);
    if (currentIdx < progressione.length - 1) {
      setStep(progressione[currentIdx + 1]);
    }
  };

  const renderTabellaStats = (item: any) => {
    // Calcolo dinamico basato sui nomi delle colonne del tuo CSV
    const rCorrente = step === "razza" ? (item || scelte.razza) : scelte.razza;
    const aCorrente = step === "archetipo" ? (item || scelte.archetipo) : scelte.archetipo;

    // Statistiche Base (dal CSV 'razza')
    const forBase = Number(rCorrente?.for || 0);
    const intBase = Number(rCorrente?.int || 0);
    const velBase = Number(rCorrente?.vel || 0);
    const resBase = Number(rCorrente?.res || 0);
    const lukBase = Number(rCorrente?.luk || 0);

    // Bonus Classe (dal CSV 'classe/archetipo')
    const bonusFor = Number(aCorrente?.for || 0);
    // ... ripeti per gli altri bonus

    const hp = resBase * 20 + 60;

    return (
      <View style={st.tabellaContainer}>
        <Text style={st.destinoTitolo}>DESTINO ESTRATTO</Text>
        <View style={st.vitalitaRiga}>
           <Text style={st.vitTesto}>HP <Text style={{color: '#EF4444'}}>{hp || "--"}</Text></Text>
           <Text style={st.vitTesto}>VIG <Text style={{color: '#22C55E'}}>{rCorrente?.vig || "--"}</Text></Text>
           <Text style={st.vitTesto}>MAN <Text style={{color: '#3B82F6'}}>{rCorrente?.man || "--"}</Text></Text>
        </View>

        <View style={st.statsGriglia}>
           {/* Esempio Forza */}
           <View style={{alignItems:'center', flex:1}}>
              <Text style={st.infoLab}>FOR</Text>
              <Text style={st.infoVal}>{forBase + bonusFor}</Text>
           </View>
           {/* ... Ripeti per le altre 4 stats */}
        </View>

        <View style={st.listaScelte}>
          {["RAZZA", "CLASSE", "ARMA", "POTERE"].map((label, i) => {
            const key = label === "CLASSE" ? "archetipo" : label.toLowerCase();
            const val = key === step ? item : scelte[key];
            return (
              <View key={i} style={st.rigaScelta}>
                <Text style={st.sceltaLab}>{label}</Text>
                <Text style={[st.sceltaVal, { color: val ? "#D4AF37" : "#444" }]}>
                  {val?.nome?.toUpperCase() || "---"}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={st.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={[st.container, { paddingTop: insets.top + norm(10), paddingBottom: insets.bottom }]}>

        <View style={st.header}>
          <Pressable onPress={() => router.back()} style={st.back}>
            <Ionicons name="chevron-back" size={scaleFont(24)} color="#D4AF37" />
          </Pressable>
          <Text style={st.titolo}>{step.toUpperCase()}</Text>
          <View style={{ width: norm(24) }} />
        </View>

        <ScrollView contentContainerStyle={st.content}>
          {step === "nome" ? (
            <View style={st.nomeBox}>
              <Text style={st.istruzione}>COME TI CHIAMERANNO?</Text>
              <TextInput
                style={st.input}
                value={nome}
                onChangeText={setNome}
                placeholder="NOME EROE..."
                placeholderTextColor="#444"
                autoCapitalize="uppercase"
              />
              <Pressable style={st.btnMain} onPress={() => creaPersonaggio({nome, ...scelte})}>
                <Text style={st.btnMainTxt}>INIZIA AVVENTURA</Text>
              </Pressable>
            </View>
          ) : (
            <View style={st.ruotaArea}>
              <RuotaDestino
                key={step}
                idFase={step}
                opzioni={db[step] || []}
                onRisultato={handleRisultatoRuota}
                onConferma={handleConfermaRuota}
                onSpin={handleSpin}
                giriRimasti={tentativiRimanenti}
                titoloRuota=""
              />
              {renderTabellaStats(estratto)}
            </View>
          )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const DetailRow = ({ label, value, color = "#555" }: any) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={[styles.detailValue, { color }]}>{String(value || "---").toUpperCase()}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { width: '100%', alignItems: 'center' },
  stripContainer: { width: '100%', height: 70, backgroundColor: '#000', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#333', overflow: 'hidden' },
  strip: { flexDirection: 'row', alignItems: 'center' },
  card: { width: CARD_WIDTH, alignItems: 'center', justifyContent: 'center', height: '100%', borderRightWidth: 1, borderColor: '#222' },
  cardText: { color: '#444', fontWeight: 'bold', fontSize: 16 },
  indicator: { width: 20, height: 2, marginTop: 8 },
  resultBox: { width: '90%', height: 80, borderWidth: 1, borderColor: RED, borderRadius: 8, marginTop: 20, justifyContent: 'center', alignItems: 'center', backgroundColor: '#050000' },
  resultLabel: { color: '#888', fontSize: 11 },
  resultValue: { color: RED, fontSize: 26, fontWeight: 'bold', marginTop: 5 },
  statsCard: { width: '90%', backgroundColor: '#0F0F0F', borderRadius: 12, padding: 20, marginTop: 20, borderWidth: 1, borderColor: '#222' },
  statsTitle: { color: GOLD, textAlign: 'center', fontSize: 13, fontWeight: 'bold', marginBottom: 15 },
  mainStatsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  mainStatLabel: { color: '#888', fontSize: 11 },
  redValue: { color: '#FF4444', fontWeight: 'bold' },
  greenValue: { color: '#44FF88', fontWeight: 'bold' },
  blueValue: { color: '#4488FF', fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: '#222', marginVertical: 15 },
  gridStats: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 20 },
  gridItem: { alignItems: 'center' },
  gridLabel: { color: '#666', fontSize: 10 },
  gridValue: { color: GOLD, fontSize: 18, fontWeight: 'bold' },
  listDetails: { gap: 8 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between' },
  detailLabel: { color: '#666', fontSize: 11 },
  detailValue: { fontSize: 11, fontWeight: 'bold' },
  footer: { width: '90%', marginTop: 30, gap: 15 },
  btnAccept: { backgroundColor: GOLD, height: 55, borderRadius: 4, justifyContent: 'center', alignItems: 'center' },
  btnAcceptText: { color: '#000', fontWeight: 'bold', fontSize: 15 },
  btnRetry: { height: 55, justifyContent: 'center', alignItems: 'center' },
  btnRetryText: { color: GOLD, fontWeight: 'bold', fontSize: 14 },
  btnRetrySub: { color: '#555', fontSize: 9 }
});