/** Annotations au stylet : sur la partition d'un morceau, dans son bloc-notes, et dans l'éditeur. */
import { provide } from "../../bridges/registry.js";
import { toast } from "../../bridges/common.js";
import { pen } from "./pen.js";
import { updateEditor } from "./score-editor.js";
import { hasCutLines, isCardAnnotated, toggleCard, toggleEditor } from "./state.js";
import { updateCards } from "./tune-card.js";

const REDRAW_DELAY_MS = 90;
const TITLE = "✍️ Annoter";
const CARD_HELP =
  "Écris sur la partition ou dans le bloc-notes. Touche à nouveau Annoter pour arrêter.";
const EDITOR_HELP =
  "Écris sur la partition. Touche à nouveau ✍️ pour revenir à l’édition des notes.";

let redrawTimer = 0;

function update() {
  updateCards();
  updateEditor();
}
function updateSoon() {
  clearTimeout(redrawTimer);
  redrawTimer = setTimeout(update, REDRAW_DELAY_MS);
}

function start(isStarting, help) {
  pen.isErasing = false;
  if (isStarting) toast(TITLE, help);
  update();
}

provide({
  // Autres écrans, par js/bridges/tune.js
  ink: {
    isAnnotating: isCardAnnotated,
    hasCutLines,
    toggleCard: (tuneId) => start(toggleCard(tuneId), CARD_HELP),
    toggleEditor: (tuneId) => start(toggleEditor(tuneId), EDITOR_HELP),
  },
});

// Les écrans se redessinent sans prévenir : les annotations sont reposées après chaque changement.
new MutationObserver(updateSoon).observe(document.body, { childList: true, subtree: true });
window.addEventListener("resize", updateSoon);
