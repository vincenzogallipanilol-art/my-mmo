import { NPC_CITTA } from "./gentiCitta";
import type { NpcRecord } from "./Npc";
import { NPC_RAZZA } from "./questRazza";

// ─────────────────────────────────────────────────────────────
// PERSONAGGI DELLE MISSIONI — chi assegna e riceve le missioni della raccolta "Quests".
// Le missioni usano nomi propri (npc_...) che nella raccolta "Npc" non esistono:
// qui si collega ogni nome a una persona del mondo
// ─────────────────────────────────────────────────────────────

// Personaggi già presenti nella raccolta "Npc": nome nelle missioni, id e luogo in cui li mandano le missioni
export const GIA_PRESENTI: { id_quest: string; id: string; luogo_id: string }[] = [
  { id_quest: "npc_barnaby", id: "NPC_012", luogo_id: "Loc_0002" },
  { id_quest: "npc_aria", id: "NPC_014", luogo_id: "Loc_0009" },
];

// Personaggi citati solo dalle missioni
export const SOLO_QUEST: NpcRecord[] = [
  { id: "npc_aldric", nome: "Saggio Aldric", ruolo: "Saggio del Consiglio", tipo: "Quest", orario: "Sempre", emoji: "📜", luogo_id: "Loc_0006", id_razza: "Razza_01", dialogo: "Studio la corruzione da vent'anni. Ha una fonte, e credo di sapere dove." },
  { id: "npc_comandante_roth", nome: "Comandante Roth", ruolo: "Legione d'Acciaio", tipo: "Quest", orario: "Sempre", emoji: "🛡️", luogo_id: "Loc_0001", id_razza: "Razza_02", dialogo: "La Legione non chiede favori. Li compra, con oro e rispetto." },
  { id: "npc_artista_lyra", nome: "Lyra", ruolo: "Pittrice e scultrice", tipo: "Quest", orario: "Sempre", emoji: "🎨", luogo_id: "Loc_0003", id_razza: "Razza_03", dialogo: "I veri eroi portano con sé un'aura che non si può inventare." },
  { id: "npc_capitano_mara", nome: "Capitano Mara", ruolo: "Consorzio Mercantile", tipo: "Quest", orario: "Sempre", emoji: "⚓", luogo_id: "Loc_0005", id_razza: "Razza_01", dialogo: "Le rotte migliori sono anche le più rischiose. Fai poche domande?" },
  { id: "npc_sciamano_kael", nome: "Sciamano Kael", ruolo: "Tribù del Sole", tipo: "Quest", orario: "Sempre", emoji: "☀️", luogo_id: "Loc_0007", id_razza: "Razza_72", dialogo: "Il sole benedice solo chi porta le prove delle proprie battaglie." },
  { id: "npc_ingegnere_vex", nome: "Ingegnere Vex", ruolo: "Unione Ingranaggi", tipo: "Quest", orario: "Sempre", emoji: "⚙️", luogo_id: "Loc_0008", id_razza: "Razza_04", dialogo: "Il mio dispositivo misura la corruzione nell'aria. Manca un solo pezzo." },
  { id: "npc_inquisitore_drace", nome: "Inquisitore Drace", ruolo: "Infiltrato nel Culto", tipo: "Quest", orario: "Sempre", emoji: "🕯️", luogo_id: "Loc_0004", id_razza: "Razza_01", dialogo: "Abbassa la voce. Qui anche i muri servono il Culto." },
  ...NPC_RAZZA,
  ...NPC_CITTA,
];
