-- My MMO: oro delle missioni diviso per 50 (1 oro = 500 argento), così vale quanto i lavori e gli altri guadagni.
-- L'oro già guadagnato dai personaggi, l'exp, i diamanti e gli oggetti non cambiano.
-- Valori precedenti: p01 100, p02 250, p03 300, p04 500, p05 400, p06 800, p07 1500,
-- s01 200, s02 180, s03 220, s04 350, s05 500, s06 700, g01 120, g02 100, g03 200.

update public.mmo_dati d
set dati = d.dati || jsonb_build_object('premio_oro', v.oro)
from (values
  ('qst_p01', 2), ('qst_p02', 5), ('qst_p03', 6), ('qst_p04', 10), ('qst_p05', 8), ('qst_p06', 16), ('qst_p07', 30),
  ('qst_s01', 4), ('qst_s02', 4), ('qst_s03', 4), ('qst_s04', 7), ('qst_s05', 10), ('qst_s06', 14),
  ('qst_g01', 2), ('qst_g02', 2), ('qst_g03', 4)
) as v(id, oro)
where d.raccolta = 'Quests' and d.id = v.id;
