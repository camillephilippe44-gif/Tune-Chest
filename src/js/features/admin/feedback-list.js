/** Tous les retours reçus, pour l'administrateur : tri, état, copie. */
import { addOptions, selectValue, setCssVariables } from "../../shared/dom.js";
import { confirmAction, notify, requestServer } from "../../bridges/common.js";
import {
  filterFeedback,
  getAuthor,
  getKind,
  NEW,
  OPEN,
  SEEN,
  STATUSES,
  toText,
} from "./feedback-format.js";
import { createMessage, loadInto, render } from "./templates.js";

const TABLE = "/rest/v1/feedback";
const FILTER_KEY = "tc_fbf";

export async function drawFeedbackList(container) {
  const all = await loadInto(container, {
    path: `${TABLE}?select=*&order=created_at.desc&limit=1000`,
    name: "feedback",
    retry: () => drawFeedbackList(container),
  });
  if (!all) return;

  const { content, refs } = render("feedback-list");
  const getShown = () => filterFeedback(all, refs.filter.value);
  const draw = () => {
    refs.summary.textContent = summarize(all);
    const shown = getShown().map((feedback) => createCard(feedback, draw));
    if (!shown.length) shown.push(createMessage("Rien à traiter 🎉"));
    refs.feedback.replaceChildren(...shown);
  };
  selectValue(refs.filter, localStorage.getItem(FILTER_KEY) || OPEN);
  refs.filter.addEventListener("change", () => {
    localStorage.setItem(FILTER_KEY, refs.filter.value);
    draw();
  });
  refs.copy.addEventListener("click", async () => {
    await copyFeedback(getShown());
    draw();
  });
  draw();
  container.replaceChildren(content);
}

function summarize(all) {
  const newCount = all.filter(({ status }) => status === NEW).length;
  return (
    `${all.length} retour${all.length > 1 ? "s" : ""} en tout · ` +
    `${newCount} nouveau${newCount > 1 ? "x" : ""}. ` +
    "Copie la liste, colle-la dans la conversation avec Claude : " +
    "il te fait le résumé et propose les corrections."
  );
}

function createCard(feedback, redraw) {
  const { content, refs } = render("feedback-card");
  if (feedback.status === NEW) setCssVariables(refs.card, { "--rc": "var(--ac)" });
  refs.icon.textContent = `${getKind(feedback).icon} `;
  refs.author.textContent = getAuthor(feedback);
  refs.date.textContent = new Date(feedback.created_at).toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  refs.version.textContent = `v${feedback.app_version || "?"}`;
  refs.device.textContent = feedback.device || "";
  refs.body.textContent = feedback.body;
  addOptions(
    refs.status,
    Object.entries(STATUSES).map(([value, label]) => ({ value, label })),
  );
  refs.status.value = feedback.status;
  refs.status.addEventListener("change", async () => {
    try {
      await changeStatus(feedback, refs.status.value);
      redraw();
    } catch (error) {
      notify(`Erreur : ${error.message || ""}`);
      refs.status.value = feedback.status;
    }
  });
  return content;
}

async function changeStatus(feedback, status) {
  await requestServer(`${TABLE}?id=eq.${feedback.id}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ status }),
  });
  feedback.status = status;
}

async function copyFeedback(list) {
  if (!list.length) return;
  const plural = list.length > 1 ? "s" : "";
  try {
    await navigator.clipboard.writeText(toText(list));
    notify(
      `📋 ${list.length} retour${plural} copié${plural} — ` +
        "colle-les dans la conversation avec Claude",
    );
  } catch {
    notify("Copie impossible");
    return;
  }
  const unseen = list.filter(({ status }) => status === NEW);
  if (!unseen.length) return;
  const question = `Marquer ces ${unseen.length} nouveaux retours comme « vus » ?`;
  if (!(await confirmAction(question))) return;
  await Promise.allSettled(unseen.map((feedback) => changeStatus(feedback, SEEN)));
}
