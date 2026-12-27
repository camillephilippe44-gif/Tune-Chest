/** Fenêtre où l'on modifie directement le texte ABC de la partition. */
import { setCssVariables } from "../../../shared/dom.js";
import { hasCommand } from "../../../shared/keyboard.js";
import { readSettingText, writeSettingText } from "../../../shared/storage.js";
import { render } from "./templates.js";

const SIZE_KEY = "tc_abcfs";
const DEFAULT_SIZE = 16;
const MIN_SIZE = 12;
const MAX_SIZE = 30;
const SIZE_STEP = 2;
const FEEDBACK_DELAY = 1200;
const FOCUS_DELAY = 60;

/** Rend le nouveau texte, ou `null` si la personne ferme sans appliquer. */
export function openAbcText(abc, { confirm }) {
  const { content, refs } = render("abc-text");
  const { text } = refs;
  text.value = abc;
  let size = Number(readSettingText(SIZE_KEY)) || DEFAULT_SIZE;
  resize(0);

  function resize(step) {
    size = Math.max(MIN_SIZE, Math.min(MAX_SIZE, size + step));
    setCssVariables(text, { "--size": `${size}px` });
    if (step) writeSettingText(SIZE_KEY, size);
  }
  const replaceSelected = (replacement, cursor) =>
    text.setRangeText(replacement, text.selectionStart, text.selectionEnd, cursor);

  /** Copie ce qui est choisi, ou tout le texte ; seul ce qui est choisi est coupé. */
  async function copy(button, { isCut }) {
    const selected = text.value.slice(text.selectionStart, text.selectionEnd);
    try {
      await navigator.clipboard.writeText(selected || text.value);
    } catch {
      text.focus();
      return;
    }
    if (isCut && selected) replaceSelected("", "start");
    button.textContent = isCut ? "✓ Coupé" : "✓ Copié";
    setTimeout(() => {
      button.textContent = isCut ? "✂️ Couper" : "📋 Copier";
    }, FEEDBACK_DELAY);
  }
  async function paste() {
    try {
      const pasted = await navigator.clipboard.readText();
      text.focus();
      replaceSelected(pasted, "end");
    } catch {
      text.focus();
    }
  }

  document.body.append(content);
  setTimeout(() => {
    text.focus();
    text.setSelectionRange(0, 0);
  }, FOCUS_DELAY);

  return new Promise((resolve) => {
    const finish = (result) => {
      refs.window.remove();
      resolve(result);
    };
    const actions = {
      reduce: () => resize(-SIZE_STEP),
      enlarge: () => resize(SIZE_STEP),
      selectAll() {
        text.focus();
        text.select();
      },
      copy: (button) => copy(button, { isCut: false }),
      cut: (button) => copy(button, { isCut: true }),
      paste,
      undo() {
        text.focus();
        document.execCommand("undo");
      },
      apply: () => finish(text.value.replace(/\r/g, "")),
      async close() {
        const question = "Fermer sans appliquer les changements du texte ?";
        if (text.value === abc || (await confirm(question))) finish(null);
      },
    };
    refs.window.addEventListener("click", (event) => {
      const button = event.target.closest("[data-action]");
      if (button) actions[button.dataset.action](button);
    });
    refs.window.addEventListener("keydown", (event) => {
      const isApplied = event.key === "Enter" && hasCommand(event);
      if (event.key !== "Escape" && !isApplied) return;
      event.preventDefault();
      event.stopPropagation();
      if (isApplied) actions.apply();
      else actions.close();
    });
  });
}
