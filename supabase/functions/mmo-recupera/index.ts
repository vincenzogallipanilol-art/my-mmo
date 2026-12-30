import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Costruisce una risposta JSON con le intestazioni CORS
function risposta(corpo: unknown, stato = 200) {
  return new Response(JSON.stringify(corpo), {
    status: stato,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

// Calcola l'impronta sha256 di un testo, uguale a quella salvata nel database
async function impronta(testo: string): Promise<string> {
  const byte = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(testo));
  return [...new Uint8Array(byte)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Cambia la password di un account My MMO a chi conosce username e codice di recupero; il codice vale una volta sola
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return risposta({ errore: "Metodo non ammesso." }, 405);

  const corpo = await req.json().catch(() => null);
  const username = typeof corpo?.username === "string" ? corpo.username.trim().toLowerCase() : "";
  const codice = typeof corpo?.codice === "string" ? corpo.codice.toUpperCase().replace(/[^0-9A-F]/g, "") : "";
  const password = typeof corpo?.password === "string" ? corpo.password : "";
  if (password.length < 6 || password.length > 72) return risposta({ errore: "Password non valida." }, 400);
  if (!username || codice.length !== 20) return risposta({ errore: "Username o codice errati." }, 400);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const cerca = await impronta(codice);
  const { data: riga } = await admin.from("mmo_recupero").select("uid").eq("impronta", cerca).maybeSingle();
  const { data: utente } = riga ? await admin.auth.admin.getUserById(riga.uid) : { data: null };
  if (!riga || utente?.user?.email !== `${username}@mythica.game`) return risposta({ errore: "Username o codice errati." }, 400);

  // Il codice si consuma prima del cambio: due richieste insieme non possono usarlo entrambe
  const { data: usato } = await admin.from("mmo_recupero").delete().eq("impronta", cerca).select("uid");
  if (!usato?.length) return risposta({ errore: "Username o codice errati." }, 400);
  const { error } = await admin.auth.admin.updateUserById(riga.uid, { password });
  if (error) {
    await admin.from("mmo_recupero").insert({ uid: riga.uid, impronta: cerca });
    console.error("mmo-recupera:", error.message);
    return risposta({ errore: "Cambio password non riuscito, riprova." }, 400);
  }
  return risposta({ ok: true });
});
