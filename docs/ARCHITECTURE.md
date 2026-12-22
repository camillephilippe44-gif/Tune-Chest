# Architecture de ReelMate (état actuel)

> Carte **à jour** du code. À modifier dans la même PR que tout changement de structure.
> Où l'on va : [MIGRATION-ARCHITECTURE.md](MIGRATION-ARCHITECTURE.md). Pourquoi : [adr/](adr/).
> Étapes de migration faites : **0** (filet de sécurité), **1** (CSS, 6.8 β1) **2** (données, 6.8 β2) et **3** (bibliothèques dans `vendor/`, 6.8 β3). **4** (script découpé dans `js/legacy/`, 6.9 β4) **5** (logique pure dans `js/core/`, testée, 6.9 β5) et **6** (accès aux données dans `js/services/`, registre des clés de stockage, 6.9 β6). **7** en cours (écrans un par un dans `js/features/` : grilles 6.9 β7, diagrammes 6.9 β8, suites 6.9 β9, partitions 6.9 β10, chansons 6.9 β11, Groupe 6.9 β12, Enseignement 6.9 β13, Live et setlists 6.9 β14, communauté 6.9 β15, outils 6.9 β16, dictaphone 6.9 β17, catalogue 6.9 β18, ajout de morceaux 6.9 β19, révision 6.9 β20, aide 6.9 β21, réglages et compte 6.9 β22, amis 6.9 β23, administration 6.9 β24, sauvegarde, Aléatoire, corbeille et recherche 6.9 β25).

## Vue d'ensemble

```mermaid
flowchart LR
  U[iPhone / navigateur] -->|HTTPS| GP[GitHub Pages<br/>/Tune-Chest/ et /Tune-Chest/beta/]
  GP --> APP[index.html<br/>HTML] --> CSS[css/app.css]
  APP --> JS[js/legacy/*.js]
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
| Branche git | `beta` | `main` |
| Fichiers | `src/` + `channels/beta/` | `src/` + `channels/public/` |
| Mise à jour | à chaque envoi sur `beta`, si les vérifications sont vertes | fusion de `beta` dans `main`, sur décision de Camille |
| Cache du service worker | `b-tc-vNNN` | `tc-vNNN` |
| Manifeste et icônes | « ReelMate β », icônes β | « ReelMate » |

## Fichiers servis (dans `src/`, assemblés dans `dist/` par `tools/build.mjs`)

| Fichier | Rôle |
|---|---|
| `index.html` | Le squelette HTML (~12 Ko) et la liste des scripts |
| `js/core/*.js` | Logique pure, sans DOM ni stockage, testée par `node --test` : fusion de la synchro, accords, grilles ; `storage.js` = registre des clés de stockage (voir la carte) |
| `js/services/*.js` | Accès aux données, sans écran, testé avec un faux Supabase : appel REST et session, synchro, sauvegardes, membres et catalogues publics |
| `js/legacy/*.js` | Le code de l'appli (14 fichiers, le reste est parti dans `js/features/`, voir la carte plus bas) ; quelques petits styles restent dans le JS (`GCSS`, `DGCSS`) |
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

Ordre de chargement en fin de `<body>` : `data/i18n-en.js`, `data/help.js`, `data/dgdb.js`, puis `js/core/sync-merge.js`, `chords.js`, `grid-model.js`, `storage.js`, puis `js/services/supabase.js`, `sync.js`, `backups.js`, `members.js`, puis `js/legacy/00-version.js` … `03-echanges-ceili.js`, `js/features/songs/setlists.js`, `live.js`, `lyrics.js`, `screen.js`, `js/features/band/base.js`, `agenda.js`, `screen.js`, `sets.js`, `free-grid.js`, `js/features/teach/index.js`, `js/features/setlists/index.js`, `js/legacy/06-enseignement.js`, `js/features/install/index.js`, `js/features/help/index.js`, `07-catalogue.js`, `js/features/review/index.js`, `js/features/catalog/screen.js`, `links.js`, `list.js`, `js/legacy/08-abc-recherche.js`, `09-stylet-accords.js`, `js/features/diagrams/strip.js`, `editor.js`, `js/legacy/10-grilles-partitions.js`, `js/features/add/index.js`, `js/features/grids/display.js`, `editor.js`, `screen.js`, `manage.js`, `js/features/sets/helpers.js`, `view.js`, `screen.js`, `js/features/scores/full.js`, `editor.js`, puis `js/legacy/11-beta-admin.js`, `js/features/import/index.js`, `js/features/backup/index.js`, `js/features/random/index.js`, `js/features/trash/index.js`, `js/features/search/index.js`, `js/features/admin/index.js`, `js/legacy/12-comptes-communaute.js`, `js/features/settings/index.js`, `js/features/community/musicians.js`, `sessions.js`, `session-rep.js`, `messages.js`, `js/features/tools/index.js`, `js/legacy/13-outils-dictaphone.js`, `js/features/recorder/store.js`, `devices.js`, `aac.js`, `player.js`, `scan.js`, `screen.js`, `js/legacy/14-amis.js`, `js/features/friends/index.js`, `js/legacy/99-demarrage.js` (scripts classiques, mêmes noms globaux qu'avant).

## Carte du code (`js/legacy/`, étape 4)

Le script principal est découpé **tel quel** en scripts classiques, chargés dans cet ordre à la fin du `<body>` (tout le HTML est déjà là). Ils partagent la même portée globale : une fonction d'un fichier peut appeler celle d'un autre, **mais pas pendant le chargement** si elle est définie dans un fichier suivant (voir `99-demarrage.js`).

| Fichier | Contenu | Repères |
|---|---|---|
| `../core/sync-merge.js` | Fusion à trois de la synchro (sorti de la zone 12) | `merge3`, `jEq` |
| `../core/chords.js` | Instruments, types d'accords, noms, positions (sorti de la zone 09) | `DGT`, `DGQ`, `dgParse`, `dgName`, `dgVoicings` |
| `../core/grid-model.js` | Décalages d'accords, mesures à plat, parties A / A′ (sorti de la zone 08) | `chSh`, `chMk`, `gridFlat`, `gridParts` |
| `../core/rhythms.js` | Ordre des rythmes, commun à toute l'appli | `RHYTHM_ORDER`, `rhythmRank` (anciens noms `RO`, `rk`) |
| `../core/storage.js` | Registre `TC_KEYS` : chaque clé de stockage de l'appareil et son rôle | `TC_KEYS` |
| `../services/supabase.js` | Supabase : adresse, session du compte, appel REST, messages d'erreur | `SB`, `cGet`, `cTok`, `sbF`, `cErr` |
| `../services/sync.js` | État et garde-fous de la synchro (`syncNow` reste dans la zone 12 : dialogues) | `syOn`, `syBase`, `sySetBase`, `sySusp`, `syNorm` |
| `../services/backups.js` | Sauvegardes en ligne | `buildFull`, `cloudUp`, `cloudList`, `cloudGet` |
| `../services/members.js` | Pseudo, photos, messages non lus, catalogue public | `myPseudo`, `setPseudo`, `avLoad`, `pubPush`, `commCats` |
| `00-version.js` | **Version de l'appli** : à changer à chaque publication | `APPV`, `APPL`, `VMAP` |
| `01-base.js` | Journal d'erreurs, sauvegarde, rendu ABC, état `S` | `errLog`, `svFail`, `save`, `toast`, `parse` |
| `02-reconnaissance.js` | Entraînement, reconnaissance audio (enregistreur, session) | `recStart`, `recProcess` |
| `03-echanges-ceili.js` | Synchro par QR codes, échanges, Céilí | `loadLib`, `SYNC` |
| `../features/songs/setlists.js` | Chansons : setlists de concert (à la place de l'ancien `04`) | `slLines`, `slSongPick`, `slPack` |
| `../features/songs/live.js` | Chansons : mode Live, import PDF | `lvOpen`, `lvPdfText` |
| `../features/songs/lyrics.js` | Chansons : paroles (mise en forme, accords, capo, stylet), éditeur | `lyHtml`, `lyTr`, `lvEdit` |
| `../features/songs/screen.js` | Chansons : onglet, carte, partage, impression, infos, en grand | `vSongs`, `sgCard`, `sgView` |
| `../features/band/base.js` | Groupe : base de l'espace (à la place de l'ancien `05`), onglet, photo, options, corbeille | `BDS`, `vBand`, `bdOpts`, `bdBin` |
| `../features/band/agenda.js` | Groupe : agenda, notes de répétition, sondages, tâches | `bdAg`, `bdEv`, `bdTd` |
| `../features/band/screen.js` | Groupe : chansons et setlists du groupe, câblage des boutons | `bdSg`, `bdSl`, `bdWire` |
| `../features/band/sets.js` | Groupe : sets, répertoire, collections, page d'un set, lecteur | `bdRp`, `zPage`, `zPlay` |
| `../features/band/free-grid.js` | Groupe : grille libre d'un set | `zGrid`, `zSheet` |
| `../features/teach/` | Espace Enseignement : élèves, fiche, cours, questions (chargé juste avant `06`). **Réécrit** | `lessons.js` (calculs), `store.js` (données), `student-sheet.js`, `lesson-editor.js`, `questions.js`, `overview.js` ; vers l'ancien code : `vCrs`, `vCrl`, `vCrq`, `CRS`, `crClose` |
| `../features/setlists/` | Setlists : liste, édition, choix, plein écran, PDF, partage, onglet Live (chargé juste avant `06`). Le modèle d'une setlist (`slLines`…) est encore dans `songs/setlists.js`. **Réécrit** | `items.js` (calculs), `editor.js`, `picker.js`, `full-screen.js`, `pdf.js`, `live-screen.js` ; vers l'ancien code : `vSetlist`, `vLive`, `openSetlist` |
| `06-enseignement.js` | Navigation, les trois espaces, rôles, icônes, accueil (le nom est resté) | `nav`, `navGo`, `SPACE`, `isAdmin`, `welcomeOnce` |
| `../features/install/` | Installer l'appli : bandeau, explications par appareil, écran Installer (chargé juste après `06`). **Réécrit** | `prompt.js`, `banner.js`, `screen.js` |
| `../features/help/` | Aide : recherche, thèmes, articles (textes dans `data/help.js`). **Réécrit** : `ranking.js` = calcul pur, testé | `openHelpScreen`, `ranking.js` |
| `07-catalogue.js` | Tablatures (accordéon, concertina, abcjs), affichage des partitions, navigation (`show`) | `RAbc`, `tabAbc`, `show` |
| `../features/review/` | Révision espacée : séance du jour, bandeau. **Réécrit** (ADR 0007) : `schedule.js` = calcul pur, testé | `index.js`, `schedule.js`, `session.js` |
| `../features/catalog/screen.js` | Catalogue : onglet Mes morceaux / À apprendre, filtres (chargé juste après `07`) | `vCat`, `OPT`, `FV` |
| `../features/catalog/links.js` | Catalogue : liens d'écoute (YouTube, ouverture dans l'appli) | `lnkPanel`, `openExt`, `ytAuthor` |
| `../features/catalog/list.js` | Catalogue : liste, carte d'un morceau, infos, renommer, champs | `list`, `find`, `renT`, `fields` |
| `08-abc-recherche.js` | Transposition, bases de recherche, grille automatique, accords habituels, clavier | `autoGrid`, `chHabits`, `gPal`, `transChord` |
| `09-stylet-accords.js` | Stylet, impression, versions The Session, sélection multiple | `openPrint`, `openVers` |
| `../features/diagrams/strip.js` | Diagrammes : instrument, favoris, bandeau, doigtés, dessin (chargé juste après `09`) | `DGON`, `DGTUN`, `dgStrip`, `dgSvg`, `dgFing` |
| `../features/diagrams/editor.js` | Diagrammes : éditeur, styles | `dgEditor`, `dgChoose`, `DGCSS` |
| `10-grilles-partitions.js` | Écran allumé, zoom à deux doigts, menu des répertoires, export MusicXML, QR, partage, répertoires, versions | `awkSync`, `pzAttach`, `vRep`, `shareTunes` |
| `../features/add/` | Ajouter : ABC collé, fichiers, liens et tableau Google Sheets, bases The Session et irishtune, quelques notes, morceau vierge, carnet thesession.org (chargé juste après `10`). La recherche dans les bases est encore dans `08` (pont `shared/legacy-search.js`). **Réécrit** | `screen.js`, `paste-form.js`, `tunes.js` (sans doublon), `links.js`, `melody.js` et `thesession-tunes.js` (calculs), `link-import.js`, `thesession-import.js`, `*-dialog.js` ; vers l'ancien code : `vAdd`, `SSC` |
| `../features/grids/display.js` | Grilles : affichage (chargé après `10`, comme les trois suivants) | `gridHtml`, `chHtml`, `chLv`, `fitGrid` |
| `../features/grids/editor.js` | Grilles : éditeur plein écran | `openGrid`, `chordMidi`, `hwParse` |
| `../features/grids/screen.js` | Grilles : onglet 🎸 Grilles | `vGrid` |
| `../features/grids/manage.js` | Grilles : création, lecture suivie, versions, plein écran « pour jouer » | `openGridNew`, `chordEvsG`, `gAll`, `gDelete`, `openGridView` |
| `../features/sets/helpers.js` | Suites : outils partagés (catégorie, nom, début d'un morceau, transitions, accompagnement) | `autoCat`, `setName`, `first4`, `withEnd`, `setPrev` |
| `../features/sets/view.js` | Suites : plein écran « pour jouer », aperçus | `openSetView`, `rend4` |
| `../features/sets/screen.js` | Suites : onglet, recherche, liste, export, partage | `vSets`, `shareSet`, `openFromProf` |
| `../features/scores/full.js` | Partitions : plein écran d'un morceau, n mesures par ligne | `scoreFull`, `abcBreak` |
| `../features/scores/editor.js` | Partitions : éditeur de partition | `openFix`, `fx4`, `fxMap` |
| `11-beta-admin.js` | Versions d'amis, traductions (moteur), fenêtres de confirmation, bandeau « Annuler », base The Session, réglages d'affichage, actualisation (le nom est resté) | `trNode`, `cfm`, `undoBar`, `refreshApp` |
| `../features/import/` | Import de tout ce qu'on reçoit (fichier, lien, message, ami, élève), avec choix si le morceau existe déjà (chargé juste après `11`). **Réécrit**, testé | `importCatalogue`, `tunes.js` |
| `../features/backup/` | Sauvegarde dans un fichier et restauration ; écrans Exporter et Répertoire de groupe. **Réécrit** | `backup-panel.js`, `backup-file.js` |
| `../features/random/` | Aléatoire : suite, tonalité, blind test. **Écran modèle, réécrit** (ADR 0007) : modules, gabarits HTML et style séparés, regroupés en un fichier par `tools/build.mjs` | `index.js`, `screen.js`, `draw.js` |
| `../shared/` | Code commun aux écrans réécrits ; `legacy.js`, `legacy-sharing.js`, `legacy-setlists.js`, `legacy-audio.js`, `legacy-search.js`, `legacy-account.js` et `legacy-profiles.js` sont les seuls ponts vers les anciens noms globaux | `loadTemplates`, `exposeToLegacy` |
| `../features/fresh-page/` | Page à jour : juste après une publication, recharge une fois si GitHub Pages donne encore l'ancienne page. Chargé en premier (`<head>`). **Écrit** selon l'ADR 0007 : `page-version.js` = calcul pur, testé | `index.js` |
| `../features/trash/` | Corbeille personnelle (30 jours). **Réécrit** : `entries.js` = calcul pur, testé | `trashCapture`, `trashForget` |
| `../features/search/` | Recherche globale 🔍. **Réécrit** : `sources.js` = où chercher ; ajouter une source = une ligne | `index.js`, `sources.js` |
| `../features/admin/` | Version β, boîte à retours, journal des erreurs, statistiques, tableau de bord, modération (chargé juste après `11`). Les tables sont créées par `supabase/schema.sql`. **Réécrit** | `beta.js`, `feedback-*.js`, `errors-*.js`, `usage.js`, `dashboard.js`, `moderation.js`, `roles.js` et `error-groups.js` (calculs), `server.js` ; vers l'ancien code : `BETA`, `admBox`, `fbOpen`, `errFlush`, `useTick` |
| `12-comptes-communaute.js` | Sauvegardes internes, documents partagés (`sh…`), photos des musiciens, import MusicXML, versions de la communauté, synchro, boîte de réception | `shSyncAll`, `shStart`, `syncNow`, `inboxCheck` |
| `../features/settings/` | Menu ⚙, compte et connexion par code, sauvegardes en ligne, profil public, notifications, profils de l'appareil, photo recadrée (chargé juste après `12`). Le HTML du menu est dans `src/index.html`. **Réécrit** | `menu.js`, `account-dialog.js`, `sign-in.js`, `after-sign-in.js`, `account-panel.js`, `restore.js`, `push.js`, `push-test.js` et `crop-frame.js` (calculs), `profiles.js`, `profiles-dialog.js` ; vers l'ancien code : `openAccount`, `openProf`, `profLbl`, `invHtml`, `pubAuto`, `menuMark`, `cropPhoto`, `restoreFull` |
| `../features/community/musicians.js` | Communauté : onglet Musiciens, catalogue d'un musicien, import (chargé juste après `12`) | `vMus`, `musOne`, `musImport`, `azMount`, `mbAdd` |
| `../features/community/sessions.js` | Communauté : sessions et concerts, carte, agenda | `vSes`, `vAgd`, `agdOne`, `miniMap`, `pickMusician` |
| `../features/community/session-rep.js` | Communauté : répertoire officiel, annonces, fiche d'une session | `vOff`, `agdPosts`, `sesEdit`, `sesOne` |
| `../features/community/messages.js` | Communauté : messagerie, musiciens bloqués | `vMsg`, `msgThread`, `msgLoad`, `blocksRow` |
| `../features/tools/` | Métronome, accordeur, micro partagé avec le dictaphone et la reconnaissance (chargé juste avant `13`). **Réécrit** | `microphone.js`, `audio-samples.js`, `tempo.js`, `metronome.js`, `pitch.js`, `tunings.js`, `tuner.js` ; vers l'ancien code : `vMet`, `vTun`, `micGet`, `micListen`, `toolLeave`, `mkRes`, `wavBlob` |
| `13-outils-dictaphone.js` | Ce qui reste (le nom est resté) : ancrage des listes dépliées, barre A–Z à gauche, présence des musiciens connectés | `ankScroller`, `azLeft`, `onlOpen` |
| `../features/recorder/store.js` | Dictaphone : enregistrements (IndexedDB), démarrage, MP3 (chargé juste après `13`) | `DIC`, `dicAll`, `dicStart`, `mp3Enc` |
| `../features/recorder/devices.js` | Dictaphone : enregistrements sur tous mes appareils, signalisation, transfert direct | `dmSyncAll`, `dsOpen`, `dicFetch`, `dicGet` |
| `../features/recorder/aac.js` | Dictaphone : compression et lecture AAC | `dicCompress`, `aacPcm` |
| `../features/recorder/player.js` | Dictaphone : lecteur de travail (onde, boucle, vitesse, hauteur), moteur « tampon », rogner, lieu | `dicPlayerBind`, `dicBP`, `dicTrim`, `tunePick` |
| `../features/recorder/scan.js` | Dictaphone : reconnaissance en session, infos, transcription, import d'un fichier | `scnRun`, `dicEdit`, `scnTx`, `dicImport` |
| `../features/recorder/screen.js` | Dictaphone : fichiers audio joints, onglet | `xpOpen`, `attFill`, `vDic` |
| `14-amis.js` | Carte morceau unifiée, renvoi de l'abonnement aux notifications, pas de zoom automatique sur iPhone (le nom est resté) | `tcHead`, `tRow`, `pushResync` |
| `../features/friends/` | Amis : demandes, état, boutons, actions (chargé juste après `14`). **Réécrit** : `relations.js` = calcul pur, testé | `frLoad`, `frBtn`, `frAct`, `mountFriendRequests` |
| `99-demarrage.js` | Premier affichage (reprise de l'onglet), case d'administration : lignes déplacées telles quelles pour s'exécuter après tous les fichiers | `show()` |

Pour trouver une fonction : `grep -rn "function nom" src/js/`.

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
