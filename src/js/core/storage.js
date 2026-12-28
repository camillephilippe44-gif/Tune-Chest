/**
 * Registre des clés de stockage de l'appareil (localStorage, et sessionStorage pour `tc_resume` et
 * `tc_fresh`) : toute clé lue ou écrite par le code est déclarée ici (vérifié par
 * tests/unit/storage.test.mjs). « * » : suite variable (identifiant de profil).
 */
export const TC_KEYS = {
  // données de l’utilisateur
  sessioncat: "catalogue du profil principal (état S : morceaux, suites, grilles…)",
  "sessioncat_p_*": "catalogue d’un autre profil",
  sessioncat_pr: "liste des profils et profil en cours (PR)",
  sessioncat_prev: "copie du catalogue avant une restauration (annulation possible)",
  sessioncat_pbin: "ancienne corbeille, vidée dans la base tunechest-corbeille",
  sessioncat_draft: "brouillon en cours de saisie",
  sessioncat_fv: "favoris du catalogue",
  sessioncat_scan: "reconnaissance des morceaux de chaque enregistrement du dictaphone",
  sessioncat_ts: "base de recherche The Session : date et version du téléchargement",
  sessioncat_rec3: "base de reconnaissance : date de mise à jour",
  sessioncat_deln:
    "nombre de morceaux supprimés volontairement depuis la dernière synchro (garde-fou)",
  // compte, synchro, sauvegardes
  sessioncat_cloud: "session du compte (jetons, email, réglages de sauvegarde et de synchro)",
  "sessioncat_cloud_p_*": "session du compte d’un profil",
  sessioncat_syncbase: "dernier état synchronisé (base commune de la fusion)",
  "sessioncat_syncbase_p_*": "dernier état synchronisé d’un profil",
  sessioncat_hadacc: "un compte a déjà été ouvert sur cet appareil",
  sessioncat_inv: "invitation à créer un compte refusée (date)",
  sessioncat_bk: "date du dernier fichier de sauvegarde exporté",
  tc_welcome: "accueil déjà montré",
  tc_onl: "afficher les amis en ligne",
  tc_pushep: "abonnement aux notifications déjà envoyé au serveur",
  tc_devid: "identifiant de cet appareil (synchro par QR, statistiques)",
  tc_devname: "nom de cet appareil",
  // affichage et navigation
  sessioncat_lang: "langue (fr / en)",
  sessioncat_wide: "deux colonnes sur grand écran",
  tc_space: "espace en cours (Session / Groupe / Enseignement)",
  tc_spl: "dernier onglet ouvert dans chaque espace",
  tc_resume: "(sessionStorage) écran à rouvrir après une mise à jour",
  tc_fresh: "(sessionStorage) dernier rechargement parce que la page n’était pas à jour (date)",
  tc_stgo: "rubrique ouverte dans les réglages",
  tc_instx: "bandeau « installer l’appli » fermé (date)",
  tc_pairs: "« Souvent enchaîné avec » déplié",
  tc_plat: "plateforme d’écoute préférée",
  tc_tab: "tablature affichée sous les partitions",
  tc_tabo: "tablature activée",
  tc_swing: "swing de la lecture (auto / oui / non)",
  tc_abcfs: "taille du texte ABC",
  tc_live: "réglages du mode Live",
  tc_sgfs: "réglages d’affichage des paroles",
  tc_sgpr: "réglages d’impression des chansons",
  tc_print: "réglages d’impression des partitions",
  tc_fsv: "réglages de la partition en plein écran",
  // accords, grilles, diagrammes
  tc_chlv: "niveau d’accords affichés (simple / normal / expert)",
  tc_theme: "apparence claire ou sombre (sans valeur : comme le téléphone)",
  tc_chn: "notation des accords (symboles Δ ø ° ou texte)",
  tc_gloop: "lecture des grilles en boucle",
  tc_galt: "grille « alternative » (diagonales)",
  tc_gdir: "sens des diagonales de la grille alternative",
  tc_gwid: "largeur des mesures selon leur contenu",
  tc_gz: "taille des grilles",
  tc_gopt: "options de l’éditeur de grilles dépliées",
  tc_gtab: "onglet de l’éditeur de grilles",
  tc_gbmin: "barre de l’éditeur de grilles réduite",
  tc_dg: "diagrammes d’accords affichés",
  tc_dgt: "instrument des diagrammes",
  tc_dgmo: "mode de l’éditeur de diagrammes",
  tc_dgfk: "favoris de diagrammes transposés avec la tonalité",
  tc_cov: "pochettes de disques déjà trouvées",
  // éditeur de partitions, stylet
  tc_pen: "un stylet a déjà servi sur cet appareil (champs protégés de « Griffonner »)",
  tc_fxview: "vue de l’éditeur de partitions",
  tc_fxloop: "lecture en boucle dans l’éditeur",
  tc_fxpan: "panneau de l’éditeur de partitions",
  tc_fxmin: "éditeur de partitions réduit",
  tc_fxclip: "presse-papiers de notes",
  sessioncat_ink: "stylet : couleur et épaisseur",
  sessioncat_zink: "stylet sur les paroles : couleur et épaisseur",
  // son : lecture, métronome, accordeur, dictaphone, reconnaissance
  sessioncat_ins: "instrument de lecture",
  tc_meloff: "mélodie coupée pendant la lecture des accords",
  tc_met: "réglages du métronome",
  tc_rtp: "tempo choisi pour chaque rythme",
  tc_mvol: "volume du métronome",
  tc_mtim: "timbre du métronome",
  tc_tun: "réglages de l’accordeur",
  tc_dcd: "décompte avant un enregistrement",
  tc_dpadv: "réglages avancés du lecteur dépliés",
  tc_dgeo: "noter le lieu des enregistrements",
  tc_mg: "volume ajouté au micro de cet appareil, d'après le dernier enregistrement",
  tc_rq: "qualité des enregistrements",
  tc_rq2: "ancien réglage de qualité déjà converti",
  tc_scan: "reconnaissance automatique des morceaux après un enregistrement",
  tc_rcnocd: "reconnaissance sans décompte",
  tc_trn: "réglages de l’entraînement",
  tc_ssc: "dernière recherche de l’ajout de morceau",
  // Groupe
  tc_bdv: "vue de l’agenda du groupe",
  tc_bdm: "membres des groupes (cache)",
  tc_bdg: "remplaçants appelés (cache)",
  tc_gcv: "concerts où je remplace un musicien (cache)",
  tc_gcs: "concerts où je remplace un musicien : dernière version vue",
  // musiciens
  tc_abor: "abonnements : derniers musiciens consultés",
  // retours, erreurs, statistiques
  tc_errq: "erreurs en attente d’envoi",
  tc_fbq: "retours en attente d’envoi",
  tc_fbn: "nom laissé dans les retours",
  tc_fbf: "filtre des retours (admin)",
  tc_use: "compteurs d’usage du jour",
  tc_nostat: "statistiques d’usage désactivées",
};

/** Début des clés du catalogue et du compte. */
export const KEY = "sessioncat";
export const MAIN_PROFILE = "main";

/** Clés du catalogue et du compte, et celles qui changent selon le profil. */
export const STORAGE = {
  profiles: `${KEY}_pr`,
  previous: `${KEY}_prev`,
  language: `${KEY}_lang`,
  favorites: `${KEY}_fv`,
  sound: `${KEY}_ins`,
  hadAccount: `${KEY}_hadacc`,
  invitation: `${KEY}_inv`,
  sync: `${KEY}_syncbase`,
  /** Nombre de morceaux supprimés par la personne depuis la dernière synchro. */
  deletions: `${KEY}_deln`,
  mainAccount: `${KEY}_cloud`,
  accountOf: (id) => `${KEY}_cloud_p_${id}`,
  syncOf: (id) => `${KEY}_syncbase_p_${id}`,
  catalogueOf: (id) => (id === MAIN_PROFILE ? KEY : `${KEY}_p_${id}`),
};
