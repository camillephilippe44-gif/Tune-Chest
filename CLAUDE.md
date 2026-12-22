# ReelMate (dépôt Tune-Chest)

Appli web installable (PWA) pour les musiciens de musique irlandaise : catalogue de morceaux, suites, grilles d'accords, diagrammes, communauté. Publiée par GitHub Pages : https://camillephilippe44-gif.github.io/Tune-Chest/ (version de test : `/Tune-Chest/beta/`).

Le propriétaire (Camille) n'est pas développeur : réponds en français, simplement, et dis ce qu'il doit tester sur son iPhone.

## Structure

- `beta/index.html` : le squelette HTML de l'appli de test ; `beta/js/core/` : logique pure sans DOM (synchro, accords, grilles) et registre des clés de stockage `TC_KEYS` (`storage.js`, toute nouvelle clé s'y déclare) ; `beta/js/services/` : accès aux données sans écran (Supabase `sbF`, synchro, sauvegardes, membres) ; tous deux testés par `tests/unit/` ; `beta/js/legacy/` : le reste du code, en 14 fichiers par zone (carte dans `docs/ARCHITECTURE.md`), dont `00-version.js` (`APPV`, `APPL`, `VMAP`) ; `beta/css/app.css` : son style principal ; `beta/data/` : traductions anglaises (`i18n-en.js`), aide FR/EN (`help.js`), positions d'accords (`dgdb.js`) ; `beta/vendor/` : bibliothèques tierces intactes (MP3, QR codes). **On ne modifie que les fichiers de `beta/`.**
- `index.html`, `sw.js`… à la racine : la version publique. Ne jamais les modifier à la main : ils sont copiés depuis `beta/` par `tools/deploy.sh`.
- `beta/sw.js` : service worker (cache). Son nom de cache `V` doit suivre `APPV`.
- `tools/deploy.sh` : copie `beta/` vers la racine (déploiement pour tout le monde).
- `tools/check.py` : vérifications automatiques (aussi lancées par GitHub, `.github/workflows/verifications.yml`).
- `supabase/` : copie du schéma serveur (`export-schema.sql` pour le regénérer) ; tout changement fait dans Supabase y est recopié.
- `CONTRIBUTING.md` : guide pour les développeurs qui rejoignent le projet.
- `docs/MIGRATION-ARCHITECTURE.md` + `docs/adr/` : plan de découpage du fichier unique (modules ES sans build). Étapes 0 à 6 faites, étape 7 en cours (écrans un par un dans `beta/js/features/` : grilles, diagrammes, suites, partitions, chansons, Groupe, Enseignement, setlists, communauté, outils, dictaphone, catalogue, ajout de morceaux, révision, aide, réglages, amis, administration, sauvegarde, Aléatoire, corbeille, recherche) (ADR 0005 : scripts classiques) ; suivre ce plan (une étape ou une zone par PR) et tenir `docs/ARCHITECTURE.md` à jour.
- `tools/i18n_check.py` : liste les textes français sans traduction anglaise.
- Données : `localStorage` + synchro Supabase (comptes par code email). Pas de build, pas de dépendances npm.

## Façon de travailler

1. Toute modification va d'abord dans `beta/` (`js/legacy/*.js`, `css/app.css`, `index.html`…), puis commit + push sur `main` (la version de test se met à jour toute seule).
2. À chaque publication de test : augmenter `APPV` (ex. `tc-v508` → `tc-v509`) dans `beta/js/legacy/00-version.js` **et** le même code dans `beta/sw.js`, et `APPL` en « 5.4 β1 », « 5.4 β2 »…
3. « Déploiement pour tout le monde » seulement quand Camille le demande : `APPL` devient « 5.4 » (sans β), ajouter (dans `00-version.js`) `"tc-vXXX":"5.4"` dans `VMAP`, lancer `sh tools/deploy.sh`, vérifier que `index.html` = `beta/index.html` et les dossiers `css/`, `data/`, `js/`, `vendor/` = ceux de `beta/`, commit, push.
4. Textes : l'appli est en français ; chaque nouveau texte visible a sa traduction anglaise dans `EN2` (texte exact, une entrée par ligne) ou `EP` (motif regex), dans `beta/data/i18n-en.js`. `python3 tools/i18n_check.py` doit finir à 0 texte à traduire.
5. Aide (`beta/data/help.js`, `HELP` et `HELP_EN`) : les rubriques existent en français et en anglais ; mettre les deux à jour pour une nouvelle fonction.
6. Lancer `python3 tools/check.py` (syntaxe des scripts, APPV = cache de `sw.js`, VMAP, traductions, tests unitaires ; GitHub le relance à chaque envoi, onglet Actions) et tester dans un navigateur (`cd beta && python3 -m http.server`, puis http://localhost:8000) avant de pousser.
7. Si possible, lancer aussi le test de fumée `python3 tests/smoke.py beta` (voir `docs/TESTING.md` ; GitHub le lance de toute façon). Consignes communes aux assistants IA : `AGENTS.md` ; carte du code : `docs/ARCHITECTURE.md`.

## Repères dans le code

- Grilles d'accords (`beta/js/features/grids/`) : `openGrid` (éditeur), `vGrid` (onglet Grilles), `openGridView` (plein écran), `gridHtml`, `gridParts` (parties A / A′), `chSh` / `chMk` (décalages : `<` `>` croche, `^` `_` temps), `chordEvsG` (lecture), « NC » = silence.
- Diagrammes (`beta/js/features/diagrams/`, théorie dans `beta/js/core/chords.js`) : `DGQ` (types d'accords), `dgParse`, `dgName` (nom automatique), `dgVoicings` (positions, dictionnaire `DGDB` d'après chords-db, MIT), `dgEditor`.
- Niveaux d'affichage des accords : `chLv` ; lecture en boucle : `GLOOP`.
- Les commentaires du code sont en français ; garder ce style compact (une ligne par fonction est la norme ici).
