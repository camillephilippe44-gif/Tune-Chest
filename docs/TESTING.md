# Tester ReelMate

Trois niveaux de vérification, du plus rapide au plus complet. Les deux premiers tournent automatiquement sur GitHub à chaque envoi (onglet **Actions**, job `verifier`, obligatoire pour fusionner dans `main`).

## 1. Vérifications statiques : `tools/check.py`

```bash
python3 tools/check.py
```

- Syntaxe de chaque script de `data/`, `js/` et `vendor/`.
- Cache de `sw.js` nommé d'après la version (`js/version.js`) ; version publique déclarée dans `PUBLIC_VERSIONS`.
- Code lisible ([ADR 0007](adr/0007-code-lisible-et-compilation.md)) : taille des fichiers et des lignes, ni HTML ni style dans le JavaScript.
- Tout fichier local chargé par `index.html` (`<script src>`, `<link rel="stylesheet">`) est dans la liste `CORE` de `sw.js`. Sinon, l'appli s'ouvre incomplète hors ligne.
- Aucun nom utilisé sans être déclaré ni importé (`tools/undeclared.mjs`).
- Aucun texte français sans traduction anglaise (`tools/i18n_check.py`).
- Aucun accès à l'écran (`document`, `innerHTML`, `toast`…) dans `src/js/core/` et `src/js/services/`.
- Tests unitaires (`tests/unit/`) : accords, lecture d'un morceau, données, synchro, et les calculs de chaque écran. À lancer seuls avec :

```bash
npm test
```

`tests/unit/setup.mjs` permet à Node de lire les gabarits `.html` et fournit un faux `localStorage`. Aucun appel réel au serveur. Un test qui a besoin d'un autre écran donne sa version simple avec `provide({ … })`. Une nouvelle clé de stockage doit être déclarée dans `src/js/core/storage.js` (`TC_KEYS`), sinon `storage.test.mjs` échoue.

## 2. Test de fumée : `tests/smoke.py`

Ouvre l'appli dans un navigateur sans écran, avec des données fictives et **sans aucun appel à Supabase** :

1. ouverture sans erreur dans la console ;
2. passage par chacun des écrans ;
3. création d'un morceau, rechargement : il est toujours là ;
4. éditeur de grille, grille plein écran, éditeur de diagramme ; puis vrais gestes dans l'écran des grilles et dans l'éditeur de diagrammes (cases, nom automatique, favori) création d'une suite dans l'onglet Suites, note montée et enregistrée dans l'éditeur de partition, partition plein écran, nouvelle chanson affichée en grand, groupe créé avec une tâche, élève créé avec un cours, setlist créée et ouverte en plein écran, onglets de la communauté, métronome et accordeur, import d'un fichier audio au dictaphone, recherche et réglage d'un morceau du catalogue, ajout d'un morceau en ABC, séance du jour, recherche dans l'aide, réglages, profils et compte, amis, boîte à retours, recherche globale, Aléatoire, corbeille et sauvegarde (onglet, saisie d'accords, ajout de mesure, réglage, enregistrement à la fermeture) ;
5. réseau coupé, rechargement : l'appli s'ouvre depuis le cache.

Le test se sert de `window.ReelMate` (`features/startup/test-access.js`) : `ReelMate.app` = ce que les écrans se prêtent, `ReelMate.getCatalogue()` = les données.

Installation (une fois, sur l'ordinateur de développement ; rien n'est publié avec l'appli) :

```bash
python3 -m pip install -r tests/requirements.txt
```

```bash
python3 -m playwright install chromium
```

Lancer :

```bash
node tools/build.mjs && python3 tests/smoke.py dist
```

Pour la version publique : même commande sur la branche `main`, avec `node tools/build.mjs public`. Avec Google Chrome déjà installé, on peut éviter le téléchargement de Chromium : `node tools/build.mjs && SMOKE_CHANNEL=chrome python3 tests/smoke.py dist`.

## 3. Test manuel sur iPhone (avant chaque déploiement public)

Sur `/Tune-Chest/beta/`, version installée sur l'écran d'accueil :

- [ ] l'appli s'ouvre et affiche le bon numéro de version (Réglages) ;
- [ ] les trois espaces et leurs onglets ;
- [ ] lecture d'un morceau (son), métronome, enregistrement ;
- [ ] grille d'accords : édition, plein écran, lecture en boucle ;
- [ ] synchro entre deux appareils (avec un compte de test) ;
- [ ] mode avion : l'appli s'ouvre et les morceaux sont là.

## Règles

- Jamais de test avec les vrais comptes ou les données d'utilisateurs : compte de test et données fictives.
- Un bug corrigé dans la logique pure (synchro, accords, grilles) gagne un test unitaire dans `tests/unit/`.
