/** Choix de ce que l'on travaille : tout, une partie, ou un passage entre deux notes touchées. */
import { createPassage } from "./program.js";

const WHOLE = "whole";
const OWN = "own";
const WAITING_FIRST = "Touche la première note du passage.";
const WAITING_LAST = "Touche maintenant la dernière note.";

/**
 * `drawn` : morceaux dessinés ; `onChoose(passage)` : `{ piece, start, end }`, ou `null` pour tout ;
 * `onStart(note)` : première note touchée ; `say` : écrit ce qu'il faut faire.
 */
export function createPassageChoice(container, drawn, { onChoose, onStart, say }) {
  let chosen = null;
  /** `null`, ou le choix en cours : `{ first: null | { piece, time } }`. */
  let waiting = null;

  const parts = drawn.length === 1 && drawn[0].parts.length > 1 ? drawn[0].parts : [];
  /** `name` : passage que le bouton choisit. */
  const buttons = [
    { name: WHOLE, element: createButton(drawn.length > 1 ? "Toute la suite" : "Tout") },
    ...parts.map((part) => ({
      name: part.name,
      element: createButton(part.name.replace(/'/g, "′")),
      passage: { piece: 0, ...part },
    })),
    { name: OWN, element: createButton("Choisir…") },
  ];
  for (const { name, element, passage = null } of buttons) {
    element.addEventListener("click", () => (name === OWN ? startWaiting() : choose(passage)));
    container.append(element);
  }
  show();

  return {
    get passage() {
      return chosen;
    },
    /** Rend `true` si la note touchée sert à choisir le passage. */
    touch(piece, time) {
      if (!waiting) return false;
      const { first } = waiting;
      if (first?.piece === piece) {
        const { moments, length } = drawn[piece];
        choose({ piece, name: OWN, ...createPassage(moments, length, first.time, time) });
        return true;
      }
      waiting = { first: { piece, time } };
      onStart({ piece, ...createPassage(drawn[piece].moments, drawn[piece].length, time, time) });
      say(WAITING_LAST);
      return true;
    },
  };

  function choose(passage) {
    waiting = null;
    chosen = passage;
    say("");
    show();
    onChoose(chosen);
  }
  function startWaiting() {
    onChoose(null);
    chosen = null;
    waiting = { first: null };
    say(WAITING_FIRST);
    show();
  }
  function show() {
    const shown = waiting ? OWN : (chosen?.name ?? WHOLE);
    for (const { name, element } of buttons) {
      element.classList.toggle("on", name === shown);
      element.setAttribute("aria-pressed", String(name === shown));
    }
  }
}

function createButton(label) {
  const button = document.createElement("button");
  button.textContent = label;
  return button;
}
