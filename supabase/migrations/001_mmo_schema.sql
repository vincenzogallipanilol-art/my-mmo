-- My MMO: tabelle con prefisso mmo_, separate dal resto del database

-- Dati di gioco in sola lettura: Items, Razze, Npc, Mappa, Quests, Abilita
create table public.mmo_dati (
  raccolta text not null,
  id       text not null,
  dati     jsonb not null,
  primary key (raccolta, id)
);

-- Preferenze dell'utente
create table public.mmo_utenti (
  uid         uuid primary key references auth.users(id) on delete cascade,
  slot_attivo text
);

-- Personaggi dei giocatori
create table public.mmo_personaggi (
  id        text primary key,
  uid       uuid not null references auth.users(id) on delete cascade,
  dati      jsonb not null check (jsonb_typeof(dati) = 'object'),
  versione  bigint not null default 1,
  creato_il timestamptz not null default now()
);
create index mmo_personaggi_uid_idx on public.mmo_personaggi(uid);

alter table public.mmo_dati       enable row level security;
alter table public.mmo_utenti     enable row level security;
alter table public.mmo_personaggi enable row level security;

revoke all on public.mmo_dati, public.mmo_utenti, public.mmo_personaggi from anon, authenticated;
grant select on public.mmo_dati to authenticated;
grant select, insert, update, delete on public.mmo_utenti, public.mmo_personaggi to authenticated;
grant all on public.mmo_dati, public.mmo_utenti, public.mmo_personaggi to service_role;

create policy mmo_dati_lettura on public.mmo_dati
  for select to authenticated using (true);
create policy mmo_utenti_propri on public.mmo_utenti
  for all to authenticated using (uid = (select auth.uid())) with check (uid = (select auth.uid()));
create policy mmo_personaggi_propri on public.mmo_personaggi
  for all to authenticated using (uid = (select auth.uid())) with check (uid = (select auth.uid()));

-- Unisce le modifiche ai dati del personaggio in un solo passaggio e restituisce la nuova versione
create function public.mmo_aggiorna_personaggio(p_id text, p_modifiche jsonb)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_versione bigint;
begin
  update public.mmo_personaggi
     set dati = dati || p_modifiche, versione = versione + 1
   where id = p_id and uid = (select auth.uid())
  returning versione into v_versione;
  if v_versione is null then
    raise exception 'Personaggio non trovato';
  end if;
  return v_versione;
end;
$$;
revoke all on function public.mmo_aggiorna_personaggio(text, jsonb) from public, anon;
grant execute on function public.mmo_aggiorna_personaggio(text, jsonb) to authenticated;

-- Aggiornamenti in tempo reale del personaggio tra dispositivi
alter publication supabase_realtime add table public.mmo_personaggi;
