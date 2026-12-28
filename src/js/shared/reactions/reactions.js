/** Réagir à un message par un smiley : messages privés et messages de session. */
import { loadTemplates, setTextOrRemove } from "../dom.js";
import template from "./reactions.html";

const SMILEYS = ["👍", "❤️", "😂", "👏", "🎻", "🍻"];
const render = loadTemplates(template);

/**
 * `refs` : `reactions` (zone des réactions mises) et `react` (bouton 🙂). `list()` rend
 * `[{ smiley, count, isMine }]` ; `choose(smiley)` enregistre, `null` pour retirer sa réaction. Sans
 * `canReact`, les réactions sont seulement montrées.
 */
export function mountReactions({ reactions, react }, { list, choose, canReact }) {
  let choices = null;
  if (canReact) react.addEventListener("click", () => (choices ? close() : open()));
  else react.remove();
  draw();

  function draw() {
    reactions.replaceChildren(...list().map(createReaction));
  }

  function createReaction({ smiley, count, isMine }) {
    const { button, ...refs } = render("reaction").refs;
    refs.smiley.textContent = smiley;
    setTextOrRemove(refs.count, count > 1 && count);
    button.setAttribute("aria-pressed", isMine);
    button.disabled = !canReact;
    button.addEventListener("click", () => toggle(smiley));
    return button;
  }

  function open() {
    choices = render("choices").refs.choices;
    choices.append(...SMILEYS.map(createChoice));
    reactions.after(choices);
    react.setAttribute("aria-expanded", true);
  }

  function close() {
    choices?.remove();
    choices = null;
    react.setAttribute("aria-expanded", false);
  }

  function createChoice(smiley) {
    const { button } = render("choice").refs;
    button.textContent = smiley;
    button.setAttribute("aria-pressed", isChosen(smiley));
    button.addEventListener("click", () => toggle(smiley));
    return button;
  }

  function isChosen(smiley) {
    return list().some((line) => line.isMine && line.smiley === smiley);
  }

  /** Toucher le smiley déjà mis le retire. */
  async function toggle(smiley) {
    close();
    await choose(isChosen(smiley) ? null : smiley);
    draw();
  }
}
