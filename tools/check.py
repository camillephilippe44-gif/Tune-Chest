#!/usr/bin/env python3
"""Vérifications automatiques de ReelMate (lancées par GitHub à chaque envoi, et à la main avant de pousser).
Usage : python3 tools/check.py   → finit en erreur (code 1) si un contrôle échoue.
Contrôles : syntaxe des scripts (node --check), intégrés et en fichiers séparés (css/, data/, js/, vendor/),
données JSON intégrées, cache du service worker nommé d'après la version, version publique déclarée,
fichiers chargés au démarrage présents dans la liste CORE de sw.js (hors ligne), traductions anglaises complètes,
js/core/ et js/services/ sans accès à l’écran ; code lisible (ADR 0007) ; tests unitaires (tests/unit/)."""
import re, json, os, sys, subprocess, tempfile, glob
from concurrent.futures import ThreadPoolExecutor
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

def node_check(chemin, nom):
    "node --check sur un fichier .js séparé ; un fichier avec import/export est vérifié comme module ES."
    code = open(chemin, encoding="utf-8").read()
    module = chemin.endswith(".mjs") or re.search(r"^\s*(import|export)\s", code, re.M)
    with tempfile.NamedTemporaryFile("w", suffix=".mjs" if module else ".js", delete=False, encoding="utf-8") as f: f.write(code)
    r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True); os.unlink(f.name)
    rel = os.path.relpath(chemin, R)
    if r.returncode == 0: return True
    l = re.search(r"\.m?js:(\d+)", r.stderr); msg = next((x for x in r.stderr.splitlines() if "Error" in x), r.stderr[:200])
    ko(f"{nom} : {rel} en erreur de syntaxe vers la ligne {l.group(1) if l else '?'} — {msg.strip()}"); return False

def fichiers(dossier, nom):
    "Fichiers séparés (migration, voir docs/MIGRATION-ARCHITECTURE.md) : syntaxe JS, et présence dans la liste CORE de sw.js."
    base = os.path.join(R, dossier); chemins = []
    for d in ("data", "js", "vendor"):
        for racine, _, fs in sorted(os.walk(os.path.join(base, d))):
            for f in sorted(fs):
                if f.endswith((".js", ".mjs")): chemins.append(os.path.join(racine, f))
    with ThreadPoolExecutor(4) as groupe: bons = sum(groupe.map(lambda c: node_check(c, nom), chemins))  # quatre à la fois
    n = len(chemins)
    if n and bons == n: ok(f"{nom} : {n} fichier(s) JavaScript séparé(s) sans erreur de syntaxe")
    html = open(os.path.join(base, "index.html"), encoding="utf-8").read()
    sw = open(os.path.join(base, "sw.js"), encoding="utf-8").read()
    m = re.search(r"CORE = \[([^\]]*)\]", sw)
    if not m: ko(f"{nom} : liste CORE introuvable dans sw.js"); return
    core = set(re.findall(r'"([^"]+)"', m.group(1)))
    hors = [m.group(0) for m in re.finditer(r"<script\b[^>]*>", html)]
    refs = [re.search(r'src="([^"]+)"', t).group(1) for t in hors if 'src="' in t]
    refs += [re.search(r'href="([^"]+)"', t).group(1) for t in re.findall(r"<link\b[^>]*>", html) if 'rel="stylesheet"' in t and 'href="' in t]
    refs = [r.split("?")[0].lstrip("./") for r in refs if not re.match(r"(https?:)?//", r)]
    # Bibliothèques chargées à la demande (loadLib("…"), Worker, constante LIBRARY) : le fichier doit exister.
    for r in re.findall(r'(?:loadLib\(|new URL\(|LIBRARY = )"([^"]+\.js)"', code(base)):
        if not re.match(r"(https?:)?//", r) and not os.path.exists(os.path.join(base, r)): ko(f"{nom} : {r} chargé à la demande mais absent du dossier")
    manque = [r for r in refs if r not in core]
    for r in refs:
        if not os.path.exists(os.path.join(base, r)): ko(f"{nom} : {r} chargé par index.html mais absent du dossier")
    if manque: ko(f"{nom} : à ajouter à la liste CORE de sw.js (sinon l'appli s'ouvre incomplète hors ligne) : {', '.join(manque)}")
    else: ok(f"{nom} : {len(refs)} fichier(s) local(aux) chargé(s) au démarrage, tous dans la liste CORE de sw.js")

def code(base):
    "index.html + tous les scripts de js/ (tout le code est dans js/)."
    t = open(os.path.join(base, "index.html"), encoding="utf-8").read()
    for racine, _, fs in sorted(os.walk(os.path.join(base, "js"))):
        for f in sorted(fs):
            if f.endswith((".js", ".mjs")): t += "\n" + open(os.path.join(racine, f), encoding="utf-8").read()
    return t

def version(dossier, nom):
    "sw.js doit nommer son cache d'après VERSION_CODE (js/version.js) ; une version publique (sans β) doit être dans PUBLIC_VERSIONS."
    html = open(os.path.join(R, dossier, "index.html"), encoding="utf-8").read()
    tout = code(os.path.join(R, dossier))
    sw = open(os.path.join(R, dossier, "sw.js"), encoding="utf-8").read()
    appv = re.search(r'VERSION_CODE = "(tc-v\d+)"', tout); appl = re.search(r'VERSION_LABEL = "([^"]+)"', tout)
    if not (appv and appl): ko(f"{nom} : VERSION_CODE ou VERSION_LABEL introuvable dans js/version.js"); return html
    if re.search(r"const CACHE = [^;]*VERSION_CODE;", sw): ok(f"{nom} : cache de sw.js nommé d'après VERSION_CODE ({appv.group(1)})")
    else: ko(f"{nom} : le cache de sw.js ne suit plus VERSION_CODE")
    if "β" not in appl.group(1):
        if f'"{appv.group(1)}": "{appl.group(1)}"' in tout: ok(f"{nom} : version {appl.group(1)} déclarée dans PUBLIC_VERSIONS")
        else: ko(f'{nom} : version {appl.group(1)} sans β mais "{appv.group(1)}": "{appl.group(1)}" absent de PUBLIC_VERSIONS')
    return html

nom = "appli"
print("— appli (src/index.html)")
scripts(version("src", nom), nom)
fichiers("src", nom)
# Branche main = version de tout le monde : jamais de numéro β (option --public, utilisée par GitHub).
if "--public" in sys.argv and re.search(r'VERSION_LABEL = "[^"]*β', code(os.path.join(R, "src"))): ko("version β sur la branche main : retirer le β de VERSION_LABEL avant de publier pour tout le monde")

print("— traductions anglaises")
r = subprocess.run(["node", os.path.join(R, "tools", "undeclared.mjs")], capture_output=True, text=True, cwd=R)
if r.returncode == 0: ok("noms : tous déclarés ou importés")
else:
    for l in (r.stdout or r.stderr).strip().splitlines()[-20:]: ko("nom jamais déclaré ni importé : " + l)

r = subprocess.run([sys.executable, os.path.join(R, "tools", "i18n_check.py")], capture_output=True, text=True)
m = re.search(r"(\d+) textes à traduire", r.stdout)
if m and m.group(1) == "0": ok("aucun texte français sans traduction")
else: ko("textes sans traduction anglaise :\n" + r.stdout.strip())

print("— logique pure et données sans écran (src/js/core/, src/js/services/)")
ECRAN = re.compile(r"document\.|window\.|\$\(|innerHTML|querySelector|\b(?:toast|cfm|note|idForm|show|nav|alert|confirm)\(")
nb = 0
for d in ("core", "services"):
    for f in sorted(glob.glob(os.path.join(R, "src", "js", d, "**", "*.js"), recursive=True)):
        nb += 1
        for i, l in enumerate(open(f, encoding="utf-8"), 1):
            m = ECRAN.search(l)
            if m: ko(f"{os.path.relpath(f, R)}:{i} touche l’écran ({m.group(0)}) : ce code va dans un écran (js/features/)")
if not any("touche l’écran" in e for e in err): ok(f"{nb} fichiers sans accès à l’écran")

print("— dépendances entre les dossiers (docs/ARCHITECTURE.md)")
COUCHES, interdits, nb = ["core", "services"], 0, 0
for f in glob.glob(os.path.join(R, "src", "js", "**", "*.js"), recursive=True):
    ici = os.path.relpath(f, os.path.join(R, "src", "js")).split(os.sep)
    for m in re.finditer(r'(?:from|import) "(\.[^"]+)"', open(f, encoding="utf-8").read()):
        la = os.path.relpath(os.path.join(os.path.dirname(f), m.group(1)), os.path.join(R, "src", "js")).split(os.sep); nb += 1
        autre_ecran = ici[0] == la[0] == "features" and ici[1] != la[1]
        remonte = ici[0] in COUCHES and la[0] in ("features", "bridges", "shared", *COUCHES[COUCHES.index(ici[0]) + 1:])
        if autre_ecran or remonte: interdits += 1; ko(f"{'/'.join(ici)} importe {'/'.join(la)} : passer par js/bridges/")
if not interdits: ok(f"{nb} importations : aucun écran n'en importe un autre")

print("— lisibilité (ADR 0007)")
# Écrans (un dossier avec son index.js), logique pure, accès aux données et outils communs.
JS = os.path.join(R, "src", "js")
REECRITS = sorted(os.path.dirname(f) for f in glob.glob(os.path.join(JS, "features", "*", "index.js")))
REECRITS += [os.path.join(JS, d) for d in ("bridges", "core", "services", "shared")]
REGLES = {
    ".js": [(r"</?[a-z][a-z0-9]*[\s>]", "HTML dans le JavaScript"), (r"\.style\b|cssText\s*[+:]?=", "style dans le JavaScript"),
            (r"\.at\(|structuredClone|\.toSorted\(|\.findLast", "inconnu des anciens iPhone (voir js/shared/lists.js)")],
    ".html": [(r"\sstyle=|<style", "style dans le HTML"), (r"\son[a-z]+=|<script", "JavaScript dans le HTML")],
    ".css": [],
}
PAGE = open(os.path.join(R, "src", "index.html"), encoding="utf-8").read()
if re.search(r"\sstyle=|<style|\son[a-z]+=|<script(?![^>]*\bsrc=)", PAGE): ko("src/index.html : style ou JavaScript écrit dans la page")
MAX_LIGNES, MAX_LARGEUR, defauts = 300, 100, 0
REECRITS.append(os.path.join(R, "src", "css"))
for dossier in [*REECRITS, os.path.join(R, "src", "sw.js")]:
    for f in [dossier] if os.path.isfile(dossier) else sorted(glob.glob(os.path.join(dossier, "**", "*.*"), recursive=True)):
        rel, lignes = os.path.relpath(f, R), open(f, encoding="utf-8").read().splitlines()
        if len(lignes) > MAX_LIGNES: defauts += 1; ko(f"{rel} : {len(lignes)} lignes (maximum {MAX_LIGNES}) : à découper")
        rendu = False  # après un `return`, une `const` n'est jamais créée : écrire une `function`
        for i, l in enumerate(lignes, 1):
            if re.match(r"\S", l): rendu = False
            elif re.match(r"  return\b", l): rendu = True
            elif rendu and f.endswith(".js") and re.match(r"  (const|let) ", l): defauts += 1; ko(f"{rel}:{i} : const après un return")
            if len(l) > MAX_LARGEUR + 10: defauts += 1; ko(f"{rel}:{i} : ligne de {len(l)} caractères")
            if re.match(r"\s*(//|/?\*)", l): continue  # commentaires
            for motif, probleme in REGLES.get(os.path.splitext(f)[1], []):
                if re.search(motif, l): defauts += 1; ko(f"{rel}:{i} : {probleme}")
if not defauts: ok(f"{len(REECRITS)} dossiers : HTML, CSS et JavaScript séparés, fichiers courts")

print("— tests unitaires (synchro, accords, grilles, stockage, Supabase simulé)")
# `--test-force-exit` : une minuterie encore en attente (sauvegarde…) ne retient pas la fin des tests.
T = sorted(glob.glob(os.path.join(R, "tests", "unit", "*.test.mjs")))
r = subprocess.run(["node", "--import", "./tests/unit/setup.mjs", "--test", "--test-force-exit", "--test-reporter=spec", *T], capture_output=True, text=True, cwd=R)
m = re.search(r"^[ℹ#] pass (\d+)", r.stdout, re.M)  # spec (ℹ) ou tap (#) selon la version de Node
if r.returncode == 0 and m: ok(f"{m.group(1)} tests réussis ({len(T)} fichiers)")
else: ko("tests unitaires en échec :\n" + "\n".join(l for l in r.stdout.splitlines() if l.startswith(("not ok", "✖")) or "expected" in l or "actual" in l)[:3000])

print()
if err: print(f"✗ {len(err)} problème(s) à corriger avant de publier."); sys.exit(1)
print("✓ Tout est bon.")
