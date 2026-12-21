#!/usr/bin/env python3
"""Test de fumée de ReelMate : ouvre l'appli dans un navigateur sans écran et vérifie qu'elle ne plante pas.
Scénario (données fictives, aucun appel à Supabase) :
  1. ouverture sans erreur ;  2. chaque écran connu de show() ;  3. création d'un morceau, rechargement, il est toujours là ;
  4. grille d'accords (éditeur + plein écran) et éditeur de diagramme ;  5. hors ligne : l'appli s'ouvre depuis le cache.
Usage : python3 tests/smoke.py [dossier]   (dossier = beta par défaut ; « . » pour la version publique)
Prérequis (CI seulement, rien n'est publié avec l'appli) : pip install playwright && python3 -m playwright install chromium
En local avec Chrome déjà installé : SMOKE_CHANNEL=chrome python3 tests/smoke.py"""
import os, sys, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
DOSSIER = os.path.normpath(os.path.join(R, sys.argv[1] if len(sys.argv) > 1 else "beta"))
ABC = "X:1\nT:Test fumée\nR:reel\nM:4/4\nL:1/8\nK:D\n|:dB|A2FA dAFA|B2GB dBGB|A2FA dAFA|BAGF E2dB:|\n"
# Erreurs attendues quand le réseau vers Supabase est coupé : elles ne comptent pas.
BRUIT = ("Failed to load resource", "net::ERR_", "ERR_INTERNET_DISCONNECTED", "Failed to fetch", "Load failed", "NetworkError")
err, etape = [], ["démarrage"]

class Calme(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serveur():
    "Petit serveur local du dossier, sur un port libre."
    h = functools.partial(Calme, directory=DOSSIER)
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h); s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, f"http://127.0.0.1:{s.server_address[1]}/"

def note(msg):
    if not any(b in msg for b in BRUIT): err.append(f"[{etape[0]}] {msg}")

def pret(page):
    page.wait_for_function("typeof show==='function' && typeof S==='object' && !!document.getElementById('v')", timeout=20000)
    page.wait_for_timeout(1200)

def main():
    srv, url = serveur()
    with sync_playwright() as p:
        nav = p.chromium.launch(channel=os.environ.get("SMOKE_CHANNEL") or None)
        ctx = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", service_workers="allow")
        # Pas de vrai serveur : Supabase, statistiques et gros catalogue coupés.
        ctx.route("**/*.supabase.co/**", lambda r: r.abort())
        ctx.route("**/tunes.json*", lambda r: r.abort())
        ctx.add_init_script("try{localStorage.getItem('tc_welcome')||localStorage.setItem('tc_welcome','1');localStorage.setItem('tc_nostat','1')}catch(e){}")
        page = ctx.new_page()
        page.on("pageerror", lambda e: note(f"plantage : {e}"))
        page.on("console", lambda m: m.type == "error" and note(f"console : {m.text}"))

        etape[0] = "ouverture"; page.goto(url); pret(page)
        print(f"  ✓ ouverture ({page.evaluate('APPV')}, {page.evaluate('APPL')})")

        etape[0] = "écrans"; avant = len(err)
        ecrans = page.evaluate(r"""(()=>{const s=show.toString(),i=s.indexOf('({'),j=s.indexOf('})[tab]',i);
            return [...s.slice(i,j).matchAll(/(\w+):\w+/g)].map(m=>m[1])})()""")
        if len(ecrans) < 10: err.append(f"[écrans] liste des écrans introuvable dans show() ({len(ecrans)})")
        for k in ecrans:
            etape[0] = f"écran {k}"
            r = page.evaluate("k=>{try{document.querySelectorAll('#gmod,#svmod,#dgmod').forEach(x=>x.remove());tab=k;show();return ''}catch(e){return String(e&&e.stack||e)}}", k)
            if r: err.append(f"[écran {k}] {r.splitlines()[0]}")
            page.wait_for_timeout(120)
        print(f"  {'✓' if len(err) == avant else '✗'} {len(ecrans)} écrans parcourus")

        etape[0] = "création d'un morceau"
        tid = page.evaluate("abc=>{const t=parse(abc)[0];t.added=Date.now();S.tunes.push(t);save();return String(t.id)}", ABC)
        page.reload(); pret(page)
        if not page.evaluate("id=>!!S.tunes.find(t=>String(t.id)===id)", tid): err.append("[création d'un morceau] morceau perdu après rechargement")
        else: print("  ✓ morceau créé, retrouvé après rechargement")

        etape[0] = "grille et diagramme"
        r = page.evaluate("""id=>{try{openGrid(id);const ok1=!!document.getElementById('gmod');document.getElementById('gmod')?.remove();
            openGridView(id);const ok2=!!document.getElementById('svmod');document.getElementById('svmod')?.remove();
            dgEditor({});const ok3=!!document.getElementById('dgmod');document.getElementById('dgmod')?.remove();
            return [ok1,ok2,ok3].join(',')}catch(e){return 'ERR '+(e&&e.stack||e)}}""", tid)
        if r != "true,true,true": err.append(f"[grille et diagramme] {r.splitlines()[0]} (éditeur de grille, plein écran, diagramme)")
        else: print("  ✓ grille (éditeur + plein écran) et diagramme")

        etape[0] = "hors ligne"
        page.evaluate("navigator.serviceWorker && navigator.serviceWorker.ready.then(()=>1)")
        page.reload(); pret(page)
        ctx.set_offline(True)
        page.reload(); pret(page)
        if not page.evaluate("document.getElementById('v').children.length>0"): err.append("[hors ligne] page vide sans réseau")
        else: print("  ✓ s'ouvre hors ligne depuis le cache")
        ctx.set_offline(False)
        nav.close()
    srv.shutdown()

if __name__ == "__main__":
    print(f"— test de fumée ({os.path.relpath(DOSSIER, R)}/)")
    main()
    if err:
        print(f"✗ {len(err)} problème(s) :"); [print("  ✗", e) for e in err]; sys.exit(1)
    print("✓ Test de fumée réussi.")
