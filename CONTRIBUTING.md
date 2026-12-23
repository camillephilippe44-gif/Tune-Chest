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
| `src/index.html` | Le squelette HTML de la page. |
| `src/js/features/` | Les écrans, un dossier par écran (carte dans `docs/ARCHITECTURE.md`). |
| `src/js/bridges/` | Ce que les écrans se prêtent ; un écran n'en importe jamais un autre. |
| `src/js/shared/` | Outils communs aux écrans. |
| `src/js/services/` | Accès aux données (catalogue, compte, Supabase), sans écran, testé avec un faux serveur. |
| `src/js/core/` | Logique pure (accords, rythmes, ABC), sans écran, testée ; `storage.js` : registre des clés de stockage (toute nouvelle clé s'y déclare). |
| `src/js/version.js` | Version de l'appli. |
| `src/css/` | Style commun ; celui de chaque écran est dans son dossier. |
| `src/vendor/` | Bibliothèques tierces non modifiées, avec leurs licences (voir `src/vendor/README.md`). |
| `src/data/` | `i18n-en.js` (traductions, une par ligne), `help.js` (aide FR/EN), `dgdb.js` (positions d'accords, d'après chords-db, MIT). |
| `src/sw.js` | Service worker (hors connexion, notifications). |
| `channels/beta/`, `channels/public/` | Manifeste et icônes propres à chaque version. |
| `tools/check.py` | Vérifications automatiques (voir plus bas). |
| `tools/i18n_check.py` | Liste les textes français sans traduction anglaise. |
| `tools/build.mjs` | Assemble l'appli à publier dans `dist/`. |
| `docs/BILAN-TECHNIQUE.md` | État des lieux (dette technique, volumétrie) et priorités. Point de départ conseillé. |
| `docs/MIGRATION-ARCHITECTURE.md` | Histoire de la migration, du fichier unique aux modules (terminée). |
| `docs/adr/` | Décisions d'architecture (ADR) : pourquoi on a choisi telle structure. |
| `docs/ARCHITECTURE.md` | Carte à jour du code (couches, écrans, données, dépendances). |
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

## Lancer l'appli sur son ordinateur

```bash
node tools/build.mjs && python3 -m http.server -d dist
```

Puis ouvrir http://localhost:8000. Pour tester sur iPhone : même réseau Wi-Fi, adresse IP de l'ordinateur au lieu de `localhost` (certaines fonctions, comme le micro ou les notifications, demandent le HTTPS de la version de test en ligne).

## Façon de travailler

1. **Créer une branche** pour chaque changement : `git switch beta && git switch -c grilles-transposition`.
2. Modifier les fichiers de `src/`, une zone à la fois, puis `npm run format`. Un nouvel écran s'ajoute à `src/js/main.js`, son style à `src/css/main.css`.
3. **Lancer les vérifications** : `python3 tools/check.py` doit finir par « ✓ Tout est bon. »
4. Tester dans le navigateur (et si possible sur iPhone, c'est l'appareil principal des utilisateurs).
5. Pousser la branche et ouvrir une **demande de fusion** (pull request) vers `beta`, en expliquant ce qui change et ce qu'il faut tester.
6. Après relecture et vérifications vertes, la fusion dans `beta` publie automatiquement la version de test (`/beta/`).

### Numéro de version

À chaque publication de test :
- augmenter `VERSION_CODE` dans `src/js/version.js` (ex. `tc-v573` → `tc-v574`) ;
- `VERSION_LABEL` suit la forme « 6.7 β1 », « 6.7 β2 »…

Si deux demandes de fusion sont ouvertes en même temps, la seconde à fusionner reprend le numéro suivant.

### Déploiement pour tout le monde

**Seulement à la demande de Camille.** `VERSION_LABEL` passe à « 6.7 » (sans β), ajouter `"tc-vXXX": "6.7"` dans `PUBLIC_VERSIONS` (même fichier), puis demande de fusion de `beta` vers `main` : la fusion publie. GitHub refuse un numéro β sur `main`.

### Textes et traductions

L'appli est en français. Chaque nouveau texte visible a sa traduction anglaise dans `EN2` (texte exact) ou `EP` (motif regex), dans `src/data/i18n-en.js` (une entrée par ligne : ajouter une ligne). `python3 tools/i18n_check.py` doit annoncer 0 texte à traduire (c'est aussi vérifié par `tools/check.py`). Les rubriques d'aide (`src/data/help.js`) existent en français et en anglais : mettre les deux à jour pour une nouvelle fonction.

### Style du code

- Code réécrit ou nouveau : règles de l'[ADR 0007](docs/adr/0007-code-lisible-et-compilation.md). Commentaires en français.
- Pas de nouvelle dépendance sans en parler d'abord.
- Repères utiles (grilles, diagrammes, lecture…) : voir `CLAUDE.md`.

## Vérifications automatiques

À chaque envoi sur GitHub et à chaque demande de fusion, GitHub lance `tools/check.py` (onglet **Actions** du dépôt) :

- syntaxe des fichiers séparés (`data/`, `js/`, `vendor/`) et présence de tout fichier chargé au démarrage dans la liste `CORE` de `sw.js` ;
- code lisible ([ADR 0007](docs/adr/0007-code-lisible-et-compilation.md)) : taille des fichiers et des lignes, ni HTML ni style dans le JavaScript ;
- version publique (sans β) bien déclarée dans `PUBLIC_VERSIONS` ;
- aucun texte français sans traduction anglaise ;
- aucun accès à l'écran dans `src/js/core/` et `src/js/services/` ;
- tests unitaires de `src/js/core/` et `src/js/services/` (`npm test`), dont le registre des clés de stockage.

Puis `tests/smoke.py` (test de fumée) ouvre l'appli dans un navigateur sans écran, sur l'appli assemblée : tous les écrans, création d'un morceau, grille et diagramme, ouverture hors ligne. Aucun appel à Supabase. Installation et usage en local : [`docs/TESTING.md`](docs/TESTING.md).

Une croix rouge = ne pas fusionner. Le message indique le fichier ou l'écran en cause.

## Accès et responsabilités

- Camille reste propriétaire du dépôt GitHub, du projet Supabase et des comptes associés.
- Les contributeurs ont un accès en écriture au dépôt (et, si nécessaire, un rôle « Developer » sur Supabase).
- La branche `main` est protégée : on passe par une demande de fusion relue.
- Double authentification recommandée sur GitHub et Supabase.
- Données des utilisateurs : ne pas les copier hors de Supabase, ne pas lire les messages privés, respecter le RGPD.
