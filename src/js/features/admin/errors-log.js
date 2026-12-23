/** Journal des plantages remontés par les appareils, pour l'administrateur. */
import { setTextOrRemove } from "../../shared/dom.js";
import { isAdministrator, notify, requestServer } from "../../bridges/common.js";
import { chunk, groupErrors } from "./error-groups.js";
import { sendErrors } from "./errors-queue.js";
import { createMessage, loadInto, openPanel, render } from "./templates.js";

const TABLE = "/rest/v1/app_errors";
const MAX_OCCURRENCES = 8;
const DELETE_BATCH = 100;

export async function openErrorsLog() {
  if (!isAdministrator()) return;
  const { errors, refresh } = openPanel("errors");
  refresh.addEventListener("click", () => drawErrors(errors));
  await sendErrors();
  drawErrors(errors);
}

async function drawErrors(container) {
  const redraw = () => drawErrors(container);
  const list = await loadInto(container, {
    path: `${TABLE}?select=*&order=created_at.desc&limit=1000`,
    name: "app_errors",
    retry: redraw,
  });
  if (!list) return;
  if (!list.length) {
    const text = "Aucune erreur remontée ces 30 derniers jours. 🎉";
    container.replaceChildren(createMessage(text));
    return;
  }
  const groups = groupErrors(list);
  container.replaceChildren(
    createMessage(`${list.length} erreur(s), ${groups.length} différente(s)`),
    ...groups.map((group) => createCard(group, redraw)),
  );
}

function createCard(group, redraw) {
  const { content, refs } = render("error");
  refs.message.textContent = group.message;
  setTextOrRemove(refs.source, group.source);
  refs.summary.textContent = summarize(group);
  setTextOrRemove(refs.stack, group.stack);
  refs.occurrences.textContent = group.errors
    .slice(0, MAX_OCCURRENCES)
    .map(describeOccurrence)
    .join("\n");
  refs.delete.addEventListener("click", async () => {
    try {
      await deleteErrors(group.errors);
      redraw();
    } catch (error) {
      notify(`Erreur : ${error.message || ""}`);
    }
  });
  return content;
}

const summarize = (group) =>
  [
    `×${group.errors.length}`,
    `👤 ${group.userCount}${group.hasUnknownUsers ? "+?" : ""}`,
    `📱 ${group.devices.join(", ")}`,
    `🏷 ${group.versions.join(", ")}`,
    `🕒 ${formatDate(group.latestDate)}`,
  ].join(" · ");

const describeOccurrence = ({ created_at: date, app_version: version, device, screen }) =>
  [formatDate(date), version || "", device || "", ...(screen ? [screen] : [])].join(" · ");

const formatDate = (date) =>
  new Date(date).toLocaleString([], {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

async function deleteErrors(errors) {
  for (const batch of chunk(errors, DELETE_BATCH)) {
    const ids = batch.map(({ id }) => id).join(",");
    await requestServer(`${TABLE}?id=in.(${ids})`, {
      method: "DELETE",
      headers: { Prefer: "return=minimal" },
    });
  }
}
