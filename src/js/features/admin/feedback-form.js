/** Fenêtre « Un bug, une idée ? » : écrire un retour. L'administrateur y lit aussi les autres. */
import { isAdministrator } from "../../bridges/common.js";
import { getFullVersionLabel } from "./beta.js";
import { describeDevice } from "./device.js";
import { BUG, IDEA, KINDS, OTHER } from "./feedback-format.js";
import { drawFeedbackList } from "./feedback-list.js";
import { countWaiting, keepForLater, sendFeedback, sendWaitingFeedback } from "./feedback-queue.js";
import { isMissingFromServer } from "./server.js";
import { openPanel, render } from "./templates.js";

const NAME_KEY = "tc_fbn";
const MIN_LENGTH = 3;
/** Sur un petit écran, ouvrir le clavier tout de suite cacherait le formulaire. */
const MIN_FOCUS_WIDTH = 700;
const HINTS = {
  [BUG]: "Pour un bug : ce que tu faisais, ce qui s’est passé, et ce que tu attendais.",
  [IDEA]:
    "Pour une idée : ce que tu voudrais pouvoir faire, " +
    "et dans quelle situation (répète, session, concert…).",
  [OTHER]: "Une remarque, une question, un mot gentil… tout est bienvenu.",
};

export function openFeedbackForm() {
  const refs = openPanel("feedback");
  let kind = BUG;
  const kindButtons = Object.entries(KINDS).map(([value, { icon, label }]) => {
    const { refs: buttonRefs } = render("feedback-kind");
    buttonRefs.kind.textContent = `${icon} ${label}`;
    buttonRefs.kind.addEventListener("click", () => selectKind(value));
    return { value, button: buttonRefs.kind };
  });
  function selectKind(value) {
    kind = value;
    refs.hint.textContent = HINTS[kind];
    for (const { value: other, button } of kindButtons) {
      button.classList.toggle("p", other === kind);
    }
  }

  refs.kinds.append(...kindButtons.map(({ button }) => button));
  selectKind(BUG);
  refs.name.value = localStorage.getItem(NAME_KEY) || "";
  refs.details.textContent =
    `La version de l’appli et le type d’appareil (${describeDevice()}) ` +
    "sont ajoutés automatiquement pour aider à comprendre.";
  refs.message.textContent = describeWaiting(countWaiting());
  refs.send.addEventListener("click", () => send(refs, kind));
  mountTabs(refs);
  if (innerWidth > MIN_FOCUS_WIDTH) refs.text.focus();
}

function describeWaiting(count) {
  if (!count) return "";
  const plural = count > 1 ? "s" : "";
  return `⏳ ${count} message${plural} en attente d’envoi (pas de connexion la dernière fois).`;
}

async function send(refs, kind) {
  const body = refs.text.value.trim();
  const name = refs.name.value.trim();
  if (body.length < MIN_LENGTH) {
    refs.message.textContent = "Écris au moins quelques mots 🙂";
    return;
  }
  localStorage.setItem(NAME_KEY, name);
  const feedback = {
    kind,
    body,
    name: name || null,
    app_version: getFullVersionLabel(),
    device: describeDevice(),
  };
  refs.send.disabled = true;
  refs.send.textContent = "Envoi…";
  try {
    await sendFeedback(feedback);
  } catch (error) {
    keepForLater(feedback);
    refs.send.disabled = false;
    refs.send.textContent = "Envoyer";
    refs.message.textContent = describeFailure(error);
    refs.text.value = "";
    return;
  }
  sendWaitingFeedback();
  showThanks(refs);
}

const describeFailure = (error) =>
  isMissingFromServer(error, "feedback")
    ? "Message gardé sur ton appareil : la boîte à retours n’est pas encore ouverte. " +
      "Il partira tout seul dès qu’elle le sera."
    : "Pas de connexion : message gardé sur ton appareil, il partira tout seul plus tard.";

function showThanks({ panel, form }) {
  const { content, refs } = render("feedback-thanks");
  refs.close.addEventListener("click", () => panel.remove());
  refs.writeAgain.addEventListener("click", openFeedbackForm);
  form.replaceChildren(content);
}

/** Onglets « Écrire » et « Tous les retours », pour l'administrateur. */
function mountTabs({ tabs, writeTab, listTab, form, list }) {
  if (!isAdministrator()) {
    tabs.remove();
    return;
  }
  const show = (isWriting) => {
    writeTab.classList.toggle("p", isWriting);
    listTab.classList.toggle("p", !isWriting);
    form.hidden = !isWriting;
    list.hidden = isWriting;
  };
  writeTab.addEventListener("click", () => show(true));
  listTab.addEventListener("click", () => {
    show(false);
    drawFeedbackList(list);
  });
}
