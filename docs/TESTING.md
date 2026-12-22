# Tester ReelMate

Trois niveaux de vérification, du plus rapide au plus complet. Les deux premiers tournent automatiquement sur GitHub à chaque envoi (onglet **Actions**, job `verifier`, obligatoire pour fusionner dans `main`).

## 1. Vérifications statiques : `tools/check.py`

```bash
python3 tools/check.py
```

- Syntaxe de chaque script (intégré à `index.html` ou en fichier séparé dans `data/`, `js/`, `vendor/`).
- `APPV` = nom de cache de `sw.js` ; version publique déclarée dans `VMAP`.
- Tout fichier local chargé par `index.html` (`<script src>`, `<link rel="stylesheet">`) est dans la liste `CORE` de `sw.js`. Sinon, l'appli s'ouvre incomplète hors ligne.
- Aucun texte français sans traduction anglaise (`tools/i18n_check.py`).
- Aucun accès à l'écran (`document`, `innerHTML`, `toast`…) dans `src/js/core/` et `src/js/services/`.
- Tests unitaires de `src/js/core/` et `src/js/services/` : fusion de la synchro, accords, grilles, registre des clés de stockage, appels Supabase (simulés, jamais réels). À lancer seuls avec :

```bash
node --test tests/unit/*.test.mjs
```

Chaque fichier de `js/core/` et `js/services/` est chargé dans Node tel quel par `tests/unit/charge.mjs` ([ADR 0005](adr/0005-logique-pure-en-scripts-classiques.md)), qui fournit au besoin un faux `localStorage` (`faux_stockage`) et un faux réseau (`faux_fetch`). Une nouvelle clé de stockage doit être déclarée dans `src/js/core/storage.js` (`TC_KEYS`), sinon `storage.test.mjs` échoue.

## 2. Test de fumée : `tests/smoke.py`

Ouvre l'appli dans un navigateur sans écran, avec des données fictives et **sans aucun appel à Supabase** :

1. ouverture sans erreur dans la console ;
2. passage par chacun des écrans connus de `show()` ;
3. création d'un morceau, rechargement : il est toujours là ;
4. éditeur de grille, grille plein écran, éditeur de diagramme ; puis vrais gestes dans l'écran des grilles et dans l'éditeur de diagrammes (cases, nom automatique, favori) création d'une suite dans l'onglet Suites, note montée et enregistrée dans l'éditeur de partition, partition plein écran, nouvelle chanson affichée en grand, groupe créé avec une tâche, élève créé avec un cours, setlist créée et ouverte en plein écran, onglets de la communauté, métronome et accordeur, import d'un fichier audio au dictaphone, recherche et réglage d'un morceau du catalogue, ajout d'un morceau en ABC, séance du jour, recherche dans l'aide, réglages, profils et compte, amis, boîte à retours, recherche globale, Aléatoire, corbeille et sauvegarde (onglet, saisie d'accords, ajout de mesure, réglage, enregistrement à la fermeture) ;
5. réseau coupé, rechargement : l'appli s'ouvre depuis le cache.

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
- Un bug corrigé dans la logique pure (synchro, accords, grilles) gagne un test unitaire dans `tests/unit/` (la zone doit être dans `js/core/`).
