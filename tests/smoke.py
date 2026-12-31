#!/usr/bin/env python3
"""Test de fumée de ReelMate : ouvre l'appli dans un navigateur sans écran et vérifie qu'elle ne plante pas.
Scénario (données fictives, aucun appel à Supabase) :
  1. ouverture sans erreur ;  2. chaque écran de l'appli ;  3. création d'un morceau, rechargement, il est toujours là ;
  4. grille d'accords (éditeur + plein écran), gestes dans l'éditeur (saisie, ajout de mesure, réglage), éditeur de diagramme et ses gestes (cases, nom automatique, favori), création d'une suite, éditeur de partition (note montée, enregistrée) partition plein écran, nouvelle chanson affichée en grand, groupe créé avec une tâche, élève créé avec un cours, setlist de groupe créée et ouverte en plein écran, onglets de la communauté, métronome et accordeur, import au dictaphone, recherche et réglage d'un morceau du catalogue, ajout d'un morceau en ABC, séance du jour, recherche dans l'aide, réglages, profils et compte, amis, boîte à retours, recherche globale, Aléatoire, corbeille et sauvegarde ;  5. hors ligne : l'appli s'ouvre depuis le cache.
Usage : python3 tests/smoke.py [dossier]   (dossier assemblé par tools/build.mjs, dist par défaut)
Prérequis (CI seulement, rien n'est publié avec l'appli) : pip install playwright && python3 -m playwright install chromium
En local avec Chrome déjà installé : SMOKE_CHANNEL=chrome python3 tests/smoke.py"""
import os, re, sys, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
DOSSIER = os.path.normpath(os.path.join(R, sys.argv[1] if len(sys.argv) > 1 else "dist"))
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
    page.wait_for_function("typeof ReelMate==='object' && !!document.getElementById('v')", timeout=20000)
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
        # Compte les verrous qui gardent l'écran allumé.
        ctx.add_init_script("""window.awakeLocks = 0;
            Object.defineProperty(navigator, 'wakeLock', {value: {request: async () => {
                window.awakeLocks++; const lock = new EventTarget(); lock.released = false;
                lock.release = async () => { if (!lock.released) { lock.released = true; window.awakeLocks--; } };
                return lock; }}})""")
        page = ctx.new_page()
        page.on("pageerror", lambda e: note(f"plantage : {e}"))
        page.on("console", lambda m: m.type == "error" and note(f"console : {m.text}"))

        etape[0] = "ouverture"; page.goto(url); pret(page)
        print(f"  ✓ ouverture ({page.evaluate('ReelMate.version.code')}, {page.evaluate('ReelMate.version.label')})")

        etape[0] = "écrans"; avant = len(err)
        ecrans = page.evaluate("ReelMate.app.navigation.listScreens()")
        if len(ecrans) < 10: err.append(f"[écrans] liste des écrans introuvable (ReelMate.app.navigation.listScreens) ({len(ecrans)})")
        for k in ecrans:
            etape[0] = f"écran {k}"
            r = page.evaluate("k=>{try{document.querySelectorAll('#gmod,#svmod,#dgmod').forEach(x=>x.remove());ReelMate.app.activeTab=k;ReelMate.app.showCurrentScreen();return ''}catch(e){return String(e&&e.stack||e)}}", k)
            if r: err.append(f"[écran {k}] {r.splitlines()[0]}")
            page.wait_for_timeout(120)
        print(f"  {'✓' if len(err) == avant else '✗'} {len(ecrans)} écrans parcourus")

        etape[0] = "création d'un morceau"
        tid = page.evaluate("abc=>{const t=ReelMate.parseAbc(abc)[0];t.added=Date.now();ReelMate.getCatalogue().tunes.push(t);ReelMate.saveCatalogue();return String(t.id)}", ABC)
        page.reload(); pret(page)
        if not page.evaluate("id=>!!ReelMate.getCatalogue().tunes.find(t=>String(t.id)===id)", tid): err.append("[création d'un morceau] morceau perdu après rechargement")
        else: print("  ✓ morceau créé, retrouvé après rechargement")

        etape[0] = "grille et diagramme"
        r = page.evaluate("""id=>{try{ReelMate.app.grids.openGridEditor(id);const ok1=!!document.getElementById('gmod');document.getElementById('gmod')?.remove();
            ReelMate.app.grids.openGridViewer(id);const ok2=!!document.getElementById('svmod');document.getElementById('svmod')?.remove();
            ReelMate.app.openDiagramEditor({});const ok3=!!document.getElementById('dgmod');document.getElementById('dgmod')?.remove();
            return [ok1,ok2,ok3].join(',')}catch(e){return 'ERR '+(e&&e.stack||e)}}""", tid)
        if r != "true,true,true": err.append(f"[grille et diagramme] {r.splitlines()[0]} (éditeur de grille, plein écran, diagramme)")
        else: print("  ✓ grille (éditeur + plein écran) et diagramme")

        etape[0] = "gestes dans l'éditeur de grilles"
        page.evaluate("id=>{const t=ReelMate.getCatalogue().tunes.find(x=>String(x.id)===id);t.grid={m:[['D'],['G'],['D'],['A']],k:4};ReelMate.saveCatalogue();ReelMate.app.activeTab='grid';ReelMate.app.showCurrentScreen()}", tid)
        page.wait_for_timeout(200)
        vu = page.evaluate("()=>document.getElementById('v').innerText.includes('Test')")
        G = [("id=>ReelMate.app.grids.openGridEditor(id)", 400), ("()=>document.querySelector('#gmod .grid-bar[data-bar=\"1\"]').click()", 200),
             ("()=>{const i=document.querySelector('#gmod .bar-line input');i.value='Em D';i.dispatchEvent(new Event('input',{bubbles:true}))}", 200),
             ("()=>[...document.querySelectorAll('#gmod .panel-tabs button')].find(b=>b.textContent.includes('Mesures')).click()", 200),
             ("()=>[...document.querySelectorAll('#gmod button')].find(b=>b.textContent.includes('Mesure à la fin')).click()", 200),
             ("()=>{const k=[...document.querySelectorAll('#gmod label')].find(l=>l.textContent.includes('Par ligne')).querySelector('select');k.value='8';k.dispatchEvent(new Event('change',{bubbles:true}))}", 200),
             ("()=>document.querySelector('#gmod [aria-label=\"Fermer\"]').click()", 300), ("()=>document.querySelector('.leave-dialog .p').click()", 400)]  # ✕ puis « 💾 Enregistrer »
        try:
            for js, w in G: page.evaluate(js, tid) if js.startswith("id") else page.evaluate(js); page.wait_for_timeout(w)
            r = page.evaluate("id=>{const g=ReelMate.getCatalogue().tunes.find(x=>String(x.id)===id).grid;return JSON.stringify([g.m[1],g.m.length,g.k,!!document.getElementById('gmod')])}", tid)
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if not vu: err.append("[gestes grilles] le morceau n'apparaît pas dans l'onglet Grilles")
        if r != '[["Em","D"],5,8,false]': err.append(f"[gestes grilles] attendu Em D, 5 mesures, 8 par ligne, éditeur fermé ; obtenu {r}")
        if vu and r == '[["Em","D"],5,8,false]': print("  ✓ grilles : onglet, saisie d'accords, ajout de mesure, réglage, enregistrement à la fermeture")

        etape[0] = "gestes dans l'éditeur de diagrammes"
        D = ["()=>ReelMate.app.openDiagramEditor({})", "()=>document.querySelector('#dgmod [data-dc=\"2:2\"]').click()", "()=>document.querySelector('#dgmod [data-dc=\"3:2\"]').click()",
             "()=>document.querySelector('#dgmod [data-dc=\"4:1\"]').click()", "()=>document.querySelector('#dgmod [data-ref=favorite]').click()", "()=>document.querySelector('#dgmod [data-ref=confirm]').click()"]
        try:
            for js in D: page.evaluate(js); page.wait_for_timeout(200)
            r = page.evaluate("()=>JSON.stringify([((ReelMate.getCatalogue().dgfav||{})[ReelMate.app.diagramInstrument]||[]).map(x=>x.n+' '+x.f),!!document.getElementById('dgmod')])")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[["Am/E 002210"],false]': err.append(f"[gestes diagrammes] attendu le favori « Am/E 002210 » et l'éditeur fermé ; obtenu {r}")
        else: print("  ✓ diagrammes : cases touchées, nom automatique (Am/E), favori, validation")

        etape[0] = "gestes dans l'onglet Suites"
        try:
            n0 = page.evaluate("()=>{document.querySelectorAll('#dgmod,#gmod,#svmod').forEach(x=>x.remove());const t=ReelMate.getCatalogue().tunes.find(x=>x.abc);window.__st=t&&t.title;ReelMate.app.activeTab='newset';ReelMate.app.showCurrentScreen();return ReelMate.getCatalogue().sets.length}")
            page.fill("#sq", page.evaluate("()=>window.__st||''")); page.wait_for_timeout(500)
            page.click(".found-tune-add"); page.wait_for_timeout(200)
            page.fill(".set-editor [data-ref=name]", "Suite du test"); page.click(".set-editor [data-ref=save]"); page.wait_for_timeout(400)
            r = page.evaluate(f"()=>JSON.stringify([ReelMate.getCatalogue().sets.length-{n0},(ReelMate.getCatalogue().sets.find(x=>x.name==='Suite du test')||{{}}).ids?.length||0,!!document.querySelector('#slist [data-set-index]')])")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[1,1,true]': err.append(f"[gestes suites] attendu une suite créée avec un morceau et visible dans la liste ; obtenu {r}")
        else: print("  ✓ suites : recherche d'un morceau, ajout, nom, enregistrement, liste")

        etape[0] = "gestes dans l'éditeur de partition"; c = ""
        try:
            page.evaluate("()=>{ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();const t=ReelMate.getCatalogue().tunes.find(x=>x.abc);window.__sc=[t.id,t.abc];ReelMate.app.openScoreEditor(t.id)}"); page.wait_for_timeout(600)
            for b in ["Note suivante", "Bécarre", "Ronde", "couleurs", "Copier", "Note suivante", "copie", "Enregistrer"]:
                if b == "copie":  # notes copiées : en violet, pendant qu'une autre est choisie
                    c += page.evaluate("()=>','+['#1e6fd9','#9b1fb5'].map(c=>!!document.querySelector(`.editor-paper [fill=\"${c}\"]`)).join()"); continue
                if b == "couleurs":  # mesure fausse : en rouge, sauf la note choisie, en bleu
                    c = page.evaluate("()=>['#1e6fd9','#d97706'].map(c=>!!document.querySelector(`.editor-paper [fill=\"${c}\"]`)).join()"); continue
                page.evaluate("b=>[...document.querySelectorAll('.score-editor button')].find(x=>x.getAttribute('aria-label')===b||x.textContent.trim()===b).click()", b); page.wait_for_timeout(250)
            page.wait_for_timeout(400)
            r = page.evaluate("()=>{const[id,a0]=window.__sc,t=ReelMate.getCatalogue().tunes.find(x=>String(x.id)===String(id));return JSON.stringify([!!t&&t.abc!==a0,!!document.querySelector('.score-editor')])}")
            page.evaluate("()=>{const t=ReelMate.getCatalogue().tunes.find(x=>x.abc);ReelMate.app.openFullScore(t.id)}"); page.wait_for_timeout(600)
            r += " " + page.evaluate("()=>String(!!document.querySelector('.full-score svg'))"); page.evaluate("()=>document.querySelector('.full-score .xb').click()")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,false] true' or c != 'true,true,true,true': err.append(f"[gestes partition] attendu une note changée puis enregistrée, et la partition plein écran dessinée ; note bleue, mesure orange et note copiée violette ; obtenu {r} {c}")
        else: print("  ✓ partitions : note choisie, changée, enregistrée ; plein écran dessiné")

        etape[0] = "gestes dans l'onglet Chansons"
        try:
            page.evaluate("()=>{ReelMate.app.activeTab='songs';ReelMate.app.showCurrentScreen()}"); page.wait_for_timeout(300)
            page.click(".songs-new"); page.wait_for_timeout(300)
            paroles = [{"trackName": "Chanson du test", "artistName": "Essai", "plainLyrics": "La la la, premier vers\n" * 10}]
            page.route("https://lrclib.net/**", lambda route: route.fulfill(json=paroles, headers={"Access-Control-Allow-Origin": "*"}))
            page.fill(".new-song-title input", "Chanson du test"); page.click(".new-song-create")
            page.click(".lyrics-version-choose", timeout=8000); page.wait_for_selector("#sgfs", timeout=5000)
            page.evaluate("()=>document.getElementById('sgfs').remove()")
            r = page.evaluate("()=>{const g=ReelMate.getCatalogue().songs.find(x=>x.title==='Chanson du test');if(!g)return 'absente';g.ltx='[D]Paroles [G]du test';ReelMate.saveCatalogue();ReelMate.app.openSongView(g);const ok=!!document.querySelector('#sgfs .lyrics-word');document.getElementById('sgfs')?.remove();return JSON.stringify([ok,[...document.querySelectorAll('#v .tct')].some(e=>e.textContent===g.title)])}")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,true]': err.append(f"[gestes chansons] attendu une chanson créée, listée et affichée en grand ; obtenu {r}")
        else: print("  ✓ chansons : nouvelle chanson, titre, liste, paroles en grand")

        etape[0] = "impression d'une chanson"
        try:  # imprimée depuis une page à part : sur iPhone, un échange avec le serveur ferait attendre l'impression sans rien dire
            page.evaluate("()=>{window.__imp=0;window.print=()=>{window.__imp++};const c=[...document.querySelectorAll('#v .rc,#v .card')].filter(e=>e.textContent.includes('Chanson du test')).pop();c.querySelector('[data-ref=more]').click()}"); page.wait_for_timeout(300)
            page.evaluate("()=>[...document.querySelectorAll('.action-sheet button')].find(b=>b.textContent.includes('Exporter')).click()"); page.wait_for_timeout(200)
            page.evaluate("()=>[...document.querySelectorAll('.action-sheet button')].find(b=>b.textContent.includes('Paroles : imprimer')).click()"); page.wait_for_timeout(400)
            page.evaluate("()=>document.querySelector('.print-dialog [data-ref=print]').click()"); page.wait_for_timeout(600)
            r = page.evaluate("()=>{const d=document.querySelector('.print-frame')?.contentDocument;return JSON.stringify([!!d?.querySelector('canvas.printed-sheet'),(d?.querySelector('style')?.textContent||'').includes('.printed-sheet'),window.__imp])}")
            page.evaluate("()=>document.querySelector('.print-dialog [data-ref=close]').click()")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,true,0]': err.append(f"[impression] attendu la feuille et son style dans une page à part, sans imprimer l'appli elle-même ; obtenu {r}")
        else: print("  ✓ impression : chanson préparée dans une page à part")

        etape[0] = "page d'accès de ReelMate Band"
        page.goto(url + "band/"); pret(page)
        r = page.evaluate("()=>[!!document.querySelector('.access-card'),getComputedStyle(document.getElementById('tbar')).display,document.title]")
        if not r[0] or r[1] != "none" or "Band" not in r[2]: err.append(f"[accès] attendu la page d'accès sans barre du bas ; obtenu {r}")
        else: print("  ✓ ReelMate Band : fermée à qui n'y a pas droit, avec sa page d'accès")

        etape[0] = "gestes dans ReelMate Band"
        try:
            page.evaluate("()=>{ReelMate.app.roles.setRole(ReelMate.app.getMyId(),{beta:1});ReelMate.app.activeTab='band';ReelMate.app.showCurrentScreen()}"); page.wait_for_timeout(300)
            page.fill("#bdn", "Groupe du test"); page.click("#bdc"); page.wait_for_timeout(300)
            page.evaluate("()=>{ReelMate.app.activeTab='bdt';ReelMate.app.showCurrentScreen()}"); page.wait_for_timeout(200)
            page.fill("#bdtx", "Tâche du test"); page.click("#bdta"); page.wait_for_timeout(300)
            r = page.evaluate("()=>{const L=(ReelMate.getCatalogue().bands||[]).find(x=>x.name==='Groupe du test');const ok=JSON.stringify([!!L,L?L.todo.map(x=>x.tx):null,document.getElementById('v').innerText.includes('Tâche du test')]);if(L)ReelMate.getCatalogue().bands.splice(ReelMate.getCatalogue().bands.indexOf(L),1);ReelMate.app.roles.setRole(ReelMate.app.getMyId(),undefined);ReelMate.saveCatalogue();ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();return ok}")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,["Tâche du test"],true]': err.append(f"[gestes groupe] attendu un groupe créé avec une tâche visible ; obtenu {r}")
        else: print("  ✓ groupe : création du groupe, ajout d'une tâche, affichage")

        etape[0] = "gestes dans ReelMate Teach"
        page.goto(url + "teach/"); pret(page)
        try:
            page.evaluate("()=>{ReelMate.app.roles.setRole(ReelMate.app.getMyId(),{beta:1});ReelMate.app.activeTab='crs';ReelMate.app.showCurrentScreen()}"); page.wait_for_timeout(300)
            page.click("#v [data-ref=add]"); page.fill(".teach-new-name", "Élève du test"); page.click(".teach-dialog [data-ref=create]"); page.wait_for_timeout(300)
            page.click("[data-ref=newLesson]"); page.wait_for_timeout(300)
            page.fill(".teach-dialog [data-ref=name]", "Cours du test"); page.click(".teach-dialog [data-ref=save]"); page.wait_for_timeout(300)
            r = page.evaluate("()=>{const L=(ReelMate.getCatalogue().studs||[]).find(x=>x.name==='Élève du test');const ok=JSON.stringify([!!L,L?L.les.map(x=>x.ti):null,document.getElementById('v').innerText.includes('Cours du test')]);if(L)ReelMate.getCatalogue().studs.splice(ReelMate.getCatalogue().studs.indexOf(L),1);ReelMate.app.closeTeachingSheet();ReelMate.app.roles.setRole(ReelMate.app.getMyId(),undefined);ReelMate.saveCatalogue();ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();return ok}")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,["Cours du test"],true]': err.append(f"[gestes enseignement] attendu un élève créé avec un cours visible ; obtenu {r}")
        else: print("  ✓ enseignement : nouvel élève, nouveau cours, affichage")

        etape[0] = "exporter un morceau"
        try:  # menu commun à tous les exports, puis lien pour quelqu'un sans compte
            page.goto(url); pret(page)
            page.evaluate("()=>{const t={id:'exp1',title:'Morceau exporté',rhythm:'reel',key:'G maj',abc:'X:1\\nT:Morceau exporté\\nM:4/4\\nL:1/8\\nK:G\\nG8|'};ReelMate.app.share.openTuneExport(t)}"); page.wait_for_timeout(200)
            menu = page.locator(".action-sheet .action").count()
            page.locator(".action-sheet .action", has_text="Partager dans ReelMate").click()
            page.wait_for_function("()=>!document.querySelector('.share-dialog [data-ref=link]').disabled", timeout=5000)
            page.click(".share-dialog [data-ref=qrCode]"); page.wait_for_selector(".share-qr-image > :visible", timeout=5000)
            page.click(".share-dialog [data-ref=close]"); r = menu
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != 5: err.append(f"[exporter] attendu 5 choix, un lien et un QR code ; obtenu {r}")
        else: print("  ✓ exporter : menu commun, lien et QR code")

        etape[0] = "gestes dans les setlists du groupe"
        page.goto(url + "band/"); pret(page)
        try:
            page.evaluate("()=>{const a=ReelMate.app,c=ReelMate.getCatalogue();a.roles.setRole(a.getMyId(),{beta:1});(c.bands??=[]).push({band:1,name:'Groupe setlist',ev:[],todo:[],songs:[{id:'gs1',title:'Chanson du groupe au titre bien trop long pour tenir sur une seule ligne, même sur un très grand écran de spectacle',ctx:[]}],sl:[]});a.updateBandView({c:c.bands.length-1,l:null,lp:null});a.activeTab='bds';a.showCurrentScreen()}"); page.wait_for_timeout(300)
            page.fill("#v [data-ref=newName]", "Setlist du test"); page.click("#v [data-ref=create]"); page.wait_for_timeout(300)
            page.click("#v [data-ref=add]"); page.click(".band-picker [data-ref=add]"); page.click(".band-picker [data-ref=done]"); page.wait_for_timeout(300)
            page.click("#v [data-ref=validate]"); page.wait_for_timeout(300)
            page.click("#v [data-ref=propose]"); page.wait_for_timeout(300)
            page.click("#v [data-ref=add]"); page.click(".band-picker [data-ref=note]"); page.wait_for_timeout(300)
            page.click("#v [data-ref=send]"); page.wait_for_timeout(300)
            avant = page.evaluate("()=>ReelMate.getCatalogue().bands.find(b=>b.name==='Groupe setlist').sls[0].items.map(x=>x.k).join('')")
            page.click(".band-proposal-card [data-ref=open]"); page.wait_for_timeout(300)
            page.click("#v [data-ref=adopt]"); page.wait_for_timeout(300)
            page.evaluate("()=>document.querySelector('#v [data-ref=fullScreen]').click()"); page.wait_for_timeout(300)
            if page.evaluate("awakeLocks") != 1: raise RuntimeError("l'écran s'éteint pendant la setlist en plein écran")
            page.select_option(".setlists-full-screen [data-ref=names]", "line"); page.wait_for_timeout(200)
            page.click(".setlists-full-screen [data-ref=export]"); page.wait_for_timeout(300)
            if page.locator(".paper-preview canvas").count() != 1: raise RuntimeError("aperçu du PDF absent")
            ecran, papier = [page.locator(f"{x} .setlists-page-names").all_inner_texts() for x in (".setlists-full-screen", ".setlist-paper")]
            if "…" not in "".join(ecran) or ecran != papier: raise RuntimeError(f"titres coupés autrement sur le papier : {ecran} / {papier}")
            page.select_option(".setlist-output [data-ref=names]", "")
            page.click(".setlist-output [data-ref=close]")
            r = page.evaluate("()=>{const a=ReelMate.app,c=ReelMate.getCatalogue(),b=c.bands.find(x=>x.name==='Groupe setlist'),s=b.sls[0];const ok=JSON.stringify([s.items.map(x=>x.k).join(''),s.hist.length,!!s.ok,!!document.querySelector('.setlists-full-screen')]);document.querySelector('.setlists-full-screen')?.remove();c.bands.splice(c.bands.indexOf(b),1);a.updateBandView({c:0,l:null});a.roles.setRole(a.getMyId(),undefined);ReelMate.saveCatalogue();a.activeTab='cat';a.showCurrentScreen();return ok}")
            r = avant + " " + r
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != 'c ["ct",2,true,true]': err.append(f"[gestes setlists] attendu une setlist du groupe validée, puis changée par une proposition adoptée ; obtenu {r}")
        else: print("  ✓ setlists du groupe : créée, validée, proposition adoptée, ancienne version gardée, plein écran")

        etape[0] = "gestes dans les comptes du groupe"
        try:
            page.evaluate("()=>{const a=ReelMate.app,c=ReelMate.getCatalogue();a.roles.setRole(a.getMyId(),{beta:1});(c.bands??=[]).push({band:1,name:'Groupe comptes',ev:[],todo:[],songs:[],sl:[],mus:[{id:'A'},{id:'B'}]});a.updateBandView({c:c.bands.length-1,l:null,lp:null});a.activeTab='bdm';a.showCurrentScreen()}"); page.wait_for_timeout(300)
            page.click("#v [data-ref=start]"); page.fill(".band-dialog [data-ref=amount] >> nth=0", "70"); page.fill(".band-dialog [data-ref=amount] >> nth=1", "50"); page.click(".band-dialog [data-ref=save]"); page.wait_for_timeout(300)
            page.click("#v [data-ref=split]"); page.click(".band-dialog [data-ref=confirm]"); page.wait_for_timeout(300)
            r = page.evaluate("()=>{const a=ReelMate.app,c=ReelMate.getCatalogue(),b=c.bands.find(x=>x.name==='Groupe comptes');const ok=JSON.stringify([b.fr.length,b.frd.length,b.frd[0].t.map(x=>x.due)]);c.bands.splice(c.bands.indexOf(b),1);a.updateBandView({c:0,l:null});a.roles.setRole(a.getMyId(),undefined);ReelMate.saveCatalogue();a.activeTab='cat';a.showCurrentScreen();return ok}")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[2,1,[2000,0]]': err.append(f"[gestes comptes] attendu deux totaux de départ puis une répartition 20 € / 0 € ; obtenu {r}")
        else: print("  ✓ comptes du groupe : totaux de départ, répartition, historique")

        page.goto(url); pret(page)
        etape[0] = "onglets de la communauté (hors connexion)"
        try:
            r = page.evaluate("async()=>{const o=[];for(const t of ['mus','ses','agd','inb']){ReelMate.app.activeTab=t;ReelMate.app.showCurrentScreen();await new Promise(z=>setTimeout(z,300));o.push(document.getElementById('v').innerText.trim().length>20)}ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();return JSON.stringify(o)}")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,true,true,true]': err.append(f"[communauté] attendu les 4 onglets (Musiciens, Sessions, Agenda, Messages) affichés ; obtenu {r}")
        else: print("  ✓ communauté : Musiciens, Sessions, Agenda, Messages s'affichent")

        etape[0] = "gestes dans le métronome et l'accordeur"
        try:
            page.evaluate("()=>{ReelMate.app.activeTab='met';ReelMate.app.showCurrentScreen()}"); page.wait_for_timeout(300)
            b0 = page.evaluate("()=>+document.querySelector('.metronome-number').textContent"); page.click("[data-ref=faster]"); page.click("[data-ref=faster]"); page.wait_for_timeout(200)
            r = page.evaluate(f"()=>{{const a=JSON.parse(localStorage.tc_met).bpm-{b0};ReelMate.app.activeTab='tun';ReelMate.app.showCurrentScreen();const ok=!!document.querySelector('.tuner-needle')&&!!document.querySelector('[data-ref=tuning]');localStorage.removeItem('tc_met');ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();return JSON.stringify([a>0,ok])}}")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,true]': err.append(f"[outils] attendu le tempo augmenté et l'accordeur affiché ; obtenu {r}")
        else: print("  ✓ outils : tempo du métronome augmenté, accordeur affiché")

        etape[0] = "import d'un fichier audio au dictaphone"
        try:
            r = page.evaluate("""async()=>{ReelMate.app.activeTab='dic';ReelMate.app.showCurrentScreen();const sr=22050,n=sr,x=new Int16Array(n);for(let i=0;i<n;i++)x[i]=Math.round(9000*Math.sin(2*Math.PI*440*i/sr));
              const h=new DataView(new ArrayBuffer(44)),w=(o,t)=>{for(let k=0;k<t.length;k++)h.setUint8(o+k,t.charCodeAt(k))};w(0,'RIFF');h.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,sr,true);h.setUint32(28,sr*2,true);h.setUint16(32,2,true);h.setUint16(34,16,true);w(36,'data');h.setUint32(40,n*2,true);
              const f=new DataTransfer();f.items.add(new File([h.buffer,x.buffer],'Son du test.wav',{type:'audio/wav'}));const c=document.querySelector('#v .record-panel input[type=file]');c.files=f.files;c.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(z=>setTimeout(z,1500));
              const r=(await ReelMate.app.recorder.listRecordings()).find(y=>y.name==='Son du test'),vu=!!document.querySelector('.recording-player canvas')&&document.getElementById('v').innerText.includes('Son du test');if(r)await ReelMate.app.recorder.deleteRecording(r.id);ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();return JSON.stringify([!!r,r?Math.round(r.dur):0,vu])}""")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        try: page.evaluate("()=>{if(ReelMate.app.activeTab!=='cat'){ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen()}}")
        except Exception: pass
        if r != '[true,1,true]': err.append(f"[dictaphone] attendu un fichier audio importé (1 s), ouvert dans le lecteur et visible dans la liste ; obtenu {r}")
        else: print("  ✓ dictaphone : import d'un fichier audio, durée, lecteur, liste")

        etape[0] = "gestes dans le catalogue"
        try:
            r = page.evaluate("""async()=>{ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();const t=ReelMate.getCatalogue().tunes.find(x=>x.abc&&!x.learn);if(!t)return 'aucun';const d0=t.diff;
              const q=document.getElementById('q');q.value=t.title;q.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(z=>setTimeout(z,400));
              const vu=document.getElementById('list').innerText.includes(t.title);ReelMate.app.openTuneId=t.id;ReelMate.app.drawTuneList();await new Promise(z=>setTimeout(z,300));
              [...document.querySelectorAll('#list button')].find(b=>b.textContent.trim()==='Infos')?.click();await new Promise(z=>setTimeout(z,300));
              document.querySelector('[data-diff="3"]')?.click();await new Promise(z=>setTimeout(z,300));const ok=t.diff===3;
              t.diff=d0;if(d0==null)delete t.diff;ReelMate.saveCatalogue();ReelMate.app.openTuneId=null;q.value='';ReelMate.app.catalogFilters.q='';ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();return JSON.stringify([vu,ok])}""")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,true]': err.append(f"[catalogue] attendu un morceau trouvé par la recherche, ouvert, et sa difficulté changée ; obtenu {r}")
        else: print("  ✓ catalogue : recherche, morceau ouvert, difficulté changée")

        etape[0] = "lecture à partir de la note touchée"
        try:
            page.evaluate("""async()=>{const t=ReelMate.getCatalogue().tunes.find(x=>x.abc&&!x.learn),q=document.getElementById('q');q.value=t.title;q.dispatchEvent(new Event('input',{bubbles:true}));
              await new Promise(z=>setTimeout(z,400));ReelMate.app.openTuneId=t.id;ReelMate.app.drawTuneList();await new Promise(z=>setTimeout(z,400))}""")
            page.locator("[data-open-score] .abcjs-note").nth(5).dispatch_event("click", timeout=5000); page.wait_for_timeout(500)
            r = page.evaluate("""()=>{const p=document.querySelector('#list [data-a="play"]').dataset.pl,n=[...document.querySelectorAll('[data-open-score] .abcjs-note')].findIndex(x=>x.classList.contains('hl'));
              ReelMate.stopPlayback();ReelMate.app.openTuneId=null;document.getElementById('q').value='';ReelMate.app.catalogFilters.q='';ReelMate.app.showCurrentScreen();return JSON.stringify([p==='1',n>=4])}""")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,true]': err.append(f"[note touchée] attendu la lecture lancée à partir de la note ; obtenu {r}")
        else: print("  ✓ partition : la lecture part de la note touchée")

        etape[0] = "ajout d'un morceau en ABC"
        try:
            r = page.evaluate("""async()=>{ReelMate.app.activeTab='add';ReelMate.app.showCurrentScreen();const n0=ReelMate.getCatalogue().tunes.length;document.querySelector('[data-ref=abc]').value='X:1\\nT:Morceau du test\\nR:reel\\nM:4/4\\nL:1/8\\nK:Dmaj\\nABcd efge|';
              document.querySelector('button[data-ref=add]').click();await new Promise(z=>setTimeout(z,500));const t=ReelMate.getCatalogue().tunes.find(x=>x.title==='Morceau du test');
              const r=[!!t,ReelMate.getCatalogue().tunes.length-n0,t?t.rhythm:null];if(t){ReelMate.getCatalogue().tunes=ReelMate.getCatalogue().tunes.filter(x=>x!==t);ReelMate.saveCatalogue()}ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();return JSON.stringify(r)}""")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,1,"reel"]': err.append(f"[ajouter] attendu un morceau ABC ajouté au catalogue ; obtenu {r}")
        else: print("  ✓ ajouter : morceau ABC ajouté au catalogue")

        etape[0] = "séance du jour (révision)"
        try:
            r = page.evaluate("""async()=>{const sv=JSON.stringify([ReelMate.getCatalogue().rvs||null,ReelMate.getCatalogue().rvlog||null]);const t=ReelMate.getCatalogue().tunes.find(x=>x.abc&&!x.draft&&!x.priv0);if(!t)return 'aucun';const l0=t.learn,rv0=t.rv;t.learn=1;
              ReelMate.app.activeTab='rev';ReelMate.app.showCurrentScreen();[...document.querySelectorAll('#v button')].find(b=>b.textContent.includes('Autre séance')).click();await new Promise(z=>setTimeout(z,300));const b=document.querySelector('[data-tune="'+t.id+'"] [data-ref="played"]');if(b)b.click();await new Promise(z=>setTimeout(z,300));
              const ok=!!(t.rv&&t.rv.n>=1)&&document.getElementById('vt').textContent.includes('Séance du jour');
              if(l0==null)delete t.learn;else t.learn=l0;if(rv0==null)delete t.rv;else t.rv=rv0;const [a,b2]=JSON.parse(sv);if(a)ReelMate.getCatalogue().rvs=a;else delete ReelMate.getCatalogue().rvs;if(b2)ReelMate.getCatalogue().rvlog=b2;else delete ReelMate.getCatalogue().rvlog;ReelMate.saveCatalogue();ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();return JSON.stringify([!!b,ok])}""")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,true]': err.append(f"[révision] attendu un morceau marqué « joué » dans la séance du jour ; obtenu {r}")
        else: print("  ✓ révision : morceau marqué « joué » dans la séance du jour")

        etape[0] = "recherche dans l'aide"
        try:
            r = page.evaluate("""async()=>{ReelMate.app.activeTab='help';ReelMate.app.showCurrentScreen();const q=document.querySelector('.help-search input');q.value='grille';q.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(z=>setTimeout(z,300));
              const n=document.querySelectorAll('#v .help-question').length,q0=document.querySelector('#v .help-question'),id=q0?.dataset.question,on=()=>document.querySelector('#v [data-question="'+id+'"]')?.parentElement.classList.contains('on'),w0=on();q0?.click();await new Promise(z=>setTimeout(z,200));const o=!!q0&&on()===!w0;
              ReelMate.app.activeTab='inst';ReelMate.app.showCurrentScreen();const ins=!!document.querySelector('#v .install-qr');ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();return JSON.stringify([n>0,o,ins])}""")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,true,true]': err.append(f"[aide] attendu des réponses pour « grille », une rubrique ouverte ou refermée au toucher et l'écran Installer ; obtenu {r}")
        else: print("  ✓ aide : recherche « grille », rubrique ouverte ou refermée ; écran Installer")

        etape[0] = "réglages, profils et compte"
        try:
            r = page.evaluate("""async()=>{const w=ms=>new Promise(z=>setTimeout(z,ms));document.getElementById('gear').click();await w(200);const mo=!document.getElementById('menu').hidden;
              document.querySelector('[data-stg="cpt"]')?.click();await w(150);document.getElementById('stgx')?.click();
              const lus=()=>JSON.parse(localStorage.sessioncat_pr||'{"list":[]}').list,avant=localStorage.sessioncat_pr;document.getElementById('prof').click();await w(200);document.querySelector('.profiles-new-name').value='Profil du test';document.querySelector('.profiles-create').click();await w(300);
              const p=lus().find(x=>x.name==='Profil du test');document.querySelector('.profiles-dialog [aria-label="Fermer"]').click();
              if(avant==null)delete localStorage.sessioncat_pr;else localStorage.sessioncat_pr=avant;
              ReelMate.app.openAccountDialog();await w(300);const a=document.querySelector('.account-dialog'),ac=!!a?.querySelector('input[type=email]');a?.querySelector('[aria-label="Fermer"]').click();ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();return JSON.stringify([mo,!!p,!lus().some(x=>x.name==='Profil du test'),ac])}""")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,true,true,true]': err.append(f"[réglages] attendu le menu ouvert, un profil créé puis retiré, la fenêtre du compte ; obtenu {r}")
        else: print("  ✓ réglages : menu, profil créé puis retiré, fenêtre du compte")

        etape[0] = "amis (sans compte)"
        try:
            r = page.evaluate("""async()=>{const f=await ReelMate.app.loadFriends(true);const b=ReelMate.app.createFriendButtons('u9');return JSON.stringify([!!f,ReelMate.app.getFriendStatus('u9'),ReelMate.app.canSeeCatalogue('u9'),b,ReelMate.app.getReceivedRequests().length,typeof ReelMate.app.mountFriendRequests==='function'])}""")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,"f",true,"",0,true]': err.append(f"[amis] attendu les fonctions des amis sans compte (état par défaut, pas de bouton) ; obtenu {r}")
        else: print("  ✓ amis : fonctions présentes, état sans compte")

        etape[0] = "boîte à retours et outils d'administration"
        try:
            r = page.evaluate("""async()=>{ReelMate.app.openFeedbackForm();await new Promise(z=>setTimeout(z,200));const f=document.querySelector('.admin-feedback'),o=!!f?.querySelector('textarea');f?.querySelector('[aria-label="Fermer"]').click();
              return JSON.stringify([o,typeof ReelMate.app.countUse,typeof ReelMate.app.drawAdminMenu,typeof ReelMate.app.sendErrors,!!document.querySelector('.admin-feedback'),ReelMate.app.isAdministrator()])}""")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,"function","function","function",false,false]': err.append(f"[admin] attendu la boîte à retours et les fonctions d'administration (sans droits) ; obtenu {r}")
        else: print("  ✓ admin : boîte à retours ouverte, fonctions d'administration présentes (sans droits)")

        etape[0] = "recherche globale, Aléatoire, corbeille"
        try:
            r = page.evaluate("""async()=>{const w=ms=>new Promise(z=>setTimeout(z,ms));document.getElementById('gsr').click();await w(150);const q=document.querySelector('.search-input');q.value=ReelMate.getCatalogue().tunes[0].title.slice(0,5);q.dispatchEvent(new Event('input',{bubbles:true}));await w(400);
              const g=document.querySelectorAll('.search-result').length;document.querySelector('.search-result').click();await w(400);const op=!!document.querySelector('.card.tc[data-id="'+ReelMate.getCatalogue().tunes[0].id+'"]');ReelMate.app.catalogFilters.q='';
              ReelMate.app.activeTab='rnd';ReelMate.app.showCurrentScreen();await w(150);document.querySelector('[data-tab="set"]')?.click();document.querySelector('[data-ref="drawSet"]')?.click();await w(200);const rn=document.querySelectorAll('[data-ref="setResult"] [data-tr]').length;
              ReelMate.app.activeTab='pbin';ReelMate.app.showCurrentScreen();await w(300);const pb=document.getElementById('v').innerText.includes('Corbeille');document.getElementById('bkopen').click();await w(150);const bp=document.querySelector('.backup-panel'),bk=!!bp?.querySelector('[data-ref=save]');bp?.querySelector('[data-ref=close]')?.click();
              ReelMate.stopPlayback();ReelMate.app.activeTab='cat';ReelMate.app.showCurrentScreen();return JSON.stringify([g>0,op,rn>0,pb,bk])}""")
        except Exception as e: r = "ERR " + str(e).splitlines()[0]
        if r != '[true,true,true,true,true]': err.append(f"[outils] attendu des résultats de recherche, le morceau touché ouvert même si son groupe est replié, un tirage aléatoire, la corbeille et la sauvegarde ; obtenu {r}")
        else: print("  ✓ recherche globale, tirage aléatoire, corbeille, fenêtre Sauvegarde")

        etape[0] = "Live et couleurs"
        r = page.evaluate("""async()=>{const w=ms=>new Promise(z=>setTimeout(z,ms));const q=s=>document.querySelector(s);const theme=()=>document.documentElement.dataset.theme||'auto';
          const c=ReelMate.getCatalogue();const list={id:'essai-live',name:'Essai',items:[{k:'t',title:'Un'},{k:'c',title:'Deux',uid:'el1'}]};
          const pages=()=>q('.live-pages');const at=()=>Math.round(pages().scrollLeft/pages().clientWidth);
          ReelMate.app.openLive(list);await w(200);const start=q('.live-setup [data-ref=start]');if(!start)return 'pas de réglages';start.click();await w(200);
          const press=t=>q('.live-leave').dispatchEvent(new PointerEvent(t,{bubbles:true,isPrimary:true}));press('pointerdown');await w(100);press('pointerup');q('.live-leave').click();await w(900);
          const staysOpen=!!pages()&&document.querySelectorAll('.live-stage button').length===1;q('.live-line').click();await w(200);const isOnTitle=!pages().children[at()].matches('.live-summary');
          pages().children[at()].click();await w(200);const isBack=pages().children[at()].matches('.live-summary');
          const escape=()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));escape();await w(100);const isOnSettings=!!q('.live-setup');escape();await w(100);const isClosed=!q('.live');
          ReelMate.app.openLive(list,{isReady:true});await w(200);const isDirect=!!q('.live-stage')&&!q('.live-setup');press('pointerdown');await w(900);const isHeld=!q('.live-stage')&&!!q('.live-setup');await w(100);escape();await w(100);
          const before=theme();ReelMate.app.setlistTools.openFullScreen(list);await w(200);const first=theme();q('[data-stage-theme]').click();await w(100);const second=theme();
          q('[data-stage-theme]').click();q('.setlists-full-screen [data-ref=close]').click();await w(100);
          return JSON.stringify([staysOpen&&isHeld,isOnTitle,isBack,isOnSettings,isClosed,isDirect,first!==second,theme()===before])}""")
        if r != '[true,true,true,true,true,true,true,true]': err.append(f"[Live et couleurs] attendu une scène avec son seul ✕, qui ne répond que si on le tient, un titre ouvert, le retour à la setlist, puis aux réglages, la fermeture, le lancement direct, le changement clair / sombre et l'appli inchangée ; obtenu {r}")
        else: print("  ✓ Live : réglages, scène sans bouton, titre, retour à la setlist ; bouton clair / sombre")

        etape[0] = "source d'une version"
        r = page.evaluate("""async()=>{const w=ms=>new Promise(z=>setTimeout(z,ms));const q=s=>document.querySelector(s);
          const tune={id:'essai-source',title:'Air de la source',rhythm:'reel',key:'D maj',abc:'X:1\\nT:Air\\nM:4/4\\nL:1/8\\nK:D\\nDEFG|',vs:{k:'d',a:'Trio',t:'Album',n:'3'}};
          const {tunes}=ReelMate.getCatalogue();tunes.push(tune);ReelMate.app.goToTab('cat');await w(300);
          for(const g of document.querySelectorAll('#list *'))if(g.children.length===0&&g.textContent==='reel'){g.click();break}
          await w(200);q('[data-id="essai-source"] .tcx')?.click();await w(400);
          const text=q('.tune-source')?.textContent||'';q('.tune-source button')?.click();await w(200);
          q('.source-window [data-kind=m]')?.click();const who=q('.source-window [data-ref=who]');if(!who)return 'pas de fenêtre : '+text;
          who.value='Anna';who.dispatchEvent(new Event('input'));q('.source-window [data-ref=save]').click();await w(200);
          const saved=JSON.stringify(tune.vs);tunes.splice(tunes.indexOf(tune),1);ReelMate.app.goToTab('cat');
          return JSON.stringify([/Trio – Album[^]*3/.test(text),saved==='{"k":"m","w":"Anna"}'])}""")
        if r != '[true,true]': err.append(f"[source d'une version] attendu la source sous la partition, puis un musicien enregistré ; obtenu {r}")
        else: print("  ✓ source d'une version : affichée, puis changée")

        etape[0] = "vidéos et rangement"
        r = page.evaluate("""async()=>{const w=ms=>new Promise(z=>setTimeout(z,ms));await ReelMate.app.showVideosScreen();await w(200);
          const hasVideos=!!document.querySelector('.video-new [data-ref=film]')&&!document.querySelector('.video-empty').hidden;
          const lesson=ReelMate.app.videos.createLessonVideos('essai');const hasButton=lesson.querySelectorAll('button').length===1;
          ReelMate.app.goToTab('dic');await w(500);const noBand=!document.querySelector('.band-bar');ReelMate.app.goToTab('cat');
          return JSON.stringify([hasVideos,hasButton,noBand])}""")
        if r != '[true,true,true]': err.append(f"[vidéos et rangement] attendu l'écran Vidéos, le bouton d'un cours, et pas de choix du groupe hors de Band ; obtenu {r}")
        else: print("  ✓ vidéos de cours ; dictaphone sans choix du groupe hors de Band")

        etape[0] = "Apprendre"
        r = page.evaluate("""async()=>{const w=ms=>new Promise(z=>setTimeout(z,ms));const q=s=>document.querySelector(s);const go=t=>ReelMate.app.goToTab(t);
          const tune={id:'essai-apprendre',title:'Air à travailler',rhythm:'reel',key:'D maj',learn:true,abc:'X:1\\nT:Air\\nM:4/4\\nL:1/8\\nK:D\\nDEFG|'};
          const {tunes}=ReelMate.getCatalogue();tunes.push(tune);go('apr');await w(300);
          const hasSteps=document.querySelectorAll('#v .action-list .action').length>=1;const isListed=[...document.querySelectorAll('.learn-tune b')].some(b=>b.textContent==='Air à travailler');
          const tabs=[...document.querySelectorAll('#vseg [data-sg]')].map(b=>b.dataset.sg).join();
          go('aud');await w(400);const isListening=!q('.record-panel')&&!!q('.recorder-link');go('vid');await w(300);const hasVideos=!!q('.video-new');
          tunes.splice(tunes.indexOf(tune),1);go('cat');return JSON.stringify([hasSteps,isListed,tabs,isListening,hasVideos])}""")
        if r != '[true,true,"apr,learn,aud,vid",true,true]': err.append(f"[Apprendre] attendu les étapes, le morceau à travailler, et les onglets S'entraîner, À apprendre, Audios et Vidéos ; obtenu {r}")
        else: print("  ✓ Apprendre : séance, morceau à travailler, audios et vidéos")

        etape[0] = "page pas à jour"
        # Juste après une publication : ancienne page, fichier disparu. L'appli doit se recharger une fois, toute seule.
        vieux = nav.new_context(service_workers="block"); vieux.route("**/*.supabase.co/**", lambda r: r.abort())
        page2 = vieux.new_page(); vues = []
        with open(os.path.join(DOSSIER, "index.html"), encoding="utf-8") as f:
            ancienne = f.read().replace("js/main.js", "js/disparu.js")
        def accueil(r):
            vues.append(r.request.url)
            if "maj=" in r.request.url: r.continue_()
            else: r.fulfill(body=ancienne, content_type="text/html; charset=utf-8")
        vieux.route(re.compile(r"/(\?[^/]*)?$"), accueil)
        page2.goto(url); page2.wait_for_url(url, timeout=8000); pret(page2)
        r = page2.evaluate("[document.getElementById('v').children.length>0,location.search,/APPV/.test(document.querySelector('meta[name=app-version]').content)]")
        maj = page2.evaluate("(async()=>await ReelMate.app.appUpdate.fetchLatestVersion()===ReelMate.version.code)()")
        if r != [True, "", True] or len(vues) != 2 or not maj: err.append(f"[page pas à jour] attendu un seul rechargement puis l'appli ; obtenu {r}, {len(vues)} chargement(s), version trouvée : {maj}")
        else: print("  ✓ page pas à jour : rechargée une fois, dernière version trouvée")
        vieux.close()

        etape[0] = "hors ligne"
        page.evaluate("navigator.serviceWorker && navigator.serviceWorker.ready.then(()=>1)")
        page.reload(); pret(page)
        ctx.set_offline(True)
        page.reload(); pret(page)
        if not page.evaluate("document.getElementById('v').children.length>0"): err.append("[hors ligne] page vide sans réseau")
        else: print("  ✓ s'ouvre hors ligne depuis le cache")
        ctx.set_offline(False)
        neuf = nav.new_context(service_workers="allow"); page3 = neuf.new_page()
        page3.goto(url); pret(page3); page3.evaluate("navigator.serviceWorker.ready.then(()=>1)")
        page3.reload(); pret(page3); neuf.set_offline(True)
        page3.goto(url + "band/"); pret(page3)
        print("  ✓ Band s'ouvre hors ligne, même jamais ouverte avant")
        neuf.set_offline(False); page3.goto("about:blank"); neuf.close()
        nav.close()
    srv.shutdown()

if __name__ == "__main__":
    print(f"— test de fumée ({os.path.relpath(DOSSIER, R)}/)")
    main()
    if err:
        print(f"✗ {len(err)} problème(s) :"); [print("  ✗", e) for e in err]; sys.exit(1)
    print("✓ Test de fumée réussi.")
