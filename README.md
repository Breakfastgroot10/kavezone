# KávéZone – natív iPhone/Android app

Ez a KávéZone valódi, App Store-ba feltölthető változata. Az app **Expo (React Native)** alapú, az adatok és a szabályok a **Supabase**-en futnak (ingyenes csomag elég az induláshoz). Mac nem kell hozzá: az iOS-buildet az Expo felhőben készíti el.

> **Androidos telepítőfájl GitHubról:** lásd a [GITHUB-ANDROID.md](GITHUB-ANDROID.md) leírást. Feltöltés után a GitHub magától elkészíti az APK-t, amit a telefonon letöltesz és telepítesz.

## Mi van benne

| Funkció | Hogyan működik |
|---|---|
| Kezdő animáció + lapozható bemutató | Logó, repülő kávébabok, első indításkor 4 oldalas bemutató |
| Felfedezés | Keresés, szűrők (közelben, partnerek, legjobbak), lehúzással frissítés |
| Térkép | iPhone-on **Apple Térkép**, API-kulcs nélkül |
| QR-aktiválás | Kamera → a szerver ellenőrzi a kódot **és** a GPS-t (150 m-en belül), 60 percig érvényes, elhagyáskor megszűnik |
| Értékelés | Csillagok, 22 kávéfajta, szöveg, **csak kamerás** fotó (galériából nem), „egy kávé” megerősítés |
| Pontok kávézónként | ×1,5 fotóval, ×2 teljes értékeléssel, 24 óra függőben, napi 1 értékelés/kávézó |
| Akciók | Csak az látja, aki járt ott (ezt az adatbázis szűri, nem az app) |
| Élő kupon | 10 perc, ketyegő óra + forgó gyűrű, a képernyő nem alszik el |
| Profil | Név, felhasználónév, bemutatkozás, max. 3 kedvenc kávé, 7 medál bronz/ezüst/arany szinttel |
| Visszaélések ellen | Jelentés (3 jelentés → automatikus elrejtés), letiltás, saját kávézó nem értékelhető, hamis GPS elutasítása |
| HU / EN | Kapcsoló a Profil → Beállítások alatt és a bemutatón |
| App Store-kötelezők | Fióktörlés az appban, felhasználási feltételek elfogadása, jelentés + letiltás, engedélykérő szövegek magyarul és angolul |

**Ami még nincs benne (2. kör):** a kávéfőzős minijáték és a titkos medál, a fotók automatikus ellenőrzése mesterséges intelligenciával, push-értesítések, partner- és adminfelület az appon belül. Az admin feladatokat addig a Supabase felületén végzed (lásd 6. lépés).

---

## 1. Amire szükséged lesz

- Egy számítógép (Windows is jó) a **Node.js LTS** verziójával: <https://nodejs.org>
- Az iPhone-odon az **Expo Go** app (App Store, ingyenes) – ezzel azonnal kipróbálhatod
- Ingyenes **Supabase**-fiók: <https://supabase.com>
- Ingyenes **Expo**-fiók: <https://expo.dev/signup>
- Az **Apple Developer**-tagság (ez már megvan) – a TestFlighthoz és az App Store-hoz

## 2. Az adatbázis létrehozása (Supabase)

1. Supabase → **New project**. Név: `kavezone`, régió: **Central EU (Frankfurt)**. Az adatbázis-jelszót mentsd el.
2. Bal oldalt **SQL Editor** → **New query** → másold be a `supabase/schema.sql` teljes tartalmát → **Run**. Ha többször futtatod, sem baj.
3. Új lekérdezésben futtasd a `supabase/seed.sql`-t is. A végén két sort kapsz, ilyesmit: `kavezone:checkin:I0NjYZ…` – **ezek a próba-kávézók QR-kódjainak szövegei**, mentsd el őket.
4. **Authentication → Sign In / Providers → Email**: legyen bekapcsolva.
5. **Authentication → Emails → Templates → Magic Link**: írd a levél szövegébe ezt a sort, hogy a levélben kód is legyen:
   ```
   A belépési kódod: {{ .Token }}
   ```
6. **Fontos:** a Supabase beépített levélküldője csak a projekt csapattagjainak küld, és óránként csak pár levelet. Mielőtt mást is meghívsz, állíts be saját levélküldőt: **Authentication → Emails → SMTP Settings**. Ingyenes és egyszerű a [Resend](https://resend.com) (havi 3000 levél ingyen).
7. Tedd magad adminná: lépj be egyszer az appba (lásd 4. lépés), majd az SQL Editorban:
   ```sql
   update profiles set is_admin = true
   where id = (select id from auth.users where email = 'A_TE_EMAIL_CÍMED');
   ```

## 3. Az app beállítása

1. Csomagold ki a mappát, és nyiss benne egy terminált (Windowson: a mappában jobb klikk → *Megnyitás terminálban*).
2. Másold le a `.env.example` fájlt **`.env`** néven, és töltsd ki:
   - `EXPO_PUBLIC_SUPABASE_URL` és `EXPO_PUBLIC_SUPABASE_KEY`: Supabase → **Project Settings → API Keys** (a *Publishable key*, vagy régebbi projektnél az *anon public* kulcs). Ez a kulcs nyilvános, nyugodtan bekerülhet az appba; a védelem az adatbázis szabályaiban van.
   - Az adatvédelmi és a felhasználási feltételek linkje, valamint a kapcsolattartó e-mail-cím. Ezeket ráérsz később, de az App Store-hoz kellenek.
3. Telepítés (egyszer kell, pár perc):
   ```bash
   npm install
   npm run setup
   ```
   A `setup` minden csomagból pontosan az Expo-verzióhoz illő változatot rakja fel.

## 4. Kipróbálás a telefonodon

```bash
npx expo start
```

A terminálban megjelenik egy QR-kód. Olvasd be az iPhone kamerájával → megnyílik az Expo Go-ban. A gépnek és a telefonnak ugyanazon a wifin kell lennie (ha nem megy, próbáld: `npx expo start --tunnel`).

> Ha az Expo Go azt írja, hogy a projekt verziója nem támogatott, futtasd: `npx expo install expo@latest`, aztán `npx expo install --fix`.

**A QR-aktiválás kipróbálása otthonról:** a próba-kávézók kitalált budapesti címeken vannak, ezért a GPS-ellenőrzés miatt otthonról nem működnének. Tedd át az egyiket a saját helyedre (a koordinátát az Apple vagy a Google Térképen kapod, ha hosszan nyomod a helyet):

```sql
update cafes set lat = 47.4979, lng = 19.0402 where name = 'Babszem Kávézó';
```

Aztán a 2/3. lépésben kapott szövegből készíts QR-kódot bármelyik ingyenes QR-generátorral (típus: **szöveg**, nem link), és olvasd be az appal.

## 5. Valódi partnerkávézó felvétele

1. Supabase → **Table Editor → cafes → Insert row**: név, cím, `lat`, `lng`, `is_partner = true`, `partner_until` (pl. egy évvel későbbi dátum), és ha a tulajdonos is használja az appot, az `owner_id`-hoz az ő felhasználói azonosítója (ő így nem értékelheti a saját helyét).
2. QR-kód hozzá, az SQL Editorban:
   ```sql
   select admin_new_qr('A_KÁVÉZÓ_ID-JA');
   ```
   A kapott szövegből QR-t nyomtatsz a pultra. Ha a kód kiszivárog, futtasd újra: a régi kód azonnal érvénytelen lesz.
3. Akciók: **Table Editor → deals**: `cafe_id`, `title`, `description`, `cost_points` (hány pontba kerül).
4. Hírek: **Table Editor → articles**: cím, bevezető, szöveg (magyarul és angolul), és a `published_at` mezőbe a megjelenés ideje.

A partnerjelentkezések a `partner_applications` táblába érkeznek. A díjat az appon kívül, e-mailben beszéld meg (lásd 8. pont: miért).

## 6. Moderálás

- A jelentések a `reports` táblában vannak. 3 jelentés után a vélemény automatikusan rejtve lesz, és a pontja sem számít.
- Egy vélemény kézi elrejtése vagy visszaállítása: **Table Editor → reviews → status**: `visible` / `hidden` / `removed`.
- A szabályokat (hatótáv, aktiválás ideje, függőben tartás, kuponidő, alappont) a `schema.sql` elején, a `kz_setting` függvényben állíthatod át, aztán futtasd le újra.

## 7. TestFlight és App Store

1. Telepítsd az Expo parancssori eszközét, és lépj be:
   ```bash
   npm install -g eas-cli
   eas login
   eas init
   ```
2. A Supabase-adatokat add meg a felhős buildnek is (a `.env` fájl nem kerül fel):
   ```bash
   eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value "https://….supabase.co" --visibility plaintext
   eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_KEY --value "sb_publishable_…" --visibility plaintext
   ```
   Ugyanígy a `EXPO_PUBLIC_PRIVACY_URL`, `EXPO_PUBLIC_TERMS_URL` és `EXPO_PUBLIC_SUPPORT_EMAIL` értékét is.
3. A csomagazonosító az `app.json`-ban `hu.kavezone.app`. Ha foglalt, írd át (pl. `hu.bence.kavezone`).
4. Build (kb. 15–25 perc, a felhőben):
   ```bash
   eas build --platform ios --profile production
   ```
   Az első alkalommal belépteti az Apple-fiókodba, és magától elkészíti a tanúsítványokat.
5. Feltöltés a TestFlightra:
   ```bash
   eas submit --platform ios --latest
   ```
   Ha még nincs app az App Store Connectben, ez létrehozza. Utána az App Store Connect → TestFlight fülön add hozzá a tesztelőket. A belső tesztelők (a fiókod csapattagjai, max. 100 fő) azonnal kapják. A külső tesztelőkhöz (max. 10 000 fő, nyilvános link) egy rövid, általában 1 napos béta-ellenőrzés kell.
6. Ha minden rendben, ugyanezt a buildet küldöd App Store-ellenőrzésre (App Store Connect → az app → **Add for Review**).

## 8. Hogy elsőre átmenjen az App Store-ellenőrzésen

- **Adatvédelmi nyilatkozat (URL)** kell az App Store Connectben és az appban is (`EXPO_PUBLIC_PRIVACY_URL`).
- **App Privacy** kérdőív: e-mail-cím, pontos helyadat (csak az app működéséhez, nem követésre), fotók (felhasználói tartalom), felhasználói azonosító. Követés (tracking): nincs.
- **Teszt-fiók az ellenőröknek:** Supabase → Authentication → Users → **Add user → Create new user**, jelszóval és *Auto Confirm User* bepipálva. Az appban a „Belépés jelszóval” gombbal lépnek be.
- **Demó kávézó az ellenőröknek:** ők nem Budapesten tesztelnek, ezért készíts egy kávézót, amely bárhonnan aktiválható:
  ```sql
  insert into cafes (name, address, city, lat, lng, is_partner, range_m, description)
  values ('KávéZone Demo', 'App Review', 'Budapest', 47.4979, 19.0402, true, 20000000, 'Demo café for App Review')
  returning id;
  -- majd:  select admin_new_qr('<a kapott id>');
  ```
  A QR-kódot képként csatold az ellenőrzési megjegyzéshez (*App Review Information → Notes*, írd le angolul, hogy a QR-t egy másik képernyőről olvassák be). Jóváhagyás után töröld ezt a kávézót.
- **A partnerdíj nincs az appban, és ez szándékos.** Ha az app pénzt kérne azért, hogy a partner funkciói bekapcsoljanak, az Apple a saját fizetési rendszerét (és jutalékot) követelné. Ezért az appban csak jelentkezni lehet, a „kávé + süti árát” e-mailben, átutalással kéred.
- Közösségi tartalom miatt kötelező: felhasználási feltételek elfogadása, jelentés, letiltás, fióktörlés – ezek mind benne vannak.

## 9. Ha valami nem működik

Az app kódját itt nem tudtam telefonon futtatni, mert ebben a környezetben nem lehet csomagokat letölteni. Amit ellenőriztem:

- az **adatbázist** egy valódi PostgreSQL-en: a sémát kétszer egymás után lefuttattam, és 27 esetet próbáltam végig (QR, távolság, napi korlát, pontok, beváltás, jelentés, letiltás, jogosultságok, fióktörlés) – mind a várt eredményt adta;
- az **app kódját** TypeScript-ellenőrzéssel, egyszerűsített típusokkal.

Az első indításnál ezért előfordulhat egy-két apró hiba (pl. egy csomag újabb verziójában átnevezett beállítás). Ilyenkor másold be nekem a hibaüzenetet, és kijavítom. Hasznos parancsok:

```bash
npx expo-doctor          # verzióütközések keresése
npx expo start --clear   # gyorsítótár ürítése
npm run typecheck        # TypeScript-ellenőrzés
```

## Mappaszerkezet

```
app/                 képernyők (Expo Router: a fájl helye = az útvonal)
  (tabs)/            alsó fülek: Felfedezés, Térkép, Beolvasás, Hírek, Profil
  cafe/[id].tsx      kávézó adatlap, akciók, értékelések
  review/[cafeId].tsx értékelés írása
  coupon/[id].tsx    élő kupon
components/          közös UI elemek (gombok, kártyák, medál, csillagok, nyitóanimáció)
lib/                 adatbázis-hívások, belépés, aktiválás, nyelvek, helymeghatározás
supabase/            schema.sql (táblák + szabályok), seed.sql (próbaadatok)
assets/              ikon és nyitókép
```
