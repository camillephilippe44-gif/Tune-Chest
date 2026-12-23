# ReelMate (dépôt Tune-Chest)

Appli web installable (PWA) pour les musiciens de musique irlandaise : catalogue de morceaux, suites, grilles d'accords, diagrammes, communauté. Publiée par GitHub Pages : https://camillephilippe44-gif.github.io/Tune-Chest/ (version de test : `/Tune-Chest/beta/`).

Le propriétaire (Camille) n'est pas développeur : réponds en français, simplement, et dis ce qu'il doit tester sur son iPhone.

## Structure

- `src/index.html` : le squelette HTML de l'appli de test ; `src/js/core/` : logique pure sans DOM (synchro, accords, grilles) et registre des clés de stockage `TC_KEYS` (`storage.js`, toute nouvelle clé s'y déclare) ; `src/js/services/` : accès aux données sans écran (Supabase `sbF`, synchro, sauvegardes, membres) ; tous deux testés par `tests/unit/` ; `src/js/legacy/` : le reste de l'ancien code, en 5 fichiers par zone, à réécrire (carte dans `docs/ARCHITECTURE.md`), dont `00-version.js` (`APPV`, `APPL`, `VMAP`) ; `src/css/app.css` : son style principal ; `src/data/` : traductions anglaises (`i18n-en.js`), aide FR/EN (`help.js`), positions d'accords (`dgdb.js`) ; `src/vendor/` : bibliothèques tierces intactes (MP3, QR codes). **Le code n'existe qu'une fois, dans `src/`.**
- `channels/beta/`, `channels/public/` : manifeste et icônes propres à chaque version.
- `src/sw.js` : service worker (cache). Son nom de cache `V` doit suivre `APPV`.
- `tools/build.mjs` : assemble `src/` + `channels/<canal>/` dans `dist/` (jamais versionné) ; `.github/workflows/publication.yml` publie `main` sur `/Tune-Chest/` et `beta` sur `/Tune-Chest/beta/`.
- `tools/check.py` : vérifications automatiques (aussi lancées par GitHub, `.github/workflows/verifications.yml`).
- `supabase/` : copie du schéma serveur (`export-schema.sql` pour le regénérer) ; tout changement fait dans Supabase y est recopié.
- `CONTRIBUTING.md` : guide pour les développeurs qui rejoignent le projet.
- `docs/MIGRATION-ARCHITECTURE.md` + `docs/adr/` : plan de découpage du fichier unique (modules ES sans build). Étapes 0 à 6 faites, étape 7 en cours (écrans un par un dans `src/js/features/` : grilles, diagrammes, suites, partitions, chansons, Groupe, Enseignement, setlists, communauté, outils, dictaphone, catalogue, ajout de morceaux, révision, aide, réglages, amis, administration, sauvegarde, Aléatoire, corbeille, recherche, navigation, tablatures) (ADR 0005 : scripts classiques) ; suivre ce plan (une étape ou une zone par PR) et tenir `docs/ARCHITECTURE.md` à jour.
- `tools/i18n_check.py` : liste les textes français sans traduction anglaise.
- Données : `localStorage` + synchro Supabase (comptes par code email). Compilation par `tools/build.mjs` (esbuild ; `npm ci` une fois). Écran modèle, réécrit : `src/js/features/random/`.

## Branches et publication

| Branche | Rôle | Adresse |
|---|---|---|
| `beta` | développement et version de test : tout le travail arrive ici | `/Tune-Chest/beta/` |
| `main` | version de tout le monde, mise à jour seulement à la demande de Camille | `/Tune-Chest/` |

Les deux branches ont la même structure : `src/` (le code, une seule fois), `channels/beta/` et `channels/public/` (nom et icônes de chaque version). `tools/build.mjs` assemble l'appli dans `dist/` (jamais versionné). GitHub vérifie chaque envoi, puis `publication.yml` publie le dernier commit vérifié de chaque branche. Voir l'[ADR 0006](docs/adr/0006-branches-et-publication.md).

## Règles de lisibilité (demande du développeur, 22/12/2026)

Objectif : lisible par un humain, modulaire, simple. Tout code **réécrit ou nouveau** suit l'[ADR 0007](docs/adr/0007-code-lisible-et-compilation.md) : HTML, CSS et JavaScript dans des fichiers séparés, noms explicites, une instruction par ligne, fonctions courtes. L'ancien style compact ne sert plus de modèle.

## Façon de travailler

1. Tout le travail se fait sur la **branche `beta`**, dans `src/` ; commit + push sur `beta` met à jour la version de test (après les vérifications). Jamais de travail direct sur `main`.
2. À chaque publication de test : augmenter `APPV` (ex. `tc-v508` → `tc-v509`) dans `src/js/legacy/00-version.js` **et** le même code dans `src/sw.js`, et `APPL` en « 5.4 β1 », « 5.4 β2 »…
3. « Déploiement pour tout le monde » seulement quand Camille le demande : `APPL` devient « 5.4 » (sans β), ajouter (dans `00-version.js`) `"tc-vXXX":"5.4"` dans `VMAP`, commit et push sur `beta`, attendre les vérifications vertes, puis fusionner `beta` dans `main` et pousser.
4. Textes : l'appli est en français ; chaque nouveau texte visible a sa traduction anglaise dans `EN2` (texte exact, une entrée par ligne) ou `EP` (motif regex), dans `src/data/i18n-en.js`. `python3 tools/i18n_check.py` doit finir à 0 texte à traduire.
5. Aide (`src/data/help.js`, `HELP` et `HELP_EN`) : les rubriques existent en français et en anglais ; mettre les deux à jour pour une nouvelle fonction.
6. Lancer `python3 tools/check.py` (syntaxe des scripts, APPV = cache de `sw.js`, VMAP, traductions, tests unitaires ; GitHub le relance à chaque envoi, onglet Actions) et tester dans un navigateur (`node tools/build.mjs && python3 -m http.server -d dist`, puis http://localhost:8000) avant de pousser.
7. Si possible, lancer aussi le test de fumée `node tools/build.mjs && python3 tests/smoke.py dist` (voir `docs/TESTING.md` ; GitHub le lance de toute façon). Consignes communes aux assistants IA : `AGENTS.md` ; carte du code : `docs/ARCHITECTURE.md`.

## Repères dans le code

- Grilles d'accords (`src/js/features/grids/`) : `model/` = calculs sans écran (parties A / A′ : `parts.js`, reprises : `blocks.js`), `drawing/bar-grid.js` = dessin, `editor/` = éditeur (`openGridEditor`), `screen/` = onglet Grilles, `full-screen/` = pour jouer, `playback/chord-events.js` = lecture. Décalages d'un accord dans `src/js/shared/chord-timing.js` : `<` `>` croche, `^` `_` temps ; « NC » = silence.
- Diagrammes (`src/js/features/diagrams/`, théorie dans `src/js/core/chords.js`) : `DGQ` (types d'accords), `dgParse`, `dgName` (nom automatique), `dgVoicings` (positions, dictionnaire `DGDB` d'après chords-db, MIT), `dgEditor`.
- Niveaux d'affichage des accords : `simplifyChord` (`grids/model/chord-name.js`) ; lecture en boucle : `GLOOP`.
- Les commentaires du code sont en français ; l'ancien style compact disparaît écran par écran (voir « Règles de lisibilité »).
