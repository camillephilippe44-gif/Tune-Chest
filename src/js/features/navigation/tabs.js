/** Tous les onglets de l'appli, et leur place dans le menu, la barre du bas et les sous-onglets. */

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
  ["rnd", "🎲 Aléatoire"],
  ["met", "⏱️ Métronome"],
  ["tun", "🎚️ Accordeur"],
  ["dic", "🔴 Dictaphone"],
];
const ACTIONS = [
  ["add", "＋ Ajouter un morceau"],
  ["rec", "🎙 Reconnaître un morceau"],
  ["inst", "📲 Installer et partager ReelMate"],
];
const ADD = [
  ["add", "🔍 Morceau"],
  ["rec", "🎙 Reconnaître"],
  ["newset", "📑 Suite"],
];
const BAND = [
  ["bda", "📅 Agenda"],
  ["bdt", "✅ Tâches"],
  ["bdr", "🎶 Répertoire du groupe"],
  ["bds", "🎤 Setlists du groupe"],
  ["setlist", "📋 Toutes mes setlists"],
  ["live", "🎬 Live"],
  ["songs", "🎵 Mes chansons"],
  ["kelly", "💃 Céilí"],
];
const TEACHING = [
  ["crs", "🎓 Élèves"],
  ["crl", "📅 Cours"],
  ["crq", "❓ Questions"],
];

/** Réservés aux testeurs. */
export const TESTER_TABS = ["kelly", "live"];
/** Propres à l'espace Session. */
const SESSION_TABS = ["rnd", "agd"];
/** Onglets de l'espace Session retrouvés en y revenant. */
export const REMEMBERED_SESSION_TABS = REPERTOIRE.map(([id]) => id);
/** Écrans qui écrivent eux-mêmes leur titre. */
const TITLED_TABS = ["grid", "sets", "disco"];
/** Écrans ouverts depuis un autre onglet, qui reste marqué. */
const PARENT_TABS = { ses: "agd", off: "agd" };

const has = (tabs, id) => tabs.some(([tabId]) => tabId === id);
const isInSpace = (space, id) => space === "s" || !SESSION_TABS.includes(id);
const keepAvailable = (tabs, space, isTester) =>
  tabs.filter(([id]) => isInSpace(space, id) && (isTester || !TESTER_TABS.includes(id)));

/** Nom d'un onglet avec son symbole, ou rien s'il n'existe pas. */
export function findTabName(id) {
  const tabs = [REPERTOIRE, COMMUNITY, ACTIONS, TOOLS, ADD, BAND, TEACHING].flat();
  return tabs.find(([tabId]) => tabId === id)?.[1];
}

/** Titre écrit en haut de l'écran, avec son symbole ; vide si l'écran a déjà le sien. */
export function findTitle(id) {
  if (TITLED_TABS.includes(id) || findSubTabs(id)) return "";
  const personalBandTabs = BAND.filter(([tabId]) => !tabId.startsWith("bd"));
  const tabs = [...REPERTOIRE, ...ACTIONS, ...personalBandTabs];
  return tabs.find(([tabId]) => tabId === id)?.[1] || "";
}

/** Espace auquel un onglet appartient : `s`, `b`, `e`, ou `null` s'il est commun à tous. */
export function findSpace(id, currentSpace) {
  if (id === "songs") return currentSpace === "s" ? "s" : "b";
  if (id === "band" || has(BAND, id)) return "b";
  return has(TEACHING, id) ? "e" : null;
}

/** Groupe d'onglets montré en haut de l'écran : `tools`, `comm` ou `add` ; `null` sans groupe. */
export function findSubTabs(id) {
  if (has(TOOLS, id)) return "tools";
  if (has(COMMUNITY, getMarkedTab(id))) return "comm";
  return has(ADD, id) ? "add" : null;
}
export const getMarkedTab = (id) => PARENT_TABS[id] || id;

/** Onglets d'un groupe, `[id, nom]`, dans l'espace affiché. */
export function listSubTabs(group, space) {
  const tabs = { tools: TOOLS, comm: COMMUNITY, add: ADD }[group];
  return keepAvailable(tabs, space, true);
}

/** Menu : `[{ title, tabs: [[id, nom]] }]`. */
export function listMenu(space, isTester) {
  const shared = [
    { title: "Communauté", tabs: keepAvailable(COMMUNITY, space, true) },
    { title: "Outils", tabs: keepAvailable(TOOLS, space, true) },
  ];
  const repertoire = { title: "Mon répertoire", tabs: REPERTOIRE };
  if (space === "b") {
    return [{ title: "Groupe", tabs: keepAvailable(BAND, space, isTester) }, ...shared];
  }
  if (space === "e") return [{ title: "Enseignement", tabs: TEACHING }, repertoire, ...shared];
  return [
    { ...repertoire, tabs: [...REPERTOIRE, ["songs", "🎵 Chansons"], ["pbin", "🗑 Corbeille"]] },
    { title: "Outils de session", tabs: TOOLS },
    { title: "Actions", tabs: ACTIONS },
    { title: "Communauté", tabs: COMMUNITY },
  ];
}

const COMMUNITY_BUTTON = { id: "comm", label: "Communauté", icon: "people" };
const MENU_BUTTON = { id: "more", label: "Menu", icon: "menu" };
const BARS = {
  s: [
    { id: "cat", label: "Morceaux", icon: "music" },
    { id: "sets", label: "Suites", icon: "sets" },
    { id: "learn", label: "Apprendre", icon: "book" },
    { id: "songs", label: "Chansons", icon: "text" },
    { id: "add", label: "Ajouter", isMain: true },
    { id: "dic", label: "Dictaphone", icon: "record" },
    { id: "tools", label: "Outils", icon: "wrench" },
    COMMUNITY_BUTTON,
    MENU_BUTTON,
  ],
  b: [
    { id: "bda", label: "Agenda", icon: "calendar" },
    { id: "bdt", label: "Tâches", icon: "task" },
    { id: "bdr", label: "Répertoire", icon: "music" },
    { id: "bds", label: "Setlists", icon: "list" },
    { id: "live", label: "Live", icon: "screen" },
    COMMUNITY_BUTTON,
    MENU_BUTTON,
  ],
  e: [
    { id: "crs", label: "Élèves", icon: "student" },
    { id: "crl", label: "Cours", icon: "lesson" },
    { id: "crq", label: "Questions", icon: "question" },
    { id: "cat", label: "Morceaux", icon: "music" },
    COMMUNITY_BUTTON,
    MENU_BUTTON,
  ],
};

/** Boutons de la barre du bas ; `isSelected` : celui de l'onglet affiché, sinon « Menu ». */
export function listBar({ space, isTester, tab, isMenuOpen }) {
  const buttons = BARS[space].filter(({ id }) => isTester || !TESTER_TABS.includes(id));
  const barTab = tab === "setlist" ? "bds" : tab;
  const wanted = [barTab, tab, findSubTabs(tab)];
  const current = buttons.find(({ id }) => wanted.includes(id));
  const selected = isMenuOpen || !current ? MENU_BUTTON : current;
  return buttons.map((button) => ({ ...button, isSelected: button === selected }));
}
