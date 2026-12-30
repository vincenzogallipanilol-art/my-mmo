-- My MMO: le 12 razze giocabili con regione, segno, elemento e descrizione. Nessuna statistica esistente modificata.

-- Aggiorna le 8 razze già presenti
update public.mmo_dati d set dati = d.dati || jsonb_build_object(
  'regione_razza', v.regione, 'segno_zodiacale', v.segno,
  'elemento_razza', jsonb_build_array(v.elemento), 'descrizione_razza', v.descrizione)
from (values
  ('Razza_01', 'Mythalia', 'Leone', 'Fuoco', 'Umani di Mythalia, dai capelli lunghi e dalla barba curata. Portano armature leggere con dettagli dorati e il simbolo del leone.'),
  ('Razza_02', 'Iron-Bastion', 'Toro', 'Terra', 'Massicci, dalla pelle verde-grigia e dalle zanne sporgenti. Portano le cicatrici della guerra sotto pesanti armature di ferro.'),
  ('Razza_03', 'Luminalis', 'Bilancia', 'Aria', 'Alti e snelli, dalla pelle chiara e dalle lunghe orecchie a punta. Vestono abiti eleganti ornati dalla bilancia dorata.'),
  ('Razza_04', 'Karak-Zul', 'Vergine', 'Terra', 'Bassi e robusti, dalla lunga barba intrecciata. Fabbri di Karak-Zul, sempre accanto a martello e incudine.'),
  ('Razza_08', 'Aethelgard', 'Gemelli', 'Aria', 'Umani con zampe e braccia da uccello, coperti di piume su testa e spalle. Alcuni hanno l''aspetto del falco, altri del colibrì.'),
  ('Razza_09', 'Sirusei', 'Cancro', 'Acqua', 'Volpi delle nevi umanoidi, dalla pelliccia bianca e azzurra e dalla coda folta. Popolo di artisti sotto il simbolo del granchio.'),
  ('Razza_07', 'Obsidian-Bay / Nox-Calyx', 'Scorpione', 'Acqua', 'Umani serpente con scaglie verdi e dorate su braccia e collo, occhi da rettile e lingua biforcuta. Vestono di scuro, sotto lo scorpione.'),
  ('Razza_05', 'Xylos-Vam', 'Acquario', 'Aria', 'Piccoli e magri, dalla pelle verde, con orecchie e naso lunghi. Inventori carichi di occhiali, attrezzi e ingranaggi.')
) as v(id, regione, segno, elemento, descrizione)
where d.raccolta = 'Razze' and d.id = v.id;

-- Aggiunge le 4 razze nuove; senza statistiche si vedono nel menu ma non si possono creare
insert into public.mmo_dati (raccolta, id, dati)
select 'Razze', v.id, jsonb_build_object(
  'nome_razza', v.nome, 'tipo_razza', 'Personaggio', 'NPC_true', true, 'id_luogo', v.luogo,
  'percentuale_apparizione_npc', 0.2, 'regione_razza', v.regione, 'segno_zodiacale', v.segno,
  'elemento_razza', jsonb_build_array(v.elemento), 'descrizione_razza', v.descrizione)
from (values
  ('Razza_71', 'Batrace', 'Loc_0005', 'Riva June', 'Pesci', 'Acqua', 'Rane bipedi dalla pelle verde e umida, con occhi grandi e zampe palmate. Agili saltatori e nuotatori.'),
  ('Razza_72', 'Fennir', 'Loc_0007', 'Helion-Oasis', 'Ariete', 'Fuoco', 'Volpi del deserto umanoidi, dalla pelliccia sabbia e rossiccia e dalle grandi orecchie. Portano abiti leggeri e corna d''ariete.'),
  ('Razza_73', 'Egitauro', 'Loc_0012', 'Zenith-Atra', 'Capricorno', 'Terra', 'Metà umani e metà capre: torso umano, zoccoli caprini, corna curve e barbetta. Popolo temprato dalla montagna.'),
  ('Razza_74', 'Ipopul', 'Loc_0013', 'Elowen-Vale', 'Sagittario', 'Fuoco', 'Nomadi arcieri dal corpo atletico e dalla pelle abbronzata. Non si separano mai da arco lungo e faretra.')
) as v(id, nome, luogo, regione, segno, elemento, descrizione)
on conflict (raccolta, id) do nothing;
