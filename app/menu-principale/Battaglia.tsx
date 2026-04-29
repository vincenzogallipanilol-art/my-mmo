import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";

const { width: W } = Dimensions.get("window");
const BG = "#0A0A0A";
const PANEL = "#111111";
const GOLD = "#D4AF37";
const RED = "#E74C3C";
const BLUE = "#3498DB";
const GREEN = "#27AE60";
const BORDER = "rgba(212,175,55,0.25)";
const DIM = "#666";
const COSTO_MANA = 15;

const rollDice = () => Array.from({ length: 3 }, () => Math.floor(Math.random() * 6) + 1).sort((a, b) => b - a);

const compareDice = (atk: number[], def: number[]) => {
  let winsAtk = 0;
  let winsDef = 0;
  for (let i = 0; i < 3; i++) {
    if (atk[i] > def[i]) winsAtk++;
    else winsDef++;
  }
  return { winsAtk, winsDef };
};

export default function Battaglia() {
  const insets = useSafeAreaInsets();
  const { personaggio, aggiornaStat } = useAuth();
  const [log, setLog] = useState("Lo scontro ha inizio!");
  const [fase, setFase] = useState<"Attacco" | "Difesa">("Attacco");
  const [nemico, setNemico] = useState({
    nome: "Guardiano Oscuro",
    hp: 100, hp_max: 100,
    mana: 50, mana_max: 50,
    vigore: 100, vigore_max: 100,
    forza: 15, costituzione: 10, velocita: 12,
    emoji: "👹"
  });

  if (!personaggio) return null;
  const p = personaggio;

  // Logica Iniziativa al caricamento
  useEffect(() => {
    if (nemico.velocita > p.vel) {
      setFase("Difesa");
      setLog("Il nemico è più veloce! Preparati a difenderti.");
    }
  }, []);

  const eseguiTurno = async (azione: string) => {
    let dAtk = rollDice();
    let dDef = rollDice();
    const { winsAtk, winsDef } = compareDice(dAtk, dDef);

    let nuovoVigoreP = p.vigore;
    let nuovoManaP = p.mana;
    let messaggio = "";

    if (fase === "Attacco") {
      if (azione === "Magia") {
        if (nuovoManaP < COSTO_MANA) return Alert.alert("Mana insufficiente!");
        nuovoManaP -= COSTO_MANA;
      }

      let dannoBase = (p.for * winsAtk) - (nemico.costituzione * winsDef);
      let dannoFinale = Math.max(0, dannoBase);

      if (winsAtk === 3) {
        dannoFinale = Math.floor(dannoFinale * 1.25);
        messaggio = `CRITICO! 3 dadi vinti! Inflitti ${dannoFinale} danni.`;
      } else {
        const persi = 3 - winsAtk;
        nuovoVigoreP -= (dannoFinale * persi);
        messaggio = `Attacco: vinti ${winsAtk}/3 dadi. Danni: ${dannoFinale}.`;
      }

      setNemico(prev => ({ ...prev, hp: Math.max(0, prev.hp - dannoFinale) }));
      await aggiornaStat({ mana: nuovoManaP, vigore: Math.max(0, nuovoVigoreP) });
      setFase("Difesa");
    } 
    else {
      let dannoSubito = azione === "Schivare" 
        ? (nemico.forza * winsDef) - (p.vel * winsAtk)
        : (nemico.forza * winsDef) - (p.res * winsAtk);

      dannoSubito = Math.max(0, dannoSubito);
      const persi = 3 - winsAtk;
      nuovoVigoreP -= (dannoSubito * persi);

      await aggiornaStat({ 
        hp: Math.max(0, p.hp - dannoSubito),
        vigore: Math.max(0, nuovoVigoreP)
      });
      messaggio = `Ti difendi con ${azione}. Subiti ${dannoSubito} danni.`;
      setFase("Attacco");
    }
    setLog(messaggio);
  };

  const Bar = ({ val, max, col }: { val: number, max: number, col: string }) => (
    <View style={s.barBg}><View style={[s.barFill, { width: `${Math.min(100, Math.max(0, (val / max) * 100))}%`, backgroundColor: col }]} /></View>
  );

  return (
    <View style={[s.container, { paddingTop: insets.top + 10 }]}>
      <View style={s.headerStats}>
        <View style={s.statCol}>
          <Text style={s.statName}>{p.nome.toUpperCase()}</Text>
          <Bar val={p.hp} max={p.hp_max} col={RED} />
          <Bar val={p.vigore} max={p.vigore_max} col={GREEN} />
          <Bar val={p.mana} max={p.mana_max} col={BLUE} />
        </View>
        <View style={[s.statCol, { alignItems: "flex-end" }]}>
          <Text style={s.statName}>{nemico.nome.toUpperCase()}</Text>
          <Bar val={nemico.hp} max={nemico.hp_max} col={RED} />
          <Bar val={nemico.vigore} max={nemico.vigore_max} col={GREEN} />
          <Bar val={nemico.mana} max={nemico.mana_max} col={BLUE} />
        </View>
      </View>

      <View style={s.arena}>
        <View style={s.charBox}><Text style={s.avatar}>🛡️</Text><View style={s.platform} /></View>
        <Text style={s.vs}>VS</Text>
        <View style={s.charBox}><Text style={s.avatar}>{nemico.emoji}</Text><View style={s.platform} /></View>
      </View>

      <View style={s.logBox}><Text style={s.logTxt}>{log}</Text></View>

      <View style={[s.controls, { paddingBottom: insets.bottom + 20 }]}>
        <Text style={s.faseTitle}>FASE: {fase.toUpperCase()}</Text>
        {fase === "Attacco" ? (
          <View style={s.btnGrid}>
            <View style={s.magieRow}>
              {[1, 2, 3].map(m => (
                <TouchableOpacity 
                  key={m} 
                  style={[s.btn, s.btnMagia, p.mana < COSTO_MANA && { opacity: 0.3 }]} 
                  onPress={() => eseguiTurno("Magia")}
                  disabled={p.mana < COSTO_MANA}
                >
                  <Text style={s.btnTxt}>MAGIA {m}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={[s.btn, s.btnAtk]} onPress={() => eseguiTurno("Attacco")}>
              <Text style={s.btnTxt}>ATTACCA</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={s.btnGrid}>
            <TouchableOpacity style={[s.btn, s.btnDef]} onPress={() => eseguiTurno("Schivare")}>
              <Text style={s.btnTxt}>SCHIVARE</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.btn, s.btnDef]} onPress={() => eseguiTurno("Parare")}>
              <Text style={s.btnTxt}>PARARE</Text>
            </TouchableOpacity>
          </View>
        )}
        <TouchableOpacity style={s.btnFuga} onPress={() => Alert.alert("Fuga", "Sei fuggito!")}>
          <Text style={s.btnFugaTxt}>TENTA LA FUGA</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  headerStats: { flexDirection: "row", justifyContent: "space-between", padding: 20 },
  statCol: { width: "45%", gap: 6 },
  statName: { color: "#FFF", fontSize: 10, fontWeight: "900", marginBottom: 4 },
  barBg: { height: 6, backgroundColor: "#222", borderRadius: 3, overflow: "hidden", borderWidth: 1, borderColor: "#333" },
  barFill: { height: "100%", borderRadius: 3 },
  arena: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-around" },
  charBox: { alignItems: "center" },
  avatar: { fontSize: 64 },
  platform: { width: 80, height: 20, backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 40, marginTop: -10, transform: [{ scaleX: 2 }] },
  vs: { color: GOLD, fontWeight: "900", fontSize: 24, opacity: 0.3 },
  logBox: { backgroundColor: PANEL, margin: 20, padding: 15, borderRadius: 8, borderWidth: 1, borderColor: BORDER },
  logTxt: { color: GOLD, fontSize: 12, fontWeight: "700", textAlign: "center" },
  controls: { backgroundColor: PANEL, borderTopWidth: 1, borderTopColor: BORDER, padding: 20 },
  faseTitle: { color: DIM, fontSize: 10, fontWeight: "800", textAlign: "center", marginBottom: 15, letterSpacing: 2 },
  btnGrid: { gap: 10 },
  magieRow: { flexDirection: "row", gap: 8 },
  btn: { flex: 1, padding: 14, borderRadius: 6, alignItems: "center", borderWidth: 1 },
  btnMagia: { backgroundColor: BLUE + "15", borderColor: BLUE },
  btnAtk: { backgroundColor: RED + "15", borderColor: RED },
  btnDef: { backgroundColor: GREEN + "15", borderColor: GREEN },
  btnFuga: { padding: 10, alignItems: "center", marginTop: 10 },
  btnTxt: { color: "#FFF", fontWeight: "900", fontSize: 11 },
  btnFugaTxt: { color: "#444", fontWeight: "700", fontSize: 10 },
});