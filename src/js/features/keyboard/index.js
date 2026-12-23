/** Raccourcis du clavier, sur ordinateur. Les éditeurs et les fenêtres pour jouer ont les leurs. */
import { findTopWindow, isTyping } from "../../shared/keyboard.js";
import { exposeToLegacy } from "../../shared/legacy.js";
import { toggleHelp } from "./help.js";
import { readTuneListKey } from "./tune-list.js";

const SEARCH_FIELDS = ["search", "text"];
const WITH_OWN_SHORTCUTS = ".score-editor, .grid-editor, #svmod";
const CLOSE_BUTTONS = '[aria-label="Fermer"], .xb';

document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || document.querySelector(".score-editor")) return;
  if (event.key === "Escape") closeWhatIsOpen(event);
  else if (!isTyping(event) && !document.querySelector(WITH_OWN_SHORTCUTS)) readShortcut(event);
});

function closeWhatIsOpen(event) {
  if (isTyping(event)) {
    event.target.blur();
    return;
  }
  const menu = document.getElementById("menu");
  if (menu && !menu.hidden) {
    menu.hidden = true;
    return;
  }
  const button = findTopWindow()?.querySelector(CLOSE_BUTTONS);
  if (!button) return;
  button.click();
  event.preventDefault();
}

function readShortcut(event) {
  const { key } = event;
  const hasCommand = event.metaKey || event.ctrlKey;
  const isSearch = hasCommand ? key.toLowerCase() === "k" : key === "/";
  if (isSearch) {
    focusSearch(event);
    return;
  }
  if (hasCommand || event.altKey) return;
  if (key === "?") {
    event.preventDefault();
    toggleHelp();
    return;
  }
  if (findTopWindow()) return;
  if (/^[1-9]$/.test(key)) pressBarButton(event, Number(key));
  else readTuneListKey(event);
}

function focusSearch(event) {
  const isSearchField = (field) =>
    SEARCH_FIELDS.includes(field.type) && field.offsetParent !== null;
  const field = [...document.querySelectorAll("#v input")].find(isSearchField);
  if (!field) return;
  event.preventDefault();
  field.focus();
  field.select();
}

function pressBarButton(event, number) {
  const button = document.querySelectorAll("#tbar [data-tb]")[number - 1];
  if (!button) return;
  event.preventDefault();
  button.click();
}

exposeToLegacy({
  // Éditeur de grille, par js/shared/legacy-grids.js
  kbHelp: toggleHelp,
  // js/legacy/11-beta-admin.js
  kbTyping: isTyping,
  kbTop: findTopWindow,
});
