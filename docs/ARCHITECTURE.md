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
| `js/core/*.js` | Logique pure, sans DOM ni stockage, testée par `node --test` : accords, grilles ; `storage.js` = registre des clés de stockage (voir la carte) |
| `js/services/*.js` | Accès aux données, sans écran, testé avec un faux Supabase : appel REST et session, sauvegardes, membres et catalogues publics |
| `js/legacy/*.js` | Le code de l'appli (3 fichiers, le reste est parti dans `js/features/`, voir la carte plus bas)  |
| `data/i18n-en.js` | Traductions anglaises (module lu par `features/translation/`) : `EN2` (texte exact, une entrée par ligne, ordre conservé) et `EP` (motifs) |
| `data/help.js` | Aide : `HELP` (FR) et `HELP_EN` |
| `data/dgdb.js` | Positions d'accords `DGDB` (d'après chords-db, MIT) |
| `css/app.css` | Style principal (78 Ko), chargé dans `<head>`, dans la liste `CORE` du service worker |
| `sw.js` | Service worker : préchargement de la liste `CORE`, réseau d'abord puis cache en secours, notifications push |
| `manifest.webmanifest` | Installation PWA (propre à chaque environnement) |
| `vendor/lame.min.js` | Encodage MP3 des enregistrements (LGPL, `vendor/LICENSE-lame.txt`), chargé à la demande (aussi dans un Worker), préchargé pour le hors ligne |
| `vendor/qrcode.min.js` | QR codes (MIT), chargé à la demande |
| `vendor/README.md` | Liste des bibliothèques, versions, licences |
| `qr.svg`, icônes | Images |

| `../features/catalog/` | **Réécrit** (ADR 0007). Mes morceaux et À apprendre : `screen.js`, `filters.js` (pur), `grouping.js` (pur), `list.js` ; carte d'un morceau `tune-card.js`, `score-panel.js`, `actions.js`, rubriques `info-section.js`, `edit-section.js`, `versions.js`, `links-section.js` ; sélection multiple `selection*.js` ; `tune-row.js` : carte commune aux autres écrans (chargé juste après `review/`) | `index.js` rend à l'ancien code `vCat`, `list`, `find`, `tRow`, `trRender`, `trClick`, `selBar` |

## Carte du code (`js/legacy/`, étape 4)

Le script principal est découpé **tel quel** en scripts classiques, chargés dans cet ordre à la fin du `<body>` (tout le HTML est déjà là). Ils partagent la même portée globale : une fonction d'un fichier peut appeler celle d'un autre, **mais pas pendant le chargement** si elle est définie dans un fichier suivant (le premier écran est affiché par le dernier fichier, `features/startup/`).

| Fichier | Contenu | Repères |
|---|---|---|
| `../shared/merge.js` | Fusion à trois de la synchro et du travail à plusieurs. **Réécrit**, testé | `mergeChanges`, `isSameData` |
| `../core/chords.js` | Instruments, types d'accords, noms, positions (sorti de la zone 09) | `DGT`, `DGQ`, `dgParse`, `dgName`, `dgVoicings` |
| `../core/rhythms.js` | Ordre des rythmes, commun à toute l'appli | `RHYTHM_ORDER`, `rhythmRank` (anciens noms `RO`, `rk`) |
| `../core/storage.js` | Registre `TC_KEYS` : chaque clé de stockage de l'appareil et son rôle | `TC_KEYS` |
| `../services/supabase.js` | Supabase : adresse, session du compte, appel REST, messages d'erreur | `SB`, `cGet`, `cTok`, `sbF`, `cErr` |
| `../features/device-sync/` | Synchro entre appareils. **Réécrit** : `safety.js` (garde-fous contre les pertes) et `profiles.js` (contenu échangé) = calcul pur, testés ; `sync.js` = l'échange, `base.js` = dernière version commune | `DeviceSync` |
| `../features/shared-documents/` | Travail à plusieurs : setlists, céilí, groupes, cours. **Réécrit** : `kinds.js`, `pool.js` et `musician-search.js` = calcul pur, testés ; `sync.js`, `join.js`, `members-dialog.js` | `SharedDocuments`, `Invitations` |
| `../services/backups.js` | Sauvegardes en ligne | `buildFull`, `cloudUp`, `cloudList`, `cloudGet` |
| `../services/members.js` | Pseudo, photos, messages non lus, catalogue public | `myPseudo`, `setPseudo`, `avLoad`, `pubPush`, `commCats` |
| `00-version.js` | **Version de l'appli** : à changer à chaque publication | `APPV`, `APPL`, `VMAP` |
| `01-base.js` | Journal d'erreurs, sauvegarde, rendu ABC, état `S` | `errLog`, `svFail`, `save`, `toast`, `parse` |
| `../features/songs/` | Chansons (dossier réécrit, à la place de l'ancien `04`) : onglet, carte, infos, partage, contenu des setlists ; `editor/` = écrire les paroles et les accords ; `view/` = en grand, stylet, plein écran ; `print/` = impression ; `live/` = mode Live. `song-text.js`, `lyrics-model.js`, `transposition.js` = calcul pur, testé | `vSongs`, `createSongCard`, `sgView`, `lvEdit`, `lvOpen`, `slLines`, `slPack` |
| `../features/link-player/` | **Réécrit** (ADR 0007). Lecteur posé en bas de l'écran pour les liens (audio, Google Drive, YouTube…), commun aux sets, chansons, suites et morceaux | `openLink`, `zPlOff` ; lecture d'une adresse : `../shared/links.js` (calcul pur, testé) |
| `../features/band/` | **Réécrit** (ADR 0007). Espace Groupe (à la place de l'ancien `05`) : `screen.js` = cadre commun, `store.js` = groupes et réglages, `agenda/` = dates, notes, sondages, `tasks.js`, `repertoire/` = sets, morceaux, morceaux en commun, choix, `set-page/` = page d'un set, `songs.js`, `setlists.js`, `bin.js` = corbeille partagée. Calcul pur, testé : `agenda/events.js`, `polls.js`, `notes.js`, `repertoire/sets.js`, `keys.js`, `common.js`, `arrangements.js` | `vBand`, `BDS`, `BDV`, `BDM`, `zNm`, `bdTrash`… (liste dans `index.js`) |
| `../features/free-sheet/` | **Réécrit** (ADR 0007). Grille libre d'un set, d'un morceau ou d'une chanson : `elements.js`, `bars.js`, `timing.js`, `history.js` = calculs sans écran ; `subject.js` = où la feuille est rangée ; `sheet-view.js` = dessin ; `editor.js` = choix en cours et enregistrement ; `window.js` = fenêtre ; `panels/` = panneaux du bas ; `ink-layer.js`, `handwriting.js`, `drag.js`, `keyboard.js` = gestes | `openFreeSheet`, `createFreeSheet` (anciens noms : `zGrid`, `gPick`, `tzHas`) |
| `../features/scores/` | **Réécrit** (ADR 0007). Partitions. `bars-per-line.js` = n mesures par ligne (aussi pour l'impression) ; `full-score/` = plein écran ; `draft/` = partition en cours, non enregistrée ; `print/` = impression ; `editor/` = éditeur : `abc/` = lire et écrire les notes, durées, hauteurs, tonalités, lignes ; `operations/` = ce que fait chaque bouton sur le texte (sans écran) ; `session.js` = partition ouverte, sélection, historique ; `drawing.js` = dessin par abcjs ; `actions.js` = boutons → opérations ; `tools/` = panneaux, clavier de piano, manche ; `gestures/` = doigt et souris ; `shortcuts/` = clavier de l'ordinateur ; `window.js` = fenêtre | `openFix`, `scoreFull`, `abcBreak`, `FSS` |
| `../features/teach/` | Espace Enseignement : élèves, fiche, cours, questions (chargé juste avant `roles/`). **Réécrit** | `lessons.js` (calculs), `store.js` (données), `student-sheet.js`, `lesson-editor.js`, `questions.js`, `overview.js` ; vers l'ancien code : `vCrs`, `vCrl`, `vCrq`, `CRS`, `crClose` |
| `../features/setlists/` | Setlists : liste, édition, choix, plein écran, PDF, partage, onglet Live (chargé juste avant `roles/`). Le modèle d'une setlist (`slLines`…) est encore dans `songs/setlists.js`. **Réécrit** | `items.js` (calculs), `editor.js`, `picker.js`, `full-screen.js`, `pdf.js`, `live-screen.js` ; vers l'ancien code : `vSetlist`, `vLive`, `openSetlist` |
| `../features/roles/` | Rôles donnés par l'administrateur (testeur, espaces, honneur, blocage), lus sur le serveur (chargé juste après `setlists/`). **Réécrit** | `roles.js`, `badge.js` ; vers les autres écrans : pont `shared/legacy-roles.js` |
| `../features/drawn-icons/` | Remplace les émojis de l'interface par les icônes dessinées de `../shared/icons/`. **Réécrit** | `emojis.js` (quel émoji, quelle icône), `replace.js` |
| `../features/navigation/` | Onglet affiché, espaces Session / Groupe / Enseignement, barre du bas, menu, sous-onglets, titre. **Réécrit** : `tabs.js` = tous les onglets et leur place, sans écran, testé | `access.js` (qui a droit à quel espace), `state.js`, `screens.js` ; vers l'ancien code : `tab`, `SPACE`, `nav`, `navGo`, `show`, `topScroll` |
| `../features/welcome/` | Bienvenue à la première ouverture ; après la connexion, base The Session à charger. **Réécrit** | `welcome.js`, `the-session.js` |
| `../features/install/` | Installer l'appli : bandeau, explications par appareil, écran Installer (chargé juste après `welcome/`). **Réécrit** | `prompt.js`, `banner.js`, `screen.js` |
| `../features/help/` | Aide : recherche, thèmes, articles (textes dans `data/help.js`). **Réécrit** : `ranking.js` = calcul pur, testé | `openHelpScreen`, `ranking.js` |
| `../features/tablature/` | Tablatures (accordéon, concertina, instruments à cordes) sous les partitions, légende. **Réécrit** : `model/` = calculs, testés | `RAbc`, `window.Tablature` |
| `../features/review/` | Révision espacée : séance du jour, bandeau. **Réécrit** (ADR 0007) : `schedule.js` = calcul pur, testé | `index.js`, `schedule.js`, `session.js` |
| `../features/catalog/` | **Réécrit** (ADR 0007). Mes morceaux et À apprendre : `screen.js`, `filters.js` (pur), `grouping.js` (pur), `list.js` ; carte d'un morceau `tune-card.js`, `score-panel.js`, `actions.js`, rubriques `info-section.js`, `edit-section.js`, `versions.js`, `links-section.js` ; sélection multiple `selection*.js` ; `tune-row.js` : carte commune aux autres écrans (chargé juste après `review/`) | `index.js` rend à l'ancien code `vCat`, `list`, `find`, `tRow`, `trRender`, `trClick`, `selBar` |
| `../features/diagrams/` | **Réécrit** (ADR 0007). Bandeau de diagrammes, favoris, doigtés, éditeur d'accord (chargé juste après `09`) | `index.js` rend à l'ancien code `DGON`, `DGTUN`, `dgStrip`, `dgSvg`, `dgEditor`, `dgChoose` |
| `../features/add/` | Ajouter : ABC collé, fichiers, liens et tableau Google Sheets, bases The Session et irishtune, quelques notes, morceau vierge, carnet thesession.org (chargé juste après `10`). La recherche dans les bases est encore dans `08` (pont `shared/legacy-search.js`). **Réécrit** | `screen.js`, `paste-form.js`, `tunes.js` (sans doublon), `links.js`, `melody.js` et `thesession-tunes.js` (calculs), `link-import.js`, `thesession-import.js`, `*-dialog.js` ; vers l'ancien code : `vAdd`, `SSC` |
| `../features/grids/` | Grilles d'accords en mesures : onglet 🎸 Grilles, création, éditeur plein écran, plein écran « pour jouer » (chargé juste après `add/`). **Réécrit** | `model/` (calculs, testés), `drawing/` (dessin d'une grille), `playback/` (accords entendus, repère), `screen/`, `create/`, `editor/` (`window.js` : la fenêtre ; `editor.js` : la version en cours), `full-screen/`, `score/` (accords lus ou écrits dans une partition), `harmony/` (grille automatique : `melody.js` lit les notes, `choose-chords.js` choisit, `colors.js` colore, `propose.js` varie), `habits.js` (accords et positions habituels) ; vers les autres écrans : `Grids` (`index.js`) ; vers l'ancien code : `vGrid`, `openGrid`, `openGridView`, `gridHtml` |
| `../features/sets/` | Suites (dossier réécrit) : onglet, filtres, carte d'une suite, éditeur, transitions, partage, import et export, plein écran « pour jouer » | `vSets`, `editSet`, `revealSet`, `shareSet`, `openSetViewer`, `autoCat`, `setName`, `setAbcs`, `pAbc` |
| `../features/translation/` | Langue de l'appli : en anglais, traduit chaque texte au moment où il apparaît (dictionnaire `data/i18n-en.js`). Chargé avant `drawn-icons/`. **Réécrit** : `translator.js` = calcul pur, testé | `translator.js`, `page.js`, `Translation` |
| `../features/dialogs/` | Questions posées à la personne (oui / non, texte), et bandeau « Annuler » après une suppression (⌘ Z aussi). **Réécrit** : `questions.js` = règles, testées | `question.js`, `undo-bar.js`, `undo-deletion.js`, `Dialogs` |
| `../features/app-update/` | Numéro de version, annonce d'une nouvelle version, bouton Actualiser. **Réécrit** | `latest.js`, `banner.js`, `refresh.js`, `AppUpdate` |
| `../features/other-versions/` | Versions et grilles d'un morceau chez les autres musiciens. **Réécrit** : `find.js` = calcul pur, testé | `dialog.js`, `kinds.js`, `OtherVersions` |
| `../features/friend-updates/` | Prévient quand un ami a modifié une version qu'on lui a importée. **Réécrit** : `find-updates.js` = calcul pur, testé | `store.js`, `update-card.js`, `FriendUpdates` |
| `../features/import/` | Import de tout ce qu'on reçoit (fichier, lien, message, ami, élève), avec choix si le morceau existe déjà (chargé juste après `friend-updates/`). **Réécrit**, testé | `importCatalogue`, `tunes.js` |
| `../features/backup/` | Sauvegarde dans un fichier et restauration ; écrans Exporter et Répertoire de groupe. **Réécrit** | `backup-panel.js`, `backup-file.js` |
| `../features/random/` | Aléatoire : suite, tonalité, blind test. **Écran modèle, réécrit** (ADR 0007) : modules, gabarits HTML et style séparés, regroupés en un fichier par `tools/build.mjs` | `index.js`, `screen.js`, `draw.js` |
| `../shared/` | Code commun aux écrans réécrits ; `music/` = calculs sur la musique, testés : `transpose-abc.js`, `chord-names.js`, `key-chords.js`, `keys.js`, `score-bars.js`, `written-chords.js`, `rhythms.js` ; `chord-timing.js` = décalages d'un accord ; `legacy.js`, `legacy-sharing.js`, `legacy-setlists.js`, `legacy-audio.js`, `legacy-search.js`, `legacy-grids.js`, `legacy-account.js`, `legacy-profiles.js`, `legacy-chords.js`, `legacy-usage.js`, `legacy-tune.js`, `legacy-sets.js`, `legacy-catalog.js`, `legacy-songs.js`, `legacy-band.js`, `legacy-messages.js`, `legacy-musicians.js`, `legacy-sessions.js` et `legacy-recorder.js` sont les seuls ponts vers les anciens noms globaux | `loadTemplates`, `exposeToLegacy` |
| `../features/fresh-page/` | Page à jour : juste après une publication, recharge une fois si GitHub Pages donne encore l'ancienne page. Chargé en premier (`<head>`). **Écrit** selon l'ADR 0007 : `page-version.js` = calcul pur, testé | `index.js` |
| `../features/trash/` | Corbeille personnelle (30 jours). **Réécrit** : `entries.js` = calcul pur, testé | `store.js`, `Trash` |
| `../features/search/` | Recherche globale 🔍. **Réécrit** : `sources.js` = où chercher ; ajouter une source = une ligne | `index.js`, `sources.js` |
| `../features/admin/` | Version β, boîte à retours, journal des erreurs, statistiques, tableau de bord, modération (chargé juste après `friend-updates/`). Les tables sont créées par `supabase/schema.sql`. **Réécrit** | `beta.js`, `feedback-*.js`, `errors-*.js`, `usage.js`, `dashboard.js`, `moderation.js`, `roles.js` et `error-groups.js` (calculs), `server.js` ; vers l'ancien code : `BETA`, `admBox`, `fbOpen`, `errFlush`, `useTick` |
| `../features/settings/` | Menu ⚙, compte et connexion par code, sauvegardes en ligne, profil public, notifications, profils de l'appareil, photo recadrée (chargé juste après `12`). Le HTML du menu est dans `src/index.html`. **Réécrit** | `menu.js`, `account-dialog.js`, `sign-in.js`, `after-sign-in.js`, `account-panel.js`, `restore.js`, `push.js`, `push-test.js` et `crop-frame.js` (calculs), `profiles.js`, `profiles-dialog.js` ; vers l'ancien code : `openAccount`, `openProf`, `profLbl`, `invHtml`, `pubAuto`, `menuMark`, `cropPhoto`, `restoreFull` |
| `../features/musicians/` | Musiciens : liste, amis, ajout à un groupe ou à un élève (chargé juste après `12`) ; `catalogue/` : morceaux, suites, grilles et chansons d'un musicien ; `importing/` : reprendre ses morceaux, grilles et infos. **Réécrit** : `sections.js`, `catalogue/filters.js`, `importing/info-changes.js` = calcul pur, testé ; `store.js` = serveur | `vMus`, `musImport`, `musMine`, `azL` |
| `../features/sessions/` | Sessions et concerts : `agenda/` (liste par dates, carte OpenStreetMap sans bibliothèque, sessions recensées sur The Session), `page/` (lieu, inscrits, présences, administrateurs, discussion et annonces, fiche à remplir, recherche d'adresse), `common/` (morceaux en commun des inscrits), `repertoire/` (choisi par les administrateurs). **Réécrit** : `schedule.js`, `places.js`, `agenda/agenda-items.js`, `agenda/projection.js`, `page/session-form.js`, `page/map-links.js`, `common/merge.js`, `repertoire/contents.js` = calcul pur, testé ; `store.js` = serveur | `vAgd`, `vSes`, `vOff`, `pickMusician` |
| `../features/messages/` | Messages : conversations, messages d'un musicien, partages reçus, musiciens bloqués (chargé juste après `sessions/`). **Réécrit** : `grouping.js` = calcul pur, testé ; `store.js` = serveur | `vMsg`, `msgOpen`, `blocksRow` |
| `../features/tools/` | Métronome, accordeur, micro partagé avec le dictaphone et la reconnaissance (chargé juste avant `comfort/`). **Réécrit** | `microphone.js`, `audio-samples.js`, `tempo.js`, `metronome.js`, `pitch.js`, `tunings.js`, `tuner.js` ; vers l'ancien code : `vMet`, `vTun`, `toolLeave`, `window.Microphone` (pont `shared/legacy-audio.js`) |
| `../features/recognition/` | Reconnaître un morceau joué ou importé, l'écrire en partition, chercher par la mélodie (chargé juste après `tools/`). **Réécrit**, testé. `recording/` = micro et arrêt automatique ; `audio/` = hauteurs, notes, tonalité ; `melody/` = comparer des notes ; `session/` = comparer un son à plusieurs instruments (méthode de TunePal) ; `transcription/` = notes → ABC | `analysis.js`, `process.js`, `screen.js`, `results.js`, `tune-pool.js` ; vers les autres écrans : `window.Recognition` (ponts `legacy-search.js`, `legacy-recorder.js`) |
| `../features/training/` | « S'entraîner » sur un morceau : partie en boucle de plus en plus vite, question-réponse. **Réécrit** | `abc-parts.js`, `tempo-plan.js` (calculs, testés), `playback.js`, `panel.js` |
| `../shared/music/` | Tonalités, notes, lecture d'une mélodie ABC : calcul pur, testé | `keys.js`, `abc-melody.js` |
| `../features/comfort/` | Confort sur téléphone : pas de zoom dans les champs, carte dépliée qui reste en place, appui perdu rejoué, barre du bas remise à sa place, deux colonnes sur grand écran. **Réécrit** | `field-zoom.js`, `row-anchor.js`, `lost-taps.js`, `viewport.js`, `two-columns.js` |
| `../features/ink/` | Annotations au stylet sur la partition d'un morceau, dans son bloc-notes et dans l'éditeur (tracé commun : `js/shared/ink/`). **Réécrit** | `state.js`, `writing.js`, `drawing.js`, `toolbar.js`, `tune-card.js`, `score-editor.js` ; vers l'ancien code : `Ink` |
| `../features/databases/` | Bases de morceaux (The Session, fichiers ABC, autres musiciens) : téléchargement, recherche de l'onglet Ajouter, résultats, discographie et import d'un disque, versions d'un morceau, « souvent enchaîné avec ». **Réécrit** | `tunes.js`, `the-session/` (téléchargement), `import/` (fichiers), `search/` (moteur, filtres), `results/` (cartes), `discs/`, `versions/`, `neighbours.js`, `window.js` ; vers l'ancien code : `Databases`, `vDisco`, `openDb`, `dbOpen` |
| `../features/keyboard/` | Raccourcis du clavier et leur aide (`js/shared/keyboard.js` : champ de texte, fenêtre de devant). **Réécrit** | `index.js`, `tune-list.js`, `help.js`, `shortcut-list.js` ; vers l'ancien code : `kbHelp`, `kbTyping`, `kbTop` |
| `../features/letter-index/` | Index A–Z à gauche des listes (dessin commun : `../shared/letter-bar/`). **Réécrit** | `lines.js`, `letter-index.js` |
| `../features/presence/` | Musiciens connectés en ce moment. **Réécrit** | `window.Presence`, `connection.js` |
| `../features/share/` | Fenêtre « 📤 Partager » : envoi à un musicien, lien, QR code, export pour MuseScore. **Réécrit**, testé | `window.js`, `content.js` (ce qui part), `link-code.js` (code des liens), `musicxml/` |
| `../features/repertoires/` | Onglet Répertoires et fenêtre « ⚙ Gérer ». **Réécrit**, testé. Les boutons pour choisir un répertoire sont dans `js/shared/repertoires.js` | `screen.js`, `manager.js`, `model.js` |
| `../features/exchange/` | Échanges hors de l'appli : liens reçus (`links.js`), presse-papier, répertoire de groupe publié sur le web (`subscription.js`, `publication.js`). **Réécrit**, testé | `links.js`, `received.js`, `subscription.js` |
| `../features/ceilidh/` | Programmes de céilí. **Réécrit**, testé. `model/` = sets connus, programmes, remplissage des figures ; `export/` = page web exportée (`ceilidh.page.js` et `.page.css` y sont joints comme du texte) | `screen.js`, `state.js`, `model/fill-figure.js` |
| `../features/versions/` | Version affichée d'un morceau. **Réécrit**, testé ; ajouter une version : `js/shared/music/versions.js` | `shown-version.js` |
| `../features/wake-lock/` | Écran toujours allumé quand on joue ou enregistre. **Réécrit**. Zoom à deux doigts : `js/shared/pinch-zoom.js` | `index.js` |
| `../features/recorder/` | Dictaphone et fichiers audio joints (chargé juste après `presence/`). **Réécrit** (ADR 0007), testé. `storage/` = enregistrements gardés dans IndexedDB ; `capture/` = prise de son, décompte, lieu, qualité ; `audio/` = décoder, lire par morceaux, MP3, volume, ralenti (sans écran) ; `player/` = lecteur (`sound/` : en mémoire, ou élément audio pour un son long ; `waveform/` : forme d'onde), rogner, lecteur du bas ; `recognition/` = morceaux d'une session (`segments.js` = calcul pur ; `review/` = fenêtre de vérification) ; `devices/` = fiches partagées entre les appareils et transfert direct ; `attachments/`, `tune-panel/` = sur les autres écrans ; `screen/` = l'onglet | `index.js` ; vers l'ancien code : `vDic`, `Recorder`, `bandF`, `bestWin`, `audioPlayback` |
| `../features/friends/` | Amis : demandes, état, boutons, actions (chargé juste après `recorder/`). **Réécrit** : `relations.js` = calcul pur, testé | `frLoad`, `frBtn`, `frAct`, `mountFriendRequests` |
| `../features/startup/` | Dernier fichier chargé : premier écran, et retour là où on était après un rechargement. **Réécrit** | `last-place.js` |

Pour trouver une fonction : `grep -rn "function nom" src/js/`.

Les écrans sont des fonctions `vXxx()`, une par onglet (table dans `shared/legacy-screens.js`), appelées par `features/navigation/screens.js`. Les espaces Session / Groupe / Enseignement (`SPACE` = `s` / `b` / `e`) filtrent la barre du bas.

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

> **Sons du dictaphone et Safari.** Sur iOS 27, réécrire dans IndexedDB une fiche dont le son vient
> d'être relu de la base (ou un `slice` de ce son) efface le fichier son. Toute écriture passe donc
> par `recorder/storage/database.js`, qui copie d'abord le son (`stored-sounds.js`) ; les formes
> d'onde ont leur propre base (`peaks-store.js`) pour qu'écouter ne réécrive rien.
