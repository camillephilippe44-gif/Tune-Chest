/** Boutons de la barre du bas de chaque appli, et celui qui est marqué. */
import {
  CHECKLISTS,
  findSubTabs,
  HOMEWORK,
  LEARN_SPACE,
  NOTEPAD,
  RECORDER,
  TESTER_TABS,
} from "./tabs.js";

/** Écrans sans bouton à eux dans la barre du bas → bouton marqué. */
const BAR_TABS = { setlist: "bds", subs: "sets", rev: LEARN_SPACE };
const COMMUNITY_BUTTON = { id: "comm", label: "Communauté", icon: "people" };
const MENU_BUTTON = { id: "more", label: "Menu", icon: "menu" };
/** Boutons qui ouvrent un petit menu au-dessus de la barre (bar-choice.js). */
const ORGANISE_BUTTON = {
  id: "organise",
  label: "Organiser",
  icon: "calendar",
  tabs: [
    { id: "bda", label: "Agenda", icon: "calendar" },
    { id: "bdm", label: "Frais", icon: "coins" },
    { id: "bdt", label: "Tâches", icon: "task" },
    { id: CHECKLISTS, label: "Listes à cocher", icon: "checklist" },
  ],
};
const LEARN_BUTTON = { id: LEARN_SPACE, label: "Apprendre", icon: "target" };
const RECORDER_BUTTON = { id: RECORDER, label: "Dictaphone", icon: "record" };
const TUNER = { id: "tun", label: "Accordeur", icon: "tuning-fork" };
const createToolsButton = (tabs) => ({ id: "tools", label: "Outils", icon: "wrench", tabs });
const SESSION_TOOLS_BUTTON = createToolsButton([
  { id: "rec", label: "Reconnaître", icon: "microphone" },
  LEARN_BUTTON,
  TUNER,
  { id: "rnd", label: "Aléatoire", icon: "dice" },
]);
/** Réviser ce que l'on sait, ou apprendre ce que l'on ne sait pas encore. */
const WORK_BUTTON = {
  id: "work",
  label: "Travailler",
  icon: "book",
  tabs: [{ id: "bdp", label: "Réviser", icon: "repeat" }, LEARN_BUTTON],
};
const SETLISTS = { id: "bds", label: "Setlists", icon: "list" };
const SETLISTS_BUTTON = {
  ...SETLISTS,
  id: "setlists",
  tabs: [SETLISTS, { id: "kelly", label: "Céilí", icon: "shoe" }],
};
const BAND_TOOLS_BUTTON = createToolsButton([
  RECORDER_BUTTON,
  TUNER,
  { id: "met", label: "Métronome", icon: "metronome" },
  { id: NOTEPAD, label: "Bloc-notes", icon: "text" },
]);
const BARS = {
  s: [
    { id: "cat", label: "Morceaux", icon: "music" },
    { id: "sets", label: "Suites", icon: "sets" },
    { id: "songs", label: "Chansons", icon: "text" },
    { id: "add", label: "Ajouter", isMain: true },
    RECORDER_BUTTON,
    SESSION_TOOLS_BUTTON,
    MENU_BUTTON,
  ],
  b: [
    { id: "bdr", label: "Répertoire", icon: "music" },
    SETLISTS_BUTTON,
    { id: "live", label: "Live", icon: "screen" },
    WORK_BUTTON,
    ORGANISE_BUTTON,
    BAND_TOOLS_BUTTON,
    MENU_BUTTON,
  ],
  e: [
    { id: "crs", label: "Élèves", icon: "student" },
    { id: "crl", label: "Cours", icon: "lesson" },
    RECORDER_BUTTON,
    { id: "crq", label: "Questions", icon: "question" },
    { id: "cat", label: "Morceaux", icon: "music" },
    COMMUNITY_BUTTON,
    MENU_BUTTON,
  ],
  learner: [
    { id: "crs", label: "Profs", icon: "student" },
    { id: "crl", label: "Cours", icon: "lesson" },
    { id: HOMEWORK, label: "À travailler", icon: "checklist" },
    RECORDER_BUTTON,
    { id: "crq", label: "Questions", icon: "question" },
    { id: "cat", label: "Morceaux", icon: "music" },
    MENU_BUTTON,
  ],
};

/** Un petit menu réduit à un seul choix redevient un simple bouton. */
function hideTesterTabs(button) {
  if (!button.tabs) return button;
  const tabs = button.tabs.filter(({ id }) => !TESTER_TABS.includes(id));
  return tabs.length === 1 ? tabs[0] : { ...button, tabs };
}

/**
 * Boutons de la barre du bas ; `isSelected` : celui de l'onglet affiché, sinon « Menu ». La
 * Communauté sans bouton dans la barre est marquée en haut de l'écran (header.js).
 */
export function listBar({ space, isTester, isLearner, tab, isMenuOpen }) {
  const bar = BARS[isLearner ? "learner" : space];
  const buttons = isTester ? bar : bar.map(hideTesterTabs);
  const group = findSubTabs(tab, space);
  const groupTabs = { practice: LEARN_SPACE, media: RECORDER };
  const barTab = groupTabs[group] || BAR_TABS[tab];
  const wanted = [tab, barTab, group];
  const holds = (button, id) => button.id === id || button.tabs?.some((one) => one.id === id);
  const current = wanted.map((id) => buttons.find((button) => holds(button, id))).find(Boolean);
  const isMarkedOnTop = group === "comm" && !buttons.includes(COMMUNITY_BUTTON);
  const other = isMarkedOnTop ? null : MENU_BUTTON;
  const selected = isMenuOpen ? MENU_BUTTON : current || other;
  return buttons.map((button) => ({ ...button, isSelected: button === selected }));
}
