import { createClient, type User as UtenteSupabase } from "@supabase/supabase-js";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Configurazione pubblica del progetto Supabase (la chiave publishable può stare nel client: i dati sono protetti dalle regole RLS)
const SUPABASE_URL = "https://zsffnlhtvhgxdmvgvvxa.supabase.co";
const SUPABASE_KEY = "sb_publishable_kZHa57zrrXknK87dkNI3mA_9FR392yU";

// Client unico usato da tutta l'app
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    // Chiave di sessione dedicata a My MMO
    storageKey: "my-mmo-auth",
    // Sul web usa il localStorage del browser, su telefono AsyncStorage
    ...(Platform.OS === "web" ? {} : { storage: AsyncStorage }),
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: Platform.OS === "web",
  },
});

// Chiede a Supabase se il provider Google è attivo nel pannello del progetto
export async function googleAttivo(): Promise<boolean> {
  const risposta = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
  if (!risposta.ok) return false;
  const impostazioni = await risposta.json();
  return impostazioni?.external?.google === true;
}

export type User = { uid: string; displayName: string | null; email: string | null };

// Converte l'utente Supabase nel formato usato dall'app
export function convertiUtente(u: UtenteSupabase | null | undefined): User | null {
  if (!u) return null;
  const nome = u.user_metadata?.username ?? u.user_metadata?.full_name ?? null;
  return { uid: u.id, displayName: nome, email: u.email ?? null };
}

type RigaDati = { id: string; dati: Record<string, any> };

// Legge una raccolta di dati di gioco (Items, Razze, Npc, ...), con filtro opzionale su un campo; pagina oltre il limite di 1000 righe
export async function leggiRaccolta(
  raccolta: string,
  filtro?: { campo: string; valore: string }
): Promise<RigaDati[]> {
  const PAGINA = 1000;
  const righe: RigaDati[] = [];
  for (let da = 0; ; da += PAGINA) {
    let q = supabase.from("mmo_dati").select("id, dati").eq("raccolta", raccolta);
    if (filtro) q = q.eq(`dati->>${filtro.campo}`, filtro.valore);
    const { data, error } = await q.order("id").range(da, da + PAGINA - 1);
    if (error) throw error;
    righe.push(...((data ?? []) as RigaDati[]));
    if (!data || data.length < PAGINA) return righe;
  }
}
