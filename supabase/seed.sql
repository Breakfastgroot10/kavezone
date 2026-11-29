-- =====================================================================
-- KávéZone – próbaadatok (a schema.sql UTÁN futtasd)
-- A kávézók kitaláltak, csak tesztelésre. Élesítés előtt töröld őket:
--   delete from cafes where description like '[DEMO]%';
-- =====================================================================

insert into cafes (id, name, address, city, lat, lng, description, hours, is_partner, partner_until) values
  ('11111111-1111-4111-8111-111111111111', 'Babszem Kávézó', 'Király utca 12.', 'Budapest', 47.49930, 19.06090,
   '[DEMO] Világos, növényes pörkölő-kávézó a belvárosban, saját blendekkel.', 'H–P 7–19, Szo–V 9–17', true, null),
  ('22222222-2222-4222-8222-222222222222', 'Pörkölde 42', 'Bartók Béla út 42.', 'Budapest', 47.47790, 19.04930,
   '[DEMO] Specialty filter és espresso, hétvégén cupping.', 'Minden nap 8–18', true, null),
  ('33333333-3333-4333-8333-333333333333', 'Dunaparti Csésze', 'Belgrád rakpart 5.', 'Budapest', 47.49110, 19.05300,
   '[DEMO] Kilátás a Dunára, házi sütemények.', 'Minden nap 9–20', false, null),
  ('44444444-4444-4444-8444-444444444444', 'Kis Kanál', 'Margit körút 3.', 'Budapest', 47.51060, 19.03330,
   '[DEMO] Apró sarokhely, a legjobb flat white a körúton.', 'H–P 7–17', false, null)
on conflict (id) do nothing;

insert into deals (cafe_id, title, description, cost_points) values
  ('11111111-1111-4111-8111-111111111111', 'Ingyen espresso', 'Egy espresso a ház blendjéből.', 40),
  ('11111111-1111-4111-8111-111111111111', 'Süti fél áron', 'Bármelyik sütemény kávé mellé.', 25),
  ('22222222-2222-4222-8222-222222222222', '1+1 filter kávé', 'Hozd a barátod is.', 60);

insert into articles (title, title_en, lead, lead_en, body, body_en, published_at) values
  ('Üdv a KávéZone-ban!', 'Welcome to KávéZone!',
   'Értékelj, fotózz, gyűjts pontot a kedvenc kávézóidban.',
   'Rate, snap and collect points at your favourite cafés.',
   'A KávéZone közösségi kávézó-kalauz. Olvasd be a pulton lévő QR-kódot, értékeld a kávédat, és kávézónként gyűjts pontot, amit a partnerek kedvezményeire válthatsz be. A pontok 24 óra után válnak beválthatóvá, így marad idő kiszűrni a visszaéléseket.',
   'KávéZone is a community café guide. Scan the QR code on the counter, rate your coffee and collect points per café that you can trade for partner deals. Points become redeemable after 24 hours, which leaves time to catch abuse.',
   now());

-- QR-kódok a partner próba-kávézókhoz. Mindkét sor egy szöveget ad vissza
-- (pl. kavezone:checkin:Ab3...). Ebből készíts QR-kódot (README 4. lépés).
select name, admin_new_qr(id) as qr_szoveg from cafes where is_partner order by name;
