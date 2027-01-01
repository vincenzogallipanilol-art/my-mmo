import React, { useEffect, useRef, useState } from "react";
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, Vibration, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, router, useLocalSearchParams, usePathname, type Href } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import type { Personaggio } from "@/lib/personaggi";
import { expConBonus } from "@/lib/logic/zodiaco";
import { concludiDuello, getDuello, type Risultato } from "@/lib/arena";
import { fetchAbilitaFromSupabase, getAbilitaNome } from "@/lib/data/abilita";
import { getCreaturaBoss, getCreaturaByNome, premioBoss, type CreaturaBattaglia } from "@/lib/data/Creature";
import { getElementoById, getMagiaById } from "@/lib/data/elementi";
import { ITEMS, fetchItemsFromSupabase, type Item } from "@/lib/data/items";
import { QUESTS } from "@/lib/data/Quest";
import { ARENA, GROTTA, biomaDi } from "@/lib/game/campo";
import { sotterraneo } from "@/lib/game/sotterraneo";
import { aggiornaProgressoUccisione } from "@/lib/logic/questLogic";
import { leggiEffetto, pozioniDiTipo, scegliPozione, tipoPozione, type TipoPozione } from "@/lib/logic/pozioni";
import { FinestraScorrevole } from "@/components/UI/Adattivi";
import { CampoBattaglia, DURATA_COLPO, type Evento, type Lato, type Tiro } from "@/components/UI/CampoBattaglia";
import { ComandiBattaglia, type Fase, type Mossa, type OggettoRapido } from "@/components/UI/ComandiBattaglia";
import {
  COSTO_MANA_ABILITA, DANNO_FUGA_FALLITA, aggiungiItem, calcolaDannoBase, calcolaDannoCritico, calcolaExpParziale, calcolaStatTotali,
  calcolaVigoreLoss, checkLevelUp, confrontaD20, fugaRiuscita, generaLoot, isCritico, lanciaD20, usaConsumabile, ventiVincente,
  type LootVittoria,
} from "@/components/Condivisi/Formulario";
import { P } from "@/src/theme";
import { norm, useOrizzontale } from "@/src/schermo";

const SIGLA: Record<TipoPozione, string> = { hp: "HP", mana: "MP", forza: "FOR" };
const GIRI_DADO = 4, ATTESA_GIRO = 55; // quante facce si vedono mentre i dadi girano e per quanti millisecondi
const ATTESA_DADO = 200;     // millisecondi per leggere i numeri usciti
const ATTESA_AUTO = 150;     // millisecondi tra una mossa automatica e l'altra
const ATTESA_FINE = 600;     // millisecondi per vedere cadere lo sconfitto
const ROSSO = "#E0655A", VERDE = "#7FCB86";

type Esito = { vinto: boolean; venti: boolean; loot: LootVittoria | null; livello?: number; punti?: Risultato | null };
type Vittoria = { vigore: number; mana: number; venti?: boolean };
type Parametri = { nome?: string; torneo?: string; boss?: string; boss_lv?: string; scontro?: string; pvp?: string; arena?: string };

// Ritarda l'esecuzione di ms millisecondi
function attendi(ms: number): Promise<void> {
  return new Promise((fatto) => setTimeout(fatto, ms));
}

// Scrive quanti danni sono stati fatti
function quantiDanni(n: number): string {
  return `${n} ${n === 1 ? "danno" : "danni"}`;
}

// Schermata di battaglia: prepara l'avversario e fa ripartire tutto da capo a ogni nuovo scontro
export default function Battaglia() {
  const { personaggio } = useAuth();
  const aSchermo = usePathname() === "/menu-principale/Battaglia";
  const { nome, torneo, boss, boss_lv, scontro, pvp, arena } = useLocalSearchParams<Parametri>();
  if (!aSchermo || !personaggio) return <View style={s.schermata} />;

  // Un duello esiste solo finché l'app resta aperta: dopo un ricaricamento si torna all'Arena
  if (pvp && !getDuello(pvp)) return <Redirect href="/menu-principale/World/Arena?scheda=pvp" />;
  const livelloBoss = boss === "true" ? parseInt(boss_lv ?? "1", 10) : null;
  return <Scontro key={`${nome}/${boss_lv}/${scontro}/${pvp}`} nome={nome ?? ""} livelloBoss={livelloBoss} torneo={torneo === "true"} nelMondo={!!scontro} duello={pvp ?? null} arena={arena ?? null} />;
}

// Uno scontro dall'inizio alla fine: turni, dado, danni, ricompense. "duello" è l'id di una sfida PvP, "arena" la città dell'Arena da cui si è partiti
function Scontro({ nome, livelloBoss, torneo, nelMondo, duello, arena }: { nome: string; livelloBoss: number | null; torneo: boolean; nelMondo: boolean; duello: string | null; arena: string | null }) {
  const orizzontale = useOrizzontale();
  const insets = useSafeAreaInsets();
  const { personaggio, aggiornaStat } = useAuth();
  const p = personaggio!, stat = calcolaStatTotali(p), isBoss = livelloBoss !== null;

  const [creatura] = useState<CreaturaBattaglia>(() => (duello ? getDuello(duello)! : isBoss ? getCreaturaBoss(livelloBoss) : getCreaturaByNome(nome)));
  const [bioma] = useState(() => (!nelMondo ? ARENA : sotterraneo() ? GROTTA : biomaDi(p.posizione)));
  const [nemicoHp, setNemicoHp] = useState(creatura.hp_max);
  const [nemicoVigore, setNemicoVigore] = useState(creatura.vigore_max);
  const [fase, setFase] = useState<Fase>(creatura.velocita > stat.vel ? "difesa" : "attacco"); // comincia chi è più veloce
  const [messaggio, setMessaggio] = useState(creatura.velocita > stat.vel ? `${creatura.nome} è più veloce e attacca per primo!` : `${creatura.nome} ti sbarra la strada!`);
  const [tiro, setTiro] = useState<Tiro | null>(null);
  const [evento, setEvento] = useState<Evento | null>(null);
  const [caduto, setCaduto] = useState<Lato | null>(null);
  const [esito, setEsito] = useState<Esito | null>(null);
  const [fermo, setFermo] = useState(false);               // true mentre una mossa è in corso
  const [auto, setAuto] = useState(false);                 // battaglia automatica
  const [abilitaUsata, setAbilitaUsata] = useState(false); // le razziali valgono una volta per scontro
  const [turni, setTurni] = useState(0);
  const [, setNomiPronti] = useState(false);

  const occupato = useRef(false);   // blocca subito i doppi tocchi, prima che lo schermo si aggiorni
  const finito = useRef(false);     // scontro concluso o fuga riuscita: non si fanno altre mosse
  const danniFatti = useRef(0);
  const elisirBevuto = useRef(false); // l'elisir che riempie tutto vale una volta per scontro
  const numero = useRef(0);
  const vivo = useRef(true);

  // Carica i nomi delle abilità razziali e gli oggetti, se non lo sono già
  useEffect(() => {
    vivo.current = true;
    Promise.all([fetchAbilitaFromSupabase(), fetchItemsFromSupabase()]).then(() => vivo.current && setNomiPronti(true));
    return () => { vivo.current = false; };
  }, []);

  // Battaglia automatica: beve se ha pochi HP, attacca, e si difende nel modo più adatto
  useEffect(() => {
    if (!auto || fermo || finito.current) return;
    const timer = setTimeout(() => {
      if (fase === "difesa") difendi(stat.vel >= creatura.velocita ? "schivare" : "parare");
      else {
        const cura = p.hp / (stat.hp_max || 1) < 0.4 ? scegliPozione(pozioniPronte(), "hp", stat.hp_max - p.hp) : null;
        if (cura) bevi(cura); else attacca(false);
      }
    }, ATTESA_AUTO);
    return () => clearTimeout(timer);
  }, [auto, fase, fermo]);

  // Esegue una mossa alla volta
  async function mossa(azione: () => Promise<void>) {
    if (occupato.current || finito.current) return;
    occupato.current = true;
    setFermo(true);
    try { await azione(); } finally {
      occupato.current = false;
      if (!finito.current) setFermo(false);
    }
  }

  // Salva le modifiche al personaggio; false se la connessione non c'è
  async function salva(modifiche: Partial<Personaggio>): Promise<boolean> {
    try { await aggiornaStat(modifiche); return true; } catch (e) {
      console.error("Battaglia non salvata:", e);
      return false;
    }
  }

  // Mostra un colpo, una cura o una fuga sul campo
  function mostra(e: Omit<Evento, "n">) {
    setEvento({ ...e, n: ++numero.current });
  }

  // Lancia un dado a 20 facce a testa: girano un istante e si scoprono insieme
  async function lancia(inDifesa: boolean): Promise<{ mio: number; suo: number; venti: boolean }> {
    const mio = lanciaD20(), suo = lanciaD20(), venti = ventiVincente(mio), vinto = venti || (inDifesa ? mio >= suo : mio > suo);
    for (let i = 0; i < GIRI_DADO; i++) { setTiro({ mio: lanciaD20(), suo: lanciaD20(), vinto: false, venti: false, scoperto: false }); await attendi(ATTESA_GIRO); }
    setTiro({ mio, suo, vinto, venti, scoperto: true });
    setTurni((t) => t + 1);
    await attendi(ATTESA_DADO);
    return { mio, suo, venti };
  }

  // Venti: il nemico muore subito, qualunque siano i suoi HP
  async function colpoMortale() {
    setMessaggio(`20! Colpo mortale su ${creatura.nome}!`);
    mostra({ su: "nemico", tipo: "venti", testo: "20!" });
    setNemicoHp(0);
    await attendi(DURATA_COLPO * 2);
  }

  // Chiude lo scontro con la vittoria: bottino, livello, missioni, torneo e boss
  async function vinci({ vigore, mana, venti = false }: Vittoria) {
    finito.current = true;
    setAuto(false);
    setCaduto("nemico");
    const bottino = generaLoot(creatura.luk, stat.luk, p.livello), premio = isBoss ? premioBoss(livelloBoss) : null, loot = { ...bottino, argento: bottino.argento + (premio?.argento ?? 0), diamanti: bottino.diamanti + (premio?.diamanti ?? 0), exp: expConBonus(bottino.exp, p.id_razza) + (p.effetti?.exp ?? 0) }, stato = checkLevelUp({ ...p, exp: p.exp + loot.exp });
    const salito = (stato.livello ?? p.livello) > p.livello, t = torneo ? p.torneo_attivo : null, turno = (t?.round_corrente ?? 0) + 1, completato = !!t && turno > t.rounds_totali;
    const [salvato, punti] = await Promise.all([
      salva({
        ...stato,
        inventario: loot.item_id ? aggiungiItem(p.inventario, loot.item_id) : p.inventario,
        argento: p.argento + loot.argento,
        oro: p.oro + loot.oro,
        diamanti: p.diamanti + loot.diamanti,
        // Salendo di livello vigore e mana sono già al massimo
        ...(salito ? {} : { vigore, mana }),
        ...(p.effetti?.exp ? { effetti: { ...p.effetti, exp: 0 } } : {}), // la Pozione dell'Esperienza vale per una vittoria
        // La copia di un giocatore non conta tra i nemici battuti né per le missioni
        ...(duello ? {} : { npc_uccisi: (p.npc_uccisi ?? 0) + 1, ...(aggiornaProgressoUccisione(p, creatura.nome, QUESTS) ?? {}) }),
        ...(t ? { torneo_attivo: completato ? { ...t, completato: true } : { ...t, round_corrente: turno } } : {}),
        ...(completato ? { tornei_vinti: (p.tornei_vinti ?? 0) + 1 } : {}),
        ...(isBoss ? { boss_livello: livelloBoss + 1 } : {}),
      } as Partial<Personaggio>),
      duello ? concludiDuello(duello, true) : undefined,
      attendi(ATTESA_FINE),
    ]);
    setEsito({ vinto: true, venti, loot: salvato ? loot : null, livello: salvato && salito ? stato.livello : undefined, punti });
  }

  // Chiude lo scontro con la sconfitta: resta un po' di EXP in base ai danni fatti. In un duello non si muore: si resta con 1 HP
  async function perdi(vigore: number, exp: number) {
    finito.current = true;
    setAuto(false);
    setCaduto("giocatore");
    const stato = checkLevelUp({ ...p, exp: p.exp + exp });
    const [salvato, punti] = await Promise.all([
      salva({ ...stato, vigore, ...(duello ? { hp: 1 } : { hp: 0, morti: (p.morti ?? 0) + 1 }), ...(torneo ? { torneo_attivo: null } : {}) }),
      duello ? concludiDuello(duello, false) : undefined,
      attendi(ATTESA_FINE),
    ]);
    setEsito({ vinto: false, venti: false, loot: salvato ? { exp, argento: 0, oro: 0, diamanti: 0, item_id: null } : null, punti });
  }

  // Toglie HP al nemico e passa il turno, oppure chiude lo scontro
  async function ferisci(danno: number, vigore: number, mana: number) {
    const hp = Math.max(0, nemicoHp - danno);
    danniFatti.current += danno;
    setNemicoHp(hp);
    await attendi(DURATA_COLPO);
    if (hp <= 0) return vinci({ vigore, mana });
    salva({ vigore, mana }); // si salva mentre si gioca, senza far aspettare
    setFase("difesa");
  }

  // Attacca col dado: con la forza, oppure con l'intelligenza se si usa un'abilità razziale
  function attacca(abilita: boolean, nomeAbilita = "") {
    return mossa(async () => {
      const mana = abilita ? Math.max(0, p.mana - COSTO_MANA_ABILITA) : p.mana;
      if (abilita) setAbilitaUsata(true);
      setMessaggio(abilita ? `Usi ${nomeAbilita}!` : `Attacchi ${creatura.nome}!`);
      const { mio, suo, venti } = await lancia(false);
      if (venti) { await colpoMortale(); return vinci({ vigore: p.vigore, mana, venti }); }

      const { winsAtk, winsDef } = confrontaD20(mio, suo), stanco = p.vigore <= 0, critico = isCritico(winsAtk, p.vigore);
      const base = calcolaDannoBase(abilita ? stat.int : stat.for, winsAtk, creatura.costituzione, winsDef), danno = critico ? calcolaDannoCritico(base) : base;
      const fatica = critico || stanco ? 0 : calcolaVigoreLoss(danno, winsAtk); // senza vigore l'attacco è semplice e non stanca
      setMessaggio(`${mio} contro ${suo}: ${danno ? `${critico ? "colpo critico, " : ""}${quantiDanni(danno)} a ${creatura.nome}.` : winsAtk ? `colpisci, ma ${creatura.nome} resiste.` : `${creatura.nome} para il colpo.`}`);
      mostra({ su: "nemico", tipo: abilita ? "magia" : "taglio", testo: danno ? `${critico ? "Critico " : ""}-${danno}` : "Parato" });
      setNemicoVigore((v) => Math.max(0, v - Math.floor(fatica * 0.4)));
      await ferisci(danno, Math.max(0, p.vigore - fatica), mana);
    });
  }

  // Lancia una magia elementale: colpisce sempre, senza dado
  function lanciaMagia(nomeMagia: string, danno: number) {
    return mossa(async () => {
      setTurni((t) => t + 1);
      setMessaggio(`Lanci ${nomeMagia}: ${quantiDanni(danno)} a ${creatura.nome}.`);
      mostra({ su: "nemico", tipo: "magia", testo: `-${danno}` });
      await ferisci(danno, p.vigore, Math.max(0, p.mana - COSTO_MANA_ABILITA));
    });
  }

  // Si difende dall'attacco del nemico parando o schivando; anche qui il 20 lo uccide
  function difendi(tipo: "parare" | "schivare") {
    return mossa(async () => {
      setMessaggio(`${creatura.nome} attacca!`);
      const { mio, suo, venti } = await lancia(true);
      if (venti) { await colpoMortale(); return vinci({ vigore: p.vigore, mana: p.mana, venti }); }

      const { winsAtk: suoi, winsDef: tuoi } = confrontaD20(suo, mio);
      const danno = tipo === "schivare" ? calcolaDannoBase(creatura.velocita, suoi, stat.vel, tuoi) : calcolaDannoBase(creatura.forza, suoi, stat.cos, tuoi);
      const vigore = Math.max(0, p.vigore - calcolaVigoreLoss(danno, 3 - tuoi)), hp = Math.max(0, p.hp - danno);
      if (suoi === 3 && nemicoVigore > 0) Vibration.vibrate(250);
      setMessaggio(`${mio} contro ${suo}: ${danno ? `${creatura.nome} ti toglie ${danno} HP.` : tipo === "schivare" ? "schivata perfetta, nessun danno!" : "parata perfetta, nessun danno!"}`);
      mostra({ su: "giocatore", tipo: "taglio", testo: danno ? `-${danno}` : tipo === "schivare" ? "Schivato" : "Parato", difesa: tipo });
      if (hp <= 0) { await attendi(DURATA_COLPO); return perdi(vigore, calcolaExpParziale(danniFatti.current, creatura.hp_max, p.livello)); }
      salva({ hp, vigore }); // si salva mentre si gioca, senza far aspettare
      await attendi(DURATA_COLPO);
      setFase("attacco");
    });
  }

  // Pozioni nello zaino che si possono bere adesso
  function pozioniPronte(): Item[] {
    return ITEMS.filter((i) => tipoPozione(i) && p.inventario.some((q) => q.id_item === i.id && q.quantita > 0) && !(elisirBevuto.current && leggiEffetto(i.descrizione).tutto));
  }

  // Beve una pozione: costa il turno, tranne quando non serve
  function bevi(oggetto: Item) {
    return mossa(async () => {
      const { modifiche, testo } = usaConsumabile(p, oggetto, true);
      if (!modifiche) return setMessaggio(testo);
      if (!(await salva(modifiche))) return setMessaggio("Connessione assente: riprova.");
      if (leggiEffetto(oggetto.descrizione).tutto) elisirBevuto.current = true;
      setMessaggio(`${oggetto.nome}: ${testo}.`);
      mostra({ su: "giocatore", tipo: "cura", testo: testo.split(" per ")[0].split(" al ")[0] });
      await attendi(DURATA_COLPO);
      setFase("difesa");
    });
  }

  // Prepara i tre oggetti rapidi: quelli scelti in Eroe, e nei posti vuoti una pozione di vita, una di mana e una di forza
  function preparaRapidi(): OggettoRapido[] {
    const pronte = pozioniPronte(), scelti = [0, 1, 2].map((i) => pronte.find((x) => x.id === p.quick_slots?.[i]) ?? null);
    const liberi = (["hp", "mana", "forza"] as const).filter((t) => !scelti.some((x) => x && tipoPozione(x) === t));
    // Quante ne restano nello zaino tra gli oggetti indicati
    const quante = (oggetti: Item[]) => p.inventario.filter((q) => oggetti.some((x) => x.id === q.id_item)).reduce((n, q) => n + q.quantita, 0);
    return scelti.map((scelto, i): OggettoRapido => {
      const tipo = scelto ? tipoPozione(scelto)! : liberi.shift()!;
      const manca = tipo === "hp" ? stat.hp_max - p.hp : tipo === "mana" ? stat.mana_max - p.mana : 0, oggetto = scelto ?? scegliPozione(pronte, tipo, manca);
      return { chiave: `rapido${i}`, icona: tipo, sigla: scelto && leggiEffetto(scelto.descrizione).exp ? "EXP" : SIGLA[tipo], nome: oggetto?.nome ?? `Pozione ${SIGLA[tipo]}`, quante: quante(scelto ? [scelto] : pozioniDiTipo(pronte, tipo)), usa: () => { if (oggetto) bevi(oggetto); } };
    });
  }

  // Tenta la fuga: se non riesce si perdono HP
  function fuggi() {
    return mossa(async () => {
      setAuto(false);
      if (fugaRiuscita(stat.luk, creatura.luk)) {
        finito.current = true;
        setMessaggio("Sei riuscito a fuggire!");
        mostra({ su: "nemico", tipo: "fuga", testo: "" });
        await Promise.all([duello ? concludiDuello(duello, false) : undefined, attendi(ATTESA_FINE)]); // chi fugge da un duello lo perde
        esci();
        return;
      }
      const hp = Math.max(0, p.hp - DANNO_FUGA_FALLITA);
      setMessaggio(`Fuga fallita: ${creatura.nome} ti toglie ${DANNO_FUGA_FALLITA} HP.`);
      mostra({ su: "giocatore", tipo: "fuga", testo: `-${DANNO_FUGA_FALLITA}` });
      if (hp <= 0) return perdi(p.vigore, 0);
      salva({ hp }); // si salva mentre si gioca, senza far aspettare
      await attendi(DURATA_COLPO);
    });
  }

  // Prepara l'elenco delle mosse: tre abilità razziali e le magie degli elementi sbloccati
  function preparaMosse(): Mossa[] {
    const pocoMana = p.mana < COSTO_MANA_ABILITA, costo = pocoMana ? "Mana insufficiente" : `${COSTO_MANA_ABILITA} MP`;
    const razziali = (p.abilita ?? ["", "", ""]).map((id, i): Mossa => {
      const n = (id && getAbilitaNome(id)) || `Abilità ${i + 1}`;
      return { chiave: `razziale${i}`, nome: n, nota: abilitaUsata ? "Già usata" : costo, colore: "#9B6BE0", spenta: abilitaUsata || pocoMana, usa: () => attacca(true, n) };
    });
    const magie = (p.elementi ?? []).flatMap((slot, i): Mossa[] => {
      const elemento = getElementoById(slot.elemento_id), magia = elemento && getMagiaById(elemento.id_incantesimo);
      if (!elemento || !magia) return [];
      const danno = Math.max(1, Math.floor(stat.int * (p.elemento_a ? 1.1 : 1)) - creatura.costituzione);
      return [{ chiave: `magia${i}`, nome: `${elemento.emoji} ${magia.nome}`, nota: pocoMana ? costo : `${quantiDanni(danno)}, ${costo}`, colore: elemento.colore, spenta: pocoMana, usa: () => lanciaMagia(magia.nome, danno) }];
    });
    return [...razziali, ...magie];
  }

  // Esce dalla battaglia: chi è partito dall'Arena ci torna, sulla stessa scheda; tutti gli altri nel mondo
  function esci() {
    const scheda = duello ? "pvp" : torneo ? "tornei" : isBoss ? "boss" : "nemico";
    router.replace((arena === null && !torneo && !duello ? "/menu-principale/Home" : { pathname: "/menu-principale/World/Arena", params: { scheda, ...(arena ? { citta: arena } : {}) } }) as Href);
  }

  const sotto = orizzontale || Platform.OS !== "web" ? insets.bottom : Math.max(insets.bottom, norm(10));

  return (
    <View style={[s.schermata, orizzontale && s.affiancata]}>
      <View style={orizzontale ? s.campoOrizzontale : s.campo}>
        <CampoBattaglia
          personaggio={p} creatura={creatura} bioma={bioma} boss={isBoss} tiro={tiro} evento={evento} caduto={caduto}
          vitaMia={{ hp: p.hp, hpMax: stat.hp_max, vigore: p.vigore, vigoreMax: stat.vigore_max, mana: p.mana, manaMax: stat.mana_max }}
          vitaNemico={{ hp: nemicoHp, hpMax: creatura.hp_max, vigore: nemicoVigore, vigoreMax: creatura.vigore_max }}
        />
      </View>
      <View style={[s.comandi, { paddingBottom: sotto + norm(6) }, orizzontale && s.comandiOrizzontali]}>
        <ComandiBattaglia
          fase={fase} fermo={fermo} auto={auto} messaggio={messaggio} rapidi={preparaRapidi()} mosse={preparaMosse()}
          domanda={fase === "attacco" ? `Cosa deve fare ${p.nome}?` : `${creatura.nome} sta per colpire: pari o schivi?`}
          note={{ attacca: `FOR ${stat.for} contro COS ${creatura.costituzione}`, para: `COS ${stat.cos} contro FOR ${creatura.forza}`, schiva: `VEL ${stat.vel} contro VEL ${creatura.velocita}` }}
          attacca={() => attacca(false)} cambiaAuto={() => setAuto((v) => !v)} difendi={difendi} fuggi={fuggi}
        />
      </View>
      {esito && <FineScontro esito={esito} creatura={creatura} turni={turni} danni={danniFatti.current} livelloBoss={livelloBoss} arena={arena} torneo={torneo} duello={!!duello} esci={esci} />}
    </View>
  );
}

// Riga del bottino: cosa si è ottenuto e quanto
function RigaBottino({ emoji, nome, valore, colore = P.TEXT }: { emoji: string; nome: string; valore: string; colore?: string }) {
  return (
    <View style={s.rigaBottino}>
      <Text style={s.emoji}>{emoji}</Text>
      <Text style={s.nomeBottino}>{nome}</Text>
      <Text style={[s.valoreBottino, { color: colore }]}>{valore}</Text>
    </View>
  );
}

// Finestra di fine scontro: vittoria o sconfitta, bottino e dove andare dopo
function FineScontro({ esito, creatura, turni, danni, livelloBoss, arena, torneo, duello, esci }: { esito: Esito; creatura: CreaturaBattaglia; turni: number; danni: number; livelloBoss: number | null; arena: string | null; torneo: boolean; duello: boolean; esci: () => void }) {
  const { vinto, venti, loot, livello, punti } = esito, colore = vinto ? P.GOLD_LT : ROSSO, oggetto = loot?.item_id ? ITEMS.find((i) => i.id === loot.item_id) : null;
  const valute = loot ? ([["🥈", "Argento", loot.argento, "#C8C8C8"], ["🪙", "Oro", loot.oro, P.GOLD_LT], ["💎", "Diamanti", loot.diamanti, "#74C0FC"]] as const).filter((v) => v[2] > 0) : [];
  return (
    <Modal visible transparent animationType="fade" onRequestClose={esci}>
      <View style={s.velo}>
        <FinestraScorrevole>
          <View style={[s.finestra, { borderColor: colore }]}>
            <Text style={[s.titolo, { color: colore }]}>{vinto ? "Vittoria!" : "Sconfitta"}</Text>
            <Text style={s.sottotitolo}>{!vinto ? `${creatura.nome} ti ha battuto.` : venti ? `Con un 20 ${creatura.nome} ${duello ? "cade" : "è morto"} sul colpo.` : `${creatura.nome} sconfitto in ${turni} ${turni === 1 ? "turno" : "turni"}.`}</Text>
            {!loot && <Text style={s.errore}>Connessione assente: il risultato non è stato salvato.</Text>}
            {punti && <RigaBottino emoji="🏅" nome={`Punti Arena: ${punti.punti}`} valore={`${punti.differenza >= 0 ? "+" : ""}${punti.differenza}`} colore={punti.differenza >= 0 ? VERDE : ROSSO} />}
            {duello && !punti && <Text style={s.errore}>Connessione assente: i punti dell'Arena non sono stati aggiornati.</Text>}
            {loot && <RigaBottino emoji="✨" nome="EXP" valore={`+${loot.exp}`} colore="#B9A5FF" />}
            {valute.map(([emoji, nome, quanti, c]) => <RigaBottino key={nome} emoji={emoji} nome={nome} valore={`+${quanti}`} colore={c} />)}
            {oggetto && <RigaBottino emoji={oggetto.emoji} nome={oggetto.nome} valore="Trovato" colore={VERDE} />}
            {!!livello && <RigaBottino emoji="🎉" nome={livello === 10 ? "Ora puoi scegliere un elemento da Eroe" : "Sei salito di livello"} valore={`Lv ${livello}`} colore={P.GOLD_LT} />}
            {!vinto && <RigaBottino emoji="⚔️" nome="Danni inflitti" valore={`${Math.min(danni, creatura.hp_max)}/${creatura.hp_max}`} />}
            {vinto && livelloBoss !== null && (
              <TouchableOpacity style={[s.bottone, { borderColor: colore }]} onPress={() => router.replace({ pathname: "/menu-principale/Battaglia", params: { boss: "true", boss_lv: String(livelloBoss + 1), ...(arena !== null ? { arena } : {}) } })} accessibilityRole="button">
                <Text style={[s.bottoneTxt, { color: colore }]}>Affronta il boss Lv {livelloBoss + 1}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={s.bottone} onPress={esci} accessibilityRole="button">
              <Text style={s.bottoneTxt}>{torneo || duello || arena !== null ? "Torna all'Arena" : "Torna alla mappa"}</Text>
            </TouchableOpacity>
          </View>
        </FinestraScorrevole>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  schermata:    { flex: 1, backgroundColor: "#0b0b0e" },
  affiancata:   { flexDirection: "row" },
  campo:        { flex: 1 },
  campoOrizzontale: { flex: 1.35 },
  comandi:      { paddingTop: norm(8), paddingHorizontal: norm(8), gap: norm(7), borderTopWidth: 2, borderTopColor: P.GOLD, backgroundColor: "#0C0B12" },
  comandiOrizzontali: { flex: 1, justifyContent: "center", borderTopWidth: 0, borderLeftWidth: 2, borderLeftColor: P.GOLD },
  velo:         { flex: 1, justifyContent: "center", alignItems: "center", padding: norm(20), backgroundColor: "rgba(8,7,14,0.8)" },
  finestra:     { width: "100%", maxWidth: norm(340), padding: norm(18), gap: norm(9), borderWidth: 2, borderRadius: norm(10), backgroundColor: "#14121C" },
  titolo:       { fontSize: norm(24), fontWeight: "900", textAlign: "center" },
  sottotitolo:  { color: P.TEXT, fontSize: norm(13), textAlign: "center", marginBottom: norm(6) },
  errore:       { color: ROSSO, fontSize: norm(12), textAlign: "center" },
  rigaBottino:  { flexDirection: "row", alignItems: "center", gap: norm(10) },
  emoji:        { width: norm(24), fontSize: norm(17), textAlign: "center" },
  nomeBottino:  { flex: 1, color: P.TEXT, fontSize: norm(13), fontWeight: "600" },
  valoreBottino: { fontSize: norm(14), fontWeight: "800" },
  bottone:      { minHeight: 44, marginTop: norm(4), alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#5A5148", borderRadius: norm(8), backgroundColor: "rgba(255,255,255,0.05)" },
  bottoneTxt:   { color: P.TEXT, fontSize: norm(14), fontWeight: "800" },
});
