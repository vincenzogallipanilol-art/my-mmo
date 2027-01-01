-- My MMO: membri e chat delle gilde
-- Non tocca i personaggi salvati: aggiunge una tabella per i messaggi e due funzioni

-- Messaggi di gilda: si scrivono solo con mmo_scrivi_gilda, così nome, livello e gilda sono quelli veri
create table public.mmo_gilda_chat (
  id        bigint generated always as identity primary key,
  gilda     text not null,
  pg_id     text not null references public.mmo_personaggi(id) on delete cascade,
  nome      text not null,
  livello   integer not null,
  testo     text not null check (char_length(testo) between 1 and 200),
  creato_il timestamptz not null default now()
);
create index mmo_gilda_chat_gilda_idx on public.mmo_gilda_chat(gilda, id);
create index mmo_gilda_chat_pg_idx on public.mmo_gilda_chat(pg_id);
create index mmo_gilda_chat_creato_idx on public.mmo_gilda_chat(creato_il);

-- Trova in fretta i membri di una gilda
create index mmo_personaggi_gilda_idx on public.mmo_personaggi((dati->>'gilda_id')) where dati->>'gilda_id' is not null;

alter table public.mmo_gilda_chat enable row level security;
revoke all on public.mmo_gilda_chat from anon, authenticated;
grant select on public.mmo_gilda_chat to authenticated;
grant all on public.mmo_gilda_chat to service_role;

-- Legge i messaggi solo chi ha un personaggio in quella gilda
create policy mmo_gilda_chat_lettura on public.mmo_gilda_chat
  for select to authenticated using (
    gilda in (select p.dati->>'gilda_id' from public.mmo_personaggi p where p.uid = (select auth.uid()))
  );

-- Scrive un messaggio alla gilda del proprio personaggio: uno ogni 2 secondi, conservati 14 giorni
create function public.mmo_scrivi_gilda(p_id text, p_testo text)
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
  if v_dati->>'gilda_id' is null then raise exception 'Nessuna gilda'; end if;
  if v_testo = '' then raise exception 'Messaggio vuoto'; end if;
  -- Un messaggio alla volta per account, anche se ne arrivano molti insieme
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 15));
  if exists (
    select 1 from public.mmo_gilda_chat c join public.mmo_personaggi p on p.id = c.pg_id
     where p.uid = v_uid and c.creato_il > now() - interval '2 seconds'
  ) then raise exception 'Troppo veloce, aspetta un momento'; end if;
  delete from public.mmo_gilda_chat where creato_il < now() - interval '14 days';
  insert into public.mmo_gilda_chat (gilda, pg_id, nome, livello, testo)
  values (v_dati->>'gilda_id', p_id, left(coalesce(v_dati->>'nome', '?'), 40), coalesce((v_dati->>'livello')::numeric::integer, 1), v_testo);
end;
$$;

-- Restituisce quanti sono i membri della gilda del proprio personaggio e i primi 50 per reputazione, con chi sta giocando adesso
create function public.mmo_gilda_membri(p_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_gilda text;
begin
  select dati->>'gilda_id' into v_gilda from public.mmo_personaggi where id = p_id and uid = auth.uid();
  if not found then raise exception 'Personaggio non trovato'; end if;
  if v_gilda is null then raise exception 'Nessuna gilda'; end if;
  return jsonb_build_object(
    'totale', (select count(*) from public.mmo_personaggi where dati->>'gilda_id' = v_gilda),
    'membri', coalesce((
      select jsonb_agg(to_jsonb(v) order by v.rep desc, v.nome) from (
        select p.id, p.dati->>'nome' as nome, p.dati->'livello' as livello, p.dati->>'id_razza' as id_razza, p.dati->>'nome_razza' as nome_razza,
               case when jsonb_typeof(p.dati->'gilda_dati'->'rep') = 'number' then (p.dati->'gilda_dati'->>'rep')::numeric else 0 end as rep,
               case when jsonb_typeof(p.dati->'gilda_dati'->'storia') = 'number' then (p.dati->'gilda_dati'->>'storia')::numeric else 0 end as storia,
               exists (select 1 from public.mmo_presenze r where r.pg_id = p.id and r.visto > now() - interval '45 seconds') as online
          from public.mmo_personaggi p
         where p.dati->>'gilda_id' = v_gilda
         order by rep desc, nome limit 50
      ) v), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.mmo_scrivi_gilda(text, text), public.mmo_gilda_membri(text) from public, anon;
grant execute on function public.mmo_scrivi_gilda(text, text), public.mmo_gilda_membri(text) to authenticated;

-- I messaggi nuovi arrivano subito a chi è nella gilda
alter publication supabase_realtime add table public.mmo_gilda_chat;
