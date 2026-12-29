/**
 * Message de présentation, à envoyer aux musiciens (email, WhatsApp…). Il ne parle que de ce que
 * tout le monde peut utiliser dans la version publique : à relire à chaque déploiement.
 */
import {
  BAND,
  getAppPath,
  getCurrentApp,
  readAppPath,
  SESSION,
  TEACHING,
} from "../../shared/apps.js";

const SITE = "https://camillephilippe44-gif.github.io";
const ROOT = "/Tune-Chest/";

/** ReelMate se partage dans sa version publique ; Band et Teach, dans la version ouverte. */
export function getPublicUrl(path = location.pathname) {
  const { app, isTest } = readAppPath(path);
  return SITE + getAppPath(app, { root: ROOT, isTest: app !== SESSION && isTest });
}

const SUBJECTS = {
  [SESSION]: "ReelMate, l’appli des sessions de musique irlandaise",
  [BAND]: "ReelMate Band, l’appli des groupes de musique",
  [TEACHING]: "ReelMate Teach, l’appli des cours de musique",
};
export const getSubject = () => SUBJECTS[getCurrentApp()];

const PRESENTATIONS = {
  [SESSION]: [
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
  ],
  [BAND]: [
    "👥 ReelMate Band, l’appli des groupes de musique",
    "",
    "Tout le groupe au même endroit, gratuit et sans pub :",
    "📅 les répétitions, les concerts et qui est disponible",
    "🎶 le répertoire commun : morceaux, suites, chansons et enregistrements",
    "🎤 les setlists, préparées ensemble, et le mode Live pour la scène",
    "✅ les tâches, les frais et le bloc-notes partagés",
    "",
    "L’appli s’ouvre sur invitation : il te faut un compte ReelMate.",
  ],
  [TEACHING]: [
    "🎓 ReelMate Teach, l’appli des cours de musique",
    "",
    "Le suivi des cours, gratuit et sans pub :",
    "🎻 une fiche par élève, avec ses morceaux et leurs partitions",
    "📝 les devoirs, les vidéos et ce qu’on a travaillé",
    "❓ les questions entre deux cours",
    "",
    "L’appli s’ouvre sur invitation : il te faut un compte ReelMate.",
  ],
};

const listInstallLines = (url) => [
  "",
  "👉 Le lien :",
  url,
  "",
  "📲 Pour l’installer (1 minute) :",
  "• iPhone / iPad : ouvre le lien dans Safari, touche Partager (carré avec une flèche, " +
    "parfois caché derrière •••), puis « Sur l’écran d’accueil ».",
  "• Android : ouvre le lien dans Chrome, touche « Installer », ou le menu ⋮ puis " +
    "« Installer l’application ».",
  "",
  "Son icône apparaît alors avec tes autres applis.",
];

/** `translate(ligne)` rend la ligne dans la langue de l'appli. */
export function writeMessage(translate) {
  const url = getPublicUrl();
  const lines = [...PRESENTATIONS[getCurrentApp()], ...listInstallLines(url)];
  return lines.map((line) => (line && line !== url ? translate(line) : line)).join("\n");
}
export const createEmailLink = (subject, body) =>
  `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
