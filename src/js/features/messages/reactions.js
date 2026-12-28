/** Réaction à un message reçu : un smiley, gardé avec le message (supabase/2026-12-28-reactions.sql). */
import { describeError, notify } from "../../bridges/common.js";
import { setReaction } from "./store.js";
import { render } from "./templates.js";

const REACTIONS = ["👍", "❤️", "😂", "👏", "🎻", "🍻"];

/** Tant que le serveur ne garde pas les réactions, les messages n'ont pas ce champ. */
const canReact = (message) => "reaction" in message;

/** `refs` : le message affiché ; `onChange` : la conversation est à relire. */
export function fillReaction({ bubble, reaction, react }, message, { isMine, onChange }) {
  if (message.reaction) reaction.textContent = message.reaction;
  else reaction.remove();
  bubble.classList.toggle("has-reaction", Boolean(message.reaction));
  if (isMine || !canReact(message)) {
    react.remove();
    reaction.disabled = true;
    return;
  }
  let choices = null;
  const toggle = () => {
    if (choices) {
      choices.remove();
      choices = null;
    } else {
      choices = createChoices(message, onChange);
      bubble.append(choices);
    }
    react.setAttribute("aria-expanded", Boolean(choices));
  };
  react.addEventListener("click", toggle);
  reaction.addEventListener("click", toggle);
}

function createChoices({ id, reaction: current }, onChange) {
  const { choices } = render("reactions").refs;
  choices.append(
    ...REACTIONS.map((smiley) => {
      const { button } = render("smiley").refs;
      button.textContent = smiley;
      button.setAttribute("aria-pressed", smiley === current);
      button.addEventListener("click", () => choose(smiley === current ? null : smiley));
      return button;
    }),
  );
  return choices;

  /** Toucher le smiley déjà mis le retire. */
  async function choose(smiley) {
    try {
      await setReaction(id, smiley);
      await onChange();
    } catch (error) {
      notify(describeError(error));
    }
  }
}
