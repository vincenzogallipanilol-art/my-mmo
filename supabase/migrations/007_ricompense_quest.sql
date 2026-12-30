-- My MMO: exp delle missioni proporzionata alla nuova curva dei livelli (100, 220, 380, 580, 820, 1100...).
-- Una missione vale al massimo l'80% circa del livello a cui si sblocca. Oro, diamanti e oggetti non cambiano.
-- Valori precedenti: p01 500, p02 1200, p03 800, p04 2000, p05 1500, p06 3000, p07 5000,
-- s01 600, s02 700, s03 900, s04 1100, s05 2200, s06 2800, g01 400, g02 350, g03 600.

update public.mmo_dati d
set dati = d.dati || jsonb_build_object('premio_exp', v.exp)
from (values
  ('qst_p01', 40), ('qst_p02', 80), ('qst_p03', 120), ('qst_p04', 410), ('qst_p05', 300), ('qst_p06', 660), ('qst_p07', 1300),
  ('qst_s01', 60), ('qst_s02', 60), ('qst_s03', 130), ('qst_s04', 200), ('qst_s05', 450), ('qst_s06', 900),
  ('qst_g01', 50), ('qst_g02', 40), ('qst_g03', 160)
) as v(id, exp)
where d.raccolta = 'Quests' and d.id = v.id;
