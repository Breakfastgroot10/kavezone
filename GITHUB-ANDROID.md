# KávéZone Androidra, GitHubról

A projekt be van állítva úgy, hogy a **GitHub magától elkészítse az androidos telepítőfájlt (APK)** minden feltöltés után. Az APK a repository **Releases** oldalára kerül, onnan töltöd le a telefonra. Ehhez nem kell Expo-build, Mac vagy Google Play-fiók.

> **Supabase nélkül is működik:** ha nem adsz meg Supabase-adatokat, **demó változat** készül kitalált kávézókkal, és minden a telefonon tárolódik. Kipróbáláshoz ez elég. Ha később megadod a Supabase-titkokat (3. lépés), a következő build már az igazi szerverhez kapcsolódik.

## 1. Repository létrehozása

1. <https://github.com> → jobb felül **+** → **New repository**.
2. **Repository name:** `kavezone`.
3. **Private** vagy **Public**:
   - *Public*: az APK-t a linkkel bárki letöltheti, így könnyű megosztani az ismerősökkel. A GitHub Actions ilyenkor korlátlanul ingyenes.
   - *Private*: csak te látod. A letöltéshez a telefonon is be kell lépned a GitHubra. Havi 2000 perc ingyenes, egy build kb. 15–25 perc.
4. **Create repository**.

## 2. Fájlok feltöltése

1. Az üres repository oldalán kattints: **uploading an existing file**.
2. Nyisd meg a kicsomagolt projektmappát, jelöld ki **a teljes tartalmát** (Ctrl+A), és húzd be a böngészőbe.
   - A `.github` mappának is fel kell mennie, ebben van az automatikus build.
   - **Ne** kerüljön fel a `.env` fájl és a `node_modules` mappa. Ha ott vannak a mappában, ne jelöld ki őket.
3. Lent: **Commit changes**.

Ellenőrzés: a repository főoldalán látnod kell a `.github` mappát. Ha nincs ott: **Add file → Create new file**, a fájlnévhez írd be: `.github/workflows/android-apk.yml`, másold bele a fájl tartalmát a gépedről, majd **Commit changes**.

## 3. A Supabase-adatok megadása (titkosan)

Repository → **Settings → Secrets and variables → Actions → New repository secret**. Két titkot adj hozzá:

| Name | Secret |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | `https://valami.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_KEY` | `sb_publishable_…` |

Nem kötelező, de ugyanígy megadhatod a következőket is: `EXPO_PUBLIC_PRIVACY_URL`, `EXPO_PUBLIC_TERMS_URL`, `EXPO_PUBLIC_SUPPORT_EMAIL`, és a térképhez a `GOOGLE_MAPS_API_KEY` (lásd lent).

## 4. A build elindítása

1. Repository → **Actions** fül. Ha a GitHub kéri, kattints: **I understand my workflows, go ahead and enable them**.
2. Bal oldalt **Android APK** → jobb oldalt **Run workflow** → **Run workflow**.
3. Kb. 15–25 perc. Ha zöld pipa lesz mellette, kész.

Ezután minden új feltöltésnél magától elkészül egy új APK.

## 5. Telepítés a telefonra

1. A telefon böngészőjében nyisd meg: `github.com/FELHASZNÁLÓNEVED/kavezone/releases`
2. A legfelső kiadásnál koppints a `KaveZone-….apk` fájlra.
3. Nyisd meg a letöltött fájlt. A telefon megkérdezi, engedélyezed-e az **ismeretlen forrásból** telepítést (a böngésződnek): engedélyezd, majd **Telepítés**.
4. Ha a Play Protect figyelmeztet („ismeretlen fejlesztő”), válaszd: **Telepítés mindenképp**. Ez minden nem a Play Áruházból telepített appnál megjelenik.

Egy újabb változat ugyanígy telepíthető a régire. A fiókod és a pontjaid megmaradnak, mert a szerveren vannak.

## Térkép Androidon (nem kötelező)

Androidon a térképhez Google Maps-kulcs kell. Kulcs nélkül a Térkép fül távolság szerinti listát mutat, minden más működik.

1. <https://console.cloud.google.com> → új projekt (`kavezone`).
2. **APIs & Services → Library** → keresd meg: **Maps SDK for Android** → **Enable**. Bankkártyát kér, de a mobilos térkép-megjelenítés ingyenes.
3. **APIs & Services → Credentials → Create credentials → API key**.
4. A kulcs **API restrictions** beállításánál válaszd: *Restrict key* → **Maps SDK for Android**.
5. Add hozzá GitHubon titokként `GOOGLE_MAPS_API_KEY` néven, és indítsd újra a buildet (4. lépés).

## Ha piros X lesz a build mellett

Actions → kattints a hibás futásra → a piros lépésre. Ott látod a hibaüzenetet. Készíts róla képet, és küldd el, kijavítjuk.

A leggyakoribb ok: hiányzik a 3. lépés két titka. Ilyenkor a „Titkos adatok ellenőrzése” lépés jelez.

## Mire figyelj

- Ez **tesztváltozat**. Az aláírása fejlesztői kulccsal készül, ezért a Google Play Áruházba így nem tölthető fel. Oda az EAS-buildet használd (README 7. lépés, `--platform android`).
- iPhone-ra GitHubról nem lehet telepíteni; ott az Expo Go vagy a TestFlight a megoldás.
