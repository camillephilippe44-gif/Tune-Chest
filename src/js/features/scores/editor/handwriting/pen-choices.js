/**
 * Ce que le stylet pose. Auto : le rythme se calcule d'après le nombre de notes, et une durée choisie
 * ne sert que pour une note. Sans Auto, la durée reste choisie. Un point, un silence ou une altération
 * sert une fois, un triolet pour trois notes.
 */
import { loadTemplates } from "../../../../shared/dom.js";
import html from "./pen-choices.html";

const render = loadTemplates(html);
const EIGHTH = "1/8";
/** Un point sans durée choisie : le plus courant est la noire pointée. */
const DOTTED = [3, 8];
const ACCIDENTALS = ["^", "_", "="];
const NO_SIGN = {
  isDotted: false,
  isTriplet: false,
  isRest: false,
  isRepeat: false,
  accidental: "",
};

/** `editor` : l'éditeur, où sont déjà les dessins des durées. */
export function createPenChoices(editor) {
  const { refs } = render("pen-choices");
  const buttons = [...refs.choices.querySelectorAll("button")];
  const state = { isAuto: true, length: null, ...NO_SIGN };
  for (const button of buttons) {
    const { length, sign } = button.dataset;
    const model = length ? `[data-action="setLength"][data-value="${length}"]` : null;
    const source = sign === "isDotted" ? '[data-action="toggleDot"]' : model;
    const drawing = source && editor.querySelector(`${source} svg`);
    if (drawing) button.append(drawing.cloneNode(true));
    button.addEventListener("click", () => choose(length, sign));
  }
  show();
  return {
    element: refs.choices,
    state,
    /** Durée choisie, point compris, en fraction de ronde ; en Auto, une croche en attendant. */
    readLength() {
      if (!state.length && state.isDotted) return DOTTED;
      const [count, base] = (state.length || EIGHTH).split("/").map(Number);
      return state.isDotted ? [count * 3, base * 2] : [count, base];
    },
    /** La durée sera calculée. */
    isFree: () => state.isAuto && !state.length && !state.isDotted,
    /** Les signes ont servi ; `isInTriplet` : le triolet n'est pas fini. */
    clearSigns({ isInTriplet = false } = {}) {
      Object.assign(state, NO_SIGN, { isTriplet: isInTriplet });
      if (state.isAuto && !isInTriplet) state.length = null;
      show();
    },
  };

  function choose(length, sign) {
    if (sign === "isAuto") {
      state.isAuto = !state.isAuto;
      state.length = state.isAuto ? null : EIGHTH;
    } else if (length) state.length = state.isAuto && state.length === length ? null : length;
    else if (ACCIDENTALS.includes(sign)) {
      state.accidental = state.accidental === sign ? "" : sign;
      state.isRest = false;
    } else {
      state[sign] = !state[sign];
      if (sign === "isRest") state.accidental = "";
    }
    show();
  }

  function show() {
    for (const button of buttons) {
      const { length, sign } = button.dataset;
      const isOn = length
        ? length === state.length
        : state[sign] === true || state.accidental === sign;
      button.classList.toggle("on", isOn);
      button.ariaPressed = String(isOn);
    }
  }
}
