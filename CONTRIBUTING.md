# Contribuer à ReelMate

ReelMate est une appli web installable (PWA) pour les musiciens de musique irlandaise : catalogue de morceaux, suites, grilles d'accords, diagrammes, partitions ABC, espaces Session / Groupe / Enseignement, communauté.

- Version publique : https://camillephilippe44-gif.github.io/Tune-Chest/
- Version de test : https://camillephilippe44-gif.github.io/Tune-Chest/beta/
- Responsable du projet : Camille (propriétaire du dépôt et du projet Supabase).

## Comment le projet est construit

`tools/build.mjs` assemble et compresse l'appli (`src/` + nom et icônes du canal) dans `dist/`. Une fois après le téléchargement du projet : `npm ci`. Les deux outils (esbuild, Prettier) ne sont pas embarqués dans l'appli.

**Écrire ou réécrire un écran** : prendre `src/js/features/random/` comme modèle, puis lancer `npm run format`. Règles : [ADR 0007](docs/adr/0007-code-lisible-et-compilation.md).

| Fichier | Rôle |
|---|---|
| `src/index.html` | Le squelette HTML de l'appli de test. |
| `src/js/core/` | Logique pure (accords), sans DOM, testée par `tests/unit/` (étape 5) ; `storage.js` : registre des clés de stockage (toute nouvelle clé s'y déclare). |
| `src/js/services/` | Accès aux données (Supabase, sauvegardes, membres), sans écran, testé avec un faux serveur (étape 6). |
| `src/js/features/` | Écrans sortis de `js/legacy/` à l'étape 7, un dossier par écran (`navigation/` : onglets, espaces, menu ; `databases/` : bases de morceaux, recherche et disques ; `roles/` : droits des musiciens ; `startup/` : premier écran ; `tablature/` : tablatures ; `grids/` : grilles d'accords ; `diagrams/` : diagrammes d'accords ; `sets/` : suites ; `share/` : partage, liens et QR codes ; `repertoires/` : répertoires ; `versions/` : versions d'un morceau ; `exchange/` : liens reçus et répertoire de groupe ; `ceilidh/` : programmes de céilí ; `wake-lock/` : écran toujours allumé ; `scores/` : partitions ; `songs/` : chansons ; `band/` : espace Groupe ; `free-sheet/` : grille libre ; `link-player/` : lecteur de liens ; `teach/` : espace Enseignement ; `setlists/` : écrans Live et setlists ; `sessions/` : sessions et concerts ; `musicians/` : musiciens et leurs catalogues ; `messages/` : messages ; `tools/` : micro, métronome, accordeur ; `recognition/` : reconnaissance des morceaux ; `training/` : entraînement ; `recorder/` : dictaphone ; `catalog/` : catalogue ; `add/` : ajout de morceaux ; `review/` : révision du jour ; `help/` : aide ; `install/` : installation ; `import/` : morceaux reçus ; `settings/` : réglages, profils, compte ; `friends/` : amis ; `admin/` : retours, erreurs, statistiques, rôles ; `translation/` : anglais ; `dialogs/` : questions et « Annuler » ; `app-update/` : nouvelle version ; `friend-updates/` : versions modifiées par les amis ; `shared-documents/` : travail à plusieurs ; `device-sync/` : synchro entre appareils ; `other-versions/` : versions et grilles des autres musiciens ; `backup/`, `random/`, `trash/`, `search/`). |
| `src/js/legacy/` | Ce qui reste de l'ancien code, à réécrire (étape E, carte dans `docs/ARCHITECTURE.md`). `00-version.js` contient `APPV`, `APPL`, `VMAP`. |
| `src/css/app.css` | Style principal (sorti de `index.html` à l'étape 1 de la migration). Quelques petits styles restent dans le JS. |
| `src/vendor/` | Bibliothèques tierces non modifiées, avec leurs licences (voir `src/vendor/README.md`). |
| `src/data/` | Données sorties à l'étape 2 : `i18n-en.js` (traductions, une par ligne), `help.js` (aide FR/EN), `dgdb.js` (positions d'accords, d'après chords-db, MIT). |
| `src/sw.js` | Service worker (cache hors ligne). Son nom de cache suit `APPV`. |
| `channels/beta/`, `channels/public/` | Manifeste et icônes propres à chaque version. |
| `tools/check.py` | Vérifications automatiques (voir plus bas). |
| `tools/i18n_check.py` | Liste les textes français sans traduction anglaise. |
| `tools/build.mjs` | Assemble l'appli à publier dans `dist/`. |
| `docs/BILAN-TECHNIQUE.md` | État des lieux (dette technique, volumétrie) et priorités. Point de départ conseillé. |
| `docs/MIGRATION-ARCHITECTURE.md` | Plan de passage du fichier unique à une architecture en modules (audit, options, étapes, tests). |
| `docs/adr/` | Décisions d'architecture (ADR) : pourquoi on a choisi telle structure. |
| `docs/ARCHITECTURE.md` | Carte à jour du code (zones, état, minuteurs, dépendances). |
| `docs/TESTING.md` | Vérifications automatiques, test de fumée, test manuel sur iPhone. |
| `AGENTS.md` | Consignes communes à tous les assistants IA. |
| `supabase/` | Copie du schéma serveur (`schema.sql`) et relecture de sécurité (`SECURITE.md`). |
| `CLAUDE.md` | Consignes pour Claude Code (repères dans le code, façon de travailler). |

Bibliothèques : la liste, les versions et les licences sont dans [`src/vendor/README.md`](src/vendor/README.md). Elles restent des fichiers séparés et intacts (LGPL de LAME).

**Données** : `localStorage` sur l'appareil + synchronisation Supabase (comptes par code reçu par email). Tables principales : `members`, `sync_state`, `backups`, `shares`, `shared_docs`, `doc_members`, `public_catalogs`, `sessions` et `session_*`, `messages`, `friend_requests`, `blocks`, `feedback`, `push_subs`, `tc_roles`. La clé Supabase présente dans le code est la clé publique (« anon ») : la sécurité repose sur les règles d'accès (RLS) côté Supabase. **Ne jamais mettre la clé `service_role` ni aucun mot de passe dans le dépôt.**

## Branches et publication

| Branche | Rôle | Adresse |
|---|---|---|
| `beta` | développement et version de test : tout le travail arrive ici | `/Tune-Chest/beta/` |
| `main` | version de tout le monde, mise à jour seulement à la demande de Camille | `/Tune-Chest/` |

Les deux branches ont la même structure : `src/` (le code, une seule fois), `channels/beta/` et `channels/public/` (nom et icônes de chaque version). `tools/build.mjs` assemble l'appli dans `dist/` (jamais versionné). GitHub vérifie chaque envoi, puis `publication.yml` publie le dernier commit vérifié de chaque branche. Voir l'[ADR 0006](docs/adr/0006-branches-et-publication.md).

## Migration de l'architecture (en cours)

Le plan est dans [`docs/MIGRATION-ARCHITECTURE.md`](docs/MIGRATION-ARCHITECTURE.md), les choix sont justifiés dans [`docs/adr/`](docs/adr/).

Étapes faites : 0 (filet de sécurité), 1 (CSS dans `src/css/app.css`) 2 (données dans `src/data/`) 3 (bibliothèques dans `src/vendor/`), 4 (code découpé dans `src/js/legacy/`), 5 (logique pure testée dans `src/js/core/`) et 6 (accès aux données dans `src/js/services/`). Pendant la migration :
- une PR = **une seule étape ou une seule zone** du code, sans changement visible pour l'utilisateur, sauf si c'est annoncé ;
- tout nouveau fichier chargé par l'appli est ajouté à la liste `CORE` de `src/sw.js` ;
- la « définition de terminé » du §5.3 du plan s'applique à chaque PR.

## Lancer l'appli sur son ordinateur

```bash
node tools/build.mjs && python3 -m http.server -d dist
```

Puis ouvrir http://localhost:8000. Pour tester sur iPhone : même réseau Wi-Fi, adresse IP de l'ordinateur au lieu de `localhost` (certaines fonctions, comme le micro ou les notifications, demandent le HTTPS de la version de test en ligne).

## Façon de travailler

1. **Créer une branche** pour chaque changement : `git switch beta && git switch -c grilles-transposition`.
2. Modifier les fichiers de `src/` (`js/legacy/*.js`, `css/app.css`, `index.html`, et `sw.js` si besoin). Un nouveau fichier chargé au démarrage doit aussi être ajouté à la liste `CORE` de `sw.js` (`check.py` le vérifie).
3. **Lancer les vérifications** : `python3 tools/check.py` doit finir par « ✓ Tout est bon. »
4. Tester dans le navigateur (et si possible sur iPhone, c'est l'appareil principal des utilisateurs).
5. Pousser la branche et ouvrir une **demande de fusion** (pull request) vers `beta`, en expliquant ce qui change et ce qu'il faut tester.
6. Après relecture et vérifications vertes, la fusion dans `beta` publie automatiquement la version de test (`/beta/`).

### Numéro de version

À chaque publication de test :
- augmenter `APPV` dans `src/js/legacy/00-version.js` (ex. `tc-v573` → `tc-v574`) **et** le même code dans `src/sw.js` ;
- `APPL` suit la forme « 6.7 β1 », « 6.7 β2 »…

Si deux demandes de fusion sont ouvertes en même temps, la seconde à fusionner reprend le numéro suivant.

### Déploiement pour tout le monde

**Seulement à la demande de Camille.** `APPL` passe à « 6.7 » (sans β), ajouter `"tc-vXXX":"6.7"` dans `VMAP`, puis demande de fusion de `beta` vers `main` : la fusion publie. GitHub refuse un numéro β sur `main`.

### Textes et traductions

L'appli est en français. Chaque nouveau texte visible a sa traduction anglaise dans `EN2` (texte exact) ou `EP` (motif regex), dans `src/data/i18n-en.js` (une entrée par ligne : ajouter une ligne). `python3 tools/i18n_check.py` doit annoncer 0 texte à traduire (c'est aussi vérifié par `tools/check.py`). Les rubriques d'aide (`src/data/help.js`) existent en français et en anglais : mettre les deux à jour pour une nouvelle fonction.

### Style du code

- Code réécrit ou nouveau : règles de l'[ADR 0007](docs/adr/0007-code-lisible-et-compilation.md). Commentaires en français.
- Pas de nouvelle dépendance sans en parler d'abord.
- Repères utiles (grilles, diagrammes, lecture…) : voir `CLAUDE.md`.

## Vérifications automatiques

À chaque envoi sur GitHub et à chaque demande de fusion, GitHub lance `tools/check.py` (onglet **Actions** du dépôt) :

- syntaxe des fichiers séparés (`data/`, `js/`, `vendor/`) et présence de tout fichier chargé au démarrage dans la liste `CORE` de `sw.js` ;

- syntaxe de chaque script de `src/index.html` (`node --check`), données JSON intégrées ;
- `APPV` identique au nom de cache de `sw.js` ;
- version publique (sans β) bien déclarée dans `VMAP` ;
- aucun texte français sans traduction anglaise ;
- aucun accès à l'écran dans `src/js/core/` et `src/js/services/` ;
- tests unitaires de `src/js/core/` et `src/js/services/` (`node --test tests/unit/*.test.mjs`), dont le registre des clés de stockage.

Puis `tests/smoke.py` (test de fumée) ouvre l'appli dans un navigateur sans écran, sur l'appli assemblée : tous les écrans, création d'un morceau, grille et diagramme, ouverture hors ligne. Aucun appel à Supabase. Installation et usage en local : [`docs/TESTING.md`](docs/TESTING.md).

Une croix rouge = ne pas fusionner. Le message indique le fichier ou l'écran en cause.

## Accès et responsabilités

- Camille reste propriétaire du dépôt GitHub, du projet Supabase et des comptes associés.
- Les contributeurs ont un accès en écriture au dépôt (et, si nécessaire, un rôle « Developer » sur Supabase).
- La branche `main` est protégée : on passe par une demande de fusion relue.
- Double authentification recommandée sur GitHub et Supabase.
- Données des utilisateurs : ne pas les copier hors de Supabase, ne pas lire les messages privés, respecter le RGPD.
