import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from "react-native";
import { P } from "@/src/theme";
import { norm } from "@/src/schermo";
import { SPECIE } from "@/lib/data/aspetto";
import type { CreaturaBattaglia } from "@/lib/data/Creature";
import type { Personaggio } from "@/lib/personaggi";
import { POSTI, sfondoBattaglia } from "@/lib/game/campo";
import { dadoPng, effettoPng, type Effetto } from "@/lib/game/icone";
import { POSE_SPALLE, avversario, giocatoreDiSpalle, type InCampo } from "@/lib/game/primoPiano";
import { coloreBarraHp } from "@/components/Condivisi/Formulario";

const NITIDA = Platform.OS === "web" ? ({ imageRendering: "pixelated" } as object) : null;
const GRANA_SFONDO = 1.25;   // grandezza di un pixel dello sfondo
const RESPIRO = 260;         // millisecondi di ogni disegno del respiro
export const DURATA_COLPO = 340;   // attesa dopo un colpo, prima della mossa successiva
const DURATA_CADUTA = 420;
const VERDE = "#2FA355", ROSSO = "#A8323A", ORO = "#E8C84A", OSSO = "#E6DAB8";

export type Lato = "nemico" | "giocatore";
// Qualcosa che succede sul campo: "su" è chi lo subisce, "n" cambia a ogni nuovo evento
export type Evento = { n: number; su: Lato; tipo: Effetto | "cura" | "fuga"; testo: string; difesa?: "parare" | "schivare" };
// Un lancio dei due dadi: "vinto" dice se lo scambio è del giocatore, "scoperto" è false mentre girano
export type Tiro = { mio: number; suo: number; vinto: boolean; venti: boolean; scoperto: boolean };
type Vita = { hp: number; hpMax: number; vigore: number; vigoreMax: number; mana?: number; manaMax?: number };

// ── Barre e riquadri ──────────────────────────────────────────

// Barra di HP, vigore o mana che scorre fino al nuovo valore
function Barra({ sigla, valore, massimo, colore, alta }: { sigla: string; valore: number; massimo: number; colore: string; alta?: boolean }) {
  const parte = Math.max(0, Math.min(1, valore / Math.max(1, massimo))), anim = useRef(new Animated.Value(parte)).current;
  useEffect(() => { Animated.timing(anim, { toValue: parte, duration: 280, easing: Easing.out(Easing.quad), useNativeDriver: false }).start(); }, [parte]);
  return (
    <View style={s.barraRiga}>
      <Text style={s.barraSigla}>{sigla}</Text>
      <View style={[s.barra, alta && s.barraAlta]}>
        <Animated.View style={[s.barraPiena, { backgroundColor: colore, width: anim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]}>
          <View style={s.barraLuce} />
        </Animated.View>
      </View>
      <Text style={s.barraNumero}>{valore}/{massimo}</Text>
    </View>
  );
}

// Riquadro con nome e barre di uno dei due avversari
function Scheda({ nome, etichetta, vita, colore }: { nome: string; etichetta: string; vita: Vita; colore: string }) {
  return (
    <View style={[s.scheda, { borderColor: colore }]}>
      <View style={s.schedaTesta}>
        <Text style={s.nome} numberOfLines={1}>{nome}</Text>
        <Text style={[s.etichetta, { color: colore }]}>{etichetta}</Text>
      </View>
      <Barra sigla="HP" valore={vita.hp} massimo={vita.hpMax} colore={coloreBarraHp(vita.hp / Math.max(1, vita.hpMax))} alta />
      <Barra sigla="VIG" valore={vita.vigore} massimo={vita.vigoreMax} colore="#E08A2A" />
      {vita.mana !== undefined && <Barra sigla="MP" valore={vita.mana} massimo={vita.manaMax ?? 0} colore="#3A7BD5" />}
    </View>
  );
}

// ── Dadi ──────────────────────────────────────────────────────

// Il dado a 20 facce di un lato: color osso mentre gira, poi verde se vince, rosso se perde, d'oro col 20 che vince il duello.
// Prima del primo lancio non si vede
function DadoVenti({ tiro, lato }: { tiro: Tiro | null; lato: Lato }) {
  const salto = useRef(new Animated.Value(0)).current, scoperto = !!tiro?.scoperto;
  useEffect(() => {
    if (!scoperto) return;
    salto.setValue(1);
    Animated.spring(salto, { toValue: 0, friction: 5, tension: 120, useNativeDriver: false }).start();
  }, [scoperto]);
  if (!tiro) return null;
  const mio = lato === "giocatore", numero = mio ? tiro.mio : tiro.suo, oro = mio && tiro.venti;
  const colore = !scoperto ? OSSO : oro ? ORO : tiro.vinto === mio ? VERDE : ROSSO;
  return (
    <Animated.View accessibilityLabel={`Dado ${mio ? "tuo" : "del nemico"}: ${scoperto ? numero : "in lancio"}`} style={[s.dado, { transform: [{ rotate: scoperto ? "0deg" : `${((numero * 47) % 50) - 25}deg` }, { scale: salto.interpolate({ inputRange: [0, 1], outputRange: [1, oro ? 1.8 : 1.35] }) }] }]}>
      <Image source={{ uri: dadoPng(colore) }} style={[s.dadoDisegno, NITIDA]} fadeDuration={0} />
      <Text style={[s.dadoNumero, { color: !scoperto || oro ? "#2A2028" : "#FFFFFF" }]}>{numero}</Text>
    </Animated.View>
  );
}

// ── Figure ────────────────────────────────────────────────────

// Uno dei due avversari in piedi sul campo, con le sue animazioni: attacca, subisce, si difende e cade
function Combattente({ lato, pose, alto, largoMax, x, y, evento, caduto }: { lato: Lato; pose: InCampo[]; alto: number; largoMax: number; x: number; y: number; evento: Evento | null; caduto: boolean }) {
  const [posa, setPosa] = useState(0);
  const avanti = useRef(new Animated.Value(0)).current, scossa = useRef(new Animated.Value(0)).current, luce = useRef(new Animated.Value(1)).current;
  const respiro = useRef(new Animated.Value(0)).current, colpo = useRef(new Animated.Value(0)).current, testo = useRef(new Animated.Value(0)).current, cade = useRef(new Animated.Value(0)).current;
  const verso = lato === "giocatore" ? 1 : -1, subisce = !!evento && evento.su === lato, offesa = !!evento && evento.tipo in { taglio: 1, magia: 1, venti: 1 };

  // Fa respirare la figura finché è in campo
  useEffect(() => {
    if (pose.length > 1) { const t = setInterval(() => setPosa((k) => (k + 1) % pose.length), RESPIRO); return () => clearInterval(t); }
    const giro = Animated.loop(Animated.sequence([1, 0].map((toValue) => Animated.timing(respiro, { toValue, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: false }))));
    giro.start();
    return () => giro.stop();
  }, [pose.length]);

  // Anima l'ultimo evento: slancio di chi colpisce, scossa e danno di chi subisce
  useEffect(() => {
    if (!evento) return;
    const passo = (v: Animated.Value, toValue: number, duration: number) => Animated.timing(v, { toValue, duration, easing: Easing.out(Easing.quad), useNativeDriver: false });
    if (evento.tipo === "fuga") { if (lato === "giocatore" && !evento.testo) passo(avanti, -3.4, 450).start(); else if (subisce) { testo.setValue(0); passo(testo, 1, 900).start(); } return; }
    if (offesa && !subisce) Animated.sequence([passo(avanti, 1, 90), passo(avanti, 0, 180)]).start();
    if (!subisce) return;
    testo.setValue(0);
    passo(testo, 1, 900).start();
    if (!offesa) return;
    colpo.setValue(0);
    Animated.sequence([Animated.delay(60), passo(colpo, 1, 280)]).start();
    if (evento.difesa === "schivare") Animated.sequence([passo(avanti, -0.9, 80), Animated.delay(80), passo(avanti, 0, 150)]).start();
    Animated.sequence([Animated.delay(70), ...[1, -1, 0.7, -0.7, 0.4, 0].map((v) => passo(scossa, v, 35))]).start();
    Animated.sequence([Animated.delay(70), ...[0.25, 1, 0.25, 1].map((v) => passo(luce, v, 50))]).start();
  }, [evento?.n]);

  // Cade quando è sconfitto e si rialza a ogni nuovo scontro
  useEffect(() => {
    if (caduto) Animated.timing(cade, { toValue: 1, duration: DURATA_CADUTA, delay: 120, easing: Easing.in(Easing.quad), useNativeDriver: false }).start();
    else { cade.setValue(0); avanti.setValue(0); }
  }, [caduto]);

  if (!pose.length) return null;
  const f = pose[0], scala = Math.min(alto / (f.terra - f.cima), largoMax / f.w), w = f.w * scala, h = f.h * scala, piedi = f.terra * scala, passo = alto * 0.34;
  const lungo = Math.round(alto * 0.9); // misura del disegno del colpo
  return (
    <View style={[s.combattente, { left: x - w / 2, top: y - piedi, width: w, height: h }]} pointerEvents="none">
      <Animated.View style={[s.ombra, { left: w / 2 - alto * 0.32, top: piedi - alto * 0.07, width: alto * 0.64, height: alto * 0.14, opacity: cade.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]} />
      <Animated.View style={{ width: w, height: h, opacity: Animated.multiply(luce, cade.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1, 0] })), transformOrigin: `50% ${piedi}px`, transform: [
        { translateX: Animated.add(Animated.multiply(avanti, passo * verso), Animated.multiply(scossa, norm(9))) },
        { translateY: Animated.add(Animated.multiply(avanti, passo * -0.45 * verso), Animated.multiply(cade, alto * 0.5)) },
        { scaleY: respiro.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] }) },
      ] }}>
        {pose.map((q, i) => <Image key={i} source={{ uri: q.png }} fadeDuration={0} resizeMode="stretch" style={[s.figura, { width: w, height: h, opacity: i === posa % pose.length ? 1 : 0 }, NITIDA]} />)}
      </Animated.View>
      {subisce && offesa && evento.difesa !== "schivare" && (
        <Animated.Image source={{ uri: effettoPng(evento.tipo as Effetto) }} resizeMode="stretch" style={[s.figura, { width: lungo, height: lungo, left: w / 2 - lungo / 2, top: piedi - alto * 0.5 - lungo / 2, opacity: colpo.interpolate({ inputRange: [0, 0.05, 0.7, 1], outputRange: [0, 1, 1, 0] }), transform: [{ scale: colpo.interpolate({ inputRange: [0, 1], outputRange: evento.tipo === "venti" ? [0.6, 2.2] : [0.5, 1.15] }) }] }, NITIDA]} />
      )}
      {subisce && !!evento.testo && (
        <Animated.Text numberOfLines={1} style={[s.danno, { left: w / 2 - norm(90), top: Math.max(0, piedi - alto) - norm(6), color: offesa || evento.tipo === "fuga" ? (evento.tipo === "venti" ? ORO : lato === "nemico" ? "#FFE28A" : "#FF8A7A") : "#8CF0A8", opacity: testo.interpolate({ inputRange: [0, 0.65, 1], outputRange: [1, 1, 0] }), transform: [{ translateY: testo.interpolate({ inputRange: [0, 1], outputRange: [norm(16), -norm(18)] }) }] }]}>{evento.testo}</Animated.Text>
      )}
    </View>
  );
}

// ── Campo ─────────────────────────────────────────────────────

type Props = { personaggio: Personaggio; creatura: CreaturaBattaglia; bioma: number; boss: boolean; vitaMia: Vita; vitaNemico: Vita; tiro: Tiro | null; evento: Evento | null; caduto: Lato | null };

// Campo di battaglia: sfondo del luogo, nemico in alto a destra, giocatore di spalle in basso a sinistra, barre e dadi
export function CampoBattaglia({ personaggio: p, creatura, bioma, boss, vitaMia, vitaNemico, tiro, evento, caduto }: Props) {
  const [misura, setMisura] = useState({ w: 0, h: 0 });
  const { w, h } = misura, lampo = useRef(new Animated.Value(0)).current;
  const specie = SPECIE[p.id_razza] ?? "umano", aspetto = JSON.stringify(p.aspetto ?? {});
  const sfondo = useMemo(() => (w && h ? sfondoBattaglia(bioma, Math.ceil(w / GRANA_SFONDO), Math.ceil(h / GRANA_SFONDO)) : ""), [bioma, w, h]);
  const nemico = useMemo(() => [avversario(creatura)], [creatura]);
  const [pose, setPose] = useState<InCampo[]>([]);

  // Disegna il giocatore di spalle, una posa alla volta per non bloccare la schermata
  useEffect(() => {
    let vivo = true;
    const fatte: InCampo[] = [];
    const prossima = () => {
      if (!vivo) return;
      fatte.push(giocatoreDiSpalle(specie, JSON.parse(aspetto), fatte.length));
      if (fatte.length === 1 || fatte.length === POSE_SPALLE) setPose([...fatte]);
      if (fatte.length < POSE_SPALLE) setTimeout(prossima, 30);
    };
    prossima();
    return () => { vivo = false; };
  }, [specie, aspetto]);

  // Col 20 che vince lo schermo lampeggia d'oro
  useEffect(() => {
    if (evento?.tipo !== "venti") return;
    lampo.setValue(0.85);
    Animated.timing(lampo, { toValue: 0, duration: 700, useNativeDriver: false }).start();
  }, [evento?.n]);

  return (
    <View style={s.campo} onLayout={(e) => setMisura({ w: Math.round(e.nativeEvent.layout.width), h: Math.round(e.nativeEvent.layout.height) })}>
      {!!sfondo && <Image source={{ uri: sfondo }} style={[s.sfondo, NITIDA]} resizeMode="stretch" fadeDuration={0} />}
      {w > 0 && (
        <>
          <Combattente lato="nemico" pose={nemico} alto={h * 0.36} largoMax={w * 0.5} x={w * POSTI.nemico.x} y={h * POSTI.nemico.y} evento={evento} caduto={caduto === "nemico"} />
          <Combattente lato="giocatore" pose={pose} alto={h * 0.47} largoMax={w * 0.72} x={w * POSTI.giocatore.x} y={h * POSTI.giocatore.y} evento={evento} caduto={caduto === "giocatore"} />
        </>
      )}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: ORO, opacity: lampo }]} pointerEvents="none" />
      <View style={s.angoloNemico} pointerEvents="none">
        <Scheda nome={creatura.nome} etichetta={creatura.copia ? "SFIDANTE" : boss ? "BOSS" : "NEMICO"} vita={vitaNemico} colore="#C8503F" />
        <DadoVenti tiro={tiro} lato="nemico" />
      </View>
      <View style={s.angoloMio} pointerEvents="none">
        <DadoVenti tiro={tiro} lato="giocatore" />
        <Scheda nome={p.nome} etichetta={`Lv ${p.livello ?? 1}`} vita={vitaMia} colore={P.GOLD} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  campo:        { flex: 1, overflow: "hidden", backgroundColor: "#0b0b0e" },
  sfondo:       { position: "absolute", width: "100%", height: "100%" },
  combattente:  { position: "absolute" },
  figura:       { position: "absolute" },
  ombra:        { position: "absolute", borderRadius: "50%", backgroundColor: "rgba(8,7,14,0.42)" },
  danno:        { position: "absolute", width: norm(180), textAlign: "center", fontSize: norm(20), fontWeight: "900", textShadowColor: "#000000", textShadowRadius: 3, textShadowOffset: { width: 0, height: 2 } },
  angoloNemico: { position: "absolute", top: norm(8), left: norm(8), width: norm(172), gap: norm(6), alignItems: "flex-start" },
  angoloMio:    { position: "absolute", bottom: norm(8), right: norm(8), width: norm(172), gap: norm(6), alignItems: "flex-end" },
  scheda:       { alignSelf: "stretch", paddingHorizontal: norm(9), paddingVertical: norm(6), gap: norm(3), borderWidth: 2, borderRadius: norm(6), backgroundColor: "rgba(12,11,18,0.88)" },
  schedaTesta:  { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: norm(6) },
  nome:         { flexShrink: 1, color: P.TEXT, fontSize: norm(12), fontWeight: "800" },
  etichetta:    { fontSize: norm(10), fontWeight: "800" },
  barraRiga:    { flexDirection: "row", alignItems: "center", gap: norm(5) },
  barraSigla:   { width: norm(20), color: "#B9B2A4", fontSize: norm(9), fontWeight: "800" },
  barra:        { flex: 1, height: norm(5), borderRadius: 2, overflow: "hidden", backgroundColor: "#2A2632" },
  barraAlta:    { height: norm(8) },
  barraPiena:   { height: "100%" },
  barraLuce:    { height: "40%", backgroundColor: "rgba(255,255,255,0.28)" },
  barraNumero:  { minWidth: norm(42), textAlign: "right", color: P.TEXT, fontSize: norm(9), fontWeight: "700" },
  dado:         { width: norm(58), height: norm(58), alignItems: "center", justifyContent: "center" },
  dadoDisegno:  { position: "absolute", width: "100%", height: "100%" },
  dadoNumero:   { fontSize: norm(18), fontWeight: "900", marginTop: norm(2) },
});
