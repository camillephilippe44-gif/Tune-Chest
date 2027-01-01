/**
 * Boutons au-dessus de la portée. Une note est choisie : ils la changent. Sinon, ils disent comment
 * sera la prochaine note. En Auto, tout revient ensuite à la croche ; sans Auto, la durée reste.
 */
import { loadTemplates } from "../../../../shared/dom.js";
import { getUnit, simplify, toFraction } from "../../../../shared/abc/lengths.js";
import { hasRoll, isRest, listHeads } from "../abc/notes.js";
import { readSelectedNote } from "../abc/score.js";
import html from "./pen-choices.html";

const render = loadTemplates(html);
const EIGHTH = "1/8";
/** Un point sans durée choisie : le plus courant est la noire pointée. */
const DOTTED = [3, 8];
const TRIPLET = /\(3/;
const CLICK_DELAY = 700;
/** Une hauteur n'a qu'un signe ; une note, un seul ornement à la fois. */
const GROUPS = {
  setAccidental: "accidental",
  toggleRoll: "ornament",
  toggleMark: "ornament",
  toggleGrace: "ornament",
};
const WRITTEN_MARKS = {
  shortRoll: "∿",
  downRoll: "⎍",
  trill: "!trill!",
  staccato: ".",
};

const isSamePick = (a, b) => a.action === b.action && a.value === b.value;

/**
 * `editor` : l'éditeur, où sont déjà les dessins. `changeChosen(picks)` change la note choisie et
 * rend faux s'il n'y en a pas ; `addBars()`.
 */
export function createPenChoices(editor, { changeChosen, addBars }) {
  const { refs } = render("pen-choices");
  const buttons = [...refs.choices.querySelectorAll("[data-pick], [data-sign]")];
  const state = { isAuto: true, isRepeat: false };
  /** Ce qui attend la prochaine note : `[{ action, value }]`. */
  let armed = [];
  /** Note choisie, ou `null`. */
  let chosen = null;
  let pressedAt = 0;

  for (const button of buttons) copyDrawing(button, editor);
  // Au stylet, un appui qui glisse un peu ne fait pas de clic : on répond dès qu'il se pose.
  refs.choices.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "pen") return;
    const button = event.target.closest("button");
    if (!button) return;
    pressedAt = Date.now();
    press(button);
  });
  refs.choices.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button && Date.now() - pressedAt > CLICK_DELAY) press(button);
  });
  show();

  return {
    element: refs.choices,
    state,
    listPicks: () => [...armed],
    /** Ce que pose le stylet : durée en fraction de ronde, signes, ornement. */
    readNext() {
      const length = findValue("setLength");
      const isDotted = has("toggleDot");
      const [count, base] = (length || EIGHTH).split("/").map(Number);
      const plain = isDotted ? [count * 3, base * 2] : [count, base];
      return {
        length: isDotted && !length ? DOTTED : plain,
        isFree: state.isAuto && !length && !isDotted,
        isRest: has("toggleRest"),
        isTriplet: has("toggleTriplet"),
        accidental: findValue("setAccidental") || "",
        ornaments: armed.filter(({ action }) => GROUPS[action] === "ornament"),
      };
    },
    /** Les signes ont servi ; `isInTriplet` : le triolet n'est pas fini. */
    clear({ isInTriplet = false } = {}) {
      const isKept = ({ action }) =>
        (isInTriplet && ["toggleTriplet", "setLength"].includes(action)) ||
        (!state.isAuto && action === "setLength");
      armed = armed.filter(isKept);
      state.isRepeat = false;
      show();
    },
    /** Montre la note choisie, s'il y en a une. */
    showChosen(score) {
      chosen = describe(score);
      show();
    },
  };

  function has(action) {
    return armed.some((pick) => pick.action === action);
  }
  function findValue(action) {
    return armed.find((pick) => pick.action === action)?.value;
  }

  function press(button) {
    const { pick: action, value, sign } = button.dataset;
    if (button === refs.addBars) addBars();
    else if (sign) {
      state[sign] = !state[sign];
      if (sign === "isAuto") armed = [];
    } else if (!changeChosen([{ action, value }])) arm({ action, value });
    show();
  }

  function arm(pick) {
    const group = GROUPS[pick.action] || pick.action;
    const wasArmed = armed.some((other) => isSamePick(other, pick));
    armed = armed.filter(({ action }) => (GROUPS[action] || action) !== group);
    const isDefault = state.isAuto && pick.action === "setLength" && pick.value === EIGHTH;
    if (!wasArmed && !isDefault) armed.push(pick);
  }

  function show() {
    const length = { action: "setLength", value: EIGHTH };
    const next = findValue("setLength") || has("toggleDot") ? armed : [length, ...armed];
    const lit = chosen || next;
    for (const button of buttons) {
      const { pick: action, value, sign } = button.dataset;
      const isOn = sign ? state[sign] : lit.some((one) => isSamePick(one, { action, value }));
      button.classList.toggle("on", isOn);
      button.ariaPressed = String(isOn);
    }
  }
}

/** Le même dessin que le bouton de l'éditeur qui fait la même chose. */
function copyDrawing(button, editor) {
  const { pick: action, value } = button.dataset;
  if (!action || button.textContent.trim() || button.querySelector("svg")) return;
  const wanted = value ? `[data-value="${value}"]` : "";
  const source = editor.querySelector(`[data-action="${action}"]${wanted}`);
  const drawing = source?.querySelector("svg, .glyph");
  if (drawing) button.append(drawing.cloneNode(true));
}

/** Ce que porte la note choisie, comme les boutons ; `null` sans note choisie. */
function describe(score) {
  const note = readSelectedNote(score);
  if (!note || note.letter === "x") return null;
  const [count, base] = toFraction(note.length, getUnit(score.abc));
  const isDotted = count % 3 === 0;
  const plain = isDotted ? simplify([(count / 3) * 2, base]) : [count, base];
  const picks = [{ action: "setLength", value: plain.join("/") }];
  const add = (action, value) => picks.push({ action, value });
  if (isDotted) add("toggleDot");
  if (TRIPLET.test(note.prefix)) add("toggleTriplet");
  if (isRest(note)) add("toggleRest");
  else if (listHeads(note)[0].accidental) add("setAccidental", listHeads(note)[0].accidental);
  if (hasRoll(note.prefix)) add("toggleRoll");
  for (const [mark, sign] of Object.entries(WRITTEN_MARKS)) {
    if (note.prefix.includes(sign)) add("toggleMark", mark);
  }
  return picks;
}
