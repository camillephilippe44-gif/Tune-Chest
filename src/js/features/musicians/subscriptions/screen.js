/** Suites d'un musicien suivi, présentées comme les miennes, en lecture seule. */
import {
  confirmAction,
  describeError,
  getActiveTab,
  getLocale,
  goToTab,
  isPlaying,
  showScreen,
} from "../../../bridges/common.js";
import { isBusy } from "../../../shared/busy.js";
import { createNote, render } from "../templates.js";
import { createSubscriptionBar } from "./bar.js";
import { fetchLatest, forgetCatalogue, readKept } from "./cache.js";
import { createSetList } from "./set-list.js";
import { getShown, unsubscribe } from "./store.js";

const DATE_FORMAT = { day: "numeric", month: "short" };

export async function showSubscribedSets() {
  const musician = getShown();
  if (!musician) {
    goToTab("sets");
    return;
  }
  const { content, refs } = render("subscribed-sets");
  refs.bar.replaceWith(createSubscriptionBar());
  refs.leave.addEventListener("click", () => leave(musician));
  showScreen(content);
  await load(refs, musician);
}

/** D'abord la version gardée sur l'appareil, puis celle du serveur si elle a changé. */
async function load(refs, musician) {
  const isShown = () => getActiveTab() === "subs" && refs.list.isConnected;
  const kept = await readKept(musician.id);
  if (kept && isShown()) draw(refs, musician, kept);
  try {
    const latest = await fetchLatest(musician.id, kept);
    if (!isShown() || latest === kept) return;
    if (!latest) showNote(refs, explainHidden(musician));
    // On n'interrompt ni une écoute, ni une saisie : ce sera pour la fois d'après.
    else if (!kept || !(isPlaying() || isBusy())) draw(refs, musician, latest);
  } catch (error) {
    if (!isShown()) return;
    if (kept) refs.updated.append(" · hors connexion");
    else showNote(refs, describeError(error));
  }
}

function draw(refs, musician, { catalogue, updatedAt }) {
  const date = updatedAt && new Date(updatedAt).toLocaleDateString(getLocale(), DATE_FORMAT);
  refs.updated.textContent = date ? `Lecture seule · à jour du ${date}` : "";
  const top = window.scrollY;
  createSetList(refs.list, musician, catalogue);
  window.scrollTo(0, top);
}

function showNote({ list, updated }, text) {
  updated.textContent = "";
  list.replaceChildren(createNote(text));
}

const explainHidden = ({ name }) =>
  `${name} ne montre pas ses suites pour l’instant, ou n’est plus dans tes amis.`;

async function leave({ id, name }) {
  if (!(await confirmAction(`Ne plus suivre les suites de ${name} ?`))) return;
  unsubscribe(id);
  forgetCatalogue(id);
  goToTab("sets");
}
