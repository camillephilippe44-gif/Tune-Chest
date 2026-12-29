/** Enregistrements d'un set : `au` = `[{ id, u: lien, n: nom }]`, et fichiers gardés sur l'appareil. */
import { createRandomId } from "../../../shared/ids.js";
import { confirmAction, saveData, translate } from "../../../bridges/common.js";
import { createSetAttachments } from "../../../bridges/band.js";
import { bindListenButton, openLink } from "../../../bridges/songs.js";
import { completeLink, describeLink, EXTERNAL, getLinkIcon } from "../../../shared/links.js";
import { getSetName } from "../repertoire/sets.js";
import { render } from "../templates.js";

const NOT_A_LINK = "Ce n’est pas un lien valable : copie l’adresse complète du fichier.";
const OPENS_IN_BROWSER =
  "Ce lien s’ouvrira dans le navigateur. Pour écouter dans l’appli, mets le lien du fichier " +
  "lui-même, pas celui d’un dossier.";
const REMOVE_QUESTION =
  "Retirer cet enregistrement de la suite ? Le fichier d’origine n’est pas supprimé.";

export function mountRecordings(refs, page) {
  mountListenButton(refs.listen, page);
  refs.recordings.append(...(page.set.au || []).map((entry) => createRecording(page, entry)));
  refs.attachments.replaceWith(createSetAttachments(page.set));
  refs.addLink.addEventListener("click", () => addLink(refs, page));
  refs.newLink.addEventListener("keydown", (event) => {
    if (event.key === "Enter") addLink(refs, page);
  });
}

/** En haut de la page : le premier enregistrement, sans descendre jusqu'à la liste. */
function mountListenButton(button, { band, set }) {
  const [recording] = set.au || [];
  if (!recording) button.remove();
  else bindListenButton(button, { url: recording.u, name: getSetName(band, set), hasLabel: true });
}

function addLink({ newLink, linkMessage }, page) {
  const text = newLink.value.trim();
  if (!text) {
    newLink.focus();
    return;
  }
  const url = completeLink(text);
  const link = describeLink(url);
  if (!link) {
    linkMessage.textContent = NOT_A_LINK;
    return;
  }
  const set = page.getSet();
  set.au ??= [];
  const name = link.fileName || `${translate("Enregistrement")} ${set.au.length + 1}`;
  set.au.push({ id: createRandomId("za"), u: url, n: name });
  page.redraw();
  if (link.kind === EXTERNAL) {
    document.querySelector(".band-link-message").textContent = OPENS_IN_BROWSER;
  }
}

function createRecording(page, { id, u: url, n: name }) {
  const { content, refs } = render("recording");
  const findRecording = () => page.getSet()?.au?.find((entry) => entry.id === id);
  refs.open.textContent = getLinkIcon(url);
  refs.open.addEventListener("click", () => openLink(url, findRecording()?.n || name));
  refs.name.value = name || "";
  refs.name.placeholder = describeLink(url)?.site || "";
  refs.name.addEventListener("input", () => {
    const recording = findRecording();
    if (!recording) return;
    recording.n = refs.name.value.trim();
    saveData();
  });
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction(REMOVE_QUESTION))) return;
    const others = (page.getSet().au || []).filter((entry) => entry.id !== id);
    page.change("au", others.length && others);
    page.redraw();
  });
  return content;
}
