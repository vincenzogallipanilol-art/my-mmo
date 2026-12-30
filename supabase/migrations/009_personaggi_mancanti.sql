-- Allinea gli NPC all'export "MyMMO – Mondo e Personaggi" del 30/12/2026 (180 personaggi, 177 già presenti)

-- I Reptyle sono stati rinominati Batraci: rane bipedi, non uomini lucertola
update public.mmo_dati set dati = dati || '{"id_razza": "Razza_71"}'
 where raccolta = 'Npc' and dati->>'id_razza' = 'Razza_10';

-- Re Durin è il re di Karak-Zul, non una guardia
update public.mmo_dati set dati = dati || '{"ruolo": "Re"}'
 where raccolta = 'Npc' and dati->>'nome' = 'Re Durin';

-- I tre personaggi che mancavano; Torin è defunto e non compare nel mondo
insert into public.mmo_dati (raccolta, id, dati) values
('Npc', 'NPC_178', '{"nome": "Aurelian", "titolo": "Re di Mythalia", "ruolo": "Re", "id_razza": "Razza_01", "sesso": "maschio", "id_luogo_attuale": "Loc_0002", "tipo_interazione": "Dialogo", "lista_servizi": "Quest", "orario_attivita": "Sempre", "budget_oro": "Illimitato", "descrizione_social": "", "classe": "Paladino", "livello": 80, "rarita": "Leggendario", "statistiche": {"HP": 400, "VIG": 150, "MNA": 150, "FOR": 65, "INT": 80, "VEL": 75, "COS": 70, "LUK": 85}, "aspetto": {"stile": "ricci", "tinta": "nocciola", "meches": "bianco", "meches_quante": 15, "rughe": 35, "grigio": 0}}'),
('Npc', 'NPC_179', '{"nome": "Lirian", "ruolo": "Prigioniera", "id_razza": "Razza_03", "sesso": "femmina", "id_luogo_attuale": "Loc_0019", "tipo_interazione": "Dialogo", "descrizione_social": "", "livello": 1, "statistiche": {"HP": 100, "VIG": 50, "MNA": 50}}'),
('Npc', 'NPC_180', '{"nome": "Torin", "titolo": "Re di Mythalia (defunto)", "ruolo": "Re", "id_razza": "Razza_01", "sesso": "maschio", "id_fazione": "FAZ_01", "id_luogo_attuale": "Loc_0002", "tipo_interazione": "Dialogo", "descrizione_social": "", "livello": 1, "statistiche": {"HP": 100, "VIG": 50, "MNA": 50}, "visibile": false}');
