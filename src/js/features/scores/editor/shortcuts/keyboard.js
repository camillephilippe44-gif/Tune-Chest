/** Raccourcis du clavier : la plupart appuient sur un bouton de l'éditeur. */
import { getPitch, isSounding, listHeads } from "../abc/notes.js";
import { DEGREE_COUNT, findNearest, LETTERS } from "../../../../shared/abc/pitches.js";
import { getSelectedIndex, readNoteAt, warn } from "../abc/score.js";
import {
  extendSelection,
  getRange,
  selectAll,
  selectAt,
  selectNextNote,
} from "../operations/navigation.js";
import { moveNote } from "../operations/pitch.js";
import {
  hasCommand,
  hasModifier,
  isPressingButton,
  isTyping,
} from "../../../../shared/keyboard.js";
import { isHelpOpen, showShortcuts } from "./help.js";
import { findTabAction, readDigit } from "./tablature-keys.js";

const FIELDS = "input, textarea, select, [contenteditable]";
const ABC_TEXT = ".abc-text";
/** Note de référence quand rien n'est écrit : sol. */
const DEFAULT_PITCH = 4;

/** Flèches : un degré, ou une octave avec Ctrl ou ⌘. */
const DIRECTIONS = { ArrowUp: 1, ArrowDown: -1 };
/** Touche → bouton : `[action, valeur]`. */
const BUTTONS = {
  " ": ["playSelection"],
  "+": ["setAccidental", "^"],
  "#": ["setAccidental", "^"],
  "^": ["setAccidental", "^"],
  "-": ["setAccidental", "_"],
  _: ["setAccidental", "_"],
  "=": ["setAccidental", "="],
  ".": ["toggleDot"],
  Decimal: ["toggleDot"],
  "|": ["putBarLine", "|"],
  "~": ["toggleRoll"],
  o: ["toggleRoll"],
  r: ["addRest"],
  t: ["toggleTriplet"],
  l: ["toggleTie"],
  s: ["toggleSlur"],
  m: ["selectBar"],
  n: ["toggleRest"],
  p: ["toggleOptional"],
};
const COMMANDS = {
  y: ["redo"],
  s: ["save"],
};
const LENGTHS = ["1/1", "1/2", "1/4", "1/8", "1/16"];
/** Signes qui demandent la touche Alt sur certains claviers. */
const ALT_SIGNS = /^[~|#]$/;

/** Une liste, comme celle des tonalités, n’est pas un texte. */
const isTypingText = (event) => isTyping(event) && event.target.tagName !== "SELECT";

/**
 * `insertPitch(degré, isReplacing)` écrit une note ; `tabCursor` : curseur de la tablature, s'il y en
 * a une. Rend la fonction qui arrête l'écoute.
 */
export function watchKeyboard(session, editor, { insertPitch, tabCursor }) {
  document.addEventListener("keydown", readKey);
  return () => document.removeEventListener("keydown", readKey);

  /** Espace sert à la lecture, même juste après un clic sur un bouton ou une liste. */
  function isPlayKey(event) {
    const isInEditor = event.target === document.body || editor.contains(event.target);
    return event.key === " " && isInEditor && !hasModifier(event) && !isTypingText(event);
  }
  function readKey(event) {
    if (isPlayKey(event) && !isHelpOpen() && !document.querySelector(ABC_TEXT)) {
      event.preventDefault();
      if (!event.repeat) press("playSelection");
      return;
    }
    if (document.querySelector(ABC_TEXT) || event.target.matches?.(FIELDS)) return;
    if (event.defaultPrevented || isPressingButton(event)) return;
    if (isHelpOpen() && event.key !== "Escape" && event.key !== "?") return;
    const action = findAction(event);
    if (!action) return;
    event.preventDefault();
    action();
  }

  function findAction(event) {
    const { key, shiftKey, altKey } = event;
    const name = key.length === 1 ? key.toLowerCase() : key;
    if (hasCommand(event)) return findCommand(name, shiftKey);
    const digit = readDigit(event);
    if (tabCursor?.isOn) {
      if (altKey && digit) return findLengthAction(digit);
      const action = findTabAction(event, tabCursor);
      if (action) return action;
    }
    if (altKey && !ALT_SIGNS.test(key)) return null;
    if (name === "Escape") return findEscapeAction();
    if (/^[a-g]$/.test(name)) return () => insertPitch(findPitch(name), shiftKey);
    const actions = {
      ArrowLeft: () => goToNote(-1, shiftKey),
      ArrowRight: () => goToNote(1, shiftKey),
      Home: () => select(selectAt(session.score, 0)),
      End: () => select(selectAt(session.score, session.score.notes.length - 1)),
      Backspace: () => deleteSelected(-1),
      Delete: () => deleteSelected(0),
      "?": showShortcuts,
    };
    if (name in actions) return actions[name];
    if (name in DIRECTIONS) return () => moveSelected(DIRECTIONS[name]);
    if (name in BUTTONS) return () => press(...BUTTONS[name]);
    return findLengthAction(digit);
  }

  function findLengthAction(digit) {
    const length = LENGTHS[digit - 1];
    return length ? () => press("setLength", length) : null;
  }

  function findCommand(name, isShifted) {
    if (name === "z") return isShifted ? session.redo : session.undo;
    if (name === "a") {
      const message = "Tout est sélectionné : Suppr pour tout effacer.";
      return () => select(selectAll(session.score, message));
    }
    if (name in DIRECTIONS) return () => moveSelected(DIRECTIONS[name] * DEGREE_COUNT);
    // Un texte choisi à la souris, comme un message : le navigateur le copie.
    if (name === "c" && String(getSelection())) return null;
    if (name === "c") return () => useClipboard("copy");
    if (name === "x") return cut;
    if (name === "v") return () => useClipboard("paste", isShifted ? "after" : "replace");
    return name in COMMANDS ? () => press(...COMMANDS[name]) : null;
  }

  function moveSelected(steps) {
    if (session.score.selection) session.apply(moveNote(session.score, steps));
  }

  /** Échap ferme l'aide, puis enlève la sélection, puis ferme l'éditeur. */
  function findEscapeAction() {
    if (isHelpOpen()) return showShortcuts;
    const isChoosing = session.score.selection || session.isChoosingBars;
    return () => press(isChoosing ? "selectNone" : "close");
  }

  function press(action, value) {
    document.activeElement?.blur();
    findButton(action, value)?.click();
  }
  function findButton(action, value) {
    const valueSelector = value == null ? "" : `[data-value="${value}"]`;
    return editor.querySelector(`[data-action="${action}"]${valueSelector}`);
  }

  /** Copier, couper ou coller ; si ce n'est pas possible, on dit pourquoi. */
  function useClipboard(action, value) {
    if (session.score.selection && !findButton(action, value)?.disabled) press(action, value);
    else if (session.score.selection)
      session.apply(warn("Rien à coller : copie d’abord des notes."));
    else session.apply(warn("Choisis d’abord une note : clique dessus, ou utilise ← →."));
  }

  /** La note qui suit est choisie : on peut coller tout de suite, ou continuer. */
  function cut() {
    const hadSelection = Boolean(session.score.selection);
    const index = hadSelection ? getRange(session.score).first : 0;
    useClipboard("cut");
    if (hadSelection && !session.score.selection) select(selectAt(session.score, index));
  }

  function select(result) {
    session.apply(result);
    const { notes, selection } = session.score;
    const note = notes.find(({ textStart }) => textStart === selection?.start);
    note?.shapes[0]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function goToNote(direction, isExtended) {
    select((isExtended ? extendSelection : selectNextNote)(session.score, direction));
  }

  /** Après « effacer », la note d'avant est choisie ; après « supprimer », la suivante. */
  function deleteSelected(offset) {
    const index = getSelectedIndex(session.score);
    if (index < 0) return;
    press("deleteSelection");
    if (!session.score.selection) select(selectAt(session.score, index + offset));
  }

  /** La note écrite la plus proche de la précédente. */
  function findPitch(letter) {
    const { abc, notes } = session.score;
    const previous = notes
      .slice(0, getSelectedIndex(session.score) + 1)
      .map((note) => readNoteAt(abc, note))
      .filter(isSounding)
      .map((note) => listHeads(note)[0]);
    const reference = previous.length ? getPitch(previous[previous.length - 1]) : DEFAULT_PITCH;
    return findNearest(LETTERS.indexOf(letter.toUpperCase()), reference);
  }
}
