-- Case messe nel mondo dal pannello admin (raccolta "Case" di mmo_dati): creazione, modifica ed eliminazione

-- Crea (p_id nullo) o aggiorna una casa e ne restituisce l'id
create function public.mmo_salva_casa(p_id text, p_dati jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id text := p_id;
begin
  if not public.mmo_sono_admin() then
    raise exception 'Non autorizzato' using errcode = '42501';
  end if;
  if jsonb_typeof(p_dati) is distinct from 'object' or coalesce(trim(p_dati->>'nome'), '') = '' or coalesce(p_dati->>'tipo', '') = ''
     or jsonb_typeof(p_dati->'c') is distinct from 'number' or jsonb_typeof(p_dati->'r') is distinct from 'number' then
    raise exception 'Casa non valida';
  end if;
  if v_id is null then
    -- Un salvataggio alla volta, così due case nuove non prendono lo stesso numero
    perform pg_advisory_xact_lock(hashtext('mmo_salva_casa'));
    select 'CASA_' || lpad((coalesce(max(substring(id from 6)::int), 0) + 1)::text, 3, '0') into v_id
      from public.mmo_dati where raccolta = 'Case' and id ~ '^CASA_[0-9]{1,6}$';
    insert into public.mmo_dati (raccolta, id, dati) values ('Case', v_id, p_dati);
  else
    update public.mmo_dati set dati = p_dati where raccolta = 'Case' and id = v_id;
    if not found then raise exception 'Casa non trovata'; end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.mmo_salva_casa(text, jsonb) from public, anon;
grant execute on function public.mmo_salva_casa(text, jsonb) to authenticated;

-- Elimina una casa e la toglie a chi ci abitava, ci lavorava o ci andava in visita
create function public.mmo_elimina_casa(p_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.mmo_sono_admin() then
    raise exception 'Non autorizzato' using errcode = '42501';
  end if;
  delete from public.mmo_dati where raccolta = 'Case' and id = p_id;
  if not found then raise exception 'Casa non trovata'; end if;
  update public.mmo_dati set dati = dati || '{"casa": ""}' where raccolta = 'Npc' and dati->>'casa' = p_id;
  update public.mmo_dati set dati = dati || '{"lavoro": ""}' where raccolta = 'Npc' and dati->>'lavoro' = p_id;
  update public.mmo_dati
    set dati = jsonb_set(dati, '{routine}', coalesce((select jsonb_agg(q) from jsonb_array_elements(dati->'routine') q where q->>'dove' is distinct from p_id), '[]'))
    where raccolta = 'Npc' and jsonb_typeof(dati->'routine') = 'array' and dati->'routine' @> jsonb_build_array(jsonb_build_object('dove', p_id));
end;
$$;
revoke all on function public.mmo_elimina_casa(text) from public, anon;
grant execute on function public.mmo_elimina_casa(text) to authenticated;
