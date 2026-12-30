-- My MMO: statistiche, bonus, malus e abilità delle 4 razze nuove, confermate da Vincenzo il 30/12/2026

-- Statistiche, bonus e malus
update public.mmo_dati d set dati = d.dati || jsonb_build_object(
  'statistiche', jsonb_build_object('FOR', v.f, 'INT', v.i, 'VEL', v.v, 'COS', v.c, 'LUK', v.l, 'HP', v.hp, 'VIG', v.vig, 'MNA', v.mna),
  'bonus_razza', v.bonus, 'malus_razza', v.malus, 'abilita', to_jsonb(v.abilita))
from (values
  ('Razza_71', 2, 3, 6, 2, 2, 45, 60, 50, 'RIGENERAZIONE|+|15',    'DIFESA_FISICA|-|10', array['Abilità_0211', 'Abilità_0212', 'Abilità_0213']),
  ('Razza_72', 3, 3, 5, 1, 3, 45, 60, 50, 'VEL|+|10',              'HP|-|10',            array['Abilità_0214', 'Abilità_0215', 'Abilità_0216']),
  ('Razza_73', 4, 2, 3, 5, 1, 60, 60, 35, 'HP|+|20',               'MANA_REGEN|-|10',    array['Abilità_0217', 'Abilità_0218', 'Abilità_0219']),
  ('Razza_74', 3, 2, 5, 2, 3, 50, 65, 40, 'VELOCITA_VIAGGIO|-|30', 'DIFESA_FISICA|-|10', array['Abilità_0220', 'Abilità_0221', 'Abilità_0222'])
) as v(id, f, i, v, c, l, hp, vig, mna, bonus, malus, abilita)
where d.raccolta = 'Razze' and d.id = v.id;

-- Abilità, con lo stesso formato delle altre razze: due attive (livelli 10 e 25) e una passiva (livello 50)
insert into public.mmo_dati (raccolta, id, dati)
select 'Abilita', v.id, jsonb_build_object(
  'id_razza', v.razza, 'nome_abilita', v.nome, 'livello_necessario', v.livello,
  'tipo_abilita', case when v.livello = 50 then 'Passiva' else 'Attiva' end,
  'formula_abilita', case when v.livello = 50 then 'passiveBonus = true' else 'activeSkill = true' end,
  'descrizione_abilita', case when v.livello = 50
    then 'Bonus permanente razziale di ' || v.nome || '. L''effetto resta sempre attivo sul personaggio.'
    else 'In combattimento l''abilità ' || v.nome || ' aumenta le prestazioni offensive o difensive. In esplorazione/Home fornisce bonus a drop, quest o progressione.' end)
from (values
  ('Abilità_0211', 'Razza_71', 'Grande Balzo', 10), ('Abilità_0212', 'Razza_71', 'Lingua Prensile', 25), ('Abilità_0213', 'Razza_71', 'Pelle Umida', 50),
  ('Abilità_0214', 'Razza_72', 'Tempesta di Sabbia', 10), ('Abilità_0215', 'Razza_72', 'Fiuto', 25), ('Abilità_0216', 'Razza_72', 'Passo delle Dune', 50),
  ('Abilità_0217', 'Razza_73', 'Incornata', 10), ('Abilità_0218', 'Razza_73', 'Scalata', 25), ('Abilità_0219', 'Razza_73', 'Zoccolo Saldo', 50),
  ('Abilità_0220', 'Razza_74', 'Tiro Preciso', 10), ('Abilità_0221', 'Razza_74', 'Vita Nomade', 25), ('Abilità_0222', 'Razza_74', 'Occhio del Cacciatore', 50)
) as v(id, razza, nome, livello)
on conflict (raccolta, id) do nothing;
