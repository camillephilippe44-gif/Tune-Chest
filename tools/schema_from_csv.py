#!/usr/bin/env python3
"""Transforme l'export CSV de supabase/export-schema.sql en supabase/schema.sql.
Masque les secrets (en-tête x-tc-secret, clés service_role / sb_secret) : le dépôt est public.
Usage : python3 tools/schema_from_csv.py ~/Downloads/fichier.csv"""
import csv, re, sys, os, datetime
src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "supabase", "schema.sql")
TIT = {"1": "Tables", "2": "Contraintes", "3": "Index", "4": "Sécurité par ligne (RLS)", "5": "Règles d'accès",
       "6": "Fonctions", "7": "Déclencheurs", "8": "Droits des rôles de l'API", "9": "Droits limités à certaines colonnes"}
def clean(t):
    t = re.sub(r"('x-tc-secret',\s*')[^']+(')", r"\1<SECRET : voir Supabase>\2", t)
    t = re.sub(r"sb_secret_[A-Za-z0-9_\-]+", "<SECRET>", t)
    t = re.sub(r"eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,}", "<JWT>", t)
    return t
rows = list(csv.DictReader(open(src, encoding="utf-8-sig")))
L = ["-- Schéma Supabase de ReelMate, généré le " + datetime.date.today().isoformat() + " par tools/schema_from_csv.py",
     "-- depuis supabase/export-schema.sql. Photo de référence : ne pas exécuter tel quel. Secrets masqués."]
cur = None
for r in rows:
    o = str(r["ord"]).strip()
    if o != cur:
        cur = o; L += ["", "-- " + "=" * 70, "-- " + TIT.get(o, o), "-- " + "=" * 70]
    L += ["", clean(r["ddl"].strip())]
s = "\n".join(L) + "\n"
assert not re.search(r"x-tc-secret',\s*'[A-Za-z0-9]{20,}", s), "secret non masqué"
open(out, "w", encoding="utf-8").write(s)
print(len(rows), "instructions ->", os.path.normpath(out))
