/** Panneaux d'outils : un seul visible à la fois ; ils peuvent être réduits. */
import { readSettingText, writeSettingText } from "../../../../shared/storage.js";

const PANEL_KEY = "tc_fxpan";
const REDUCED_KEY = "tc_fxmin";
/** Noms gardés sur l'appareil. */
const STORED_NAMES = {
  notes: "n",
  selection: "s",
  bars: "m",
  piano: "k",
  fretboard: "f",
};
/** Le clavier s'ouvre au do du milieu. */
const FIRST_KEY_SHOWN = 122;

function readStoredPanel(isAvailable) {
  const stored = readSettingText(PANEL_KEY);
  const name = Object.keys(STORED_NAMES).find((panel) => STORED_NAMES[panel] === stored);
  return name && name !== "piano" && isAvailable(name) ? name : "notes";
}

export function createPanels(refs, settings) {
  const { editor, reduce, pianoScroller } = refs;
  const panels = [...editor.querySelectorAll("[data-panel]")];
  const isAvailable = (name) => panels.some(({ dataset }) => dataset.panel === name);
  let isPianoShown = false;

  function showPanel(name) {
    writeSettingText(PANEL_KEY, STORED_NAMES[name]);
    for (const panel of panels) panel.hidden = panel.dataset.panel !== name;
    for (const tab of editor.querySelectorAll('[data-action="showPanel"]')) {
      tab.classList.toggle("on", tab.dataset.value === name);
    }
    if (name === "piano" && !isPianoShown) {
      isPianoShown = true;
      pianoScroller.scrollLeft = FIRST_KEY_SHOWN;
    }
  }
  function setReduced(isReduced) {
    editor.classList.toggle("is-reduced", isReduced);
    reduce.textContent = isReduced ? "▴" : "▾";
  }
  setReduced(Boolean(readSettingText(REDUCED_KEY)));

  return {
    showPanel,
    showFirstPanel({ isEmpty, isTablature }) {
      if (isTablature && isAvailable("fretboard")) showPanel("fretboard");
      else showPanel(isEmpty ? "piano" : readStoredPanel(isAvailable));
    },
    toggleTools() {
      const isReduced = !editor.classList.contains("is-reduced");
      setReduced(isReduced);
      writeSettingText(REDUCED_KEY, isReduced ? "1" : "");
    },
    /** Boutons ▲ ▼ de toute la partition : peu utilisés, donc rangés derrière un seul. */
    toggleShift() {
      const isOpen = refs.shiftTools.hidden;
      refs.shiftTools.hidden = !isOpen;
      refs.shift.classList.toggle("on", isOpen);
      refs.shift.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) refs.shiftTools.scrollIntoView({ block: "nearest" });
    },
    /** `mode` : `add` ou `replace`. */
    setInputMode(mode) {
      settings.inputMode = mode;
      for (const button of editor.querySelectorAll('[data-action="setInputMode"]')) {
        button.classList.toggle("on", button.dataset.value === mode);
      }
    },
  };
}
