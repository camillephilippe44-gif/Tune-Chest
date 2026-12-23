#!/usr/bin/env python3
"""Vérifie la traduction anglaise de ReelMate.
Liste les textes français de index.html (et des fichiers de data/ et js/) qui n'ont pas encore de traduction
(dictionnaires EN / EN2 et motifs EP). Usage : python3 tools/i18n_check.py [index.html]"""
import re,json,sys,os
P=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(__file__),"..","src","index.html")
s=open(P,encoding="utf-8").read()
# Migration (docs/MIGRATION-ARCHITECTURE.md) : le code est réparti dans data/ (traductions, aide, accords) et js/.
# Les textes à vérifier sont ceux de index.html et de js/ ; data/ ne contient que des données (dont les traductions).
def lire(d):
    t=""
    for racine,_,fs in sorted(os.walk(os.path.join(os.path.dirname(P),d))):
        for f in sorted(fs):
            if f.endswith((".js",".mjs",".html")) and f!="storage.js": t+="\n"+open(os.path.join(racine,f),encoding="utf-8").read()  # storage.js : registre des clés, descriptions jamais affichées
    return t
code=s+lire("js"); s=code+lire("data")
i=s.find("const EN2=");k=s.find(",EP=[",i);j=s.find(".map(([r,e])",k)
ex=json.loads(s[i+len("const EN2="):k]); pat=json.loads(s[k+4:j])
i=s.find("const EN={");j=s.find("};",i);old=set(re.findall(r'"((?:\\.|[^"\\])*)":"',s[i:j+1]))
P2=[]
for r,_ in pat:
    try:P2.append(re.compile(r))
    except re.error:pass
body=code
for a,b in [("const HELP=[","const hNorm="),("const EN2=","\n"),("const EN={","};")]:
    x=body.find(a);y=body.find(b,x+5)
    if x>=0 and y>x: body=body[:x]+body[y:]
# Un texte long coupé en plusieurs morceaux ("début " + "fin") est vérifié en entier.
body=re.sub(r'(["`])[ \t]*\+\s*\n\s*\1',"",body)
W=set(json.load(open(os.path.join(os.path.dirname(__file__),"i18n-frwords.json"))))
def isfr(t):
    if re.search(r"[àâçéèêëîïôûùüœ«»]",t):return True
    return any(w.lower() in W for w in re.findall(r"[A-Za-zÀ-ÿœ’]{3,}",t))
codey=re.compile(r"=>|\)\{|\bconst |\bfunction\b|\breturn\b|;\s*\w+\(|\.(?:map|join|filter)\(|document\.|/rest/v1|https?://")
def nz(x):return re.sub(r"\s+"," ",x.replace(" "," ")).strip()
def covered(t):
    t=nz(t)
    if t in ex or t in old:return True
    probe=re.sub(r"\$\{[^}]*\}","X",t)
    return any(p.match(probe) for p in P2)
miss=set()
for rx in [r'"((?:\\.|[^"\\\n]){2,300})"',r'`((?:\\.|[^`\\]){2,300})`',r">([^<>]{2,300}?)<"]:
    for m in re.finditer(rx,body):
        t=m.group(1)
        if "<" in t or "${" in t and t.count("${")!=t.count("}"): continue
        st=re.sub(r"\$\{[^}]*\}","",t)
        if len(nz(st))<2 or not isfr(st) or codey.search(t) or re.search(r'[{};"`]',st):continue
        if re.fullmatch(r"[\w./-]+\.(?:js|mjs|css|json|png|svg|txt)",t):continue  # chemin de fichier (js/legacy/…)
        for piece in nz(t).split("\\n"):
            if piece.strip() and isfr(piece) and not covered(piece): miss.add(piece.strip())
IG=os.path.join(os.path.dirname(__file__),"i18n-ignore.json")
if os.path.exists(IG):miss-=set(json.load(open(IG,encoding="utf-8")))
miss=sorted(miss)
print(f"{len(ex)+len(old)} traductions, {len(pat)} motifs, {len(miss)} textes à traduire")
for m in miss: print("  -",m)
