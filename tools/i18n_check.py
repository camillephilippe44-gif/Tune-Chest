#!/usr/bin/env python3
"""Vérifie la traduction anglaise de ReelMate.
Liste les textes français de index.html (et des fichiers de data/ et js/) qui n'ont pas encore de traduction
(dictionnaires EN / EN2 et motifs EP). Usage : python3 tools/i18n_check.py [index.html]"""
import re,json,sys,os
P=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(__file__),"..","beta","index.html")
s=open(P,encoding="utf-8").read()
# Migration : le code est réparti peu à peu dans data/ et js/ (voir docs/MIGRATION-ARCHITECTURE.md) ; on lit tout.
for d in ("data","js"):
    for racine,_,fs in sorted(os.walk(os.path.join(os.path.dirname(P),d))):
        for f in sorted(fs):
            if f.endswith((".js",".mjs")): s+="\n"+open(os.path.join(racine,f),encoding="utf-8").read()
def grab(name):
    i=s.find("const %s="%name);j=s.find("\n",i);return s[i:j]
line=grab("EN2");ex=json.loads(line[len("const EN2="):line.find(",EP=")])
pat=json.loads(line[line.find(",EP=")+4:line.find(".map(([r,e])")])
i=s.find("const EN={");j=s.find("};",i);old=set(re.findall(r'"((?:\\.|[^"\\])*)":"',s[i:j+1]))
P2=[]
for r,_ in pat:
    try:P2.append(re.compile(r))
    except re.error:pass
body=s
for a,b in [("const HELP=[","const hNorm="),("const EN2=","\n"),("const EN={","};")]:
    x=body.find(a);y=body.find(b,x+5)
    if x>=0 and y>x: body=body[:x]+body[y:]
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
        for piece in nz(t).split("\\n"):
            if piece.strip() and isfr(piece) and not covered(piece): miss.add(piece.strip())
IG=os.path.join(os.path.dirname(__file__),"i18n-ignore.json")
if os.path.exists(IG):miss-=set(json.load(open(IG,encoding="utf-8")))
miss=sorted(miss)
print(f"{len(ex)+len(old)} traductions, {len(pat)} motifs, {len(miss)} textes à traduire")
for m in miss: print("  -",m)
