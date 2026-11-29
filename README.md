# KávéZone – telefonos app

Ez az app **pontosan ugyanaz, mint a webes KávéZone**: a telefonos keret az eredeti webes appot futtatja, minden képernyővel, animációval, a titkos medállal és a kávétöltős minijátékkal együtt. Szerver nincs: az adatok a telefonon tárolódnak.

## Letöltés Androidra

Minden feltöltés után a GitHub magától elkészíti az APK-t:
**[Releases](../../releases)** → a legfelső kiadásnál a `KaveZone-….apk` fájl → letöltés a telefonon → megnyitás → telepítés (az „ismeretlen forrásból” telepítést engedélyezni kell).

A build állapotát az **Actions** fülön látod (kb. 15–25 perc).

## Hogyan épül fel

| Fájl | Mi ez |
|---|---|
| `web/kavezone.html` | Az eredeti webes app, változtatás nélkül |
| `web/shim.js` | Helyi „szerver”: ugyanazt az adatbázis-felületet adja, amit a webes app vár, de a telefonon tárol |
| `web/seed.json` | Kezdő adatok (a webes appban felvett kávézó, cikk, értékelés) |
| `web/vendor/` | QR-olvasó és QR-generátor, hogy internet nélkül is működjön |
| `scripts/build-web.py` | Ezekből összerakja a `web/appHtml.ts` fájlt, ezt tölti be az app |
| `App.tsx` | A telefonos keret: betölti az oldalt, menti az adatokat, kezeli a kamerát, a vissza gombot és a QR-plakát megosztását |

**Ha a webes appot módosítod:** cseréld le a `web/kavezone.html` fájlt, futtasd: `python3 scripts/build-web.py`, és töltsd fel. Az új APK magától elkészül.

## Eltérések a webes változattól

- **Szerver nincs:** amit beírsz, csak a saját telefonodon látszik. Más telefonok nem látják egymás értékeléseit.
- **Fotóellenőrzés:** a webes változatban Claude nézte meg, hogy egy kávé van-e a képen. Itt ehhez nincs kapcsolat, ezért egy jelölőnégyzettel kell megerősíteni (a pontszorzó így is jár).
- **Admin mód:** a tesztváltozatban mindenki admin, vagyis partnert, QR-kódot, akciót és cikket is felvehet. A QR-plakátot a megosztás menüből elmentheted vagy elküldheted.

## A szerveres (Supabase) változat

A korábban elkészült, natív képernyőkkel és Supabase-szerverrel működő változat a **`nativ-supabase`** ágban van. Ha később valódi, közös adatbázis kell (hogy a felhasználók lássák egymás értékeléseit), onnan folytatjuk.
