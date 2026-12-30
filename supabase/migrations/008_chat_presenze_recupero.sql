-- My MMO: chat del mondo, giocatori vicini e codice per recuperare la password

-- Messaggi della chat: si scrivono solo con mmo_scrivi_chat, così nome e livello sono quelli veri
create table public.mmo_chat (
  id        bigint generated always as identity primary key,
  pg_id     text not null references public.mmo_personaggi(id) on delete cascade,
  nome      text not null,
  livello   integer not null,
  luogo     text,
  testo     text not null check (char_length(testo) between 1 and 200),
  creato_il timestamptz not null default now()
);
create index mmo_chat_creato_idx on public.mmo_chat(creato_il);
create index mmo_chat_pg_idx on public.mmo_chat(pg_id);

-- Dove si trova chi sta giocando; una riga vale finché viene rinnovata
create table public.mmo_presenze (
  pg_id text primary key references public.mmo_personaggi(id) on delete cascade,
  x     double precision not null,
  y     double precision not null,
  visto timestamptz not null default now()
);
create index mmo_presenze_visto_idx on public.mmo_presenze(visto);

-- Impronta del codice di recupero di ogni account: il codice in chiaro non viene conservato
create table public.mmo_recupero (
  uid       uuid primary key references auth.users(id) on delete cascade,
  impronta  text not null unique,
  creato_il timestamptz not null default now()
);

alter table public.mmo_chat     enable row level security;
alter table public.mmo_presenze enable row level security;
alter table public.mmo_recupero enable row level security;

revoke all on public.mmo_chat, public.mmo_presenze, public.mmo_recupero from anon, authenticated;
grant select on public.mmo_chat to authenticated;
grant all on public.mmo_chat, public.mmo_presenze, public.mmo_recupero to service_role;

create policy mmo_chat_lettura on public.mmo_chat
  for select to authenticated using (true);

-- Scrive un messaggio con un proprio personaggio: uno ogni 2 secondi, conservati 7 giorni
create function public.mmo_scrivi_chat(p_id text, p_testo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_dati  jsonb;
  v_testo text := left(btrim(regexp_replace(coalesce(p_testo, ''), '[[:space:][:cntrl:]]+', ' ', 'g')), 200);
begin
  select dati into v_dati from public.mmo_personaggi where id = p_id and uid = v_uid;
  if v_dati is null then raise exception 'Personaggio non trovato'; end if;
  if v_testo = '' then raise exception 'Messaggio vuoto'; end if;
  -- Un messaggio alla volta per account, anche se ne arrivano molti insieme
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 8));
  if exists (
    select 1 from public.mmo_chat c join public.mmo_personaggi p on p.id = c.pg_id
     where p.uid = v_uid and c.creato_il > now() - interval '2 seconds'
  ) then raise exception 'Troppo veloce, aspetta un momento'; end if;
  delete from public.mmo_chat where creato_il < now() - interval '7 days';
  insert into public.mmo_chat (pg_id, nome, livello, luogo, testo)
  values (p_id, left(coalesce(v_dati->>'nome', '?'), 40), coalesce((v_dati->>'livello')::numeric::integer, 1), v_dati->>'loc_attuale', v_testo);
end;
$$;

-- Segna dove si trova il proprio personaggio e restituisce quanti giocano adesso e chi è vicino (stesso luogo o meno di 60 unità)
create function public.mmo_presenza(p_id text, p_x double precision, p_y double precision)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_luogo text;
  v_da    timestamptz := now() - interval '45 seconds';
begin
  select dati->>'loc_attuale' into v_luogo from public.mmo_personaggi where id = p_id and uid = v_uid;
  if not found then raise exception 'Personaggio non trovato'; end if;
  if not (p_x between 0 and 1920 and p_y between 0 and 957) then raise exception 'Posizione non valida'; end if;
  insert into public.mmo_presenze (pg_id, x, y, visto) values (p_id, p_x, p_y, now())
  on conflict (pg_id) do update set x = excluded.x, y = excluded.y, visto = excluded.visto;
  return jsonb_build_object(
    'online', (select count(*) from public.mmo_presenze where visto > v_da),
    'vicini', coalesce((
      select jsonb_agg(to_jsonb(v) order by v.distanza) from (
        select p.id, p.dati->>'nome' as nome, p.dati->'livello' as livello, p.dati->>'id_razza' as id_razza,
               p.dati->>'nome_razza' as nome_razza, p.dati->>'archetipo' as archetipo, r.x, r.y,
               sqrt((r.x - p_x) * (r.x - p_x) + (r.y - p_y) * (r.y - p_y)) as distanza
          from public.mmo_presenze r join public.mmo_personaggi p on p.id = r.pg_id
         where r.visto > v_da and p.uid <> v_uid
           and (p.dati->>'loc_attuale' = v_luogo or (abs(r.x - p_x) < 60 and abs(r.y - p_y) < 60))
         order by distanza limit 30
      ) v), '[]'::jsonb)
  );
end;
$$;

-- Crea un nuovo codice di recupero per il proprio account e lo restituisce: si vede solo questa volta
create function public.mmo_crea_codice_recupero()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_grezzo text := upper(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));
  v_codice text;
begin
  if v_uid is null then raise exception 'Accesso richiesto'; end if;
  -- 20 cifre prese dalle parti casuali di due uuid
  v_codice := substr(v_grezzo, 1, 10) || substr(v_grezzo, 33, 10);
  insert into public.mmo_recupero (uid, impronta) values (v_uid, encode(sha256(convert_to(v_codice, 'UTF8')), 'hex'))
  on conflict (uid) do update set impronta = excluded.impronta, creato_il = now();
  return regexp_replace(v_codice, '(.{4})(?=.)', '\1-', 'g');
end;
$$;

-- Dice se il proprio account ha già un codice di recupero
create function public.mmo_ha_codice_recupero()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select exists (select 1 from public.mmo_recupero where uid = auth.uid()); $$;

revoke all on function public.mmo_scrivi_chat(text, text), public.mmo_presenza(text, double precision, double precision),
  public.mmo_crea_codice_recupero(), public.mmo_ha_codice_recupero() from public, anon;
grant execute on function public.mmo_scrivi_chat(text, text), public.mmo_presenza(text, double precision, double precision),
  public.mmo_crea_codice_recupero(), public.mmo_ha_codice_recupero() to authenticated;

-- I messaggi nuovi arrivano subito a chi sta giocando
alter publication supabase_realtime add table public.mmo_chat;
