/**
 * Message de présentation, à envoyer aux musiciens (email, WhatsApp…). Il ne parle que de ce que
 * tout le monde peut utiliser dans la version publique : à relire à chaque déploiement.
 */
export const APP_URL = "https://camillephilippe44-gif.github.io/Tune-Chest/";
export const SUBJECT = "ReelMate, l’appli des sessions de musique irlandaise";

const LINES = [
  "🎻 ReelMate, l’appli des sessions de musique irlandaise",
  "",
  "Un carnet de morceaux dans le téléphone, gratuit et sans pub :",
  "🎙 retrouver le nom d’un morceau en le jouant ou en le faisant écouter",
  "🎼 garder ses morceaux avec leur partition, les écouter et les ralentir",
  "🔍 chercher parmi les milliers de morceaux de The Session",
  "📑 préparer ses suites et s’entraîner à les enchaîner",
  "🎸 noter les grilles d’accords et les paroles de chansons",
  "🔴 enregistrer une session, avec accordeur et métronome",
  "📍 trouver les sessions et échanger avec d’autres musiciens",
  "",
  "👥 Bientôt : un espace pour les groupes, en cours de développement.",
  "",
  "👉 Le lien :",
  APP_URL,
  "",
  "📲 Pour l’installer (1 minute) :",
  "• iPhone / iPad : ouvre le lien dans Safari, touche Partager (carré avec une flèche, " +
    "parfois caché derrière •••), puis « Sur l’écran d’accueil ».",
  "• Android : ouvre le lien dans Chrome, touche « Installer », ou le menu ⋮ puis " +
    "« Installer l’application ».",
  "",
  "L’icône ReelMate apparaît alors avec tes autres applis. Bonne session !",
];

/** `translate(ligne)` rend la ligne dans la langue de l'appli. */
export const writeMessage = (translate) =>
  LINES.map((line) => (line && line !== APP_URL ? translate(line) : line)).join("\n");
export const createEmailLink = (subject, body) =>
  `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
