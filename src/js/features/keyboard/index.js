/** Raccourcis du clavier, sur ordinateur. Les éditeurs et les fenêtres pour jouer ont les leurs. */
import { provide } from "../../bridges/registry.js";
import {
  findTopWindow,
  hasCommand,
  hasModifier,
  isPressingButton,
  isTyping,
} from "../../shared/keyboard.js";
import { clickFocused, keepFocusInWindow } from "./focus.js";
import { toggleHelp } from "./help.js";
import { readPlayKey, watchPlayKey } from "./play-key.js";
import { readScrollKey } from "./reading-keys.js";
import { readSetListKey } from "./set-list.js";
import { readTuneListKey } from "./tune-list.js";

const SEARCH_FIELDS = ["search", "text"];
const WITH_OWN_SHORTCUTS = ".score-editor, .grid-editor, #svmod, .training-window";
const OPEN_MENU = ".navo #nav";
const CLOSE_BUTTONS = '[aria-label="Fermer"], .xb';

watchPlayKey();
// Sur `window` : les écrans, qui écoutent `document`, répondent d'abord.
window.addEventListener("keydown", (event) => {
  if (event.defaultPrevented) return;
  if (event.key === "Tab") {
    keepFocusInWindow(event);
    return;
  }
  if (clickFocused(event) || isPressingButton(event) || readPlayKey(event)) return;
  if (document.querySelector(".score-editor")) return;
  readScrollKey(event);
  if (event.defaultPrevented) return;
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
  const openWindow = findTopWindow() || document.querySelector(OPEN_MENU);
  const button = openWindow?.querySelector(CLOSE_BUTTONS);
  if (!button) return;
  button.click();
  event.preventDefault();
}

function readShortcut(event) {
  const { key } = event;
  const isSearch = hasCommand(event) ? key.toLowerCase() === "k" : key === "/";
  if (isSearch) {
    focusSearch(event);
    return;
  }
  if (hasModifier(event)) return;
  if (key === "?") {
    event.preventDefault();
    toggleHelp();
    return;
  }
  if (findTopWindow()) return;
  if (/^[1-9]$/.test(key)) pressBarButton(event, Number(key));
  else {
    readTuneListKey(event);
    readSetListKey(event);
  }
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

provide({
  // Éditeur de grille, par js/bridges/grids.js
  toggleKeyboardHelp: toggleHelp,
});
