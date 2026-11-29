#!/usr/bin/env python3
"""
Összerakja a telefonos appba kerülő weboldalt:
  web/kavezone.html (az eredeti webes app) + web/shim.js (helyi adatbázis) + web/seed.json (kezdő adatok)
  + web/vendor/*.js (QR-könyvtárak, hogy internet nélkül is menjen)
Eredmény: web/appHtml.ts  –  futtasd újra, ha a webes appot módosítod:  python3 scripts/build-web.py
"""
import json, pathlib, sys

root = pathlib.Path(__file__).resolve().parent.parent
web = root / "web"
page = (web / "kavezone.html").read_text(encoding="utf-8")
shim = (web / "shim.js").read_text(encoding="utf-8")
seed = (web / "seed.json").read_text(encoding="utf-8")
vendor = "".join((web / "vendor" / n).read_text(encoding="utf-8") + "\n" for n in ["jsQR.js", "qrcode.js"])

def patch(src, old, new):
    if src.count(old) != 1:
        sys.exit(f"patch not found exactly once: {old[:80]!r}")
    return src.replace(old, new)

# Szerver nélkül a fotót nem tudja Claude ellenőrizni: a felhasználó megerősítése számít (×1,5 / ×2 pont)
page = patch(page, 'photo: !!(f.photo && f.photoFresh && f.photoCheck === "ok")',
             'photo: !!(f.photo && f.photoFresh && (f.photoCheck === "ok" || (f.photoCheck === "manual" && f.oneCoffee)))')

def safe(js):  # ne zárja le idő előtt a <script> blokkot
    return js.replace("</script", "<\\/script")

seed_js = json.dumps(json.loads(seed), ensure_ascii=False).replace("<", "\\u003c")
shim = shim.replace("/*__KZ_SEED__*/ {}", seed_js)

head = (
    '<!doctype html><html lang="hu"><head><meta charset="utf-8">'
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    '<style>*,*::before,*::after{box-sizing:border-box}:root{color-scheme:light}body{margin:0;font:14px/1.4 system-ui,sans-serif}'
    'img{max-width:100%}[hidden]{display:none!important}</style>'
    '<script>/*__KZ_STORE__*/</script>'
    f'<script>{safe(shim)}</script>'
    f'<script>{safe(vendor)}</script>'
    '</head><body>'
)
html = head + page + "</body></html>"
out = web / "appHtml.ts"
out.write_text("// Generált fájl – ne szerkeszd kézzel. Forrás: scripts/build-web.py\n"
               "const html: string = " + json.dumps(html) + ";\nexport default html;\n", encoding="utf-8")
print(f"ok: {out.relative_to(root)} ({len(html)//1024} KB)")
