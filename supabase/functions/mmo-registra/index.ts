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

// Crea un account My MMO da username e password, già confermato perché l'email è fittizia
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return risposta({ errore: "Metodo non ammesso." }, 405);

  const corpo = await req.json().catch(() => null);
  const username = typeof corpo?.username === "string" ? corpo.username.trim() : "";
  const password = typeof corpo?.password === "string" ? corpo.password : "";
  if (!/^[A-Za-z0-9._-]{6,30}$/.test(username)) return risposta({ errore: "Username non valido." }, 400);
  if (password.length < 6 || password.length > 72) return risposta({ errore: "Password non valida." }, 400);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await admin.auth.admin.createUser({
    email: `${username.toLowerCase()}@mythica.game`,
    password,
    email_confirm: true,
    user_metadata: { username },
  });
  if (error) {
    if (error.code === "email_exists") return risposta({ errore: "Username già in uso." }, 409);
    console.error("mmo-registra:", error.message);
    return risposta({ errore: "Registrazione non riuscita." }, 400);
  }
  return risposta({ ok: true });
});
