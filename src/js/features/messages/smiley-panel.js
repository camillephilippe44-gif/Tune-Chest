/** Smileys proposés sous le message que l'on écrit. */
import { render } from "./templates.js";

const SMILEYS = [
  ..."😀😂🤣😊😍😘😉😎🤔😅😢😭😡😱🥳😴",
  ..."👍👎👏🙌🙏💪👋🤞👌🤘",
  "❤️",
  ..."🔥🎉✨⭐💯🍀🍻",
  ..."🎵🎶🎻🎸🪕🪗🥁🎤",
];

export function mountSmileyPanel({ text, send, smileys, smileyPanel }) {
  smileyPanel.append(...SMILEYS.map(createButton));
  // Le champ reste actif : le clavier du téléphone ne se ferme pas, le curseur ne bouge pas.
  for (const element of [smileys, smileyPanel]) {
    element.addEventListener("mousedown", (event) => event.preventDefault());
  }
  smileys.addEventListener("click", () => show(smileyPanel.hidden));
  send.addEventListener("click", () => show(false));
  show(false);

  function show(isShown) {
    smileyPanel.hidden = !isShown;
    smileys.setAttribute("aria-expanded", isShown);
  }

  function createButton(smiley) {
    const { button } = render("smiley").refs;
    button.textContent = smiley;
    button.addEventListener("click", () => insert(smiley));
    return button;
  }

  /** À la place du curseur, ou du texte choisi. */
  function insert(smiley) {
    const { selectionStart, selectionEnd, value, maxLength } = text;
    const length = value.length - (selectionEnd - selectionStart) + smiley.length;
    if (length <= maxLength) text.setRangeText(smiley, selectionStart, selectionEnd, "end");
  }
}
