/** Tous les onglets de l'appli, et leur place dans le menu, la barre du bas et les sous-onglets. */

/** Page montrée à qui n'a pas encore accès à Band ou à Teach (features/access/). */
export const ACCESS_TAB = "access";
/** Bloc-notes du groupe : une fenêtre ouverte depuis « Outils » ou le menu, pas un écran. */
export const NOTEPAD = "notepad";
/** Listes à cocher : une fenêtre aussi, ouverte depuis « Organiser » ou le menu. */
export const CHECKLISTS = "checklists";
/** Mes devoirs, dans Teach : seulement du côté « J'apprends ». */
export const HOMEWORK = "crh";
/** Apprendre : tout ce qui sert à travailler un morceau (features/learn-space/). */
export const LEARN_SPACE = "apr";
/** Mes enregistrements, à réécouter : le dictaphone sans son grand bouton. */
const AUDIOS = "aud";
export const VIDEOS = "vid";
export const RECORDER = "dic";

const REPERTOIRE = [
  ["cat", "🎶 Mes morceaux"],
  ["learn", "📚 À apprendre"],
  ["rev", "🔁 Séance du jour"],
  ["sets", "📑 Suites"],
  ["rep", "🗂 Répertoires"],
  ["disco", "💿 Discographie"],
  ["grid", "🎸 Grilles"],
];
const COMMUNITY = [
  ["mus", "👥 Musiciens"],
  ["agd", "📍 Sessions / concerts"],
  ["inb", "💬 Messages"],
];
const TOOLS = [
  ["dic", "🔴 Dictaphone"],
  ["tun", "🎚️ Accordeur"],
  ["met", "⏱️ Métronome"],
  ["rnd", "🎲 Aléatoire"],
];
/** Outils les plus utiles pendant une session. */
const SESSION_SHORTCUTS = TOOLS.filter(([id]) => id === "tun" || id === "rnd");
/** « À apprendre » : un seul espace, montré par morceaux, suites ou chansons. */
const LEARNING = [
  ["learn", "🎶 Morceaux"],
  ["learnsets", "📑 Suites"],
  ["learnsongs", "📝 Chansons"],
];
/** Chaque liste et la partie « À apprendre » qui lui répond. */
export const LEARNING_LINKS = [
  { list: "cat", learning: "learn", name: "Mes morceaux" },
  { list: "sets", learning: "learnsets", name: "Mes suites" },
  { list: "songs", learning: "learnsongs", name: "Mes chansons" },
];
/** « Apprendre », dans ReelMate et Band. */
const PRACTICE = [
  [LEARN_SPACE, "🎯 S’entraîner"],
  [AUDIOS, "🎧 Audios"],
  [VIDEOS, "🎥 Vidéos"],
];
/** Teach filme autant qu'il enregistre : les deux sont côte à côte. */
const MEDIA = [
  [RECORDER, "🎧 Audio"],
  [VIDEOS, "🎥 Vidéo"],
];
const ACTIONS = [
  ["add", "＋ Ajouter un morceau"],
  ["rec", "🎙 Reconnaître un morceau"],
  ["inst", "📲 Installer et partager"],
];
const ADD = [
  ["add", "🔍 Morceau"],
  ["rec", "🎙 Reconnaître"],
  ["newset", "📑 Suite"],
  ["newsong", "📝 Chanson"],
];
const BAND = [
  ["bdr", "🎶 Répertoire du groupe"],
  ["bds", "🎤 Setlists du groupe"],
  ["bdp", "🔁 Réviser"],
  ["live", "🎬 Live"],
  ["bda", "📅 Agenda"],
  ["bdm", "💶 Frais"],
  ["bdt", "✅ Tâches"],
  [CHECKLISTS, "☑️ Listes à cocher"],
  [NOTEPAD, "📝 Bloc-notes"],
  ["setlist", "📋 Setlists hors groupe"],
  ["songs", "🎵 Mes chansons"],
  ["kelly", "💃 Céilí"],
];
const TEACHING = [
  ["crs", "🎓 Élèves"],
  ["crl", "📅 Cours"],
  ["vid", "🎥 Vidéos"],
  ["crq", "❓ Questions"],
];
/** Teach, du côté « J'apprends » (js/shared/teaching-sides.js). */
const COURSES_TAKEN = [
  ["crs", "🎻 Mes profs"],
  ["crl", "📅 Mes cours"],
  [HOMEWORK, "📝 À travailler"],
  ["vid", "🎥 Vidéos"],
  ["crq", "❓ Questions"],
];

/** Sessions et concerts : aussi ouverts par leur icône, en haut de l'écran (header.js). */
export const SESSIONS_TAB = "agd";
/** Anciennes setlists sans groupe : ouvertes depuis Setlists, seulement s'il en reste. */
const HIDDEN_FROM_MENU = ["setlist"];
/** Réservé aux testeurs. */
export const TESTER_TABS = ["kelly"];
/** Propres à ReelMate. */
const SESSION_TABS = ["rnd", "agd"];
/** Écrans qui écrivent eux-mêmes leur titre. */
const TITLED_TABS = ["grid", "disco"];
/** Dans Band, le choix du groupe prend la place du titre. */
const BAND_CHOICE_TABS = ["live", "dic"];
/** Titres différents du nom de l'onglet. */
const TITLES = {
  sets: "📑 Mes suites",
  subs: "📑 Suites",
  dic: "🔴 Dictaphone",
  sto: "📦 Stockage",
};
/** Écrans ouverts depuis un autre onglet, qui reste marqué. */
const PARENT_TABS = { ses: "agd", off: "agd", wri: "add" };

const has = (tabs, id) => tabs.some(([tabId]) => tabId === id);
const isInSpace = (space, id) => space === "s" || !SESSION_TABS.includes(id);
const keepAvailable = (tabs, space, isTester) =>
  tabs.filter(([id]) => isInSpace(space, id) && (isTester || !TESTER_TABS.includes(id)));

/** Nom d'un onglet avec son symbole, ou rien s'il n'existe pas. */
export function findTabName(id, isLearner) {
  const teaching = isLearner ? COURSES_TAKEN : TEACHING;
  const named = [REPERTOIRE, COMMUNITY, ACTIONS, TOOLS, ADD, BAND, teaching, LEARNING];
  const tabs = [[LEARN_SPACE, "🎯 Apprendre"], ...named.flat(), ...PRACTICE];
  return tabs.find(([tabId]) => tabId === id)?.[1];
}

/** Titre écrit en haut de l'écran, avec son symbole ; vide si l'écran a déjà le sien. */
export function findTitle(id, space) {
  const group = findSubTabs(id, space);
  if (group === "learn") return "📚 À apprendre";
  if (group === "practice" || id === LEARN_SPACE) return "🎯 Apprendre";
  if (TITLED_TABS.includes(id) || group) return "";
  if (space === "b" && BAND_CHOICE_TABS.includes(id)) return "";
  if (TITLES[id]) return TITLES[id];
  const personalBandTabs = BAND.filter(([tabId]) => !tabId.startsWith("bd"));
  const tabs = [...REPERTOIRE, ...ACTIONS, ...personalBandTabs];
  return tabs.find(([tabId]) => tabId === id)?.[1] || "";
}

/** Bouton à côté du titre, entre une liste et sa partie « À apprendre » : `{ tab, name, isBack }`. */
export function findTitleLink(id) {
  const link = LEARNING_LINKS.find(({ list, learning }) => id === list || id === learning);
  if (!link) return null;
  return id === link.list
    ? { tab: link.learning, name: "À apprendre", isBack: false }
    : { tab: link.list, name: link.name, isBack: true };
}

/** Appli à laquelle un onglet appartient : `s`, `b`, `e`, ou `null` s'il est commun à toutes. */
export function findSpace(id, currentSpace) {
  if (id === "songs") return currentSpace === "s" ? "s" : "b";
  if (id === "band" || has(BAND, id)) return "b";
  if (id === VIDEOS && currentSpace !== "e") return null;
  return has(TEACHING, id) || id === HOMEWORK ? "e" : null;
}

/**
 * Groupe d'onglets montré en haut de l'écran : `tools`, `comm`, `add`, `learn`, `practice` ou
 * `media` ; `null` sans groupe. Le dictaphone a son bouton dans la barre du bas.
 */
export function findSubTabs(id, space) {
  if (has(LEARNING, id)) return "learn";
  if (space === "e" && has(MEDIA, id)) return "media";
  if (has(PRACTICE, id)) return space === "e" ? null : "practice";
  if (has(TOOLS, id)) return id === RECORDER ? null : "tools";
  if (has(COMMUNITY, getMarkedTab(id))) return "comm";
  return has(ADD, getMarkedTab(id)) ? "add" : null;
}
export const getMarkedTab = (id) => PARENT_TABS[id] || id;

/** Onglets d'un groupe, `[id, nom]`, dans l'appli ouverte. */
export function listSubTabs(group, space) {
  const groups = { tools: TOOLS, comm: COMMUNITY, add: ADD, learn: LEARNING };
  const tabs = { ...groups, practice: PRACTICE, media: MEDIA }[group];
  return keepAvailable(tabs, space, true).filter(([id]) => findSubTabs(id, space) === group);
}

/** Raccourcis en grand, sous le choix de l'appli ; le premier prend toute la largeur. */
export const listShortcuts = (space) => [
  [LEARN_SPACE, "🎯 Apprendre"],
  ...(space === "s" ? SESSION_SHORTCUTS : []),
];

/** Menu : `[{ title, tabs: [[id, nom]] }]`. `isLearner` : dans Teach, du côté élève. */
export function listMenu(space, isTester, isLearner) {
  const shared = [
    { title: "Communauté", tabs: keepAvailable(COMMUNITY, space, true) },
    { title: "Outils", tabs: keepAvailable(TOOLS, space, true) },
  ];
  const repertoire = { title: "Mon répertoire", tabs: REPERTOIRE };
  if (space === "b") {
    const tabs = keepAvailable(BAND, space, isTester);
    const shown = tabs.filter(([id]) => !HIDDEN_FROM_MENU.includes(id));
    return [{ title: "Groupe", tabs: shown }, ...shared];
  }
  if (space === "e") {
    const teaching = { title: "Enseignement", tabs: TEACHING };
    return [isLearner ? { title: "Cours", tabs: COURSES_TAKEN } : teaching, repertoire, ...shared];
  }
  return [
    { ...repertoire, tabs: [...REPERTOIRE, ["songs", "🎵 Chansons"], ["pbin", "🗑 Corbeille"]] },
    {
      title: "Outils de session",
      tabs: [...TOOLS.filter(([id]) => !has(SESSION_SHORTCUTS, id)), [VIDEOS, "🎥 Vidéos"]],
    },
    { title: "Actions", tabs: ACTIONS },
    { title: "Communauté", tabs: COMMUNITY },
  ];
}
