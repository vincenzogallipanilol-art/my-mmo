-- Pannello admin: chi può entrare, parte riservata delle schede e salvataggio dei personaggi

-- Elenco degli amministratori; si compila a mano, nessuno può leggerlo o scriverlo dall'app
create table public.mmo_admin (
  uid uuid primary key references auth.users(id) on delete cascade
);
alter table public.mmo_admin enable row level security;
revoke all on public.mmo_admin from anon, authenticated;
grant all on public.mmo_admin to service_role;

-- Dice se chi chiama è un amministratore
create function public.mmo_sono_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select exists (select 1 from public.mmo_admin where uid = (select auth.uid())) $$;
revoke all on function public.mmo_sono_admin() from public, anon;
grant execute on function public.mmo_sono_admin() to authenticated;

-- Storia, segreti e note dei personaggi: i giocatori non li leggono, a differenza di mmo_dati
create table public.mmo_npc_schede (
  id   text primary key,
  dati jsonb not null check (jsonb_typeof(dati) = 'object')
);
alter table public.mmo_npc_schede enable row level security;
revoke all on public.mmo_npc_schede from anon, authenticated;
grant select on public.mmo_npc_schede to authenticated;
grant all on public.mmo_npc_schede to service_role;
create policy mmo_npc_schede_admin on public.mmo_npc_schede
  for select to authenticated using ((select public.mmo_sono_admin()));

-- Crea (p_id nullo) o aggiorna un personaggio e la sua parte riservata, e ne restituisce l'id
create function public.mmo_salva_npc(p_id text, p_dati jsonb, p_scheda jsonb)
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
  if jsonb_typeof(p_dati) is distinct from 'object' or jsonb_typeof(p_scheda) is distinct from 'object'
     or coalesce(trim(p_dati->>'nome'), '') = '' then
    raise exception 'Scheda non valida';
  end if;
  if v_id is null then
    -- Un salvataggio alla volta, così due personaggi nuovi non prendono lo stesso numero
    perform pg_advisory_xact_lock(hashtext('mmo_salva_npc'));
    select 'NPC_' || lpad((coalesce(max(substring(id from 5)::int), 0) + 1)::text, 3, '0') into v_id
      from public.mmo_dati where raccolta = 'Npc' and id ~ '^NPC_[0-9]{1,6}$';
    insert into public.mmo_dati (raccolta, id, dati) values ('Npc', v_id, p_dati);
  else
    update public.mmo_dati set dati = dati || p_dati where raccolta = 'Npc' and id = v_id;
    if not found then raise exception 'Personaggio non trovato'; end if;
  end if;
  insert into public.mmo_npc_schede (id, dati) values (v_id, p_scheda)
    on conflict (id) do update set dati = excluded.dati;
  return v_id;
end;
$$;
revoke all on function public.mmo_salva_npc(text, jsonb, jsonb) from public, anon;
grant execute on function public.mmo_salva_npc(text, jsonb, jsonb) to authenticated;
