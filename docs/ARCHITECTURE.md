# Architecture de ReelMate

> Carte **à jour** du code. À modifier avec tout changement de structure.
> Pourquoi ces choix : [adr/](adr/). Comment on en est arrivé là : [MIGRATION-ARCHITECTURE.md](MIGRATION-ARCHITECTURE.md) (terminée le 23/12/2026).

## Vue d'ensemble

```mermaid
flowchart LR
  U[iPhone / navigateur] -->|HTTPS| GP[GitHub Pages<br/>/Tune-Chest/ et /Tune-Chest/beta/]
  GP --> APP[index.html + js/main.js + css/main.css]
  APP <-->|cache hors ligne| SW[sw.js]
  APP <-->|localStorage, IndexedDB| LS[(Appareil<br/>catalogue, réglages, sons)]
  APP <-->|REST + RPC, clé publique| SB[(Supabase<br/>comptes, synchro, communauté)]
  SB -->|déclencheurs| PUSH[fonction Edge tc-push] -->|notifications| U
  APP -->|CDN| ABC[abcjs]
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

## Les couches du code (`src/`)

`core/` et `services/` ne se servent jamais de ce qui est au-dessus d'eux, et **un écran n'importe jamais un autre écran** (vérifié par `tools/check.py`).

| Couche | Rôle | Écran ? | Tests |
|---|---|---|---|
| `js/main.js` | Charge chaque écran, dans l'ordre où ils se préparent | | test de fumée |
| `js/features/` | Les écrans : un dossier par écran | oui | test de fumée, et calculs dans `tests/unit/` |
| `js/bridges/` | Ce qu'un écran demande aux autres, rangé par sujet (`grids.js`, `songs.js`, `account.js`…) | oui | |
| `js/shared/` | Outils communs : gabarits (`dom.js`), lecture du son (`playback/`), dessin des partitions (`score-view/`), calculs sur la musique (`music/`), icônes, stylet, impression… | oui | `tests/unit/` |
| `js/services/` | Données : catalogue, profils, compte, serveur, sauvegardes, membres | non | `tests/unit/`, avec un faux serveur |
| `js/core/` | Logique pure : accords, rythmes, lecture d'un morceau ABC, clés de stockage | non | `tests/unit/` |
| `data/` | Traductions anglaises, aide (FR et EN), positions d'accords | | |

À côté : `index.html` (le squelette de la page), `css/` (style commun), `sw.js` (hors connexion et notifications), `vendor/` (bibliothèques tierces, intactes).

### Comment deux écrans se parlent

1. L'écran qui sait faire quelque chose le donne au registre, dans son `index.js` : `provide({ openLyricsEditor })`.
2. Une fonction de `js/bridges/` le propose aux autres sous un nom clair : `editLyrics(song, onChange)`.
3. Les autres écrans importent cette fonction.

Deux écrans ne peuvent pas donner le même nom : l'appli refuse de démarrer (`js/bridges/registry.js`).

### Un dossier d'écran

| Fichier | Contenu |
|---|---|
| `index.js` | Ce que l'écran donne aux autres et ce qu'il prépare au démarrage |
| `*.js` | Un rôle par fichier : l'affichage d'un côté, les calculs (testés) de l'autre |
| `*.html` | Les gabarits `<template>` ; `data-ref="title"` devient `refs.title` dans le code |
| `*.css` | Le style de l'écran, ajouté à `css/main.css` |

Le modèle à suivre est [`features/random/`](../src/js/features/random/). Règles complètes : [ADR 0007](adr/0007-code-lisible-et-compilation.md).

## Les trois applis

ReelMate, ReelMate Band (`band/`) et ReelMate Teach (`teach/`) sont le même programme à trois adresses ([ADR 0008](adr/0008-trois-applis.md)). `shared/apps.js` dit laquelle est ouverte ; `navigation/access.js`, qui y a droit ; `access/`, la page montrée aux autres. `tools/build.mjs` les assemble avec les fichiers de `channels/<canal>/band|teach/`.

## Carte des écrans (`src/js/features/`)

| Domaine | Dossiers |
|---|---|
| **Démarrage** | `fresh-page/` page pas à jour après une publication · `screen-edges/` encoche et iPad · `error-log/` journal d'erreurs · `save-alert/` appareil plein · `startup/` premier écran · `welcome/` première ouverture · `install/` installer l'appli · `app-update/` nouvelle version |
| **Navigation** | `navigation/` onglets, droits sur les trois applis (`access.js`, une couleur chacune : `spaces.css`), barre du bas (`bars.js` ; petits menus « Setlists », « Travailler », « Organiser » et « Outils » : `bar-choice.js`), menu, « ‹ Retour » (`back.js` ; un écran qui saute vers un autre appelle d’abord `rememberPlace()`) · `search/` recherche globale 🔍 · `keyboard/` raccourcis, touche Tab, défilement au clavier ou à la pédale · `letter-index/` index A–Z · `comfort/` petits conforts sur téléphone, deux colonnes · `wake-lock/` écran allumé · `drawn-icons/` icônes à la place des émojis · `dialogs/` questions et « Annuler » · `translation/` anglais · `help/` aide |
| **Répertoire** | `catalog/` Mes morceaux, À apprendre, carte d'un morceau · `add/` ajouter · `databases/` The Session, disques, fichiers ABC · `versions/` version affichée · `sets/` suites (`sets/to-learn/` : celles à apprendre ; venues d'un autre musicien, elles sont dans `lsets`, à part de `sets`) · `repertoires/` · `review/` séance du jour · `random/` · `duplicates/` vérifier les doublons, depuis les réglages · `training/` s'entraîner (fenêtre commune aux morceaux et aux suites) · `learn-space/` Apprendre, qui réunit séance du jour, À apprendre, un morceau à travailler, audios et vidéos (onglets `apr`, `aud`, `vid`) · `trash/` corbeille · `import/` tout ce qu'on reçoit · `backup/` sauvegarde dans un fichier, exporter |
| **Partitions et accords** | `scores/` éditeur, plein écran, brouillon, impression · `tablature/` · `grids/` grilles en mesures · `diagrams/` diagrammes · `free-sheet/` grille libre · `ink/` annotations au stylet · `playback/` boutons ▶ et notes touchées |
| **Chansons et concert** | `songs/` paroles et accords, mode Live · `setlists/` titres d'une setlist (prêtés au groupe), setlists hors groupe · `practice/` « Réviser » : un set, une chanson ou une setlist en plein écran, avec partitions, grille, paroles et enregistrement (`band/practice/` : son onglet ; choix de chacun dans `services/my-practice.js`) · `ceilidh/` programmes de céilí par groupe, sets déjà joués repris, et répertoire · `link-player/` lecteur de liens et ses boutons ▶ / ■ ; un audio Google Drive se lit directement (`shared/google-drive.js`, clé publique limitée à ce site), sinon dans le lecteur de Google ; `import-button.js` l'ouvre aussi dans le lecteur du dictaphone (vitesse, boucle A-B), en mémoire, sans le garder |
| **Groupe et enseignement** | `band/` prénoms à la place des pseudos (`first-names.js`, prêtés par `bridges/band-names.js` ; les données gardent les pseudos), agenda, tâches, répertoire du groupe, setlists (`band/setlists/` : versions et propositions), frais (`band/accounts/` ; ventes, compta et réserves y sont masquées par `shown-parts.js`), `band/settings/` (tarifs, devise, types de frais), `band/contacts/`, `band/checklists/` (listes du groupe, et les miennes dans `services/my-sets.js` : `sources.js`), `band/notepad/` (bloc-notes partagé), `band/substitutes/` (appeler un remplaçant ; `concert-copy.js` : la seule chose qu'il reçoit) · `guest-concerts/` concerts où l'on remplace, en lecture seule · `teach/` élèves et cours, en deux côtés, « J'enseigne » et « J'apprends » (`side.js` ; règles dans `shared/teaching-sides.js`, prêtées par `bridges/teaching.js`) · `videos/` vidéos, à côté des audios dans le Dictaphone de Teach, dans Apprendre ailleurs ; filtres dans `list-filters.js` (la fiche et le film dans deux bases, sur l'appareil seulement) · `shared-documents/` travail à plusieurs |
| **Communauté** | `musicians/` · `friends/` · `friend-updates/` versions modifiées par les amis · `other-versions/` versions des autres musiciens · `sessions/` sessions et concerts · `messages/` conversations, reçus, envoi · `share/` liens et QR codes · `exchange/` liens reçus, répertoire publié · `presence/` musiciens connectés · `public-catalogue/` catalogue visible (`schedule.js` : quand publier ; `publish.js` : envoi) |
| **Son** | `recorder/` dictaphone · `recognition/` reconnaître un morceau, ou écrire sa partition (`transcription/`) · `storage-space/` place prise par les sons et les vidéos, et ménage (`files.js` : calculs) · `common-folder/` dossier commun aux trois applis, dans Fichiers (iPhone, iPad) · `tools/` métronome, accordeur (aiguille ou stroboscope : `strobe-meter.js` ; écran, et petite fenêtre dans « Réviser »), micro partagé |
| **Compte** | `settings/` menu ⚙, compte (et sa suppression), profils, notifications · `privacy/` page Confidentialité (textes dans `data/privacy.js`) · `device-sync/` synchro entre appareils · `roles/` droits des musiciens · `admin/` retours (réponses : `feedback-replies.js`, envoyées par `messages/`), erreurs, statistiques |

Le premier commentaire de chaque `index.js` dit ce que fait l'écran. Les onglets et leur place : `navigation/tabs.js` ; la fonction qui dessine chacun : `bridges/screens.js`.

## Style (`src/css/`)

`main.css` liste toutes les feuilles, dans l'ordre. `tokens.css` : couleurs et tailles, en clair et en sombre · `base.css` : éléments HTML · `page.css` : en-tête, bords de l'écran, deux colonnes · `components.css` et `sections.css` : cartes, boutons, rubriques · `surfaces.css` : allure commune aux trois applis (cartes, boutons sans cadre dans Band, Teach et les fenêtres, `.action-list` pour un menu, `.row-list` pour une liste, parties repliables) · `tune-list.css` : lignes des listes. Couleur d'action de Band et de Teach : `features/navigation/accents.css`. Le reste est dans le dossier de chaque écran.

## Compilation et publication

`tools/build.mjs` réunit les modules en un seul programme, compressé, avec son plan (*source map*) : les erreurs montrent le code d'origine. Il écrit aussi la version dans la page et dans l'adresse des fichiers. `main.js`, `main.css`, `sw.js` et les deux petits scripts de l'en-tête sont ses points d'entrée ; un fichier de plus chargé par `index.html` doit être ajouté aussi à la liste `CORE` de `sw.js` (vérifié par `tools/check.py`).

La version est écrite **à un seul endroit** : `src/js/version.js`.

## État et données

- **Catalogue** (`services/catalogue.js`) : un seul objet par profil (`tunes`, `sets`, `songs`, `setlists`, `bands`, `studs`…), modifié sur place puis enregistré par `saveCatalogue()`. Les écrans qui doivent réagir s'inscrivent avec `onCatalogueSaved`. Une alerte s'affiche si l'appareil est plein (`features/save-alert/`).
- **Pour moi seul** (`services/my-sets.js`) : notes d'un musicien sur un set du groupe, et son capo sur chaque morceau (`mySets["set/morceau"].capo`), dans son catalogue. Les données du groupe gardent la tonalité entendue ; `shared/capo/` écrit et choisit les capos, `free-sheet/set-capos.js` retrouve le morceau de chaque mesure dans la grille d'un set entier.
- **Travailler sur une vidéo** (`features/videos/`) : filmée ou importée (`card.js`), ou en ligne (`online/`). YouTube joue dans son propre lecteur (`shared/youtube/`), seuls l'adresse et les réglages sont gardés, dans `mySets["video/…"]` (`online/collection.js`). Vitesse et boucle A-B, communes à toutes : `practice/`.
- **Jouer avec le Live** (`features/songs/live/`) : `live.js` ouvre la page de réglage (`setup.js`), puis la scène sans bouton (`stage.js`). Ordre des pages, à la suite ou alterné : `sequence.js` ; gestes : `gestures.js` (seul glisser de côté change de titre) ; page qui tient sur un écran, en colonnes au besoin : `fit-page.js`, recherche pure dans `fit-plan.js` ; défilement, à vitesse fixe ou selon la durée du titre : `auto-scroll.js`, `scroll-plan.js` ; titres que je n'ouvre pas : `titles.js`, champ `hd` de `mySets["item/…"]`. **Qualité des vidéos** : `features/videos/quality.js`, réglée dans Teach par `bridges/settings.js`. Aperçu (`videos/preview.js`) : l'iPhone peut laisser noire la balise `<video>` d'une appli installée, donc l'image est redessinée sur un `<canvas>`, au besoin lue directement sur la caméra (`frame-reader.js`). **Mode audio de l'iPhone** (`shared/playback/audio-session.js`) : le mode lecture coupe le micro ; `allowRecording()` avant toute prise de son.
- **Ce que je vois dans le Live** (`features/live-view/`, `services/my-live.js`) : sur l'appareil (`tc_lvsee`, `services/live-choices.js` ; dans `mySets` avant la 6.46), les parties montrées (`lv`), les lignes de grille et de partition choisies (`lg`, `ls`), et `live` pour le réglage de départ ; `services/own-live-choices.js` ramène tous les titres à ce réglage. Autour du nom d'un titre, dans la setlist (`hl`) et en haut de sa page (`hp`) : `services/my-heads.js`, `live-view/heads.js`. **Feuilles libres** (`services/my-scores.js`, `free-sheet/my-sheets.js`) : à moi seul, la partition libre (`pl`), une feuille avec des portées `p`, et la grille libre (`gl`) ; celles d'une suite et d'un morceau sont rangées sous « suite/ » et « tune/ », pour les retrouver dans toutes les setlists ; l'éditeur de partition y remplace les silences (`operations/fill-rests.js`).
- **Clair ou sombre pour jouer** (`shared/stage-theme.js`, `features/stage-theme/`) : un bouton `data-stage-theme` dans chaque plein écran, un seul choix pour tous (`tc_stage`) ; l'appli garde son thème.
- **Une grille par musicien** (`shared/member-sheets.js`) : un set du groupe, chacun de ses morceaux et une chanson du groupe gardent la première grille écrite (`g`, ou `zg` pour une chanson ; `gb` : son auteur) et `gs`, une feuille par compte. Chaque grille porte le prénom de son auteur ; modifier celle d'un autre en fait sa version (`free-sheet/ownership/`). Deux grilles se comparent mesure par mesure (`free-sheet/comparison/` : `compare.js` pour le calcul). Celle que je regarde est notée dans `mySets` (`gv`).
- **Places d'une mesure** (`shared/music/bar-places.js`) : découpages et ordre de saisie, communs aux deux éditeurs de grille. Une mesure remplie laisse la main à la suivante. Une grille en mesures ne garde que ses accords : les places vides restent dans l'éditeur (`grids/model/bar-writing.js`). Au stylet, sans mode allumé, `shared/music/drawn-splits.js` lit le trait et `shared/ink/split-pen.js` suit le geste ; `shared/music/erased-splits.js` enlève un trait griffonné. `shared/ink/scribbled-chords.js` efface un accord griffonné ; `shared/ink/bar-cutter.js` réunit ces gestes. En écrivant les accords, `shared/ink/chord-pen.js` suit les traits lui-même (jamais de champ, sinon « Griffonner » garde tout pour la première case) : changer de place lit l'accord d'avant, un long trait seul (`long-line.js`) coupe la mesure ; la barre du bas (`writing-bar.js`) choisit « Écrire » ou « Découper » (alors `split-pen.js`) et replie les accords. `shared/ink/chord-reader/` lit les accords, avec l'écriture apprise (`tc_hand`). Quand un stylet a servi (`html.has-pen`), la grille ne défile plus sous le geste : marges et barre `shared/scroll-rail/`. La zone qui défile (`.free-scroller`) n'est jamais remplacée, sinon Safari perd le défilement suivant. L'appui long qui choisit plusieurs mesures : `shared/bar-press.js` ; la copie juste après : `shared/music/bar-copies.js`.
- **Entre deux titres d'une setlist** (`setlists/transition/`, affichage dans `shared/transition/`) : enchaînement (`en`), présentation sur l'intro (`io`), qui présente (`who`) et pense-bête (`txt`), écrits sur le titre qui suit et déplacés avec lui. La couleur de chaque musicien est calculée à l'affichage.
- **Carte d'un titre de setlist** (`shared/title-card/`) : la même en préparation et une fois validée, toujours de la même hauteur ; `fit-title.js` réduit le texte des titres longs.
- **Durée d'une setlist** (`setlists/duration/`) : somme des `du` (set, chanson, ou écrite dans la setlist) et des présentations, `pr` pour toute la setlist (15 s sans choix), `tr` pour un titre ; un titre enchaîné n'en a pas.
- **Instruments d'une setlist** (`shared/instruments/`) : lettres écrites dans `ins` (« M / G »), changements calculés à l'affichage. Dans un set du groupe, ils se choisissent morceau par morceau (`item.ins`, `band/repertoire/tune-instruments.js`) et `set.ins` en est le résumé ; `band.pla` : prénom de chaque musicien. Pastilles cachées si personne ne joue de plusieurs instruments. Capos cachés dans un groupe si aucun de mes instruments (`band.mus`) n'en utilise (`shared/capo/capo-instruments.js`, `band/my-instruments.js`, `songs/capo-use.js`).
- **Plusieurs paroles pour une chanson** (`songs/lyrics-versions.js`) : `song.lys` en plus de `song.ltx` ; `getShownLyrics(song)` rend celles que j'ai choisies, à lire et à modifier.
- **Page d'une chanson du groupe** (`band/song-page/`) : faite comme celle d'un set, ouverte par `view.s` ; ce qu'elle demande aux chansons passe par `songs/song-settings.js`. Mon capo et mes notes n'y sont jamais écrits dans la chanson. Chant principal (`song.lead`) et chœurs (`song.bv`) : des prénoms séparés par des virgules (`src/js/shared/singers.js`).
- **Répertoire du groupe** (`band/repertoire/title-list.js`) : sets, morceaux et chansons ensemble (`view.r` = « uc »). Chaque nature décrit ses titres et ses boutons (`SET_PART`, `TUNE_PART`, `SONG_PART`) ; filtres (`title-filters.js`) et rangement (`title-order.js`, commun avec l'ajout à une setlist) sont des calculs purs. Actuel ou en réserve : `rsv` sur un set ou une chanson (`reserve.js`) ; un morceau suit ses sets.
- **Suites du groupe** : l'écran dit toujours « suite » ; le code garde `set` (`band/set-page/`, `zs`).
- **Replier** (`band/folds/`) : cartes du répertoire (`view.rd`) et parties des pages (`view.fo`), gardées sur l'appareil.
- **Nouveau groupe** (`band/first-steps/`) : `gd` montre le guide ; son tarif est vide. Un groupe plus ancien sans `tar` garde les tarifs de départ.
- **Prénoms chez un remplaçant** : la copie du concert contient `mb`, les pseudos des membres cités ; son appli demande leurs prénoms.
- **Sans réseau** (`src/sw.js`) : l'appli s'ouvre avec sa copie si le réseau manque, traîne plus de 2 s ou si le site est en panne. Band ou Teach jamais ouverte se sert de la copie de ReelMate ; la bibliothèque des partitions passe d'une version à l'autre sans nouveau téléchargement. Les appels au serveur ont une durée limite (`services/server.js`).
- **Mention de The Session** (`shared/session-credit/`) : source et licence ODbL, demandées par leur licence, sous chaque morceau qui en vient.
- **Airs du même nom** : deux numéros de The Session ne sont jamais réunis (`databases/search/engine.js`) ; `isTuneOfRecord` (`shared/catalog-tunes.js`) dit si un morceau est déjà au catalogue, le titre seul ne suffit pas.
- **Musique écrite au stylet** (`features/scores/editor/handwriting/`) : les mesures existent dès le départ, remplies de silences invisibles `x`, un par croche (`shared/music/blank-bars.js`, nombre choisi avec `shared/bar-count/`). `pen-mode.js` ouvre le mode et prépare les mesures, `note-pen.js` suit le stylet, `stroke-kind.js` distingue viser et griffonner, `drawn-notes.js` dessine tout de suite ce qui est posé, `pending-notes.js` le range, `pen-targets.js` dit ce qui est sous le stylet, `staves.js` où tombent les portées et les notes. `write-notes.js` écrit l'ABC, `measures.js` garde à chaque mesure sa durée et complète celles qu'on quitte, d'après `habits.js` (découpages courants de chaque rythme, ceux des reels comptés dans les cent reels d'O'Neill) ou, à défaut, `rhythm.js`. `pen-choices.js` : les boutons, qui changent la note choisie (`change-chosen.js`) ou préparent la prochaine. `bar-lines.js` : reprises et mesures vides en trop. Lire des notes dessinées (6.50 β1 et β2), puis tracer les barres (β3 et β4), ont été essayés et abandonnés.
- **Numéros des mesures** : `shared/music/bar-numbers.js` compte (la levée vaut 0, une mesure coupée par une reprise n'a qu'un numéro), `shared/score-view/bar-numbers.js` dessine sous la portée, partout où passe `renderAbc`, selon le réglage `tc_barnb` ; `barNumbers` en option force l'un ou l'autre (toujours dans l'éditeur, jamais sur un extrait).
- **Aperçu de huit mesures** (`features/scores/editor/overview/`) : sous la portée infinie, sur grand écran. `overview.js` recopie le dessin de la grande portée et n'en montre qu'un groupe ; `groups.js` calcule les groupes et la place du cadre.
- **Accords différents à la reprise** : la grille est déroulée (`grids/model/bar-edits.js`), pas la partition ; à l'écriture des accords, `grids/score/different-repeats.js` repère l'écart et propose de dérouler (`shared/abc/unroll-repeats.js`, partagé avec l'éditeur de partition).
- **The Session sans téléchargement** (`databases/search/online.js`) : titre cherché sur le site, partition chargée au toucher.
- **Grilles d'un morceau** : en mesures (`tune.grid`, `tune.galt`) et libres (`tune.zg`, `tune.zgo` ; `zgf` : l'étoile est sur une libre, `shared/free-grids.js`). `grids/grid-bar.js` les montre dans une même rangée, prêtée à la fenêtre de la grille libre ; `openTuneGrid` (`bridges/tune.js`) ouvre la préférée.
- **Parties d'un morceau** (`core/tunes/abc-sections.js`) : coupées aux reprises et aux doubles barres ; écrit d'un seul tenant, un morceau en a au moins deux, de 16 mesures jouées, ou de 8 s'il est court (single reel).
- **Lettres d'une grille en mesures** (`grids/model/part-labels.js`) : `pl`, hauteur en demi-lignes, comme `lp` dans la grille libre.
- **Accord en couleur** (`shared/chord-colors/`, `shared/chord-timing.js`) : un signe après le nom, comme les décalages ; `stripChordTiming` l'enlève. Une couleur choisie dans la palette (`shared/own-color/`, commune aux titres, aux paroles et au stylet) s'écrit « {rrggbb} ». Noms des parties : pastille commune, `shared/part-pill.css`.
- **Morceau déplié** (`shared/tune-panel/`) : partition entière dans un set, une setlist ou le répertoire du groupe, passage vers Mes morceaux, et version du groupe (`band-version.js`, l'ancienne est gardée dans `tune.old`).
- **Setlist en PDF et imprimée** (`setlists/print/`) : `page.js` fait la même page que le plein écran (`display.js` : ce qu'on choisit d'y voir), `shared/print/painter.js` la recopie en image, une par feuille.
- **Changer la version** (`shared/tune-panel/version-choice/`) : versions d'un morceau du groupe trouvées dans Mes morceaux, The Session et les catalogues visibles, sans doublon ; `version-menu.js` applique le choix et garde celle d'avant.
- **Lecteur condensé** (`shared/mini-transport/`) : lecture, barre, temps, le même pour un lien et pour un enregistrement. « ⚙️ Réglages » déplie le lecteur du dictaphone.
- **Barres à curseur** (`shared/slider-origin.js`) : deux appuis rapides remettent à l'origine toute barre qui porte `data-origin` (volume, vitesse, tempo d'un rythme, stylet, métronome…).
- **Volume des lecteurs** (`shared/volume/`) : une petite barre sous le minutage, le même volume partout (`tc_dpvol`). Sur iPhone, l'élément audio passe par une sortie à soi quand le volume n'est pas celui d'origine.
- **Diagrammes affichés** : réglage commun `tc_dg` (aucun, en haut, sur chaque mesure), choisi par `grids/diagram-choice.js`, dessiné par `grids/drawing/diagram-row.js` ; partition en plein écran : `scores/score-diagrams.js`, réglage `dg` de `tc_fsv` (aussi sur la fiche) et de `tc_print` à l'impression.
- **Tout ce qui sort de l'appli** : un seul bouton « 📤 Exporter », avec les mêmes choix dans le même ordre (imprimer ou PDF, partager dans ReelMate, fichiers). Menus : `share/tune-export.js` (morceau et grille), `songs/export-menu.js`, `setlists/export-menu.js` ; textes communs : `shared/print/export-labels.js`. Chaque fenêtre de mise en page (`scores/print/`, `grids/print/`, `songs/print/`, `setlists/print/`) dessine ses feuilles avec `shared/print/sheets.js` et finit par `output-buttons.js` (imprimer, envoyer, télécharger).
- **Un bouton, une icône** : ⚙️ réglages, 🎚 accordeur, ✏️ modifier, ✍️ stylet et écriture, 🗑 supprimer, ✕ fermer ou retirer d'une liste, ‹ retour, ▶ écouter, ⛶ plein écran, 📤 exporter. Dans une rangée : écouter et voir d'abord, modifier ensuite, exporter puis supprimer à la fin.
- **Sons des instruments** (`shared/playback/samples.js`) : vraies notes de `src/sounds/` (FluidR3 GM, CC BY 3.0), préparées par `tools/prepare_sounds.py`, téléchargées à la première écoute et gardées par le service worker (`tc-sounds`). Sans elles, `voices.js` fabrique le son. Si les fichiers changent, augmenter `VERSION` dans `samples.js`.
- **Note et mode** (`shared/music/transpose-abc.js`, `change-chords.js`, `shared/transposed-copy.js`) : la copie change de note de départ, de mode, ou des deux ; les notes de la gamme suivent, les étrangères restent, et un accord garde son degré. Les grilles en mesures suivent, pas les libres.
- **Accompagnement** (`shared/playback/accompaniment.js`) : l'accompagnement d'abcjs est toujours coupé. Accords de la grille ou écrits dans la partition, plaqués ; en pompe si ⚙ le demande (`tc_pump`). La page Céilí exportée emporte les siens.
- **Vitesse et hauteur** (`recorder/player/sound/time-stretch.worklet.js`) : calculées pendant la lecture, dans le fil audio ; rien n'est préparé d'avance. « ✨ Son fidèle » (`fine-stretch.worklet.js`, en stéréo) remplace le calcul rapide si la personne le choisit ; les deux scripts sont chargés ensemble.
- **▶ / ■ d'un set, d'une chanson ou d'un titre de setlist** (`link-player/listen-button.js`, `setlists/listen.js`) : le premier lien lisible dans l'appli (`findPlayableLink`), sinon pas de bouton ; jamais en plein écran ni à l'impression.
- **Haut d'une setlist** (`band/setlists/settings.js`) : carte à dérouler avec date, lieu, notes (`nt`) et durées moyennes des présentations (`pr` avant un morceau, `prs` avant une chanson ; `setlists/duration/total.js`).
- **Source d'une version** (champ `vs`, `shared/version-source/`) : disque et piste, lien, musicien, soi-même ou autre. Elle est dans le morceau et dans chacune de ses `alts`, et suit ses notes (`shared/music/versions.js`), les partages et le catalogue public. Fenêtre : `catalog/source/` ; disques prêtés par `databases/discs/disc-finder.js`.
- **Durée d'un morceau** : à l'import, la version proposée est la première qui a la durée la plus fréquente (`core/tunes/usual-length.js`, `databases/versions/usual-version.js`) ; les autres restent au choix. Les morceaux déjà importés sont vérifiés une seule fois (`databases/length-check/`, `migLen` dans le catalogue) : nombres corrigés, partitions jamais touchées, cas douteux listés.
- **Répertoire Céilí** (`shared/ceilidh-tunes.js`) : morceaux de `tunes` marqués `kl`, plus ceux joués seulement en céilí, à part dans `ktunes`. `findTune` lit les deux ; passer dans Mes morceaux garde l'identifiant.
- **Répertoires Céilí des groupes** (`shared/ceilidh-groups.js`, `ceilidh/model/group-repertoires.js`) : celui d'un groupe de Band est dans le groupe (`krt`), déjà partagé avec ses membres ; celui d'un groupe qui n'existe que dans Céilí est à part, dans `kreps`, et se partage comme un programme (`rep: 1`, `sets` vide). `w` : pseudos de ceux qui jouent le morceau. Les figures d'un programme se remplissent avec le répertoire de son groupe, s'il en a un.
- **La liste de Mes morceaux ailleurs** (`catalog/source.js`) : un écran peut la reprendre avec ses propres morceaux (`showTuneBrowser`, prêté par `bridges/catalog.js`) : en-tête, pied, boutons et filtres à lui. Le répertoire Céilí s'en sert (`ceilidh/repertoire.js`).
- **Musiciens d'un groupe de Céilí** (`ceilidh/musicians/`, `model/musicians.js`) : `mus` dans son répertoire (`kreps`), même forme que dans un groupe de Band ; `ro` dit mélodie, accompagnement ou les deux (`shared/musician-parts.js`, aussi dans Band). Inviter partage le répertoire au besoin, avec les programmes à venir (`musicians/group-programs.js`) : leurs numéros sont dans `progs`, et `shared-documents/linked-programs.js` accepte leurs invitations avec celle du groupe.
- **Sets connus** (`data/ceilidh-sets.js`) : une ligne par set, rythme et mesures de chaque figure.
- **Morceaux d'un programme de céilí** (`ceilidh/model/items.js`) : un item peut ne porter qu'un titre (morceau absent du catalogue), une durée de tour propre à ce programme, 8 mesures en plus ou en moins et une remarque. `live/live-fix.js` ouvre la carte d'une figure par-dessus le plein écran.
- **Versions dans le céilí** (`ceilidh/tune-version.js`, `model/versions.js`) : la même fenêtre de versions, limitée au rythme du morceau ; la version choisie devient la préférée dans Mes morceaux, celle d'avant reste dans `alts` ; `followVersion` garde les figures justes.
- **Morceaux à écouter** (`ceilidh/missing/`) : titres des programmes sans morceau (`model/missing-tunes.js`), air cherché dans les bases, réponses gardées sur l'appareil (`tc_klk`), puis ajout à Mes morceaux et lien dans toutes les figures (`add-known.js`).
- **Tempo des figures** (`ceilidh/model/tempos.js`) : `v` si on l'a choisi, sinon celui de la danse ou du rythme. **Set comme au céilí** (`model/danced.js`, `practice.js`) : les morceaux partent dans « S'entraîner » avec leurs tours (`turns`) ; `training/program.js` en fait une suite de passages, et le lecteur les joue d'un trait (`cuts`, `rests` dans `shared/playback/events.js`).
- **Parcours d'un programme partagé** (`ceilidh/review/`, `model/review.js`) : `sent` et `ok` (dates d'envoi et de validation), `props` (remplacements proposés par les invités, que le créateur accepte ou refuse), `told` (réponses déjà annoncées au créateur), `day` (date du céilí). Les messages passent par la messagerie, entre amis seulement ; les autres voient la demande dans le programme.
- **À revoir** : `rv` sur un morceau d'une figure, montré dans « À vérifier ».
- **« Je connais ? »** (`ceilidh/known/`, `model/knowledge.js`) : réponses de chaque musicien dans le programme (`kn`), donc partagées avec lui et fusionnées une par une. `splitRepertoire` met de côté, sans rien effacer, les morceaux que quelqu'un du groupe ne connaît pas. `locate.js` mène à la figure pour remplacer.
- **Choisir un air en l'écoutant** : `chooseByEar` (`recognition/choose.js`) ouvre l'enregistreur de l'écran Reconnaître dans une fenêtre et rend le morceau choisi.
- **Figures de céilí** (`ceilidh/`) : parties jouées tour par tour (`model/units.js`, `item.p` ; `item.b` garde le total), débuts de partitions (`score-opening.js`), grilles (`tune-extras.js`) ; `practice.js` donne un programme à Réviser sous la forme d'une setlist.
- **Céilí dans le Live** (`ceilidh/live/`) : `titles.js` voit un programme comme des titres, un par figure ou par set (`tc_klp`, sur l'appareil) ; `full-screen.js` les montre avec les débuts de partitions (`opening.js`, dessinés quand on approche) et permet de corriger ; `live.js` les joue dans la même scène que les setlists (`openLiveProgram`, `songs/live/program-pages.js`) et ramène au plein écran, à la même figure ; `launcher.js` est la carte de l'onglet Live (`bridges/ceilidh.js`, dans Band). `songs/live/stage.js` ne connaît que `pages` ; les lignes de la setlist (`summary-page.js`) ne sont écrites que pour les pages proches.
- **Chercher un morceau partout** : `databases/search/tune-choice.js` (`mountTuneChoice`) rend le morceau choisi sans toucher au catalogue ; la fenêtre du groupe (`band/repertoire/picker.js`) s'en sert pour ajouter ou remplacer.
- **Réglages** : clés `tc_*` et `sessioncat_*` de `localStorage`. Chacune est déclarée, avec son rôle, dans `core/storage.js` (`TC_KEYS`) ; un test échoue sinon. Leurs noms, comme les champs courts du catalogue, restent tels quels : ils sont sur les appareils et sur le serveur.
- **Recueils libres** (`src/recueils/`) : fichiers ABC gardés à part du code, avec leur licence (GPL) et leurs transcripteurs. Essai : `databases/oneill/`, dans la version de test seulement ; téléchargé à la demande.
- **Enregistrements** : IndexedDB, dans `features/recorder/storage/`. Sur iPhone, chaque icône a sa propre mémoire (rien n'est commun, ni base, ni cache, ni fichiers) et compte comme un appareil (`devices/identity.js`). La liste mêle les sons d'ici et les fiches des autres appareils (`devices/remote-list.js`) ; un fichier importé retrouve sa fiche par sa taille exacte (`findCardOfFile`). Rangés par session, groupe ou cours (champ `sp`, `recorder/place-of.js`). Le groupe choisi en haut du Live et du dictaphone, dans Band : `band/band-choice.js`, prêté par `bridges/band-choice.js`. Le volume est ajusté pendant la prise de son (`shared/audio/auto-gain.js`), avant le MP3 ; la reconnaissance remonte aussi un son trop faible. Le micro est lu dans le fil du son (`features/tools/microphone.worklet.js`), qui ne perd aucun bloc ; entre deux usages il reste en veille, car l'iPhone redemande l'autorisation pour un micro rouvert.
- **Synchro** (`features/device-sync/`) : fusion à trois (`shared/merge.js`), rangée sans changer les objets que tient une fenêtre ouverte (`core/replace-content.js`), écriture par `tc_sync_push` avec un numéro de révision. Sauvegarde complète 2 min après un changement, 10 gardées par compte.
- **Serveur** : schéma dans [`supabase/schema.sql`](../supabase/schema.sql), sécurité dans [`supabase/SECURITE.md`](../supabase/SECURITE.md).

## Charge réseau

Synchro 1 min · boîte de réception 1 min · documents partagés 45 s · présence 10 min (si l'appli est visible) · catalogue The Session (24,6 Mo) une fois par semaine. Détails : [BILAN-TECHNIQUE.md](BILAN-TECHNIQUE.md).

## Dépendances externes

| Dépendance | Version | Licence | Chargement |
|---|---|---|---|
| abcjs | 6.2.3 | MIT | CDN cdnjs, secours jsDelivr, mis en cache par le SW |
| lamejs (LAME) | — | LGPL | `vendor/lame.min.js` |
| QRCode.js | — | MIT | `vendor/qrcode.min.js`, à la demande |
| qrcode-generator, jsQR | 1.4.4, 1.4.0 | MIT | CDN, à la demande (synchro par QR) |
| pdf.js | 3.11.174 | Apache 2.0 | CDN, à la demande (import de PDF) |
| chords-db (dérivé) | — | MIT | `data/dgdb.js` |

> **Sons du dictaphone et Safari.** Sur iOS 27, réécrire dans IndexedDB une fiche dont le son vient
> d'être relu de la base (ou un `slice` de ce son) efface le fichier son. Toute écriture passe donc
> par `recorder/storage/database.js`, qui copie d'abord le son (`stored-sounds.js`) ; les formes
> d'onde ont leur propre base (`peaks-store.js`) pour qu'écouter ne réécrive rien.
