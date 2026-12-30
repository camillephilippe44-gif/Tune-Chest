/**
 * iPad : « Griffonner » écrit dans un champ dès que le stylet passe dessus, même pour faire défiler,
 * et la page saute. Quand un stylet a déjà servi sur l'appareil, les champs ordinaires sont donc en
 * lecture seule tant qu'on ne les a pas touchés. Les cases d'accords à écrire à la main restent
 * ouvertes.
 */
import { onPenSeen } from "../../shared/ink/known-pen.js";
import { readSettingText, writeSettingText } from "../../shared/storage.js";

const PEN_KEY = "tc_pen";
const FIELDS = "input:not(.bar-writing):not([readonly]), textarea:not([readonly])";
const NOT_TEXT = /^(?:checkbox|radio|range|button|submit|color|file|date|time|datetime-local)$/;
const TEXT_AREAS = "[contenteditable=true]:not(.is-pen-guarded)";
/** Classe des textes mis en forme : une règle CSS les rend non modifiables. */
const GUARDED_TEXT = "is-pen-guarded";

/** Champs que nous avons mis en lecture seule. */
const guarded = new WeakSet();
let isActive = false;
let isWaiting = false;
let isReopening = false;

export function guardFieldsFromPen() {
  if (readSettingText(PEN_KEY)) start();
  onPenSeen(() => {
    writeSettingText(PEN_KEY, "1");
    start();
  });
}

function start() {
  if (isActive) return;
  isActive = true;
  // Les grilles gardent alors leur milieu pour le stylet (shared/scroll-rail/).
  document.documentElement.classList.add("has-pen");
  new MutationObserver(guardSoon).observe(document.body, { childList: true, subtree: true });
  for (const type of ["focus", "blur", "focusin", "focusout"]) {
    document.addEventListener(type, hideReopening, true);
  }
  document.addEventListener("focus", ({ target }) => openField(target), true);
  document.addEventListener("focusout", guardSoon);
  document.addEventListener("click", openText, true);
  guardAll();
}

function guardSoon() {
  if (isWaiting) return;
  isWaiting = true;
  setTimeout(() => {
    isWaiting = false;
    guardAll();
  });
}

function guardAll() {
  for (const field of document.querySelectorAll(FIELDS)) {
    if (field === document.activeElement || NOT_TEXT.test(field.type)) continue;
    guarded.add(field);
    field.readOnly = true;
  }
  for (const text of document.querySelectorAll(TEXT_AREAS)) {
    if (text !== document.activeElement) text.classList.add(GUARDED_TEXT);
  }
}

/** Touché, ou choisi par l'appli : le champ s'ouvre, et redemande le clavier. */
function openField(field) {
  if (!guarded.has(field)) return;
  guarded.delete(field);
  field.readOnly = false;
  isReopening = true;
  field.blur();
  field.focus({ preventScroll: true });
  isReopening = false;
}

/** Les écrans n'ont pas à savoir que le champ a été quitté puis repris. */
function hideReopening(event) {
  if (isReopening) event.stopImmediatePropagation();
}

function openText({ target, clientX, clientY }) {
  const text = target.closest?.(`.${GUARDED_TEXT}`);
  if (!text) return;
  text.classList.remove(GUARDED_TEXT);
  text.focus({ preventScroll: true });
  const range = document.caretRangeFromPoint?.(clientX, clientY);
  if (!range || !text.contains(range.startContainer)) return;
  const selection = getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}
