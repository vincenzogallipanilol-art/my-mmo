-- My MMO: allinea luoghi e popoli alla mappa di Alyseum. Nessuna statistica modificata.

-- Iron-Bastion: niente neve, elemento Terra, regno degli Orchi
update public.mmo_dati set dati = dati || jsonb_build_object(
  'meteo_default', 'Sereno',
  'elemento_luogo', jsonb_build_array('Terra'),
  'descrizione_luogo', 'Regno degli Orchi e sede della Legione d''Acciaio. La capitale è una città-muro tra montagne, miniere e pascoli.')
where raccolta = 'Mappa' and id = 'Loc_0001';

-- Astrum-Nadir: terra dei Quasi Morti
update public.mmo_dati set dati = dati || jsonb_build_object(
  'descrizione_luogo', 'Terra dei Quasi Morti, cacciati o fuggiti dalle loro terre. È l''ultimo porto prima delle Terre Selvagge e un centro di studio di Rune e Poteri.')
where raccolta = 'Mappa' and id = 'Loc_0014';

-- Eclissia: isola delle Anime
update public.mmo_dati set dati = dati || jsonb_build_object(
  'descrizione_luogo', 'Isola delle Anime. Appare raramente; contiene i Boss più potenti del gioco.')
where raccolta = 'Mappa' and id = 'Loc_0019';

-- Terra d'origine dei popoli giocabili: Elfi a Luminalis, Aarakocra ad Aethelgard, Simsui a Sirusei
update public.mmo_dati set dati = dati || jsonb_build_object('id_luogo', 'Loc_0009') where raccolta = 'Razze' and id = 'Razza_03';
update public.mmo_dati set dati = dati || jsonb_build_object('id_luogo', 'Loc_0006') where raccolta = 'Razze' and id = 'Razza_08';
update public.mmo_dati set dati = dati || jsonb_build_object('id_luogo', 'Loc_0003') where raccolta = 'Razze' and id = 'Razza_09';
