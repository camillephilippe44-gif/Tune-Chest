/** Enregistrements qui sont sur les autres appareils, avec un bouton pour les récupérer. */
import { loadTemplates, setTextOrRemove } from "../../../shared/dom.js";
import { getAccount, isSyncOn } from "../../../bridges/account.js";
import { confirmAction, notify, toast } from "../../../bridges/common.js";
import { describeDetails } from "../details/details-form.js";
import { isOpen, toggleOpen } from "../screen/open-cards.js";
import { formatDate, formatDuration, formatSize } from "../format.js";
import {
  ACTIVE,
  CONNECTING,
  getChannelState,
  IMPOSSIBLE,
  isDeviceOnline,
  LOST,
  onChannelChange,
  REFUSED,
  reopenChannel,
} from "./channel.js";
import { findDeviceName } from "./identity.js";
import html from "./remote-list.html";
import { forgetCard, listCards, listOtherHolders } from "./shared-cards.js";
import { FAILURES, fetchRecording } from "./transfer.js";

const render = loadTemplates(html);

const FORGET_QUESTION =
  "Retirer cet enregistrement de la liste, sur tous tes appareils ? " +
  "Si l’un d’eux a encore le son, il n’est pas effacé et reviendra dans la liste.";

const STATE_LABELS = {
  [ACTIVE]: "✓ liaison active",
  [CONNECTING]: "⏳ connexion…",
  [REFUSED]: "⚠️ liaison refusée",
  [LOST]: "⚠️ liaison coupée",
  [IMPOSSIBLE]: "⚠️ liaison impossible",
};
const FAILURE_LABELS = {
  [FAILURES.absent]: "L’enregistrement n’est plus sur l’autre appareil.",
  [FAILURES.noAnswer]:
    "L’autre appareil ne répond pas : ouvre ReelMate dessus (écran allumé), puis réessaie.",
  [FAILURES.network]:
    "Connexion directe impossible entre les deux appareils sur ce réseau. " +
    "Mets-les sur le même Wi-Fi et réessaie.",
  [FAILURES.cut]:
    "Transfert interrompu. Garde les deux appareils allumés, appli ouverte, et réessaie.",
  [FAILURES.tooLong]: "Transfert trop long, interrompu. Réessaie sur le même Wi-Fi.",
  [FAILURES.incomplete]: "Fichier reçu incomplet. Réessaie.",
  [FAILURES.offline]: "Pas de connexion au compte pour l’instant. Vérifie internet et réessaie.",
};

/** `recordings` : ceux de cet appareil ; `onChanged` : liste à redessiner. Rien sans compte. */
export function createRemoteList(recordings, onChanged) {
  if (!getAccount()) return new DocumentFragment();
  if (!isSyncOn()) return render("sync-off").content;
  const cards = listRemoteCards(recordings);
  if (!cards.length) return new DocumentFragment();

  const { content, refs } = render("remote-list");
  refs.title.textContent = `📱 Sur tes autres appareils · ${cards.length}`;
  refs.refresh.addEventListener("click", reopenChannel);
  const deviceStates = [];
  for (const card of cards) refs.cards.append(createCard(card, deviceStates, onChanged));

  const update = () => {
    showChannelState(refs.state);
    for (const { element, id } of deviceStates) showDeviceState(element, id);
  };
  update();
  onChannelChange(update);
  return content;
}

function listRemoteCards(recordings) {
  const ids = new Set(recordings.map(({ id }) => id));
  return listCards()
    .filter((card) => !ids.has(card.id) && listOtherHolders(card).length)
    .sort((a, b) => (b.t || 0) - (a.t || 0));
}

function createCard(card, deviceStates, onChanged) {
  const { content, refs } = render("remote-card");
  const facts = [
    card.dur && formatDuration(card.dur),
    card.t && formatDate(card.t),
    card.sz && formatSize(card.sz),
  ];
  refs.name.textContent = card.name || "Enregistrement";
  refs.facts.textContent = facts.filter(Boolean).join(" · ");
  setTextOrRemove(refs.details, describeDetails(card));
  listOtherHolders(card).forEach((id, index) => {
    const device = render("remote-device");
    device.refs.name.textContent = findDeviceName(id);
    deviceStates.push({ element: device.refs.state, id });
    if (index) refs.devices.append(" · ");
    refs.devices.append(device.content);
  });
  mountToggle(refs, card.id);
  refs.fetch.addEventListener("click", () => receive(card, refs.fetch, onChanged));
  refs.forget.addEventListener("click", async () => {
    if (!(await confirmAction(FORGET_QUESTION))) return;
    forgetCard(card.id);
    onChanged();
  });
  return content;
}

function mountToggle({ card, toggle, arrow, content }, id) {
  const show = () => {
    card.classList.toggle("is-open", isOpen(id));
    toggle.setAttribute("aria-expanded", isOpen(id));
    arrow.textContent = isOpen(id) ? "▴" : "▾";
    content.hidden = !isOpen(id);
  };
  toggle.addEventListener("click", () => {
    toggleOpen(id);
    show();
  });
  show();
}

function showChannelState(element) {
  const { status, detail } = getChannelState();
  const isBroken = status === REFUSED || status === LOST;
  element.textContent = (STATE_LABELS[status] || "…") + (isBroken && detail ? ` (${detail})` : "");
  element.dataset.state = status;
}

function showDeviceState(element, id) {
  const isOnline = isDeviceOnline(id);
  element.textContent = isOnline ? "✓ en ligne" : "hors ligne";
  element.classList.toggle("online", isOnline);
}

async function receive(card, button, onReceived) {
  const label = button.textContent;
  button.disabled = true;
  button.textContent = "⏳ Connexion…";
  try {
    await fetchRecording(card, (part) => {
      button.textContent = `⬇️ ${Math.round(part * 100)} %`;
    });
    toast("⬇️ Enregistrement récupéré", card.name || "");
    onReceived();
  } catch (error) {
    console.warn("Récupération impossible", error);
    button.disabled = false;
    button.textContent = label;
    notify(FAILURE_LABELS[error.message] || FAILURE_LABELS.network);
  }
}
