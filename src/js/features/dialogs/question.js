/** Fenêtre de question de l'appli, à la place des fenêtres grises du système. */
import { openDialog } from "../../shared/dom.js";
import { translate } from "../../bridges/common.js";
import { isDangerous } from "./questions.js";
import { render } from "./templates.js";

const FOCUS_DELAY_MS = 30;

/** Rend une promesse : `true` si la personne accepte, sinon `false`. */
export const askYesNo = (question, labels) => openQuestion(question, null, labels);

/** Rend une promesse : le texte écrit, ou `null` si la personne annule. */
export const askText = (question, initialText) => openQuestion(question, String(initialText ?? ""));

/** `initialText` : `null` s'il n'y a rien à écrire ; `labels` : noms des boutons, s'ils changent. */
function openQuestion(question, initialText, labels = {}) {
  const { refs } = render("question");
  const { dialog, text, field, cancel, accept } = refs;
  const hasField = initialText !== null;
  const message = String(question ?? "");

  text.textContent = message.split("\n").map(translate).join("\n");
  accept.classList.toggle("is-dangerous", isDangerous(message));
  if (hasField) field.value = initialText;
  else field.remove();
  if (isDangerous(message) && !hasField) accept.textContent = "Oui";
  if (labels.accept) accept.textContent = translate(labels.accept);
  if (labels.cancel) cancel.textContent = translate(labels.cancel);

  return new Promise((resolve) => {
    let answer = hasField ? null : false;
    const onKey = (event) => {
      const isTypedElsewhere = !hasField && /INPUT|TEXTAREA/.test(event.target?.tagName);
      if (event.key === "Escape") close();
      else if (event.key === "Enter" && !isTypedElsewhere) acceptAnswer();
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    const close = openDialog(dialog, () => {
      document.removeEventListener("keydown", onKey, true);
      resolve(answer);
    });
    function acceptAnswer() {
      answer = hasField ? field.value : true;
      close();
    }
    cancel.addEventListener("click", close);
    accept.addEventListener("click", acceptAnswer);
    document.addEventListener("keydown", onKey, true);
    setTimeout(() => {
      if (hasField) field.select();
      (hasField ? field : accept).focus();
    }, FOCUS_DELAY_MS);
  });
}
