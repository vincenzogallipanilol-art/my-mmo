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
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { normalizzaRecordDatabase, caricaFileDatabase } from "@/src/Logica/Caricatori/LoaderCSV";
import { RuotaDestino } from "@/src/Componenti/Ruote";
import { useAuth } from "@/contexts/AuthContext";
import { salvaPersonaggio, calcolaStatDaRazza, PERSONAGGIO_INIZIALE } from "@/lib/firestore";

const { width: W } = Dimensions.get("window");
const norm = (s: number) =>
  Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

const GOLD = "#D4AF37";
const BG = "#0A0A0A";

type Step = "razza" | "archetipo" | "nome";

export default function CreazionePersonaggio() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { utente, ricaricaPersonaggio } = useAuth();

  const [step, setStep] = useState<Step>("razza");
  const [nome, setNome] = useState("");
  const [razza, setRazza] = useState<any>(null);
  const [archetipo, setArchetipo] = useState<any>(null);
  const [listaRazze, setListaRazze] = useState<any[]>([]);
  const [listaArchetipi, setListaArchetipi] = useState<any[]>([]);
  const [tentativiRimanenti, setTentativiRimanenti] = useState(3);
  const [salvando, setSalvando] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const RAZZE_DEFAULT = [
    { id: 1, nome: "Umano", hp: 100, vig: 50, man: 50, for: 10, int: 10, vel: 10, res: 10, luk: 10, tipo: "razza" },
    { id: 2, nome: "Elfo", hp: 80, vig: 40, man: 80, for: 7, int: 15, vel: 13, res: 8, luk: 12, tipo: "razza" },
    { id: 3, nome: "Nano", hp: 120, vig: 70, man: 30, for: 14, int: 8, vel: 7, res: 14, luk: 6, tipo: "razza" },
    { id: 4, nome: "Orchetto", hp: 140, vig: 80, man: 20, for: 16, int: 5, vel: 9, res: 15, luk: 4, tipo: "razza" },
    { id: 5, nome: "Halfling", hp: 70, vig: 35, man: 60, for: 6, int: 11, vel: 15, res: 7, luk: 16, tipo: "razza" },
  ];

  const ARCHETIPI_DEFAULT = [
    { id: 1, nome: "Guerriero", for: 5, int: 0, vel: 2, res: 4, luk: 0, tipo: "archetipo" },
    { id: 2, nome: "Mago", for: 0, int: 6, vel: 1, res: 1, luk: 2, tipo: "archetipo" },
    { id: 3, nome: "Ladro", for: 1, int: 2, vel: 5, res: 2, luk: 4, tipo: "archetipo" },
    { id: 4, nome: "Paladino", for: 4, int: 2, vel: 1, res: 4, luk: 1, tipo: "archetipo" },
    { id: 5, nome: "Ranger", for: 2, int: 2, vel: 4, res: 3, luk: 1, tipo: "archetipo" },
  ];

  useEffect(() => {
    async function init() {
      try {
        const r = await caricaFileDatabase("assets/database/Razze.csv");
        const a = await caricaFileDatabase("assets/database/Archetipi.csv");
        setListaRazze(r.length > 0 ? r : RAZZE_DEFAULT.map(normalizzaRecordDatabase));
        setListaArchetipi(a.length > 0 ? a : ARCHETIPI_DEFAULT.map(normalizzaRecordDatabase));
      } catch {
        setListaRazze(RAZZE_DEFAULT.map(normalizzaRecordDatabase));
        setListaArchetipi(ARCHETIPI_DEFAULT.map(normalizzaRecordDatabase));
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

  const handleIniziaAvventura = async () => {
    if (!utente || nome.length < 2 || !razza || !archetipo) return;
    setSalvando(true);
    try {
      const statCalcolate = calcolaStatDaRazza(razza, archetipo);
      const nuovoPersonaggio = {
        ...PERSONAGGIO_INIZIALE,
        ...statCalcolate,
        nome: nome.toUpperCase(),
        razza: razza.nome,
        archetipo: archetipo.nome,
        ultimo_pasto: Date.now(),
        creato_il: Date.now(),
      };
      await salvaPersonaggio(utente.uid, nuovoPersonaggio);
      await ricaricaPersonaggio();
      router.replace("/menu-principale/Home");
    } catch (e) {
      console.error("Errore salvataggio personaggio:", e);
      setSalvando(false);
    }
  };

  const intestazioneStep = () => {
    if (step === "razza") return "SCEGLI LA TUA RAZZA";
    if (step === "archetipo") return "SCEGLI IL TUO ARCHETIPO";
    return "NOME DEL DESTINO";
  };

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={{ flex: 1, paddingTop: topPad }}>
        <View style={s.header}>
          <Pressable
            onPress={() => {
              if (step === "archetipo") setStep("razza");
              else if (step === "nome") setStep("archetipo");
              else router.back();
            }}
          >
            <Ionicons name="chevron-back" size={norm(24)} color={GOLD} />
          </Pressable>
          <Text style={s.titoloHeader}>{intestazioneStep()}</Text>
          <View style={{ width: norm(24) }} />
        </View>

        {razza || archetipo ? (
          <View style={s.scelteSummary}>
            {razza && (
              <View style={s.sceltaTag}>
                <Text style={s.sceltaTagTxt}>{razza.nome}</Text>
              </View>
            )}
            {archetipo && (
              <View style={s.sceltaTag}>
                <Text style={s.sceltaTagTxt}>{archetipo.nome}</Text>
              </View>
            )}
          </View>
        ) : null}

        <ScrollView contentContainerStyle={s.content} bounces={false}>
          {step === "nome" ? (
            <View style={s.nomeSection}>
              <Text style={s.label}>DAI UN NOME AL TUO DESTINO</Text>
              <TextInput
                style={s.input}
                value={nome}
                onChangeText={setNome}
                placeholder="NOME EROE..."
                placeholderTextColor={GOLD + "30"}
                autoCapitalize="characters"
                maxLength={16}
                autoFocus
              />
              {razza && archetipo && (
                <View style={s.riepilogo}>
                  <Text style={s.riepilogoTitolo}>RIEPILOGO EROE</Text>
                  {[
                    ["Razza", razza.nome],
                    ["Archetipo", archetipo.nome],
                    ["HP", String(Number(razza.hp || 100))],
                    ["FOR", String(Number(razza.for || 0) + Number(archetipo.for || 0))],
                    ["INT", String(Number(razza.int || 0) + Number(archetipo.int || 0))],
                    ["VEL", String(Number(razza.vel || 0) + Number(archetipo.vel || 0))],
                  ].map(([label, val]) => (
                    <View key={label} style={s.riepilogoRiga}>
                      <Text style={s.riepilogoLabel}>{label}</Text>
                      <Text style={s.riepilogoVal}>{val}</Text>
                    </View>
                  ))}
                </View>
              )}
              <Pressable
                style={[s.btnMain, (nome.length < 2 || salvando) && { opacity: 0.5 }]}
                onPress={handleIniziaAvventura}
                disabled={nome.length < 2 || salvando}
              >
                {salvando ? (
                  <ActivityIndicator color="#000" />
                ) : (
                  <Text style={s.btnMainTxt}>INIZIA AVVENTURA</Text>
                )}
              </Pressable>
            </View>
          ) : (
            <RuotaDestino
              idFase={step}
              opzioni={step === "razza" ? listaRazze : listaArchetipi}
              titoloRuota={step === "razza" ? "ESTRAI LA TUA RAZZA" : "ESTRAI IL TUO ARCHETIPO"}
              giriRimasti={tentativiRimanenti}
              onSpin={() => setTentativiRimanenti((prev) => prev - 1)}
              onRisultato={() => {}}
              onConferma={handleConfermaRuota}
            />
          )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: norm(20),
    alignItems: "center",
  },
  titoloHeader: {
    color: GOLD,
    fontSize: norm(14),
    fontWeight: "bold",
    letterSpacing: 2,
  },
  scelteSummary: {
    flexDirection: "row",
    paddingHorizontal: norm(20),
    gap: norm(8),
    marginBottom: norm(8),
  },
  sceltaTag: {
    backgroundColor: GOLD + "20",
    paddingHorizontal: norm(10),
    paddingVertical: norm(4),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: GOLD + "40",
  },
  sceltaTagTxt: { color: GOLD, fontSize: norm(11), fontWeight: "600" },
  content: { paddingHorizontal: 0 },
  nomeSection: {
    width: "100%",
    paddingHorizontal: norm(20),
    gap: norm(16),
    marginTop: norm(20),
  },
  label: { color: GOLD, textAlign: "center", letterSpacing: 2, fontSize: norm(12) },
  input: {
    backgroundColor: "#0F0F0F",
    height: norm(60),
    borderRadius: 4,
    borderWidth: 1,
    borderColor: GOLD + "40",
    color: "#FFF",
    fontSize: norm(20),
    textAlign: "center",
    fontWeight: "bold",
    letterSpacing: 3,
  },
  riepilogo: {
    backgroundColor: "#111",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#222",
    padding: norm(16),
    gap: norm(8),
  },
  riepilogoTitolo: {
    color: GOLD,
    fontSize: norm(11),
    fontWeight: "bold",
    letterSpacing: 2,
    marginBottom: norm(4),
  },
  riepilogoRiga: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  riepilogoLabel: { color: "#666", fontSize: norm(12) },
  riepilogoVal: { color: "#FFF", fontSize: norm(12), fontWeight: "bold" },
  btnMain: {
    backgroundColor: GOLD,
    height: norm(55),
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 4,
    marginTop: norm(8),
  },
  btnMainTxt: { color: "#000", fontWeight: "bold", fontSize: norm(16), letterSpacing: 1 },
});
