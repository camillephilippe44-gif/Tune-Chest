/** Où en est un programme partagé : à envoyer, en discussion, ou validé. */
import { confirmAction, formatShortDay, notify, saveData } from "../../../bridges/common.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import {
  canDecide,
  countAnswers,
  getNews,
  isSent,
  listDoubts,
  listProposals,
  markSent,
  reopen,
  validate,
} from "../model/review.js";
import { render } from "../templates.js";
import { openReview } from "./dialog.js";
import {
  announceSending,
  sendToMusicians,
  tellCreator,
  writeRequest,
  writeValidation,
} from "./send.js";

/** En un mot, pour la liste des programmes ; vide s'il n'y a rien à dire. */
export function describeStage(program) {
  if (!isSent(program)) return "";
  if (program.ok) return "✅ Validé";
  const proposals = listProposals(program).length;
  if (canDecide(program)) return proposals ? `💬 Propositions : ${proposals}` : "📨 Envoyé";
  const { waiting } = countAnswers(program, getMyPseudo());
  return waiting ? `🎧 Ton avis est attendu (${waiting})` : "✓ Tu as répondu";
}

/** Rien pour un programme que l'on garde pour soi. `onAnswer` ouvre « Je connais ? ». */
export function createReviewCard(program, { redraw, onAnswer }) {
  const decides = canDecide(program);
  if (!program.sh || (!decides && !isSent(program))) return "";
  const { content, refs } = render("review-card");
  refs.stage.textContent = describe(program);
  const isOpen = isSent(program) && !program.ok;
  const opinions = listProposals(program).length + listDoubts(program).length;
  refs.answer.hidden = decides || !countAnswers(program, getMyPseudo()).waiting;
  refs.answer.addEventListener("click", onAnswer);
  refs.opinions.hidden = !isSent(program);
  refs.opinions.textContent = `💬 Avis des musiciens${opinions ? ` (${opinions})` : ""}`;
  refs.opinions.addEventListener("click", () => openReview(program, redraw));
  refs.send.hidden = !decides || Boolean(program.ok);
  refs.send.classList.toggle("p", !isSent(program));
  refs.send.textContent = isSent(program) ? "📨 Renvoyer" : "📨 Envoyer aux musiciens";
  refs.validate.hidden = !decides || !isOpen;
  refs.reopen.hidden = !decides || !program.ok;
  refs.tell.hidden = getNews(program, getMyPseudo()) === null;

  /** Enregistre d'abord : sans connexion, le programme garde son état. */
  const announce = async (button, text) => {
    button.disabled = true;
    saveData();
    try {
      announceSending(await sendToMusicians(program, text));
    } catch (error) {
      console.warn("Membres du programme introuvables", error);
      notify("Pas de connexion : les musiciens le verront dans le programme.");
    }
    redraw();
  };
  refs.send.addEventListener("click", () => {
    markSent(program);
    announce(refs.send, writeRequest(program));
  });
  refs.validate.addEventListener("click", async () => {
    const question = opinions
      ? `Il reste des avis à regarder (${opinions}). Valider quand même et prévenir tout le monde ?`
      : "Valider le programme et prévenir tout le monde ?";
    if (!(await confirmAction(question))) return;
    validate(program);
    announce(refs.validate, writeValidation(program));
  });
  refs.reopen.addEventListener("click", () => {
    reopen(program);
    saveData();
    redraw();
  });
  refs.tell.addEventListener("click", async () => {
    refs.tell.disabled = true;
    await tellCreator(program);
    redraw();
  });
  return content;
}

function describe(program) {
  if (!isSent(program)) return "Programme prêt ? Chaque musicien dira ce qu’il connaît.";
  if (program.ok) return `✅ Programme validé, ${formatShortDay(toDay(program.ok))}`;
  if (canDecide(program)) return `📨 Envoyé, ${formatShortDay(toDay(program.sent))}`;
  const { waiting, total } = countAnswers(program, getMyPseudo());
  return waiting
    ? `Ton avis est attendu : ${waiting} morceaux sur ${total}`
    : "✓ Tu as répondu pour tous les morceaux";
}
const toDay = (date) => date.slice(0, 10);
