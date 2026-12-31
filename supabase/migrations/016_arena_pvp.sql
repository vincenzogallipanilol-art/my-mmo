-- My MMO: duelli dell'Arena contro la copia di un altro giocatore, con punti e classifica

-- Punti di chi ha combattuto almeno un duello; chi manca parte da 1000
create table public.mmo_arena (
  pg_id     text primary key references public.mmo_personaggi(id) on delete cascade,
  punti     integer not null default 1000 check (punti >= 0),
  vittorie  integer not null default 0,
  sconfitte integer not null default 0
);
create index mmo_arena_punti_idx on public.mmo_arena(punti desc);

-- Duello in corso di ogni personaggio: uno alla volta, si cancella quando finisce
create table public.mmo_duelli (
  pg_id      text primary key references public.mmo_personaggi(id) on delete cascade,
  id         uuid not null unique default gen_random_uuid(),
  avversario text not null references public.mmo_personaggi(id) on delete cascade,
  inizio     timestamptz not null default now()
);
create index mmo_duelli_avversario_idx on public.mmo_duelli(avversario);

-- Si leggono e si scrivono solo con le funzioni qui sotto
alter table public.mmo_arena  enable row level security;
alter table public.mmo_duelli enable row level security;
revoke all on public.mmo_arena, public.mmo_duelli from anon, authenticated;
grant all on public.mmo_arena, public.mmo_duelli to service_role;

-- Registra il risultato: contano i punti dei due, e cambiano solo quelli di chi ha lanciato la sfida
create function public.mmo_arena_segna(p_id text, p_avversario text, p_vinto boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_miei  integer;
  v_suoi  integer;
  v_nuovi integer;
begin
  insert into public.mmo_arena (pg_id) values (p_id) on conflict do nothing;
  select punti into v_miei from public.mmo_arena where pg_id = p_id for update;
  v_suoi := coalesce((select punti from public.mmo_arena where pg_id = p_avversario), 1000);
  v_nuovi := greatest(0, v_miei + round(32 * (p_vinto::integer - 1 / (1 + power(10::numeric, (v_suoi - v_miei) / 400.0))))::integer);
  update public.mmo_arena
     set punti = v_nuovi, vittorie = vittorie + p_vinto::integer, sconfitte = sconfitte + (not p_vinto)::integer
   where pg_id = p_id;
  return jsonb_build_object('punti', v_nuovi, 'differenza', v_nuovi - v_miei);
end;
$$;

-- Restituisce i propri punti, la classifica dei primi 20 e gli avversari più vicini per punti
create function public.mmo_arena_stato(p_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_punti integer;
begin
  if not exists (select 1 from public.mmo_personaggi where id = p_id and uid = v_uid) then raise exception 'Personaggio non trovato'; end if;
  v_punti := coalesce((select punti from public.mmo_arena where pg_id = p_id), 1000);
  return jsonb_build_object(
    'io', (
      select jsonb_build_object('punti', v_punti, 'vittorie', coalesce(max(a.vittorie), 0), 'sconfitte', coalesce(max(a.sconfitte), 0),
        'posto', case when count(*) > 0 then (select count(*) + 1 from public.mmo_arena b where b.punti > v_punti) end)
        from public.mmo_arena a where a.pg_id = p_id
    ),
    'classifica', coalesce((
      select jsonb_agg(to_jsonb(c) order by c.posto, c.vittorie desc, c.id) from (
        select p.id, left(p.dati->>'nome', 40) as nome, p.dati->'livello' as livello, a.punti, a.vittorie, a.sconfitte,
               rank() over (order by a.punti desc) as posto
          from public.mmo_arena a join public.mmo_personaggi p on p.id = a.pg_id
         order by a.punti desc, a.vittorie desc, p.id limit 20
      ) c), '[]'::jsonb),
    'avversari', coalesce((
      select jsonb_agg(v.scheda order by v.scarto, v.caso) from (
        select abs(coalesce(a.punti, 1000) - v_punti) as scarto, random() as caso,
               jsonb_build_object('id', p.id, 'nome', left(p.dati->>'nome', 40), 'punti', coalesce(a.punti, 1000))
               || (select coalesce(jsonb_object_agg(k.key, k.value), '{}'::jsonb) from jsonb_each(p.dati) k
                    where k.key in ('livello', 'id_razza', 'nome_razza', 'aspetto', 'archetipo', 'equip', 'for', 'int', 'vel', 'cos', 'luk', 'hp_max', 'mana_max', 'vigore_max', 'gilda_id', 'gilda_dati')
                      and pg_column_size(k.value) < 4000) as scheda
          from public.mmo_personaggi p left join public.mmo_arena a on a.pg_id = p.id
         where p.uid <> v_uid
         order by scarto, caso limit 6
      ) v), '[]'::jsonb)
  );
end;
$$;

-- Comincia un duello; quello lasciato a metà vale come una sconfitta
create function public.mmo_arena_inizia(p_id text, p_avversario text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := auth.uid();
  v_vecchio text;
  v_duello  uuid;
begin
  -- Blocca il personaggio, così due richieste insieme non aprono due duelli
  perform 1 from public.mmo_personaggi where id = p_id and uid = v_uid for update;
  if not found then raise exception 'Personaggio non trovato'; end if;
  if not exists (select 1 from public.mmo_personaggi where id = p_avversario and uid <> v_uid) then raise exception 'Avversario non trovato'; end if;
  delete from public.mmo_duelli where pg_id = p_id returning avversario into v_vecchio;
  if v_vecchio is not null then perform public.mmo_arena_segna(p_id, v_vecchio, false); end if;
  insert into public.mmo_duelli (pg_id, avversario) values (p_id, p_avversario) returning id into v_duello;
  return v_duello;
end;
$$;

-- Chiude il proprio duello e restituisce i nuovi punti; ogni duello si chiude una volta sola
create function public.mmo_arena_concludi(p_duello uuid, p_vinto boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_riga public.mmo_duelli;
begin
  if p_vinto is null then raise exception 'Risultato mancante'; end if;
  delete from public.mmo_duelli d using public.mmo_personaggi p
   where d.id = p_duello and p.id = d.pg_id and p.uid = auth.uid()
  returning d.* into v_riga;
  if v_riga.id is null then raise exception 'Duello non trovato'; end if;
  return public.mmo_arena_segna(v_riga.pg_id, v_riga.avversario, p_vinto);
end;
$$;

revoke all on function public.mmo_arena_segna(text, text, boolean), public.mmo_arena_stato(text),
  public.mmo_arena_inizia(text, text), public.mmo_arena_concludi(uuid, boolean) from public, anon, authenticated;
grant execute on function public.mmo_arena_stato(text), public.mmo_arena_inizia(text, text),
  public.mmo_arena_concludi(uuid, boolean) to authenticated;
