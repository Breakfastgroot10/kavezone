import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';

export type Lang = 'hu' | 'en';
export const ONBOARDING_KEY = 'kz-onboarding-v1';
const LANG_KEY = 'kz-lang';

// Minden felirat egy helyen. {név} helyére kerül a változó értéke.
const D = {
  // közös
  'common.back': ['Vissza', 'Back'],
  'common.cancel': ['Mégse', 'Cancel'],
  'common.close': ['Bezárás', 'Close'],
  'common.done': ['Kész', 'Done'],
  'common.save': ['Mentés', 'Save'],
  'common.networkError': ['Nem sikerült betölteni. Ellenőrizd az internetkapcsolatot, és húzd le a frissítéshez.', "Couldn't load. Check your connection and pull down to refresh."],
  'common.notFound': ['Ez már nem érhető el.', 'This is no longer available.'],
  'common.openSettings': ['Beállítások megnyitása', 'Open Settings'],
  'splash.tagline': ['Valódi kávék, valódi fotók', 'Real coffee, real photos'],

  // fülek
  'tabs.explore': ['Felfedezés', 'Explore'],
  'tabs.map': ['Térkép', 'Map'],
  'tabs.scan': ['Beolvasás', 'Scan'],
  'tabs.active': ['Aktív', 'Active'],
  'tabs.news': ['Hírek', 'News'],
  'tabs.me': ['Profil', 'Profile'],

  // felfedezés
  'explore.hello': ['Hol kávézunk ma?', 'Where to for coffee today?'],
  'explore.helloName': ['Szia, {name}!', 'Hi, {name}!'],
  'explore.subtitle': ['Közösségi értékelések, valódi fotókkal.', 'Community reviews with real photos.'],
  'explore.search': ['Kávézó neve vagy címe', 'Café name or address'],
  'explore.all': ['Mind', 'All'],
  'explore.near': ['Közelben', 'Nearby'],
  'explore.partners': ['Partnerek', 'Partners'],
  'explore.top': ['Legjobbak', 'Top rated'],
  'explore.latestNews': ['Friss hír', 'Latest news'],
  'explore.emptyTitle': ['Nincs találat', 'No results'],
  'explore.emptyText': ['Próbálj más keresést, vagy ajánld a kedvenc helyedet.', 'Try another search, or suggest your favourite place.'],

  // kávézó
  'cafe.partner': ['Partner', 'Partner'],
  'cafe.notPartner': ['Nem partner', 'Not a partner'],
  'cafe.visited': ['Jártál itt', "You've been here"],
  'cafe.noReviews': ['Még nincs értékelés', 'No reviews yet'],
  'cafe.reviewsN': ['{n} értékelés', '{n} reviews'],
  'cafe.ownerNote': ['Ez a te kávézód. A saját helyedet nem értékelheted, de a vendégek véleményét itt látod.', "This is your café. You can't review your own place, but you can read guests' reviews here."],
  'cafe.scanTitle': ['Értékeléshez olvasd be a QR-kódot', 'Scan the QR code to review'],
  'cafe.scanText': ['A kódot a kávézóban találod. Beolvasás után 60 percig értékelhetsz, és pontot kapsz.', "You'll find the code inside the café. After scanning you have 60 minutes to review and earn points."],
  'cafe.scanCta': ['QR-kód beolvasása', 'Scan QR code'],
  'cafe.nonPartnerText': ['Ez a hely még nem partner: itt nincs QR-kód, pont és kedvezmény. Értékelni a helyszínen így is tudsz.', "This place isn't a partner yet: no QR code, points or deals. You can still review it on site."],
  'cafe.reviewHere': ['Értékelés írása', 'Write a review'],
  'cafe.dealsTitle': ['Akciók', 'Deals'],
  'cafe.yourPoints': ['{n} pontod van', 'You have {n} pts'],
  'cafe.pendingPoints': ['+{n} pont még függőben (24 óra után válik beválthatóvá).', '+{n} pts still pending (redeemable after 24 hours).'],
  'cafe.dealsLocked': ['Az akciókat az első látogatásod után látod. Olvasd be a QR-kódot a kávézóban.', "You'll see the deals after your first visit. Scan the QR code at the café."],
  'cafe.noDeals': ['Most nincs akció ennél a kávézónál.', 'No deals at this café right now.'],
  'cafe.reviewsTitle': ['Értékelések', 'Reviews'],
  'cafe.beFirst': ['Legyél te az első, aki értékeli!', 'Be the first to review it!'],

  // aktiválás
  'checkin.activeLabel': ['Aktiválva', 'Checked in'],
  'checkin.activeAt': ['Aktív: {name}', 'Checked in: {name}'],
  'checkin.activeHere': ['Itt vagy aktiválva · {time}', "You're checked in here · {time}"],
  'checkin.remaining': ['Még {time} perc az értékelésre', '{time} left to review'],
  'checkin.minutesLeft': ['van hátra', 'remaining'],
  'checkin.writeReview': ['Értékelés írása', 'Write review'],
  'checkin.openCafe': ['Kávézó adatai', 'Café details'],
  'checkin.end': ['Befejezés', 'End'],
  'checkin.info': ['Az aktiválás 60 percig tart, és megszűnik, ha elhagyod a kávézót. Kávézónként naponta egy értékelést írhatsz.', 'Check-in lasts 60 minutes and ends if you leave the café. You can post one review per café per day.'],
  'checkin.leftTitle': ['Elhagytad a kávézót', 'You left the café'],
  'checkin.leftText': ['Az aktiválás megszűnt. Ha visszamentél, olvasd be újra a QR-kódot.', 'Your check-in ended. If you are back, scan the QR code again.'],

  // beolvasás
  'scan.title': ['Olvasd be a kávézó QR-kódját', "Scan the café's QR code"],
  'scan.hint': ['A kódot a pultnál vagy az asztalokon találod.', "It's on the counter or on the tables."],
  'scan.checking': ['Ellenőrizzük a kódot és a helyszínt…', 'Checking the code and your location…'],
  'scan.rules': ['A beolvasáskor a telefonod helyzetét is ellenőrizzük: csak a kávézóban működik.', 'We also check your location when you scan: it only works inside the café.'],
  'scan.loginTitle': ['Ehhez be kell jelentkezned', 'Sign in to continue'],
  'scan.loginText': ['Bejelentkezve olvashatod be a QR-kódokat, értékelhetsz és gyűjthetsz pontot.', 'Sign in to scan QR codes, post reviews and collect points.'],
  'scan.permTitle': ['Kamera-hozzáférés kell', 'Camera access needed'],
  'scan.permText': ['A QR-kód beolvasásához és a kávé lefotózásához használjuk a kamerát.', 'We use the camera to scan the QR code and to photograph your coffee.'],
  'scan.permAllow': ['Kamera engedélyezése', 'Allow camera'],

  // értékelés
  'review.title': ['Értékelés', 'Review'],
  'review.overall': ['Összbenyomás', 'Overall'],
  'review.taste': ['Íz', 'Taste'],
  'review.value': ['Ár/érték', 'Value'],
  'review.mood': ['Hangulat', 'Atmosphere'],
  'review.kind': ['Milyen kávét ittál?', 'What did you have?'],
  'review.text': ['Véleményed', 'Your review'],
  'review.textPlaceholder': ['Milyen volt a kávé, a kiszolgálás, a hely?', 'How were the coffee, the service, the place?'],
  'review.chars': ['karakter', 'characters'],
  'review.photo': ['Fotó a kávédról', 'Photo of your coffee'],
  'review.takePhoto': ['Fotó készítése', 'Take a photo'],
  'review.photoHint': ['Csak itt, a kamerával készíthető – galériából nem tölthető fel. Egy képen egy kávé legyen.', 'Taken here with the camera only – no gallery uploads. One coffee per photo.'],
  'review.photoAlt': ['Fotó a kávéról', 'Photo of the coffee'],
  'review.oneCoffee': ['A képen csak egy kávé van, és ezt kaptam itt.', 'The photo shows one coffee only, the one I got here.'],
  'review.retake': ['Új fotó', 'Retake'],
  'review.removePhoto': ['Fotó törlése', 'Remove photo'],
  'review.cameraNeeded': ['A fotóhoz engedélyezd a kamerát a Beállításokban.', 'Allow camera access in Settings to take a photo.'],
  'review.photoOld': ['A fotó 30 percnél régebbi. Készíts újat.', 'The photo is older than 30 minutes. Please take a new one.'],
  'review.youGet': ['Ennyi pontot kapsz', "You'll get"],
  'review.pts': ['pont', 'pts'],
  'review.chkPhoto': ['Fotó (×1,5)', 'Photo (×1.5)'],
  'review.chkText': ['Legalább {n} karakteres vélemény', 'Review of at least {n} characters'],
  'review.chkKind': ['Kávéfajta megadva', 'Coffee type chosen'],
  'review.chkSubs': ['Íz, ár/érték és hangulat pontozva', 'Taste, value and atmosphere rated'],
  'review.multInfo': ['Ha minden megvan, dupla pont jár (×2). A pontok 24 óra után válnak beválthatóvá.', 'Complete everything for double points (×2). Points become redeemable after 24 hours.'],
  'review.submit': ['Értékelés beküldése', 'Post review'],
  'review.rules': ['Kávézónként naponta egy értékelés. A beküldéskor újra ellenőrizzük, hogy a helyszínen vagy.', 'One review per café per day. We check again that you are on site when you post.'],
  'review.needOverall': ['Adj összbenyomást (1–5 csillag).', 'Give an overall rating (1–5 stars).'],
  'review.needQrTitle': ['Előbb olvasd be a QR-kódot', 'Scan the QR code first'],
  'review.needQrText': ['A(z) {name} partnerkávézó, itt csak QR-aktiválás után lehet értékelni.', '{name} is a partner café: you can review only after checking in with its QR code.'],
  'review.nonPartner': ['Ez a hely nem partner, ezért itt nem jár pont. A helyszínt így is ellenőrizzük.', "This place isn't a partner, so no points here. We still check that you're on site."],
  'review.stepLocation': ['Helyszín ellenőrzése…', 'Checking location…'],
  'review.stepUpload': ['Fotó feltöltése…', 'Uploading photo…'],
  'review.stepSave': ['Mentés…', 'Saving…'],
  'review.failed': ['Nem sikerült beküldeni', "Couldn't post"],
  'review.thanks': ['Köszönjük az értékelést!', 'Thanks for your review!'],
  'review.pointsPending': ['A pontok 24 óra múlva válnak beválthatóvá a(z) {name} kávézóban.', 'The points become redeemable at {name} in 24 hours.'],
  'review.noPointsHere': ['Ez a hely nem partner, ezért pont nem járt érte – de a véleményed sokat segít másoknak.', "This place isn't a partner, so no points – but your review helps others a lot."],
  'review.mine': ['A te értékelésed', 'Your review'],
  'review.delete': ['Értékelés törlése', 'Delete review'],

  // jelentés
  'report.menu': ['Lehetőségek', 'Options'],
  'report.title': ['Jelentem', 'Report'],
  'report.text': ['Mi a gond ezzel az értékeléssel?', "What's wrong with this review?"],
  'report.fake': ['Hamis vagy vásárolt', 'Fake or paid'],
  'report.notHere': ['Nem itt készült', 'Not taken here'],
  'report.offensive': ['Sértő tartalom', 'Offensive content'],
  'report.block': ['Felhasználó letiltása', 'Block user'],
  'report.thanks': ['Köszönjük!', 'Thank you!'],
  'report.thanksText': ['A moderátorok átnézik. Ha többen jelentik, automatikusan elrejtjük.', 'Our moderators will review it. If several people report it, it is hidden automatically.'],

  // akciók és kupon
  'deals.title': ['Akcióid', 'Your deals'],
  'deals.subtitle': ['Azoknak a partnerkávézóknak az akciói, ahol már jártál.', "Deals from partner cafés you've already visited."],
  'deals.search': ['Keresés az akciók között', 'Search deals'],
  'deals.emptyTitle': ['Még nincs elérhető akciód', 'No deals yet'],
  'deals.emptyText': ['Olvasd be egy partnerkávézó QR-kódját, és megnyílnak az akciói.', "Scan a partner café's QR code to unlock its deals."],
  'deals.deal': ['Kedvezmény', 'Deal'],
  'deals.cost': ['{n} pont', '{n} pts'],
  'deals.redeem': ['Beváltás', 'Redeem'],
  'deals.missing': ['Még {n} pont kell', '{n} more pts needed'],
  'deals.confirm': ['{n} pontot vonunk le, és 10 percig érvényes élő kupont kapsz. Csak a pultnál váltsd be!', "{n} points will be deducted and you'll get a live coupon valid for 10 minutes. Redeem it only at the counter!"],
  'deals.until': ['Érvényes: {d}-ig', 'Valid until {d}'],
  'coupon.label': ['Élő kupon', 'Live coupon'],
  'coupon.validFor': ['Érvényes még {time}', 'Valid for {time}'],
  'coupon.expired': ['Lejárt', 'Expired'],
  'coupon.howto': ['Mutasd meg a pultnál. A futó óra és a forgó gyűrű jelzi, hogy élő kupon, nem képernyőkép.', "Show this at the counter. The running clock and spinning ring show it's live, not a screenshot."],

  // hírek
  'news.title': ['Hírek', 'News'],
  'news.subtitle': ['Cikkek, újdonságok és akciók a kávézókból.', 'Stories, openings and deals from cafés.'],
  'news.empty': ['Még nincs cikk', 'No articles yet'],
  'news.openCafe': ['A kávézó megnyitása', 'Open the café'],

  // térkép
  'map.title': ['Kávézók a közelben', 'Cafés nearby'],
  'map.locate': ['Saját helyzetem', 'My location'],
  'map.open': ['Megnyitás', 'Open'],
  'map.dealsOpen': ['Akciók elérhetők', 'Deals unlocked'],
  'map.dealsLocked': ['Akciók látogatás után', 'Deals after a visit'],
  'map.noKey': ['A térkép ebben a változatban még nem érhető el, ezért a kávézókat távolság szerint listázzuk.', "The map isn't available in this version yet, so cafés are listed by distance."],

  // profil
  'me.guestTitle': ['Hozd létre a profilodat', 'Create your profile'],
  'me.guestText': ['Gyűjts pontot kávézónként, szerezz medálokat, és váltsd be a kedvezményeket.', 'Collect points per café, earn medals and redeem deals.'],
  'me.anon': ['Kávérajongó', 'Coffee lover'],
  'me.noUsername': ['Még nincs felhasználóneved', 'No username yet'],
  'me.edit': ['Szerkesztés', 'Edit'],
  'me.favorites': ['Kedvencek', 'Favourites'],
  'me.points': ['Pontjaid', 'Your points'],
  'me.available': ['Beváltható', 'Available'],
  'me.pending': ['Függőben', 'Pending'],
  'me.pendingShort': ['függő', 'pending'],
  'me.pointsInfo': ['Minden kávézóban külön gyűjtöd a pontokat, és ott is váltod be őket.', 'Points are collected and redeemed separately at each café.'],
  'me.noPoints': ['Még nincs pontod. Olvasd be egy partnerkávézó QR-kódját, és értékelj!', 'No points yet. Scan a partner café QR code and post a review!'],
  'me.liveCoupons': ['Élő kuponjaid', 'Your live coupons'],
  'me.medals': ['Medálok', 'Medals'],
  'me.locked': ['még nincs meg', 'locked'],
  'me.myReviews': ['Értékeléseid', 'Your reviews'],
  'me.noReviews': ['Még nem írtál értékelést.', "You haven't posted a review yet."],
  'me.settings': ['Beállítások', 'Settings'],
  'me.language': ['Nyelv', 'Language'],
  'me.privacy': ['Adatvédelem', 'Privacy policy'],
  'me.terms': ['Felhasználási feltételek', 'Terms of use'],
  'me.support': ['Kapcsolat', 'Contact'],
  'me.tutorial': ['Bemutató újra', 'Show intro again'],
  'me.signOut': ['Kijelentkezés', 'Sign out'],
  'me.delete': ['Fiók végleges törlése', 'Delete account permanently'],
  'me.deleteTitle': ['Biztosan törlöd a fiókodat?', 'Delete your account?'],
  'me.deleteText': ['Az értékeléseid, fotóid és pontjaid véglegesen törlődnek. Ez nem vonható vissza.', 'Your reviews, photos and points will be deleted permanently. This cannot be undone.'],
  'me.deleteConfirm': ['Végleges törlés', 'Delete permanently'],

  // profil szerkesztése
  'profileEdit.title': ['Profil szerkesztése', 'Edit profile'],
  'profileEdit.name': ['Megjelenő név', 'Display name'],
  'profileEdit.username': ['Felhasználónév', 'Username'],
  'profileEdit.usernameHint': ['3–20 karakter: kisbetű, szám, pont, aláhúzás.', '3–20 characters: lowercase letters, digits, dot, underscore.'],
  'profileEdit.usernameBad': ['Csak kisbetű, szám, pont és aláhúzás, 3–20 karakter.', 'Only lowercase letters, digits, dot and underscore, 3–20 characters.'],
  'profileEdit.taken': ['Ez a felhasználónév már foglalt.', 'That username is taken.'],
  'profileEdit.bio': ['Bemutatkozás', 'Bio'],
  'profileEdit.favs': ['Kedvenc kávéid ({n}/3)', 'Favourite coffees ({n}/3)'],
  'profileEdit.max3': ['Legfeljebb 3 kedvencet választhatsz.', 'You can pick up to 3 favourites.'],

  // partner
  'partner.title': ['Partnerség', 'Partnership'],
  'partner.cta': ['Legyél partner', 'Become a partner'],
  'partner.footer': ['Kávézód van?', 'Own a café?'],
  'partner.headline': ['Hozd a kávézódat a KávéZone-ba', 'Bring your café to KávéZone'],
  'partner.intro': ['Küldd el az adataidat, és e-mailben megírjuk a részleteket és a jelképes éves díjat.', "Send us your details and we'll email you the details and the token yearly fee."],
  'partner.perk1': ['Saját QR-kód a pultra: ellenőrzött, helyszíni értékelések', 'Your own counter QR code: verified, on-site reviews'],
  'partner.perk2': ['Akciók, amiket a törzsvendégek pontokból váltanak be', 'Deals your regulars redeem with points'],
  'partner.perk3': ['Valódi visszajelzés valódi fotókkal', 'Real feedback with real photos'],
  'partner.perk4': ['Csalás elleni védelem: QR + helyszín + 24 órás ellenőrzés', 'Fraud protection: QR + location + 24-hour review'],
  'partner.cafeName': ['Kávézó neve', 'Café name'],
  'partner.address': ['Cím', 'Address'],
  'partner.contact': ['E-mail vagy telefon', 'Email or phone'],
  'partner.contactHint': ['Ezen keresünk meg.', "We'll contact you here."],
  'partner.message': ['Üzenet (nem kötelező)', 'Message (optional)'],
  'partner.send': ['Jelentkezés küldése', 'Send application'],
  'partner.fillAll': ['Töltsd ki a nevet, a címet és az elérhetőséget.', 'Please fill in the name, address and contact.'],
  'partner.sentTitle': ['Megkaptuk!', 'Got it!'],
  'partner.sentText': ['Hamarosan jelentkezünk a megadott elérhetőségen.', "We'll be in touch soon."],

  // belépés
  'login.title': ['Belépés', 'Sign in'],
  'login.cta': ['Belépés', 'Sign in'],
  'login.headline': ['Lépj be e-maillel', 'Sign in with email'],
  'login.intro': ['Küldünk egy kódot – jelszó nem kell. Ha még nincs fiókod, létrehozzuk.', "We'll send you a code – no password needed. New here? We'll create your account."],
  'login.email': ['E-mail-cím', 'Email address'],
  'login.agree': ['Elfogadom a felhasználási feltételeket: nem teszek közzé sértő, hamis vagy más által készített tartalmat. A szabálysértő tartalmat és felhasználót eltávolítjuk.', "I accept the terms of use: I won't post offensive, fake or someone else's content. Content and users that break the rules are removed."],
  'login.sendCode': ['Kód küldése', 'Send code'],
  'login.checkMail': ['Nézd meg a leveleidet', 'Check your email'],
  'login.codeSent': ['Kódot küldtünk ide: {email}', 'We sent a code to {email}'],
  'login.code': ['Kód', 'Code'],
  'login.verify': ['Belépés', 'Sign in'],
  'login.changeEmail': ['Másik e-mail', 'Change email'],
  'login.resend': ['Újraküldés', 'Resend'],
  'login.badCode': ['Hibás vagy lejárt kód. Próbáld újra, vagy kérj újat.', 'Wrong or expired code. Try again or request a new one.'],
  'login.failed': ['Nem sikerült', "Didn't work"],
  'login.wait': ['Túl sok próbálkozás. Várj egy percet, és próbáld újra.', 'Too many attempts. Wait a minute and try again.'],
  'login.usePassword': ['Belépés jelszóval', 'Sign in with a password'],
  'login.useCode': ['Belépés e-mailes kóddal', 'Sign in with an email code'],
  'login.password': ['Jelszó', 'Password'],
  'login.badPassword': ['Hibás e-mail vagy jelszó.', 'Wrong email or password.'],

  // bemutató
  'onb.1t': ['Üdv a KávéZone-ban!', 'Welcome to KávéZone!'],
  'onb.1x': ['Közösségi kávézó-kalauz valódi értékelésekkel és valódi fotókkal.', 'A community café guide with real reviews and real photos.'],
  'onb.2t': ['Olvasd be a QR-kódot', 'Scan the QR code'],
  'onb.2x': ['A partnerkávézókban a pultnál találod. Beolvasás után 60 percig értékelhetsz.', "You'll find it on the counter of partner cafés. After scanning you have 60 minutes to review."],
  'onb.3t': ['Fotózd le a kávédat', 'Snap your coffee'],
  'onb.3x': ['Fotóval ×1,5, teljes értékeléssel dupla pont jár. Egy képen egy kávé legyen.', 'A photo earns ×1.5, a complete review double points. One coffee per photo.'],
  'onb.4t': ['Váltsd be a pontjaidat', 'Redeem your points'],
  'onb.4x': ['Minden kávézóban külön gyűjtesz, és ott váltod be kedvezményre – élő kuponnal.', 'You collect separately at each café and redeem there for deals – with a live coupon.'],
  'onb.skip': ['Kihagyás', 'Skip'],
  'onb.next': ['Tovább', 'Next'],
  'onb.start': ['Kezdjük!', "Let's go!"],

  // demó mód
  'demo.banner': ['Demó mód: kitalált kávézók, minden adat a telefonodon marad. A kávézók oldalán QR-kód nélkül is aktiválhatsz, a pontok 1 perc után beválthatók.', 'Demo mode: made-up cafés, all data stays on your phone. You can check in without a QR code on café pages; points are redeemable after 1 minute.'],
  'demo.activate': ['Demó: aktiválás QR nélkül', 'Demo: check in without QR'],
  'demo.scanHint': ['Demó módban nincs igazi QR-kód: nyiss meg egy partnerkávézót, és nyomd meg a „Demó: aktiválás QR nélkül” gombot.', 'There are no real QR codes in demo mode: open a partner café and tap "Demo: check in without QR".'],
  'login.demoTitle': ['Belépés demó módban', 'Sign in to the demo'],
  'login.demoText': ['Nincs szerver, nincs e-mail: csak add meg, milyen néven jelenjenek meg az értékeléseid.', 'No server, no email: just choose the name shown on your reviews.'],
  'login.demoCta': ['Belépés', 'Sign in'],

  // hibák
  'err.invalid_qr': ['Ez nem KávéZone QR-kód, vagy már lecserélték.', "This isn't a KávéZone QR code, or it has been replaced."],
  'err.not_partner': ['Ez a kávézó jelenleg nem partner.', "This café isn't a partner right now."],
  'err.too_far': ['Túl messze vagy a kávézótól ({m} m). Menj be, és próbáld újra.', "You're too far from the café ({m} m). Go inside and try again."],
  'err.too_many_attempts': ['Túl sok próbálkozás. Várj 10 percet.', 'Too many attempts. Wait 10 minutes.'],
  'err.not_checked_in': ['Lejárt vagy megszűnt az aktiválás. Olvasd be újra a QR-kódot.', 'Your check-in expired or ended. Scan the QR code again.'],
  'err.left_cafe': ['Úgy látjuk, már nem vagy a kávézóban, ezért az aktiválás megszűnt.', "It looks like you've left the café, so your check-in ended."],
  'err.already_today': ['Ma már értékelted ezt a kávézót. Holnap újra írhatsz.', 'You already reviewed this café today. Come back tomorrow.'],
  'err.own_cafe': ['A saját kávézódat nem értékelheted.', "You can't review your own café."],
  'err.one_coffee_required': ['Erősítsd meg, hogy a képen egy kávé van.', 'Confirm the photo shows one coffee.'],
  'err.not_enough_points': ['Nincs elég beváltható pontod ennél a kávézónál.', "You don't have enough redeemable points at this café."],
  'err.not_visited': ['Előbb látogasd meg a kávézót (QR-beolvasás).', 'Visit the café first (scan its QR code).'],
  'err.no_deal': ['Ez az akció már nem érhető el.', 'This deal is no longer available.'],
  'err.not_signed_in': ['Ehhez be kell jelentkezned.', 'You need to sign in for this.'],
  'err.own_review': ['A saját értékelésedet nem jelentheted.', "You can't report your own review."],
  'err.geo_denied': ['Engedélyezd a helymeghatározást a Beállításokban – enélkül nem tudjuk ellenőrizni, hogy a kávézóban vagy.', "Allow location access in Settings – without it we can't confirm you're at the café."],
  'err.geo_mocked': ['Hamisított helyzetet érzékeltünk. Kapcsold ki a helyhamisító alkalmazást.', 'We detected a fake location. Turn off the location-spoofing app.'],
  'err.geo_unavailable': ['Nem sikerült meghatározni a helyzetedet. Menj ki a szabad ég alá, vagy próbáld újra.', "Couldn't get your location. Try again, ideally near a window."],
  'err.unknown': ['Valami hiba történt. Próbáld újra.', 'Something went wrong. Please try again.'],
} satisfies Record<string, [string, string]>;

export type TKey = keyof typeof D;
type Vars = Record<string, string | number>;

type I18n = {
  ready: boolean;
  lang: Lang;
  locale: string;
  setLang: (l: Lang) => void;
  t: (key: TKey, vars?: Vars) => string;
  num: (n: number, digits?: number) => string;
  date: (iso: string) => string;
};

function deviceLang(): Lang {
  try { return getLocales()[0]?.languageCode === 'hu' ? 'hu' : 'en'; } catch { return 'hu'; }
}

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(deviceLang());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY)
      .then((v) => { if (v === 'hu' || v === 'en') setLangState(v); })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(LANG_KEY, l).catch(() => {});
  }, []);

  const value = useMemo<I18n>(() => {
    const locale = lang === 'hu' ? 'hu-HU' : 'en-GB';
    const idx = lang === 'hu' ? 0 : 1;
    return {
      ready,
      lang,
      locale,
      setLang,
      t: (key, vars) => {
        const row = D[key] as [string, string] | undefined;
        let s = row ? row[idx] : String(key);
        if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
        return s;
      },
      num: (n, digits = 0) => Number(n).toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }),
      date: (iso) => new Date(iso).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' }),
    };
  }, [lang, ready, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useT(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error('useT outside I18nProvider');
  return v;
}
