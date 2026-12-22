# Contribuer à ReelMate

ReelMate est une appli web installable (PWA) pour les musiciens de musique irlandaise : catalogue de morceaux, suites, grilles d'accords, diagrammes, partitions ABC, espaces Session / Groupe / Enseignement, communauté.

- Version publique : https://camillephilippe44-gif.github.io/Tune-Chest/
- Version de test : https://camillephilippe44-gif.github.io/Tune-Chest/beta/
- Responsable du projet : Camille (propriétaire du dépôt et du projet Supabase).

## Comment le projet est construit

Il n'y a **pas d'étape de compilation** ni de dépendance npm : le code publié est le code source.

| Fichier | Rôle |
|---|---|
| `beta/index.html` | Le squelette HTML de l'appli de test. |
| `beta/js/core/` | Logique pure (synchro, accords, grilles), sans DOM, testée par `tests/unit/` (étape 5) ; `storage.js` : registre des clés de stockage (toute nouvelle clé s'y déclare). |
| `beta/js/services/` | Accès aux données (Supabase, synchro, sauvegardes, membres), sans écran, testé avec un faux serveur (étape 6). |
| `beta/js/features/` | Écrans sortis de `js/legacy/` à l'étape 7, un dossier par écran (`grids/` : grilles d'accords ; `diagrams/` : diagrammes d'accords ; `sets/` : suites ; `scores/` : partitions ; `songs/` : chansons ; `band/` : espace Groupe ; `teach/` : espace Enseignement ; `setlists/` : écrans Live et setlists ; `community/` : communauté ; `tools/` : micro, métronome, accordeur ; `recorder/` : dictaphone ; `catalog/` : catalogue ; `add/` : ajout de morceaux ; `review/` : révision du jour ; `help/` : aide et installation ; `settings/` : réglages, profils, compte ; `friends/` : amis ; `admin/` : retours, erreurs, statistiques, rôles ; `backup/`, `random/`, `trash/`, `search/`). |
| `beta/js/legacy/` | Le code de l'appli, découpé par zone à l'étape 4 (carte dans `docs/ARCHITECTURE.md`). `00-version.js` contient `APPV`, `APPL`, `VMAP`. |
| `beta/css/app.css` | Style principal (sorti de `index.html` à l'étape 1 de la migration). Quelques petits styles restent dans le JS. |
| `beta/vendor/` | Bibliothèques tierces non modifiées, avec leurs licences (voir `beta/vendor/README.md`). |
| `beta/data/` | Données sorties à l'étape 2 : `i18n-en.js` (traductions, une par ligne), `help.js` (aide FR/EN), `dgdb.js` (positions d'accords, d'après chords-db, MIT). |
| `beta/sw.js` | Service worker (cache hors ligne). Son nom de cache suit `APPV`. |
| `index.html`, `sw.js`… (racine) | Version publique. **Jamais modifiés à la main** : copiés depuis `beta/` par `tools/deploy.sh`. |
| `tools/check.py` | Vérifications automatiques (voir plus bas). |
| `tools/i18n_check.py` | Liste les textes français sans traduction anglaise. |
| `tools/deploy.sh` | Déploiement pour tout le monde (copie `beta/` vers la racine). |
| `docs/BILAN-TECHNIQUE.md` | État des lieux (dette technique, volumétrie) et priorités. Point de départ conseillé. |
| `docs/MIGRATION-ARCHITECTURE.md` | Plan de passage du fichier unique à une architecture en modules (audit, options, étapes, tests). |
| `docs/adr/` | Décisions d'architecture (ADR) : pourquoi on a choisi telle structure. |
| `docs/ARCHITECTURE.md` | Carte à jour du code (zones, état, minuteurs, dépendances). |
| `docs/TESTING.md` | Vérifications automatiques, test de fumée, test manuel sur iPhone. |
| `AGENTS.md` | Consignes communes à tous les assistants IA. |
| `supabase/` | Copie du schéma serveur (`schema.sql`) et relecture de sécurité (`SECURITE.md`). |
| `CLAUDE.md` | Consignes pour Claude Code (repères dans le code, façon de travailler). |

Bibliothèques : la liste, les versions et les licences sont dans [`beta/vendor/README.md`](beta/vendor/README.md). Elles restent des fichiers séparés et intacts (LGPL de LAME).

**Données** : `localStorage` sur l'appareil + synchronisation Supabase (comptes par code reçu par email). Tables principales : `members`, `sync_state`, `backups`, `shares`, `shared_docs`, `doc_members`, `public_catalogs`, `sessions` et `session_*`, `messages`, `friend_requests`, `blocks`, `feedback`, `push_subs`, `tc_roles`. La clé Supabase présente dans le code est la clé publique (« anon ») : la sécurité repose sur les règles d'accès (RLS) côté Supabase. **Ne jamais mettre la clé `service_role` ni aucun mot de passe dans le dépôt.**

## Migration de l'architecture (en préparation)

Le fichier unique `beta/index.html` va être découpé progressivement en fichiers séparés (CSS, données, puis modules JavaScript), **sans build ni framework**, en gardant GitHub Pages, la PWA hors ligne et le circuit `beta/` → racine. Le plan est dans [`docs/MIGRATION-ARCHITECTURE.md`](docs/MIGRATION-ARCHITECTURE.md), les choix sont justifiés dans [`docs/adr/`](docs/adr/).

Étapes faites : 0 (filet de sécurité), 1 (CSS dans `beta/css/app.css`) 2 (données dans `beta/data/`) 3 (bibliothèques dans `beta/vendor/`), 4 (code découpé dans `beta/js/legacy/`), 5 (logique pure testée dans `beta/js/core/`) et 6 (accès aux données dans `beta/js/services/`). Pendant la migration :
- une PR = **une seule étape ou une seule zone** du code, sans changement visible pour l'utilisateur, sauf si c'est annoncé ;
- tout nouveau fichier chargé par l'appli est ajouté à la liste `CORE` de `beta/sw.js` et copié par `tools/deploy.sh` ;
- la « définition de terminé » du §5.3 du plan s'applique à chaque PR.

## Lancer l'appli sur son ordinateur

```bash
cd beta && python3 -m http.server
```

Puis ouvrir http://localhost:8000. Pour tester sur iPhone : même réseau Wi-Fi, adresse IP de l'ordinateur au lieu de `localhost` (certaines fonctions, comme le micro ou les notifications, demandent le HTTPS de la version de test en ligne).

## Façon de travailler

1. **Créer une branche** pour chaque changement : `git switch -c grilles-transposition`.
2. Modifier les fichiers de `beta/` (`js/legacy/*.js`, `css/app.css`, `index.html`, et `sw.js` si besoin). Un nouveau fichier chargé au démarrage doit aussi être ajouté à la liste `CORE` de `sw.js` (`check.py` le vérifie).
3. **Lancer les vérifications** : `python3 tools/check.py` doit finir par « ✓ Tout est bon. »
4. Tester dans le navigateur (et si possible sur iPhone, c'est l'appareil principal des utilisateurs).
5. Pousser la branche et ouvrir une **demande de fusion** (pull request) vers `main`, en expliquant ce qui change et ce qu'il faut tester.
6. Après relecture et vérifications vertes, la fusion dans `main` publie automatiquement la version de test (`/beta/`).

### Numéro de version

À chaque publication de test :
- augmenter `APPV` dans `beta/js/legacy/00-version.js` (ex. `tc-v573` → `tc-v574`) **et** le même code dans `beta/sw.js` ;
- `APPL` suit la forme « 6.7 β1 », « 6.7 β2 »…

Si deux demandes de fusion sont ouvertes en même temps, la seconde à fusionner reprend le numéro suivant.

### Déploiement pour tout le monde

**Seulement à la demande de Camille.** `APPL` passe à « 6.7 » (sans β), ajouter `"tc-vXXX":"6.7"` dans `VMAP`, lancer `sh tools/deploy.sh`, vérifier, commit, push.

### Textes et traductions

L'appli est en français. Chaque nouveau texte visible a sa traduction anglaise dans `EN2` (texte exact) ou `EP` (motif regex), dans `beta/data/i18n-en.js` (une entrée par ligne : ajouter une ligne). `python3 tools/i18n_check.py` doit annoncer 0 texte à traduire (c'est aussi vérifié par `tools/check.py`). Les rubriques d'aide (`beta/data/help.js`) existent en français et en anglais : mettre les deux à jour pour une nouvelle fonction.

### Style du code

- Commentaires en français, style compact (une ligne par fonction est la norme).
- Pas de nouvelle dépendance ni d'étape de compilation sans en parler d'abord.
- Repères utiles (grilles, diagrammes, lecture…) : voir `CLAUDE.md`.

## Vérifications automatiques

À chaque envoi sur GitHub et à chaque demande de fusion, GitHub lance `tools/check.py` (onglet **Actions** du dépôt) :

- syntaxe des fichiers séparés (`data/`, `js/`, `vendor/`) et présence de tout fichier chargé au démarrage dans la liste `CORE` de `sw.js` ;

- syntaxe de chaque script de `beta/index.html` et de `index.html` (`node --check`), données JSON intégrées ;
- `APPV` identique au nom de cache de `sw.js`, pour la version de test et la version publique ;
- version publique (sans β) bien déclarée dans `VMAP` ;
- aucun texte français sans traduction anglaise ;
- aucun accès à l'écran dans `beta/js/core/` et `beta/js/services/` ;
- tests unitaires de `beta/js/core/` et `beta/js/services/` (`node --test tests/unit/*.test.mjs`), dont le registre des clés de stockage.

Puis `tests/smoke.py` (test de fumée) ouvre l'appli dans un navigateur sans écran, pour la version de test et la version publique : tous les écrans, création d'un morceau, grille et diagramme, ouverture hors ligne. Aucun appel à Supabase. Installation et usage en local : [`docs/TESTING.md`](docs/TESTING.md).

Une croix rouge = ne pas fusionner. Le message indique le fichier ou l'écran en cause.

## Accès et responsabilités

- Camille reste propriétaire du dépôt GitHub, du projet Supabase et des comptes associés.
- Les contributeurs ont un accès en écriture au dépôt (et, si nécessaire, un rôle « Developer » sur Supabase).
- La branche `main` est protégée : on passe par une demande de fusion relue.
- Double authentification recommandée sur GitHub et Supabase.
- Données des utilisateurs : ne pas les copier hors de Supabase, ne pas lire les messages privés, respecter le RGPD.
