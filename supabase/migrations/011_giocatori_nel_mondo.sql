-- My MMO: gli altri giocatori si vedono nel mondo
-- Non tocca i personaggi salvati: aggiunge l'aspetto a ciò che mmo_presenza restituisce e apre i canali delle posizioni

-- Segna dove si trova il proprio personaggio e restituisce quanti giocano adesso e chi è vicino, con l'aspetto per disegnarlo
create or replace function public.mmo_presenza(p_id text, p_x double precision, p_y double precision)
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
               p.dati->>'nome_razza' as nome_razza, p.dati->>'archetipo' as archetipo, p.dati->'aspetto' as aspetto, r.x, r.y,
               sqrt((r.x - p_x) * (r.x - p_x) + (r.y - p_y) * (r.y - p_y)) as distanza
          from public.mmo_presenze r join public.mmo_personaggi p on p.id = r.pg_id
         where r.visto > v_da and p.uid <> v_uid
           and (p.dati->>'loc_attuale' = v_luogo or (abs(r.x - p_x) < 60 and abs(r.y - p_y) < 60))
         order by distanza limit 30
      ) v), '[]'::jsonb)
  );
end;
$$;

-- Le posizioni viaggiano su canali privati, uno per ogni zona della mappa: li sente e ci scrive solo chi ha fatto l'accesso
create policy mmo_mondo_ascolta on realtime.messages
  for select to authenticated
  using (realtime.messages.extension = 'broadcast' and (select realtime.topic()) like 'mmo-mondo:%');

create policy mmo_mondo_scrive on realtime.messages
  for insert to authenticated
  with check (realtime.messages.extension = 'broadcast' and (select realtime.topic()) like 'mmo-mondo:%');
