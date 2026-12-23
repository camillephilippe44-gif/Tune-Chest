# Migration de l'architecture de ReelMate

> **Terminée le 23/12/2026 (6.9 β55).** `js/legacy/` est supprimé ; les écrans ne passent plus par `window` mais par un registre (`js/bridges/registry.js`). Ce document reste comme historique : l'état actuel est dans [ARCHITECTURE.md](ARCHITECTURE.md).

> **Mise à jour du 22/12/2026.** Le code est maintenant dans `src/` (branches `beta` et `main`, [ADR 0006](adr/0006-branches-et-publication.md)) : lire `src/` partout où ce document dit `beta/`. Suite du plan, qui remplace les étapes 8 à 10 du §3.2 ([ADR 0007](adr/0007-code-lisible-et-compilation.md)) :
>
> | # | Étape | Terminé quand |
> |---|---|---|
> | **A** | Une branche par version, publication par GitHub Actions | le site est publié depuis `beta` et `main` |
> | **B** | Compilation (esbuild) : compression et *source maps* | fait le 22/12/2026 (6.9 β26) |
> | **C** | Écran pilote : `random/` (Aléatoire), réécrit selon l'ADR 0007 | fait le 22/12/2026 (6.9 β26, `tc-v606`), modèle validé : ADR 0007 acceptée |
> | **D** | Les autres écrans, un par un, du plus petit au plus gros (`scores/editor.js` et `grids/editor.js` à la fin) | aucun `.js` de `features/` ne contient de HTML ni de style. Faits : `trash/`, `search/`, `review/` (22/12/2026, 6.9 β27) ; `backup/`, `import/`, `help/`, `install/`, `friends/` (22/12/2026, 6.9 β28) ; `teach/`, `setlists/`, `tools/` (22/12/2026, 6.9 β30) ; `add/`, `settings/`, `admin/` (22/12/2026, 6.9 β31) ; `diagrams/`, `catalog/` (23/12/2026, 6.9 β33), `sets/` (23/12/2026, 6.9 β34), `songs/` (23/12/2026, 6.9 β35), `band/`, `link-player/` (23/12/2026, 6.9 β36), `free-sheet/` (23/12/2026, 6.9 β37), `scores/` (23/12/2026, 6.9 β38), `recorder/` (23/12/2026, 6.9 β39), `messages/` (23/12/2026, 6.9 β40), `musicians/` (23/12/2026, 6.9 β41), `sessions/` (23/12/2026, 6.9 β42), `grids/` (23/12/2026, 6.9 β43) : tous les écrans sont faits |
> | **E** | Le socle commun (`js/legacy/`), morceau par morceau | `js/legacy/` supprimé, pont `window` retiré. Faits : `06`, `07`, `13`, `14` et `99` (23/12/2026, 6.9 β44), devenus `navigation/`, `roles/`, `drawn-icons/`, `welcome/`, `startup/`, `tablature/`, `letter-index/`, `presence/`, `comfort/` ; `02` (23/12/2026, 6.9 β45), devenu `recognition/`, `training/` et `shared/music/` ; `10` (23/12/2026, 6.9 β46), devenu `share/`, `repertoires/`, `versions/`, `wake-lock/` et `shared/pinch-zoom.js` ; `03` (23/12/2026, 6.9 β47), devenu `exchange/`, `ceilidh/` et `scores/draft/` (la synchro par QR codes animés, qui n'était plus reliée à aucun bouton, a disparu) ; une partie de `08` et `09` (23/12/2026, 6.9 β48), devenue `ink/`, `keyboard/`, `scores/print/`, `shared/print/`, et deux modules de `comfort/` (barre du bas, deux colonnes) ; la suite de `08` et la fin de `09` (23/12/2026, 6.9 β49), devenues `databases/`, `shared/database.js`, `shared/catalog-tunes.js` et `shared/music/rhythms.js` ; la fin de `08` et `core/grid-model.js` (23/12/2026, 6.9 β50), devenus `grids/harmony/`, `grids/score/`, `grids/habits.js` et `shared/music/` ; `11` (23/12/2026, 6.9 β51), devenu `translation/`, `dialogs/`, `app-update/`, `friend-updates/`, les listes de choix de `settings/` et `versions/` (version préférée) ; `12` (23/12/2026, 6.9 β52 et β53), devenu `other-versions/`, `add/score-files/` (import MusicXML), `backup/` (copies de sécurité), `settings/` (photo, catalogue visible), `shared/avatar/`, `shared-documents/`, `device-sync/`, `messages/` (boîte de réception, envoi) et `shared/merge.js` ; `00`, `01`, `core/chords.js` et `services/supabase.js` (23/12/2026, 6.9 β54), devenus `version.js`, `core/chords/`, `core/tunes/`, `services/`, `shared/playback/`, `playback/`, `error-log/`, `save-alert/` et `public-catalogue/`, avec un seul programme `js/main.js` ; pont `window` remplacé par `bridges/`, `index.html`, `sw.js` et `app.css` remis au propre (6.9 β55) : **étape terminée** |
>
> L'ancienne étape 8 (CSS) se fait au fil de C et D : chaque écran reprend son style, `app.css` ne garde que les couleurs et les éléments communs.

> Dossier de préparation, 21/12/2026, sur la version 6.7 (`tc-v576`). Mesures faites sur `beta/index.html`.
> Décisions associées : [docs/adr/](adr/) (acceptées). Ce document décrit **où l'on va et dans quel ordre** ; l'état actuel est dans [ARCHITECTURE.md](ARCHITECTURE.md).

## Sommaire

1. [Audit de l'existant](#1-audit-de-lexistant)
2. [Architecture cible : options et recommandation](#2-architecture-cible--options-et-recommandation)
3. [Plan de migration incrémental](#3-plan-de-migration-incrémental)
4. [Structure de fichiers cible](#4-structure-de-fichiers-cible)
5. [Stratégie de tests et de vérification](#5-stratégie-de-tests-et-de-vérification)
6. [Documentation à produire](#6-documentation-à-produire)
7. [Prochaine étape à faire maintenant](#7-prochaine-étape-à-faire-maintenant)

---

## 1. Audit de l'existant

### 1.1 Portrait chiffré

| Élément | Mesure |
|---|---|
| `beta/index.html` | **1,90 Mo**, un seul fichier : HTML, CSS et JS |
| Script principal (inline) | **1,81 Mo**, ~5 050 lignes très longues (≈ 360 caractères / ligne) |
| Fonctions | ~810 `function` + ~800 fonctions fléchées nommées |
| Déclarations de premier niveau (`const` / `let` / `var`) | > 1 400, toutes dans la portée globale |
| CSS | 1 bloc principal de **78 Ko** + ~10 petits blocs, plus du CSS dans des chaînes JS (`GCSS`, `DGCSS`…) |
| Traductions anglaises `EN2` | **257 Ko sur une seule ligne** (ligne 3572 du script) |
| Aide `HELP` (FR + EN) | 45 Ko (lignes 1429 à 1510) |
| Dictionnaire d'accords `DGDB` (d'après chords-db, MIT) | 48 Ko sur une ligne |
| Gestionnaires `onclick="…"` dans le HTML généré | **658** |
| `innerHTML` | 392 |
| `addEventListener` | 221 |
| `catch(e){}` vides | 457 |
| `setInterval` | 17 (synchro 1 min, boîte de réception 1 min, sessions 45 s…) |
| Appels Supabase `sbF(` | 115, dispersés dans tout le code |
| Clés `localStorage` `tc_*` | ~60, lues et écrites un peu partout |
| Dépendances | `abcjs` 6.2.3 (CDN, MIT), `lame.min.js` (LGPL, voir `LICENSE-lame.txt`), `qrcode.min.js` (MIT) |

### 1.2 Carte du monolithe (ordre réel dans le script)

Le code est déjà grossièrement rangé par zones, ce qui rend un découpage mécanique possible :

| Lignes (≈) | Zone | Repères |
|---|---|---|
| 1 – 130 | Démarrage, journal d'erreurs, état `S`, `save`, `toast` | `errLog`, `save`, `toast` |
| 130 – 860 | Enregistreur, audio, lecteur | `recStart` |
| 860 – 1430 | Navigation et écrans | `show` |
| 1430 – 1510 | Aide FR/EN (données) | `HELP` |
| 1510 – 2240 | Morceaux, fiches, ABC | |
| 2240 – 2840 | Grilles d'accords et diagrammes | `gridHtml`, `dgParse`, `DGDB`, `dgEditor`, `openGrid`, `vGrid`, `chordEvsG` |
| 2840 – 3570 | Sets, impression, réglages, statistiques | `vSets`, `stPing` |
| 3570 – 3600 | Traductions (données + moteur) | `EN2`, `EP`, `trNode`, `cfm` |
| 3600 – 3940 | Administration | `admBox`, `openAdmin` |
| 3940 – 4500 | Comptes, Supabase, partage, communauté, sessions, synchro | `cGet`, `sbF`, `cloudUp`, `shSyncAll`, `vSes`, `msgLoad`, `merge3`, `syncNow`, `inboxCheck` |
| 4500 – 5055 | Profils, amis, gestionnaires globaux | `pseudoRow` |

### 1.3 Dette technique

- **Monolithe** : tout changement, même d'une ligne d'aide, modifie le même fichier de 1,9 Mo. Deux contributeurs ou deux agents IA se marchent dessus, et une PR n'est lisible que par son diff ligne à ligne.
- **Lignes géantes** : `EN2` et `DGDB` tiennent chacun sur une ligne de 50 à 257 Ko. Ajouter une traduction produit un diff de 257 Ko, impossible à relire et source de conflits garantis.
- **Couplage HTML / CSS / JS** : l'interface est fabriquée par gabarits de chaînes (`innerHTML`) qui mêlent structure, style inline et gestionnaires `onclick="fonction()"`. Les 658 `onclick` obligent les fonctions à rester **globales**, ce qui bloque un passage direct aux modules ES.
- **État global diffus** : l'objet `S` (données utilisateur) plus ~60 clés `localStorage` et des dizaines de variables globales d'interface (`tab`, `SPACE`, `LANG`…) sont lus et écrits depuis n'importe où. Aucun point unique ne dit « voici l'état de l'appli ».
- **Accès serveur dispersé** : 115 appels `sbF` répartis dans les écrans, sans couche d'accès aux données. Un changement de table oblige à chercher partout.
- **Erreurs avalées** : 457 `catch(e){}` vides. Le journal d'erreurs (6.7) capte les plantages globaux, pas ces erreurs silencieuses.
- **Pas de tests automatiques** du comportement : `tools/check.py` vérifie la syntaxe, les versions et les traductions, pas le fonctionnement.

### 1.4 Points de friction (maintien en condition opérationnelle et nouvelles fonctions)

| Friction | Conséquence |
|---|---|
| Fichier unique | Conflits Git systématiques dès 2 contributeurs ; relecture de PR difficile |
| Portée globale unique | Un nom réutilisé (`timer`, `b`, `L`…) casse une autre zone sans erreur visible |
| Fonctions appelées par `onclick` en chaîne | Renommer une fonction ne provoque aucune erreur de syntaxe : la panne n'apparaît qu'au clic |
| Pas de test de comportement | Une régression (ex. fusion de synchro) n'est vue que par un utilisateur |
| Données dans le code | Traduire, corriger l'aide ou enrichir le dictionnaire d'accords = toucher au code de l'appli |
| Agents IA | Un agent doit charger un fichier de 1,9 Mo pour une petite tâche : il perd le contexte ou modifie trop large |

### 1.5 Ce qui marche bien et qu'il faut garder

- Aucun build, aucune dépendance npm : on modifie un fichier, on recharge, c'est en ligne.
- PWA hors ligne fiable : service worker « réseau d'abord, cache en secours », un cache par version (`tc-vNNN`, préfixe `b-` pour la beta).
- Double environnement `beta/` → racine avec `tools/deploy.sh`, versions `APPV` / `APPL` / `VMAP`.
- CI rapide (< 1 min) et branche `main` protégée (PR + 1 validation + `verifier`).

---

## 2. Architecture cible : options et recommandation

### 2.1 Options comparées

| Critère | **A. Scripts classiques découpés** (même portée globale) | **B. Modules ES natifs, sans build** | **C. Build statique (esbuild ou Vite)** | **D. Framework léger (Preact / Svelte)** |
|---|---|---|---|---|
| Principe | `<script src>` par zone, dans l'ordre actuel | `<script type="module">`, `import` / `export` | Sources en modules, un bundle généré, publié par CI | Réécriture en composants |
| Outils à installer | Aucun | Aucun | Node + esbuild/Vite, étape de build | Node + framework + build |
| Coût de migration | **Très faible** (copier-coller de lignes) | Moyen, **zone par zone** | Moyen + mise en place du build et du déploiement | **Très élevé** (réécriture) |
| Risque pour la prod | Faible | Faible si progressif | Moyen (ce qui tourne ≠ ce qu'on édite) | Élevé |
| GitHub Pages | ✅ tel quel | ✅ tel quel | ✅ mais via un artefact construit en CI | ✅ via build |
| PWA / hors ligne | ✅ (liste de fichiers à précharger) | ✅ (idem) | ✅ (moins de fichiers) | ✅ |
| `deploy.sh` actuel | Copie de dossiers en plus | Copie de dossiers en plus | Remplacé par un build + publication | Remplacé |
| Isolation du code | ❌ toujours globale | ✅ portée par module | ✅ | ✅ |
| Tests unitaires | Difficiles | ✅ `node --test`, sans dépendance | ✅ | ✅ |
| Performance | ≈ actuelle | ≈ actuelle (HTTP/2, cache SW) | Meilleure (minification) | Variable |
| Licence LGPL de `lame` | ✅ fichier séparé | ✅ fichier séparé | ⚠️ ne pas l'intégrer au bundle | ⚠️ idem |
| Accessible à Camille et aux agents IA | ✅ | ✅ | ⚠️ « ce n'est pas le fichier qu'on modifie qui tourne » | ❌ |

### 2.2 Recommandation : **B, modules ES natifs sans build, atteints en passant par A**

1. **Étape de transition A** : découper mécaniquement le monolithe en scripts classiques, sans changer une ligne de logique. Les scripts classiques partagent la même portée globale (fonctions **et** `const` / `let` de premier niveau). Le comportement est donc identique, et on obtient tout de suite des fichiers séparés, des diffs lisibles et des PR par zone.
2. **Cible B** : convertir ensuite chaque zone en module ES (`export` explicites), en commençant par la logique pure (synchro, accords, grilles), qui devient testable avec `node --test` **sans aucune dépendance npm**.
3. **C reste une option ultérieure** (voir [ADR 0002](adr/0002-modules-es-sans-build.md)), seulement si des mesures montrent un besoin réel : temps de premier chargement, nombre de fichiers > 60, minification.
4. **D est écartée** : réécrire 1,8 Mo de logique éprouvée pour un gain de structure que B apporte aussi n'est pas justifié ([ADR 0001](adr/0001-rester-statique-sans-framework.md)).

**Pourquoi B ?** Pas de build signifie que ce qui tourne est exactement ce qu'on édite. GitHub Pages, `deploy.sh`, le double environnement et la PWA restent identiques. Safari iOS gère les modules ES depuis iOS 11. Le coût est étalé sur des PR courtes et réversibles. Et on reste fidèle à l'esprit du projet : simple, lisible, modifiable par un non-développeur aidé d'une IA.

### 2.3 Vue d'ensemble cible

```mermaid
flowchart TB
  subgraph Page["index.html (squelette)"]
    HTML[Structure HTML statique]
  end
  subgraph CSS["css/"]
    T[tokens.css] --> B[base.css] --> C[composants/*.css]
  end
  subgraph JS["js/"]
    BOOT[boot.js] --> CORE
    subgraph CORE["core/ : sans DOM, testable"]
      ST[state.js] --- STO[storage.js]
      I18N[i18n.js] --- ERR[errors.js]
    end
    subgraph SVC["services/ : accès serveur"]
      SB[supabase.js] --> SY[sync.js]
      SB --> COM[community.js]
      SB --> STAT[stats.js]
    end
    subgraph FEAT["features/ : écrans"]
      TU[tunes] --- SE[sets] --- GR[grids] --- DG[diagrams]
      PL[player] --- REC[recorder] --- SES[sessions] --- ADM[admin]
    end
    subgraph UI["ui/ : briques d'interface"]
      NAV[nav] --- MOD[modal] --- TOA[toast]
    end
    FEAT --> SVC
    FEAT --> UI
    FEAT --> CORE
    SVC --> CORE
  end
  subgraph DATA["data/ : contenu, pas de logique"]
    EN[i18n-en.js] --- HE[help.js] --- DB[dgdb.js]
  end
  subgraph VENDOR["vendor/ : bibliothèques tierces, licences"]
    LAME[lame.min.js] --- QR[qrcode.min.js]
  end
  CORE --> DATA
  FEAT --> VENDOR
  SW[sw.js : précharge toute la liste] -.cache.-> Page & CSS & JS & DATA & VENDOR
```

**Règle de dépendance** : `features` → `services` / `ui` / `core` → `data`. Jamais l'inverse. `core/` ne touche pas au DOM : c'est ce qui le rend testable dans Node.

---

## 3. Plan de migration incrémental

### 3.1 Flux d'une étape

```mermaid
flowchart LR
  A[Branche] --> B[Changement d'une seule zone] --> C[check.py + test de fumée] --> D[PR relue et validée]
  D --> E[main → /beta/ en ligne] --> F[Test iPhone beta 1-3 jours]
  F -->|OK| G[Déploiement public sur demande de Camille]
  F -->|Souci| H[git revert de la PR → beta rétablie]
```

Chaque étape :
- ne touche qu'à `beta/`, la racine n'est copiée qu'au déploiement public ;
- incrémente `APPV` (index.html **et** `sw.js`) et `APPL` (« 6.8 β1 », « 6.8 β2 »…) ;
- est annulable par un simple `git revert` de sa PR ;
- **ne change aucun comportement visible**, sauf mention contraire.

### 3.2 Les étapes

| # | Étape | Contenu | Coexistence ancien / nouveau | Fichiers d'outillage touchés | Risque |
|---|---|---|---|---|---|
| **0** | **Filet de sécurité** | Test de fumée automatique (ouvrir l'appli, parcourir les onglets, aucune erreur console) ; `check.py` capable de lire plusieurs fichiers ; carte de l'architecture actuelle | Rien ne bouge dans l'appli | `check.py`, workflow CI | Nul |
| **1** | **CSS** | Bloc principal de 78 Ko → `css/app.css` (un seul fichier, contenu identique) | `<link>` à la place du `<style>` ; petits blocs restés en place | `sw.js` (liste), `deploy.sh` | Faible |
| **2** | **Données** | `EN2`/`EP` → `data/i18n-en.js` (**une entrée par ligne**), `HELP` → `data/help.js`, `DGDB` → `data/dgdb.js` (en-tête de licence chords-db) | Scripts classiques chargés **avant** le script principal, mêmes noms globaux | `i18n_check.py`, `check.py`, `sw.js`, `deploy.sh` | Faible |
| **3** | **Vendors** | `lame.min.js`, `qrcode.min.js` → `vendor/` avec leurs licences | Anciens chemins gardés une version (redirection impossible sur Pages : on met à jour les références) | `sw.js`, `deploy.sh` | Faible |
| **4** | **Découpage mécanique du JS** (option A) | Script principal → `js/legacy/01-boot.js` … `js/legacy/11-profils.js` selon la carte du §1.2, **coupé aux mêmes lignes, sans aucune modification** | Scripts classiques chargés dans le même ordre, à la fin du `<body>` comme aujourd'hui | `check.py` (`node --check` par fichier), `sw.js`, `deploy.sh` | Moyen (voir §3.4) |
| **5** | **Premiers modules ES** : logique pure | `merge3` → `js/core/sync-merge.js` ; `dgParse`/`dgName`/`dgVoicings` → `js/features/diagrams/chords.js` ; `chSh`/`chMk`/`gridParts` → `js/features/grids/grid-model.js`. **Tests `node --test`** | Le module s'expose aussi sur `window` (« pont ») tant que l'ancien code l'appelle globalement | `check.py` lance les tests | Faible |
| **6** | **Couche de données** | `sbF` + appels Supabase regroupés par domaine dans `js/services/*.js` ; clés `tc_*` déclarées dans `js/core/storage.js` | Pont `window` ; les écrans migrent un par un | — | Moyen |
| **7** | **Écrans en modules** | Une PR par écran (grilles, diagrammes, sets, communauté, admin…). `onclick="…"` remplacés par délégation (`data-action`) **dans l'écran touché uniquement** | `js/legacy/` diminue à chaque PR | — | Moyen, isolé par écran |
| **8** | **CSS structuré** | `app.css` → `tokens.css` + `base.css` + `components/*.css` ; CSS des chaînes JS (`GCSS`, `DGCSS`) sorti dans des fichiers | Ordre de chargement conservé | `sw.js` | Faible |
| **9** | **Fin de transition** | `js/legacy/` vide et supprimé, pont `window` retiré, `index.html` = squelette | — | Docs | Faible |
| (10) | **Optionnel : build** | esbuild pour minifier, seulement si les mesures le justifient (nouvel ADR) | — | CI, `deploy.sh` | À évaluer |

Les étapes 1, 2 et 3 sont indépendantes et peuvent être faites dans n'importe quel ordre. Les étapes 5 et suivantes peuvent avancer en parallèle **par zone**, une personne par zone.

### 3.3 Impacts sur l'outillage

**`sw.js` (cache PWA).** La liste `CORE` doit contenir **tous** les fichiers locaux chargés au démarrage. Sinon, au premier lancement hors ligne après une mise à jour, l'appli s'ouvre incomplète. Deux règles :
- `check.py` vérifie que chaque `<script src>` / `<link href>` local de `index.html` (et chaque `import` d'un module) figure dans `CORE` ;
- le nom de cache par version (`tc-vNNN`) reste la garantie que tous les fichiers d'une même version sont préchargés ensemble (`cache.addAll` est atomique) : pas de mélange de versions hors ligne.

```js
// sw.js, à terme : la liste vient d'un seul endroit, vérifié par check.py
const CORE=["./","index.html","manifest.webmanifest","icon-192-3.png","icon-512-3.png","apple-touch-icon-3.png","qr.svg",
  "css/app.css","data/i18n-en.js","data/help.js","data/dgdb.js","vendor/lame.min.js",
  "js/legacy/01-boot.js" /* … */];
```

**`tools/deploy.sh`.** Il copie aujourd'hui une liste de fichiers. Il doit copier des **dossiers** et supprimer à la racine ce qui a disparu de `beta/`, tout en gardant les icônes et le manifeste propres à chaque environnement :

```sh
# Copie beta/ → racine, sauf ce qui est propre à chaque environnement
for d in css js data vendor; do
  [ -d "beta/$d" ] && rm -rf "$d" && cp -R "beta/$d" "$d"
done
for f in index.html sw.js qr.svg LICENSE-lame.txt LICENSE-chords-db.txt; do cp "beta/$f" "$f"; done
```

**`tools/check.py`.** Évolutions :
- `node --check` sur chaque fichier `.js` de `beta/` (modules : `node --input-type=module --check` ou extension `.mjs`) ;
- `APPV` / `APPL` / `VMAP` : lus dans `index.html` tant qu'ils y sont, puis dans `js/core/version.js` ;
- liste `CORE` de `sw.js` = fichiers réellement chargés (voir plus haut) ;
- racine = beta pour tous les fichiers copiés (après un déploiement) ;
- lancement de `node --test tests/` (étape 5).

**`tools/i18n_check.py`.** Il lit le texte de `index.html` : il doit lire tous les `.js` et `.html` de `beta/`, et le dictionnaire `EN2` dans `data/i18n-en.js`.

**GitHub Actions.** Même job `verifier` (Node 22 + Python 3.12 déjà installés). À l'étape 0, on ajoute le test de fumée (§5.2). Il reste le contrôle requis par la protection de `main`.

**`manifest.webmanifest`.** Aucun changement : il reste propre à chaque environnement (non copié par `deploy.sh`), `start_url` et `scope` à `./`.

**Licences.** `data/dgdb.js` garde en tête la mention « d'après chords-db, licence MIT, voir LICENSE-chords-db.txt ». `lame.min.js` (LGPL) reste un **fichier séparé et remplaçable**, jamais fusionné avec notre code. C'est une condition de la LGPL et une raison de plus de ne pas faire de bundle ([ADR 0004](adr/0004-bibliotheques-tierces-separees.md)).

### 3.4 Piège principal de l'étape 4 (découpage mécanique)

Dans **un seul** script, les déclarations `function` sont remontées (*hoisting*) : le code de la ligne 30 peut appeler une fonction définie à la ligne 4 000. Une fois le script découpé, une fonction du fichier 9 **n'existe pas encore** quand le fichier 1 s'exécute.

- Ce n'est un problème que pour le code exécuté **immédiatement au chargement** (initialisations de premier niveau, `setTimeout(…, 0)` exclus), pas pour les fonctions appelées plus tard par un clic ou un minuteur.
- **Méthode** : déplacer les appels d'initialisation de premier niveau dans `js/legacy/99-start.js`, chargé en dernier, **avant** de couper le reste. Puis vérifier avec le test de fumée (aucune `ReferenceError` au démarrage).
- Les scripts découpés restent **sans `defer`, à la fin du `<body>`**, là où se trouve le script actuel (tout le HTML est alors déjà analysé) : on ne change pas le moment d'exécution.

---

## 4. Structure de fichiers cible

### 4.1 Arborescence

```
beta/                          (identique à la racine après déploiement, sauf icônes et manifeste)
├── index.html                 squelette HTML, <link> CSS, <script> dans l'ordre
├── sw.js                      service worker : liste CORE, cache tc-vNNN
├── manifest.webmanifest       propre à chaque environnement (non copié)
├── icon-*.png, apple-touch-icon-*.png, icon.svg, qr.svg
├── LICENSE-chords-db.txt, LICENSE-lame.txt
├── css/
│   ├── tokens.css             variables : couleurs, espacements, tailles, rayons, thèmes
│   ├── base.css               reset, typographie, mise en page générale
│   └── components/            un fichier par brique : card.css, modal.css, nav.css, grid.css, diagram.css…
├── data/                      contenu pur, aucune logique
│   ├── i18n-en.js             EN2 (une entrée par ligne) + EP (motifs)
│   ├── help.js                rubriques d'aide FR et EN
│   └── dgdb.js                positions d'accords (d'après chords-db, MIT)
├── vendor/
│   ├── lame.min.js            encodeur MP3 (LGPL), fichier séparé
│   └── qrcode.min.js          QR codes (MIT)
├── js/
│   ├── boot.js                point d'entrée : charge l'état, lance l'écran, branche les minuteurs
│   ├── core/                  aucun accès au DOM → testable avec node --test
│   │   ├── version.js         APPV, APPL, VMAP
│   │   ├── state.js           état S, lecture, sauvegarde, notifications de changement
│   │   ├── storage.js         registre des clés tc_*, lecture/écriture localStorage, quota
│   │   ├── sync-merge.js      fusion à trois (merge3)
│   │   ├── i18n.js            moteur de traduction (trNode, EN2/EP)
│   │   └── errors.js          journal d'erreurs (errLog, file d'attente)
│   ├── services/              tout ce qui parle au réseau
│   │   ├── supabase.js        sbF, session, jeton
│   │   ├── sync.js            syncNow, cloudUp, sauvegardes
│   │   ├── community.js       amis, messages, partages, catalogues
│   │   ├── sessions.js        sessions, répertoires, présences
│   │   ├── stats.js           stPing, tc_stats
│   │   └── push.js            notifications
│   ├── ui/                    briques réutilisables
│   │   ├── dom.js             $, esc, délégation d'événements data-action
│   │   ├── modal.js, toast.js, confirm.js, nav.js
│   ├── features/              un dossier par fonctionnalité visible
│   │   ├── tunes/             liste, fiche, ABC
│   │   ├── sets/
│   │   ├── grids/             grid-model.js (pur, testé), editor.js, view.js, player.js
│   │   ├── diagrams/          chords.js (pur, testé), editor.js
│   │   ├── player/            lecture, tempo, métronome, boucle
│   │   ├── recorder/          enregistrement, encodage
│   │   ├── community/, sessions/, admin/, help/, settings/
│   └── legacy/                transition : morceaux du monolithe pas encore migrés (vide à la fin)
└── tests/  (à la racine du dépôt, non publiés)
    ├── sync-merge.test.mjs
    ├── chords.test.mjs
    └── smoke.py               test de fumée navigateur
```

### 4.2 Conventions

| Sujet | Règle |
|---|---|
| Fichiers et dossiers | `kebab-case` : `grid-model.js`, `sync-merge.js` |
| Fonctions et variables | `camelCase` explicite pour tout **nouveau** code (`openGridEditor`) ; les noms courts existants (`chSh`, `dgParse`) gardés pendant la migration, renommés seulement dans la PR qui migre leur zone |
| Constantes | `UPPER_SNAKE` (`APPV`, `ADMIN_EMAIL`) |
| Exports | Nommés uniquement (`export function merge3…`), pas d'`export default` |
| Taille | Viser < 400 lignes lisibles par fichier ; un fichier = une responsabilité |
| Dépendances entre dossiers | `features → services/ui/core → data`, jamais l'inverse ; `core/` sans DOM |
| Événements | Délégation `data-action="..."` + un écouteur par écran à la place des `onclick="fonction()"` |
| Textes | Français dans le code ; anglais dans `data/i18n-en.js` (une entrée par ligne, ordre d'origine, nouvelles entrées à la fin ; voir ADR 0003) |
| Commentaires | En français, une ligne par fonction (style actuel du projet) |
| CSS | Variables de `tokens.css` uniquement (pas de couleur en dur) ; classes préfixées par composant (`.grid-…`, `.dg-…`) ; plus de style inline dans les gabarits JS pour le nouveau code |
| État | Une seule source : `core/state.js`. Les écrans lisent l'état et demandent une modification ; ils n'écrivent pas directement dans `localStorage` |

### 4.3 Exemple de module avec pont temporaire

```js
// js/core/sync-merge.js : logique pure, testable dans Node
/** Fusion à trois de l'état synchronisé : base commune, version locale, version serveur. */
export function merge3(base, mine, theirs) { /* code déplacé tel quel depuis le monolithe */ }

// Pont de transition : l'ancien code appelle encore merge3(...) en global.
// À supprimer quand js/legacy/ n'y fait plus référence.
if (typeof window !== "undefined") window.merge3 = merge3;
```

```html
<!-- index.html pendant la transition : modules d'abord, puis l'ancien code -->
<script type="module" src="js/core/sync-merge.js"></script>
<script src="js/legacy/01-boot.js"></script>
```

> ℹ️ Étape 5 : comme l'ancien code lit ces noms pendant le chargement, la logique pure est d'abord sortie en scripts classiques sans DOM, testés tels quels dans Node ([ADR 0005](adr/0005-logique-pure-en-scripts-classiques.md)). Les `export` viendront quand plus rien ne les lit au chargement.

> ⚠️ Un `<script type="module">` est toujours différé : il s'exécute **après** les scripts classiques. Le pont ne doit donc servir qu'à des fonctions appelées **après** le démarrage (synchro, clic), jamais pendant l'exécution de premier niveau du code `legacy`. Sinon, il faut faire migrer en module l'appelant d'abord. `check.py` et le test de fumée l'attrapent.

---

## 5. Stratégie de tests et de vérification

### 5.1 Trois niveaux

| Niveau | Outil | Ce qu'il attrape | Quand |
|---|---|---|---|
| Statique | `tools/check.py` (existant, étendu) | Syntaxe, versions `APPV` = cache, `VMAP`, traductions, liste `CORE` du SW, racine = beta | Chaque push et PR (CI) |
| Unitaire | `node --test tests/` (intégré à Node, **zéro dépendance**) | Régressions de logique : fusion de synchro, analyse d'accords, décalages de grilles | Chaque push et PR, dès l'étape 5 |
| Fumée | `tests/smoke.py` : Playwright pour Python, **uniquement en CI** (rien n'est publié avec l'appli) | Page blanche, `ReferenceError` au démarrage, onglet qui plante, fichier manquant hors ligne | Chaque PR, dès l'étape 0 |
| Manuel | iPhone sur `/beta/` | Sensations, audio, installation PWA, hors ligne réel | Avant chaque déploiement public |

### 5.2 Test de fumée (étape 0)

Scénario, sur un serveur local de `beta/`, avec des données fictives :
1. Ouvrir l'appli ; aucune erreur dans la console.
2. Parcourir chaque onglet de chaque espace (Session / Groupe / Enseignement).
3. Créer un morceau, recharger la page, le retrouver.
4. Ouvrir une grille d'accords et un diagramme.
5. Couper le réseau, recharger : l'appli s'ouvre depuis le cache.

Aucun compte réel ni appel Supabase réel : `sbF` répond par une erreur réseau, ce que l'appli gère déjà.

### 5.3 Définition de « terminé » (pour chaque étape)

- [ ] `python3 tools/check.py` → « Tout est bon » (en local et dans GitHub Actions)
- [ ] Test de fumée vert ; tests unitaires verts si la zone en a
- [ ] **Aucun changement visible** pour l'utilisateur, sauf si l'étape l'annonce
- [ ] `APPV` incrémenté dans `beta/index.html` **et** `beta/sw.js`, `APPL` en « x.y βN »
- [ ] Tous les nouveaux fichiers sont dans `CORE` de `sw.js` et copiés par `deploy.sh`
- [ ] Testé sur iPhone (`/beta/`) : démarrage, onglets, hors ligne
- [ ] PR courte, une seule zone, relue et validée ; décrit ce qui a changé, ce qui a été testé et ce qui ne l'a pas été
- [ ] Doc à jour (`docs/ARCHITECTURE.md` et ce document si la carte change)
- [ ] Retour arrière possible par `git revert` de la PR

---

## 6. Documentation à produire

| Document | Contenu | Quand |
|---|---|---|
| `docs/MIGRATION-ARCHITECTURE.md` | Ce dossier | ✅ maintenant |
| `docs/adr/0001` à `0004` | Décisions structurantes (voir ci-dessous) | ✅ maintenant |
| `docs/ARCHITECTURE.md` | Carte **à jour** du code : zones, fichiers, dépendances, état | ✅ étape 0, puis à chaque étape |
| `docs/DATA_MODEL.md` | État `S`, clés `tc_*`, synchro (`rev`, `merge3`), sauvegardes, tables Supabase (renvoi vers `supabase/schema.sql`) | Étape 0 ou 6 |
| `docs/TESTING.md` | Commandes et scénarios (§5) | ✅ étape 0 |
| `AGENTS.md` | Règles communes à tous les assistants IA (pas seulement Claude) : lire `ARCHITECTURE.md`, une zone par tâche, tester, rendre compte | ✅ étape 0 |
| `CONTRIBUTING.md` | Ajout d'une section « Migration en cours » (fait), puis structure des dossiers à chaque étape | ✅ puis à chaque étape |
| `CLAUDE.md` | Règle « on ne modifie que `beta/index.html` » remplacée par « on modifie les fichiers de `beta/` » dès l'étape 1 | Étape 1 |

**ADR rédigés :**
- [0001 : Rester une appli statique, sans framework](adr/0001-rester-statique-sans-framework.md)
- [0002 : Modules ES natifs sans build, en passant par des scripts classiques](adr/0002-modules-es-sans-build.md)
- [0003 : Sortir les données (traductions, aide, accords) du code](adr/0003-donnees-hors-du-code.md)
- [0004 : Bibliothèques tierces en fichiers séparés](adr/0004-bibliotheques-tierces-separees.md)

Un nouvel ADR est écrit à chaque choix difficile à défaire (outil de build, changement de stockage, nouveau service).

---

## 7. Prochaine étape à faire maintenant

**Étape 0 : le filet de sécurité** ✅ terminée le 21/12/2026, sans toucher au fonctionnement de l'appli :

- [x] Valider ce document et les ADR entre Camille et le développeur (commentaires dans une PR ou de vive voix)
- [x] Écrire `docs/ARCHITECTURE.md` à partir de la carte du §1.2
- [x] Ajouter `tests/smoke.py` (Playwright Python, CI seulement) et l'appeler dans `.github/workflows/verifications.yml`
- [x] Étendre `tools/check.py` : lire tous les fichiers de `beta/`, vérifier la liste `CORE` de `sw.js`
- [x] Étendre `tools/i18n_check.py` à plusieurs fichiers
- [x] Rendre `tools/deploy.sh` capable de copier des dossiers (sans effet tant qu'il n'y en a pas)
- [x] Créer `AGENTS.md` et `docs/TESTING.md`
- [x] PR relue, CI verte, fusion → aucune nouvelle version de l'appli nécessaire (rien ne change dans `beta/`)

**Étape 1 (CSS)** ✅ faite le 21/12/2026 (6.8 β1, `tc-v577`) : bloc principal de 78 Ko déplacé tel quel dans `beta/css/app.css`, ajouté à la liste `CORE` de `sw.js`. Contrôle : styles calculés et captures d'écran identiques avant / après sur 9 écrans, test de fumée vert.

**Étape 2 (données)** ✅ faite le 21/12/2026 (6.8 β2, `tc-v578`) : `data/i18n-en.js` (3 411 traductions, une par ligne, **ordre conservé** car il départage les remplacements partiels de même longueur), `data/help.js` (aide FR et EN, 83 Ko), `data/dgdb.js` (48 Ko). `index.html` passe de 1,82 à 1,43 Mo. Contrôle : contenu de `EN2`, `EP`, `ESUB`, `HELP`, `HELP_EN`, `DGDB` identique dans le navigateur avant / après ; styles et captures identiques sur 9 écrans en français et en anglais ; un texte non traduit ajouté exprès est bien détecté ; test de fumée vert.

**Étape 3 (bibliothèques)** ✅ faite le 21/12/2026 (6.8 β3, `tc-v579`) : `lame.min.js`, `qrcode.min.js` et `LICENSE-lame.txt` déplacés intacts dans `beta/vendor/` (+ `README.md` des licences) ; chemins mis à jour dans `loadLib`, le Worker MP3 et la liste `CORE`. `check.py` vérifie aussi les fichiers chargés à la demande. Contrôle : encodage MP3 (Worker, même taille de fichier) et QR code identiques avant / après, en ligne et hors ligne ; test de fumée vert. **À faire au déploiement public qui suivra la 6.8** : supprimer `lame.min.js`, `qrcode.min.js` et `LICENSE-lame.txt` de la racine (gardés une version pour les pages restées ouvertes pendant le déploiement).

**Étape 4 (découpage mécanique)** ✅ faite le 21/12/2026 (6.9 β4, `tc-v584`) : le script principal est coupé en 14 fichiers `js/legacy/01-base.js` … `14-amis.js` aux titres de section existants, **sans modification**, plus deux déplacements de lignes entières :
- `00-version.js` : la ligne `APPV` / `APPL` / `VMAP` (valeurs fixes), pour qu'on la trouve facilement ;
- `99-demarrage.js` : le premier affichage (`show()` et la reprise de l'onglet) et `admBox()`, qui appelaient pendant le chargement des fonctions désormais définies dans des fichiers suivants (§3.4).

Contrôles :
- un « piège » posé sur les 836 noms de fonctions et `var` relève toute lecture avant définition pendant le chargement, avant / après : seules différences restantes, `DIC` (lu par `awkNeed` via `typeof`, sans effet) et `MET` ;
- les 822 noms globaux et le texte de chaque fonction sont identiques après chargement ;
- la reprise sur 17 onglets est identique, sauf métronome, accordeur et dictaphone, qui **se rouvrent maintenant correctement** (avant : retour au catalogue, ou page blanche avec erreur pour le dictaphone, car `show()` tournait avant leur initialisation) ;
- styles et captures identiques sur 9 écrans en FR et EN ; MP3, QR, import audio et test de fumée verts.

`check.py` lit `APPV` dans `js/` et cherche les `loadLib` dans tout le code ; `i18n_check.py` ignore les chemins de fichiers.

**Étape 5 (logique pure testée)** ✅ faite le 21/12/2026 (6.9 β5, `tc-v585`), avec un ajustement décrit dans l'[ADR 0005](adr/0005-logique-pure-en-scripts-classiques.md) : la logique pure est sortie en **scripts classiques sans DOM**, chargés avant `js/legacy/`, et non en modules ES (un module s'exécute après l'ancien code, qui lit déjà `DGT` au chargement).
- `js/core/sync-merge.js` : `jEq`, `isObj`, `kOf`, `keyedOk`, `kList`, `merge3` ;
- `js/core/chords.js` : `DGT`, `DGQ`… `dgParse`, `dgName`, `dgVoicings` (et leurs aides) ;
- `js/core/grid-model.js` : `chSh`, `chTxt`, `chRaw`, `chMk`, `gridFlat`, `gridParts`.

Tests : `tests/unit/*.test.mjs` (24 tests, `node --test`, zéro dépendance), lancés par `check.py`. Un essai avec trois erreurs volontaires (fusion, décalage, type d'accord) fait échouer 9 tests. Contrôles d'équivalence : 822 globales identiques, styles et captures identiques FR/EN, reprise sur 17 onglets, test de fumée.

À noter pour plus tard (comportement actuel, gardé tel quel) : `dgParse("G6/9")` rend `null`, car « /9 » est lu comme une basse ; `G69` fonctionne.

**Étape 6 (couche de données)** ✅ première tranche faite le 21/12/2026 (6.9 β6, `tc-v586`) :
- `js/services/supabase.js` : `SB`, session du compte (`cGet`, `cSet`, `cStore`, `cTok`, `cTok2`), appel REST `sbF`, `cErr` ;
- `js/services/sync.js` : état et garde-fous de la synchro (`syOn`, `syncKick`, `syBase`, `sySetBase`, `delN`/`delGet`/`delClr`, `tIds`, `syLost`, `sySusp`, `syNorm`, `syMark`) ;
- `js/services/backups.js` : sauvegardes en ligne (`rawS`, `buildFull`, `hashStr`, `cDev`, `cloudKick`, `cloudUp`, `cloudList`, `cloudGet`) ;
- `js/services/members.js` : pseudo, photos, messages non lus, catalogue public (`myPseudo`, `setPseudo`, `avLoad`, `msgUnread`, `pubBuild`, `pubCheck`, `pubKick`, `pubPush`, `pubSet`, `commCats`) ;
- `js/core/storage.js` : registre `TC_KEYS` des 92 clés de stockage de l'appareil, avec leur rôle.

35 fonctions déplacées telles quelles (lignes entières, sans aucun accès à l'écran, vérifié par le script de déplacement) ; seule la déclaration `SB` a été séparée de sa ligne dans `01-base.js`. Les appels Supabase encore mêlés à l'affichage (~60, dans les écrans) migreront **avec leur écran** à l'étape 7, en s'appuyant sur ces services.

Règles ajoutées : `check.py` refuse tout accès à l'écran dans `js/core/` et `js/services/` ; `tests/unit/storage.test.mjs` refuse une clé de stockage non déclarée dans `TC_KEYS` (ou déclarée mais plus utilisée).

Tests : 45 (`tests/unit/`, dont 18 pour les services avec un faux Supabase et un faux stockage : en-têtes, erreurs, jeton renouvelé une seule fois pour deux appels simultanés, session morte, garde-fous de synchro, pseudo). Quatre erreurs volontaires sont toutes détectées. Contrôles d'équivalence : 822 globales identiques, captures et styles identiques FR/EN, reprise sur 17 onglets, test de fumée, et **synchro réelle de l'appli entre deux appareils simulés face à un faux serveur : mêmes résultats et mêmes requêtes avant / après**.

**Étape 7 (écrans), écran 1 : grilles d'accords** ✅ fait le 21/12/2026 (6.9 β7, `tc-v587`). 7 blocs de lignes déplacés tels quels de `js/legacy/08`, `09` et `10` vers `js/features/grids/`, chargés juste après `10-grilles-partitions.js` :
- `display.js` : affichage d'une grille (`gRuler`, `chHtml`, grille alternative `GALT` / `gAltCell`, niveau d'accords `CHLV` / `chLv`, `gridHtml`, `fitGrid`) ;
- `editor.js` : éditeur plein écran (`chPrev`, `chordMidi`, `GCSS`, écriture manuscrite `hwParse`, `openGrid`) ;
- `screen.js` : onglet 🎸 Grilles (`vGrid`) ;
- `manage.js` : grille d'abord (`openGridNew`, `gWrite`, `gLink`), lecture suivie (`buildGI`, `gridIdx`, `chordEvsG`), structure et versions (`gAll`, `gStruct`, `gDelete`), plein écran « pour jouer » (`openGridView`).

Restent dans `js/legacy/08` car partagés avec d'autres écrans : grille automatique (`autoGrid`, `gStyle`), accords habituels (`chHabits`), palette et transposition (`gPal`, `transChord`, `chDisp`).

`onclick` : l'écran des grilles n'avait **aucun** `onclick="…"` dans son HTML ; ses boutons passent déjà par un écouteur par zone (`b.onclick` + `closest("[data-…]")` ou `id`), ce que visait la délégation. Rien à convertir.

Contrôles : aucune lecture avant définition au démarrage (piège sur 836 noms) ; 822 globales identiques ; **20 gestes réels dans l'écran** (onglet, filtre, éditeur : saisie, copie, ajout et retrait de mesure, réglages, annuler / refaire, fermeture ; plein écran et capo ; nouvelle grille) identiques avant / après (données, texte, captures, aucune erreur) ; styles et captures FR/EN ; reprise sur 17 onglets. Le test de fumée fait maintenant de vrais gestes dans l'éditeur de grilles (saisie, ajout de mesure, réglage, enregistrement à la fermeture), y compris sur la version publique.

**Écran 2 : diagrammes d'accords** ✅ fait le 21/12/2026 (6.9 β8, `tc-v588`). Le bloc `js/legacy/09` (lignes « diagrammes d'accords ») est déplacé tel quel dans `js/features/diagrams/`, chargé juste après `09-stylet-accords.js`, à la place exacte de l'ancien code :
- `strip.js` : instrument (`DGON`, `DGTUN`), positions d'une grille (`dgPick`), favoris (`dgFav…`), bandeau (`dgStrip`), doigtés et barré (`dgFing…`), dessin (`dgSvg`) ;
- `editor.js` : éditeur (`dgEditor`, `dgChoose`) et styles `DGCSS`.

Pas d'`onclick="…"` dans le HTML (délégation déjà en place : `data-dc`, `data-dga`, `data-dgon`…). Contrôles : démarrage identique (piège sur 836 noms), 822 globales identiques, **19 gestes réels** (cases, corde à vide, déplacement, type, nom tapé, position, favori, validation, bandeau, mandoline, choix d'une position depuis une grille) identiques avant / après, styles et captures FR/EN, reprise. Le test de fumée ajoute des gestes dans l'éditeur de diagrammes (cases touchées → nom « Am/E », favori, validation).

**Écran 3 : suites** ✅ fait le 21/12/2026 (6.9 β9, `tc-v589`). Les blocs « suites » de `js/legacy/10` sont déplacés tels quels dans `js/features/sets/`, chargés juste après `js/features/grids/` (même place relative qu'avant) :
- `helpers.js` : outils partagés aussi par Groupe, Enseignement et le catalogue (`autoCat`, `setName`, `first4`, transitions `endSplit` / `withEnd` / `trBlue`, `gAccSet`, `setPrev`) ;
- `view.js` : plein écran « pour jouer » (`openSetView`) et aperçus de la liste (`rend4`) ;
- `screen.js` : onglet Suites (`vSets`), recherche, liste, sélection multiple, export, partage (`shareSet`), suites d'un autre profil (`openFromProf`).

Restent dans `10` : écran allumé (`awk…`), zoom à deux doigts, partition plein écran, répertoires (`ctxList`), export MusicXML, onglet Répertoires (`vRep`), éditeur de partition (`openFix`). Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique (sauf la lecture prudente de `DIC`, connue), 822 globales identiques, 20 gestes réels dans l'onglet Suites (créer, chercher, ajouter, nommer, enregistrer, détails, plein écran, grilles, modifier, sélection, export, supprimer) avec **données et textes identiques** avant / après (les captures de cet écran varient d'une fois sur l'autre même sans changement : messages et minuteries), styles et captures FR/EN des autres écrans, reprise. Le test de fumée crée une suite par de vrais gestes.

**Écran 4 : partitions** ✅ fait le 21/12/2026 (6.9 β10, `tc-v590`). Deux blocs de `js/legacy/10` déplacés tels quels dans `js/features/scores/`, chargés après `js/features/sets/` :
- `full.js` : partition plein écran d'un morceau (`scoreFull`), réglages gardés (`FSD`, `tc_fsv`), `abcBreak` (aussi utilisé par l'impression) ;
- `editor.js` : éditeur de partition (`openFix`, avec `fx4` / `fxMap`, 268 lignes).

Restent dans `10` : import The Session, recherche par notes, écran allumé (`awk…`) et zoom à deux doigts (`pzAttach`), partagés par plusieurs plein écrans, répertoires, export MusicXML, partage et QR code, onglet Répertoires. Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique (sauf `DIC`, connu), 822 globales identiques, **25 gestes réels** (éditeur : note suivante, monter, dièse, descendre, octave, point, triolet, annuler, refaire, ajouter, silence, lien, vérifier, vue, supprimer, enregistrer ; plein écran : réglages, taille, mesures par ligne, fond, fermer) avec données et textes identiques avant / après, styles et captures FR/EN, reprise. Le test de fumée monte une note dans l'éditeur, l'enregistre et ouvre la partition plein écran.

**Écran 5 : chansons** ✅ fait le 21/12/2026 (6.9 β11, `tc-v591`). `js/legacy/04-chansons-live.js` ne contenait que cet écran : il est déplacé en entier, tel quel, dans `js/features/songs/` et **supprimé** ; les 4 fichiers se chargent à sa place exacte (entre `03` et `05`) :
- `setlists.js` : setlists de concert (`slLines`, `slSongPick`, `slPack`) ;
- `live.js` : mode Live (`lvOpen`), import de paroles depuis un PDF ;
- `lyrics.js` : mise en forme des paroles, accords sur les mots, capo et transposition, stylet, éditeur de paroles (`lvEdit`) ;
- `screen.js` : onglet Chansons (`vSongs`), carte, partage, impression, infos, chanson en grand (`sgView`).

Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique, 822 globales identiques, **29 gestes réels** (nouvelle chanson, titre, tonalité, recherche, éditeur de paroles, aperçu, mode accords, chanson en grand, accords, transposition, vue, infos, impression, partage, Live, page suivante, choix de chansons d'une setlist) avec données, textes et images identiques avant / après, styles et captures FR/EN, reprise. Le test de fumée crée une chanson et l'affiche en grand.

**Écran 6 : espace Groupe** ✅ fait le 21/12/2026 (6.9 β12, `tc-v592`). `js/legacy/05-groupe.js` ne contenait que cet espace : déplacé en entier, tel quel, dans `js/features/band/` et **supprimé** ; les 5 fichiers se chargent à sa place exacte (entre les chansons et `06`) :
- `base.js` : base de l'espace (`BDS`, `vBand`), membres, photo, options, corbeille et journal ;
- `agenda.js` : notes de répétition, « à revoir », sondages de dates, agenda (`bdEv`), tâches ;
- `screen.js` : chansons et setlists du groupe, câblage des boutons (`bdWire`), `bdPick` ;
- `sets.js` : répertoire, sets, collections des membres, morceaux en commun, page d'un set (`zPage`), lecteur en bas d'écran (`zPlay`) ;
- `free-grid.js` : grille libre d'un set (`zGrid`).

Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique, 822 globales identiques, **31 gestes réels** (créer le groupe, répétition avec date et lieu, sondage, tâche, « mes tâches », nouveau set, morceau libre, grille libre, vues du répertoire, nouvelle chanson, setlists, options, corbeille) avec données et textes identiques avant / après (captures de cet espace variables d'une fois sur l'autre même sans changement), styles et captures FR/EN des autres écrans, reprise. Le test de fumée crée un groupe et une tâche (le faux compte local reçoit le rôle bêta, sans toucher au serveur).

**Écran 7 : espace Enseignement** ✅ fait le 21/12/2026 (6.9 β13, `tc-v593`). Le début de `js/legacy/06-enseignement.js` (lignes 1-67) est déplacé tel quel dans `js/features/teach/`, chargé juste avant `06` (même place) :
- `students.js` : élèves (`CRS`), liste (`vCrs`), fiche d'un élève (`crOne`), infos (`crInfo`) ;
- `lessons.js` : éditeur d'un cours (`crLes`), agenda des cours (`vCrl`), questions (`vCrq`).

Le reste de `06` (malgré son nom) : écrans Live et setlists (`vLive`, `vSetlist`, `slEd`, PDF, impression), navigation (`nav`, `navGo`), les trois espaces, rôles, aide, installation ; à sortir plus tard avec leurs écrans. Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique, 822 globales identiques, **25 gestes réels** (nouvel élève, cours avec date, heure, contenu et devoirs, question, infos, modifier, atelier, agenda, questions) avec données (hors heure d'envoi), textes et images identiques avant / après, styles et captures FR/EN, reprise. Le test de fumée crée un élève et un cours.

**Écran 8 : Live et setlists** ✅ fait le 21/12/2026 (6.9 β14, `tc-v594`). Les écrans restés dans `js/legacy/06-enseignement.js` sont déplacés tels quels dans `js/features/setlists/`, chargés juste avant `06` (même place) :
- `live-tab.js` : onglet Live (`vLive`) ;
- `screen.js` : onglet Setlists (`vSetlist`), édition (`slEd`), partage en texte, choix de suites et morceaux (`slPick`), PDF (`slPdf`, `slExport`), impression, plein écran (`slFull`).

Le modèle des setlists (`slLines`, `slSongPick`…) et le mode Live (`lvOpen`) restent dans `js/features/songs/`. `06` ne garde plus que la navigation, les espaces, les rôles, l'aide et l'installation. Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique, 822 globales identiques, **27 gestes réels** (ouvrir, pause, chanson, morceaux, monter, descendre, éditer, renommer, plein écran, A+, mode concert, nouvelle setlist, supprimer, onglet Live, lancer) avec données, textes et images identiques avant / après, styles et captures FR/EN, reprise. Le test de fumée crée une setlist, y ajoute une pause et l'ouvre en plein écran.

**Écran 9 : communauté** ✅ fait le 21/12/2026 (6.9 β15, `tc-v595`). Les écrans de la communauté, pris au milieu de `js/legacy/12-comptes-communaute.js`, sont déplacés tels quels dans `js/features/community/`, chargés juste après `12` :
- `musicians.js` : onglet Musiciens (`vMus`), catalogue d'un musicien (`musOne`), imports, index alphabétique (`azMount`), ajout à un groupe ou un élève (`mbAdd`) ;
- `sessions.js` : sessions et concerts (`vSes`), régions, carte (`miniMap`, `agdMap`), agenda (`vAgd`, `agdOne`), `pickMusician` ;
- `session-rep.js` : répertoire officiel (`vOff`), annonces (`agdPosts`), lieu (`geoFind`), fiche d'une session (`sesEdit`, `sesOne`) ;
- `messages.js` : messagerie (`vMsg`, `msgThread`, `msgLoad`), musiciens bloqués.

Restent dans `12` : profils, compte, réglages, moteur des documents partagés (`sh…`, utilisé par Groupe, Enseignement, setlists), photos, push, import MusicXML, versions de la communauté, synchro, boîte de réception. Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique (sauf `DIC`, connu), 822 globales identiques, **16 gestes réels avec un faux Supabase** (faux musiciens, sessions, concert, message ; tuiles de carte bloquées) : Musiciens, un musicien, un morceau, Sessions, une session, Agenda, carte, une date, Messages, une conversation, avec données, textes et images identiques avant / après ; synchro entre deux appareils identique (mêmes requêtes) ; styles et captures FR/EN, reprise. Le test de fumée ouvre les 4 onglets de la communauté (hors connexion).

**Écran 10 : outils (métronome, accordeur)** ✅ fait le 21/12/2026 (6.9 β16, `tc-v596`). Le début de `js/legacy/13-outils-dictaphone.js` (lignes 1-112) est déplacé tel quel dans `js/features/tools/`, chargé juste avant `13` (même place) :
- `mic.js` : micro partagé par toute l'appli (`micGet`, `micIdle`, `micLevel`), `toolLeave`, `wavBlob`, `mkRes` ;
- `metronome.js` : métronome (`MET`, `vMet`) ;
- `tuner.js` : accordeur (`TUN`, `vTun`, `tunYin`).

Le dictaphone (le reste de `13`, très mêlé à la reconnaissance, aux lecteurs et à la synchro des enregistrements) fera une étape à part. Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique (quelques lectures de plus de `DIC` par `awkNeed`, déjà protégées par `typeof`), 822 globales identiques, **17 gestes réels avec un faux micro** (tempo +/−, tempo tapé, mesure, préréglage jig, timbre, volume, démarrer, arrêter, tap ; accordeur : instrument, La 442, démarrer, pause) avec données et textes identiques avant / après (les mesures en direct de l'accordeur, qui varient forcément, sont exclues), enregistrement réel de 3 s au dictaphone identique (MP3, micro libéré), encodage MP3 et QR en ligne et hors ligne, styles et captures FR/EN, reprise. Le test de fumée augmente le tempo du métronome et ouvre l'accordeur.

**Écran 11 : dictaphone** ✅ fait le 21/12/2026 (6.9 β17, `tc-v597`). Le dictaphone, qui occupait l'essentiel de `js/legacy/13-outils-dictaphone.js`, est déplacé tel quel dans `js/features/recorder/`, chargé juste après `13` :
- `store.js` : enregistrements (IndexedDB), normalisation, décompte, démarrage, MP3 ;
- `devices.js` : enregistrements sur tous mes appareils (fiches partagées, signalisation temps réel, transfert WebRTC) ;
- `aac.js` : compression et lecture AAC ;
- `player.js` : lecteur de travail, moteur « tampon », rogner, choix d'un morceau, lieu ;
- `scan.js` : reconnaissance en session, infos, transcription, import d'un fichier audio ;
- `screen.js` : fichiers audio joints, onglet Dictaphone (`vDic`), `bandF`, `bestWin`.

`13` ne garde que trois petits outils généraux (ancrage des listes dépliées, barre A–Z, présence). Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique (une lecture de plus de `DIC` par `awkNeed`, protégée), 822 globales identiques, **15 gestes réels** (import d'un WAV, lecteur, A, B, boucle, vitesse 70 %, volume, effacer la boucle, fermer, modifier, nom) avec données et textes identiques avant / après (captures du lecteur variables d'une fois sur l'autre même sans changement : animation de l'onde), enregistrement réel de 3 s au faux micro identique, import de 8 fichiers audio de test identique (m4a, mp3, wav stéréo et 16 kHz ; 2 faux fichiers refusés pareil), MP3 et QR hors ligne, synchro identique, styles et captures FR/EN, reprise. Le test de fumée importe un fichier audio (sauté sur une version sans import, comme la 6.8 publique).

**Écran 12 : catalogue** ✅ fait le 21/12/2026 (6.9 β18, `tc-v598`). La fin de `js/legacy/07-catalogue.js` (lignes 61-191) est déplacée telle quelle dans `js/features/catalog/`, chargée juste après `07` (même place) :
- `screen.js` : onglet Mes morceaux / À apprendre (`vCat`), filtres (`OPT`, `FV`) ;
- `links.js` : liens d'écoute (`lnkPanel`, `openExt`, `ytAuthor`) ;
- `list.js` : liste (`list`), `find`, carte d'un morceau, infos, renommer (`renT`), champs (`fields`).

Restent dans `07` : révision espacée (`vRev`), tablatures et affichage des partitions (`RAbc`, `tabAbc`), navigation (`show`). Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique, 822 globales identiques, **20 gestes réels** (recherche, groupe, ouvrir un morceau, Infos, niveau, difficulté, notoriété, style céilí, compositeur, mesures, filtres rythme et tonalité, réinitialiser, À apprendre) avec données et textes identiques avant / après (captures de cet écran variables d'une fois sur l'autre même sans changement), synchro identique, styles et captures FR/EN, reprise. Le test de fumée cherche un morceau, l'ouvre et change sa difficulté.

**Écran 13 : ajout de morceaux** ✅ fait le 21/12/2026 (6.9 β19, `tc-v599`). Les lignes 2-78 de `js/legacy/10-grilles-partitions.js` sont déplacées telles quelles dans `js/features/add/`, chargées juste après `10` :
- `thesession.js` : import du carnet et des suites thesession.org ;
- `notes.js` : chercher un morceau par quelques notes ;
- `create.js` : créer un morceau vierge ;
- `screen.js` : onglet Ajouter (`vAdd`).

Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique (lectures protégées de `DIC` par `awkNeed` seulement), 822 globales identiques, **17 gestes réels** (filtres, exemple, À apprendre, ajouter l'ABC, créer un morceau avec rythme et ton, recherche par notes, fenêtre thesession.org) avec données, textes et captures identiques (un écart d'image passager non reproduit), synchro, styles et captures FR/EN, reprise. Le test de fumée ajoute un morceau en ABC.

**Écran 14 : révision du jour** ✅ fait le 22/12/2026 (6.9 β20, `tc-v600`). Les lignes 1-20 de `js/legacy/07-catalogue.js` sont déplacées telles quelles dans `js/features/review/`, chargées juste après `07` :
- `schedule.js` : calcul (`rvCfg`, `rvDue`, `rvSession`, `rvMark`, `rvStreak`) ;
- `screen.js` : écran « Séance du jour » (`vRev`) et bandeau (`rvBanner`).

Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique, 822 globales identiques, **11 gestes réels** (bandeau dans À apprendre, séance, « joué », « pas encore au point », nombre de morceaux, âge, autre séance) avec données, textes et captures identiques (2 passages), synchro, styles et captures FR/EN, reprise. Le test de fumée marque un morceau « joué » dans la séance du jour.

**Écran 15 : aide et installation** ✅ fait le 22/12/2026 (6.9 β21, `tc-v601`). L'installation (bandeau, explications, écran Installer) et l'aide (recherche, écran Aide) quittent `js/legacy/06-enseignement.js` telles quelles pour `js/features/help/install.js` et `help.js`, chargés juste après `06`. La navigation (onglets, espaces, rôles) reste dans `06` : ses variables (`tab`, `SPACE`, `ROLES`…) sont lues par presque tous les fichiers dès le démarrage, elle se déplacera avec le découpage du démarrage. Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique, 822 globales identiques, **16 gestes réels** (rubriques, saut de section, recherche, aucun résultat, aide en anglais, écran Installer, bandeau) avec données, textes et captures identiques, synchro, styles et captures FR/EN, reprise. Le test de fumée cherche « grille » dans l'aide et ouvre l'écran Installer.

**Écran 16 : réglages et compte** ✅ fait le 22/12/2026 (6.9 β22, `tc-v602`). Les écrans de `js/legacy/12-comptes-communaute.js` sont déplacés tels quels dans `js/features/settings/`, chargés juste après `12` :
- `profiles.js` : profils sur un appareil, photo recadrée ;
- `menu.js` : menu ⚙ et réglages, langue, bouton du profil ;
- `cloud.js` : compte et sauvegarde en ligne (connexion par code, restauration, après connexion) ;
- `push.js` : notifications push ;
- `account.js` : fenêtre du compte, pseudo, invitation.

Le moteur (synchro, documents partagés, boîte de réception, photos des musiciens, import MusicXML) reste dans `12`. Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique, 822 globales identiques, **21 gestes réels** déconnecté (menu et ses 7 rubriques, création d'un profil, fenêtre du compte, saisie d'email sans envoi) et **9 gestes connecté** à un faux serveur (fenêtre du compte complète : synchro, sauvegardes, photo, pseudo) avec données et textes identiques (seul écart : le numéro de version affiché), synchro entre deux appareils identique jusqu'aux requêtes envoyées, styles et captures FR/EN, reprise. Le test de fumée ouvre le menu, crée puis retire un profil et ouvre la fenêtre du compte.

**Écran 17 : amis** ✅ fait le 22/12/2026 (6.9 β23, `tc-v603`). Le système d'amis (lignes 28-45 de `js/legacy/14-amis.js`) est déplacé tel quel dans `js/features/friends/friends.js`, chargé juste après `14`. Restent dans `14` : la carte morceau unifiée, le renvoi de l'abonnement aux notifications et l'anti-zoom iPhone. Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique, 822 globales identiques, **9 gestes réels** connecté à un faux serveur (un ami, une demande reçue : chargement, icône, demandes dans Messages, accepter, onglet Musiciens, envoyer et annuler une demande) avec données, textes et requêtes envoyées identiques (captures variables même d'une version à elle-même : notification passagère), synchro, styles et captures FR/EN, reprise. Le test de fumée vérifie les fonctions des amis sans compte.

**Écran 18 : administration** ✅ fait le 22/12/2026 (6.9 β24, `tc-v604`). Les lignes 174-369 de `js/legacy/11-beta-admin.js` sont déplacées telles quelles dans `js/features/admin/`, chargées juste après `11` :
- `feedback.js` : version β et boîte à retours ;
- `errors.js` : journal des erreurs (la capture reste dans `01-base.js`) ;
- `stats.js` : statistiques d'usage ;
- `roles.js` : administration, rôles des musiciens.

Restent dans `11` des outils généraux (traductions, fenêtres de confirmation, corbeille, recherche globale…). Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique, 822 globales identiques, **20 gestes réels** à un faux serveur (envoyer un retour, menu, fenêtres Rôles, Erreurs et Statistiques avec un faux compte administrateur limité à la page de test, envoi d'une erreur au journal) avec données, textes (seul écart : le numéro de version) et requêtes identiques, synchro, styles et captures FR/EN, reprise. Le test de fumée ouvre la boîte à retours.

**Écran 19 : sauvegarde, impression, Aléatoire, corbeille, recherche globale** ✅ fait le 22/12/2026 (6.9 β25, `tc-v605`). Les derniers écrans de `js/legacy/11-beta-admin.js` sont déplacés tels quels, chargés juste après `11` : `js/features/backup/file.js` (sauvegarde dans un fichier, import), `backup/export.js` (imprimer, abonnements), `random/random.js` (Aléatoire), `trash/trash.js` (corbeille), `search/search.js` (recherche globale). Restent dans `11` les outils généraux (traductions, fenêtres de confirmation, bandeau « Annuler », actualisation). Pas d'`onclick="…"` à convertir. Contrôles : démarrage identique, 822 globales identiques, **25 gestes réels** (tirages Suite, Tonalité, Blind test ; recherche et résultat ; suppression, corbeille, restauration ; import d'une sauvegarde avec un doublon ; fenêtre Sauvegarde ; Imprimer) avec données et textes identiques (captures du bandeau « Annuler » variables même d'une version à elle-même), synchro, styles et captures FR/EN, reprise. Le test de fumée cherche un morceau, fait un tirage, ouvre la corbeille et la sauvegarde.

**Fin des écrans de l'étape 7.** Restent dans `js/legacy/` le socle commun : navigation et espaces (`06`), moteur de synchro et de partage (`12`), outils généraux (`01`-`03`, `07`-`11`, `13`, `14`) et démarrage (`99`). **Ensuite** : décider avec Camille et l'ami développeur s'il faut découper ce socle (plus risqué : il est lu dès le démarrage) ou passer à l'étape 8 (CSS).
