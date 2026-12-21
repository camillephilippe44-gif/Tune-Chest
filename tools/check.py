#!/usr/bin/env python3
"""Vérifications automatiques de ReelMate (lancées par GitHub à chaque envoi, et à la main avant de pousser).
Usage : python3 tools/check.py   → finit en erreur (code 1) si un contrôle échoue.
Contrôles : syntaxe des scripts (node --check), données JSON intégrées, APPV = cache du service worker,
version publique déclarée dans VMAP, traductions anglaises complètes (tools/i18n_check.py)."""
import re, json, os, sys, subprocess, tempfile
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
err = []
def ok(m): print("  ✓", m)
def ko(m): print("  ✗", m); err.append(m)

def scripts(html, nom):
    "Vérifie chaque <script> intégré : JavaScript avec node --check, JSON avec json.loads."
    n = 0
    for m in re.finditer(r"<script([^>]*)>(.*?)</script>", html, re.S):
        attrs, code = m.group(1), m.group(2)
        if "src=" in attrs or not code.strip(): continue
        n += 1
        if "application/json" in attrs:
            try: json.loads(code); ok(f"{nom} : données JSON n°{n} lisibles")
            except Exception as e: ko(f"{nom} : données JSON n°{n} illisibles ({e})")
            continue
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f: f.write(code)
        r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True); os.unlink(f.name)
        if r.returncode == 0: ok(f"{nom} : script n°{n} sans erreur de syntaxe")
        else:
            l = re.search(r"\.js:(\d+)", r.stderr); msg = next((x for x in r.stderr.splitlines() if "Error" in x), r.stderr[:200])
            ligne = html.count("\n", 0, m.start(2)) + int(l.group(1)) if l else "?"
            ko(f"{nom} : script n°{n} en erreur de syntaxe vers la ligne {ligne} de index.html — {msg.strip()}")

def version(dossier, nom):
    "APPV de index.html doit être le nom de cache V de sw.js ; une version publique (sans β) doit être dans VMAP."
    html = open(os.path.join(R, dossier, "index.html"), encoding="utf-8").read()
    sw = open(os.path.join(R, dossier, "sw.js"), encoding="utf-8").read()
    appv = re.search(r'APPV="(tc-v\d+)"', html); appl = re.search(r'APPL="([^"]+)"', html)
    cache = re.search(r'\+"(tc-v\d+)"', sw)
    if not (appv and appl and cache): ko(f"{nom} : APPV, APPL ou le cache de sw.js introuvable"); return html
    if appv.group(1) == cache.group(1): ok(f"{nom} : APPV {appv.group(1)} = cache de sw.js")
    else: ko(f"{nom} : APPV {appv.group(1)} ≠ cache de sw.js {cache.group(1)} (augmenter les deux ensemble)")
    if "β" not in appl.group(1):
        if f'"{appv.group(1)}":"{appl.group(1)}"' in html: ok(f"{nom} : version {appl.group(1)} déclarée dans VMAP")
        else: ko(f'{nom} : version {appl.group(1)} sans β mais "{appv.group(1)}":"{appl.group(1)}" absent de VMAP')
    return html

for dossier, nom in [("beta", "version de test"), ("", "version publique")]:
    print(f"— {nom} ({dossier or 'racine'}/index.html)")
    scripts(version(dossier, nom), nom)

print("— traductions anglaises (version de test)")
r = subprocess.run([sys.executable, os.path.join(R, "tools", "i18n_check.py")], capture_output=True, text=True)
m = re.search(r"(\d+) textes à traduire", r.stdout)
if m and m.group(1) == "0": ok("aucun texte français sans traduction")
else: ko("textes sans traduction anglaise :\n" + r.stdout.strip())

print()
if err: print(f"✗ {len(err)} problème(s) à corriger avant de publier."); sys.exit(1)
print("✓ Tout est bon.")
