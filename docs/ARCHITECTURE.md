# Architecture de ReelMate (état actuel)

> Carte **à jour** du code. À modifier dans la même PR que tout changement de structure.
> Où l'on va : [MIGRATION-ARCHITECTURE.md](MIGRATION-ARCHITECTURE.md). Pourquoi : [adr/](adr/).
> Étapes de migration faites : **0** (filet de sécurité), **1** (CSS, 6.8 β1) **2** (données, 6.8 β2) et **3** (bibliothèques dans `vendor/`, 6.8 β3). Prochaine : 4 (découpage du script en zones).

## Vue d'ensemble

```mermaid
flowchart LR
  U[iPhone / navigateur] -->|HTTPS| GP[GitHub Pages<br/>/Tune-Chest/ et /Tune-Chest/beta/]
  GP --> APP[index.html<br/>HTML + JS] --> CSS[css/app.css]
  APP <-->|cache hors ligne| SW[sw.js<br/>cache tc-vNNN]
  APP <-->|localStorage| LS[(Appareil<br/>état S + clés tc_*)]
  APP <-->|REST + RPC, clé publique| SB[(Supabase<br/>comptes, synchro, communauté)]
  SB -->|déclencheurs| PUSH[fonction Edge tc-push] -->|notifications| U
  APP -->|CDN| ABC[abcjs 6.2.3]
```

## Environnements

| | Version de test | Version publique |
|---|---|---|
| Adresse | `/Tune-Chest/beta/` | `/Tune-Chest/` |
| Fichiers | `beta/` | racine (copiée par `tools/deploy.sh`) |
| Mise à jour | à chaque fusion dans `main` | sur décision de Camille |
| Cache du service worker | `b-tc-vNNN` | `tc-vNNN` |
| Manifeste et icônes | « ReelMate β », icônes β | propres à la racine, jamais copiés |

## Fichiers servis (dans `beta/`, identiques à la racine après déploiement)

| Fichier | Rôle |
|---|---|
| `index.html` | L'appli (1,4 Mo) : HTML (~10 Ko), script principal (1,4 Mo), quelques petits styles dans le JS (`GCSS`, `DGCSS`, écrans) |
| `data/i18n-en.js` | Traductions anglaises : `EN2` (texte exact, une entrée par ligne, ordre conservé) et `EP` (motifs) |
| `data/help.js` | Aide : `HELP` (FR) et `HELP_EN` |
| `data/dgdb.js` | Positions d'accords `DGDB` (d'après chords-db, MIT) |
| `css/app.css` | Style principal (78 Ko), chargé dans `<head>`, dans la liste `CORE` du service worker |
| `sw.js` | Service worker : préchargement de la liste `CORE`, réseau d'abord puis cache en secours, notifications push |
| `manifest.webmanifest` | Installation PWA (propre à chaque environnement) |
| `vendor/lame.min.js` | Encodage MP3 des enregistrements (LGPL, `vendor/LICENSE-lame.txt`), chargé à la demande (aussi dans un Worker), préchargé pour le hors ligne |
| `vendor/qrcode.min.js` | QR codes (MIT), chargé à la demande |
| `vendor/README.md` | Liste des bibliothèques, versions, licences |
| `qr.svg`, icônes | Images |

Ordre de chargement en fin de `<body>` : `data/i18n-en.js`, `data/help.js`, `data/dgdb.js` (scripts classiques, mêmes noms globaux qu'avant), puis le script principal.

## Carte du script principal

Le script s'exécute **à la fin du `<body>`** (tout le HTML est déjà là). Zones dans l'ordre :

| Lignes (≈) | Zone | Repères |
|---|---|---|
| 1 – 130 | Démarrage, journal d'erreurs, état `S`, sauvegarde | `errLog`, `svFail`, `S`, `save`, `toast` |
| 130 – 860 | Enregistreur, audio, lecteur | `recStart` |
| 860 – 1430 | Navigation, barre du bas, espaces, écrans | `show`, `nav`, `SPACE`, `spGo`, `TABS` |
| — | Aide FR/EN → `data/help.js` | `HELP`, `HELP_EN` |
| 1510 – 2240 | Morceaux, fiches, partitions ABC | `find`, `parse` |
| 2240 – 2840 | Grilles d'accords et diagrammes | `gridHtml`, `dgParse`, `DGDB`, `dgVoicings`, `dgEditor`, `openGrid`, `vGrid`, `openGridView`, `chordEvsG` |
| 2840 – 3570 | Suites, impression, réglages, statistiques | `vSets`, `stPing`, `useTick` |
| 3570 – 3600 | Traductions : moteur (données → `data/i18n-en.js`) | `ESUB`, `trNode`, `cfm` |
| 3600 – 3940 | Administration | `admBox`, `openAdmin`, `openStats`, `openErrLog` |
| 3940 – 4500 | Comptes, Supabase, partage, communauté, sessions, synchro | `cGet`, `sbF`, `cloudUp`, `shSyncAll`, `vSes`, `msgLoad`, `merge3`, `syncNow`, `inboxCheck` |
| 4500 – fin | Profils, amis, gestionnaires globaux | `pseudoRow` |

Les écrans sont des fonctions `vXxx()` appelées par `show()` selon la variable globale `tab` (37 écrans). Les espaces Session / Groupe / Enseignement (`SPACE` = `s` / `b` / `e`) filtrent la barre du bas.

## État et données

- **`S`** : données de l'utilisateur (`tunes`, `sets`, grilles, répertoires…), enregistrées dans `localStorage` par `save()` ; une alerte s'affiche si l'appareil est plein (`svFail`).
- **~60 clés `tc_*`** dans `localStorage` : réglages d'affichage, identifiant d'appareil (`tc_devid`), file d'erreurs (`tc_errq`), statistiques (`tc_use`, `tc_nostat`)…
- **Synchro** : `syncNow` toutes les minutes ; fusion à trois `merge3` ; écriture par `tc_sync_push` avec numéro de révision (`rev`). Sauvegarde complète (`backups`) 2 min après un changement, 10 gardées par compte.
- **Serveur** : schéma complet dans [`supabase/schema.sql`](../supabase/schema.sql), sécurité dans [`supabase/SECURITE.md`](../supabase/SECURITE.md).

## Minuteurs (charge réseau)

`syncNow` 1 min · `inboxCheck` 1 min (~4 requêtes) · `shSyncAll` 45 s · `stPing` 10 min (si visible) · catalogue TheSession (24,6 Mo) une fois par semaine. Détails : [BILAN-TECHNIQUE.md](BILAN-TECHNIQUE.md).

## Dépendances externes

| Dépendance | Version | Licence | Chargement |
|---|---|---|---|
| abcjs | 6.2.3 | MIT | CDN cdnjs, secours jsDelivr, mis en cache par le SW |
| lamejs (LAME) | — | LGPL | `vendor/lame.min.js` |
| QRCode.js | — | MIT | `vendor/qrcode.min.js`, à la demande |
| qrcode-generator, jsQR | 1.4.4, 1.4.0 | MIT | CDN, à la demande (synchro par QR) |
| pdf.js | 3.11.174 | Apache 2.0 | CDN, à la demande (import de PDF) |
| chords-db (dérivé, `DGDB`) | — | MIT | `data/dgdb.js` |
