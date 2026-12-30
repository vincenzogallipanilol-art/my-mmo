-- My MMO: vestiti iniziali scelti nel menu di creazione. Nessun bonus, valore 1 moneta d'oro l'uno.
-- "Iniziale": 1 li tiene fuori da negozi, bottega e mercanti.

insert into public.mmo_dati (raccolta, id, dati)
select 'Items', v.id, jsonb_build_object(
  'Nome_item', v.nome, 'Descrizione_item', v.descrizione,
  'Categoria_item', v.categoria, 'Slot_item', 'SLOT_' || v.categoria, 'Rarita_item', '1 Rovinato',
  'Valore_oro', 1, 'Valore_argento', 0, 'Valore_diamanti', 0, 'Livello_minimo', 1, 'Peso_item', 1, 'Consumabile', 0, 'itm.png', '', 'Iniziale', 1,
  'Bonus_FOR', 0, 'Bonus_COS', 0, 'Bonus_VEL', 0, 'Bonus_INT', 0, 'Bonus_LUK', 0, 'Bonus_HP', 0, 'Bonus_MAN', 0, 'Bonus_VIG', 0, 'Bonus_EXP', 0)
from (values
  ('Itm_0446', 'CORAZZA', 'Abito Tradizionale Logoro', 'Il vestito della propria gente, consumato dal viaggio.'),
  ('Itm_0447', 'CORAZZA', 'Tunica Semplice', 'Stoffa grezza a maniche corte.'),
  ('Itm_0448', 'CORAZZA', 'Camicia da Viaggio', 'Una camicia rammendata più volte.'),
  ('Itm_0449', 'CORAZZA', 'Casacca Consumata', 'Casacca incrociata, scolorita dal sole.'),
  ('Itm_0450', 'CORAZZA', 'Gilet Rattoppato', 'Gilet aperto con toppe sulle spalle.'),
  ('Itm_0451', 'CORAZZA', 'Farsetto Vecchio', 'Farsetto allacciato con uno spago.'),
  ('Itm_0452', 'CORAZZA', 'Veste Lunga Sgualcita', 'Una veste lunga dal bordo sfilacciato.'),
  ('Itm_0453', 'GAMBALI', 'Pantaloni di Tela', 'Tela ruvida, comoda per camminare.'),
  ('Itm_0454', 'GAMBALI', 'Pantaloni Larghi', 'Pantaloni ampi stretti alla caviglia.'),
  ('Itm_0455', 'GAMBALI', 'Brache Corte', 'Brache tagliate al ginocchio.'),
  ('Itm_0456', 'GAMBALI', 'Gonna di Lana', 'Gonna pesante, adatta ai giorni freddi.'),
  ('Itm_0457', 'GAMBALI', 'Gonnellino di Stoffa', 'Un gonnellino legato in vita.'),
  ('Itm_0458', 'STIVALI', 'Stivali Consumati', 'La suola ha già fatto molta strada.'),
  ('Itm_0459', 'STIVALI', 'Scarpe Basse', 'Scarpe di cuoio sottile.'),
  ('Itm_0460', 'STIVALI', 'Sandali di Corda', 'Corda intrecciata e poco altro.'),
  ('Itm_0461', 'STIVALI', 'Fasce per i Piedi', 'Strisce di stoffa avvolte fino alla caviglia.'),
  ('Itm_0462', 'GUANTI', 'Polsini di Cuoio', 'Cuoio morbido attorno ai polsi.'),
  ('Itm_0463', 'GUANTI', 'Fasce per le Mani', 'Bende pulite, strette sulle nocche.'),
  ('Itm_0464', 'GUANTI', 'Mezzi Guanti', 'Guanti senza dita, bucati sul palmo.'),
  ('Itm_0465', 'ELMO', 'Bandana Scolorita', 'Tiene il sudore lontano dagli occhi.'),
  ('Itm_0466', 'ELMO', 'Cappuccio di Stoffa', 'Ripara dalla pioggia, non dai colpi.'),
  ('Itm_0467', 'ELMO', 'Cappello di Paglia', 'Il cappello di chi lavora nei campi.')
) as v(id, categoria, nome, descrizione)
on conflict (raccolta, id) do nothing;
