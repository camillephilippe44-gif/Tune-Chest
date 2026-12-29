/** Setlist d'un concert, sur sa carte de l'agenda : la choisir, la créer, l'ouvrir ou la retirer. */
import { openBandSetlist, saveData } from "../../../bridges/common.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { openActionSheet } from "../../../bridges/songs.js";
import { describeEvent } from "../accounts/parts.js";
import { CREATED, logActivity } from "../activity.js";
import { SETLIST } from "../bin.js";
import { createSetlist, linkToEvent, pickForEvent } from "../setlists/versions.js";
import { getBands } from "../store.js";
import { render } from "../templates.js";
import { CONCERT, getCurrentDay } from "./events.js";

/** Boutons de la carte ; vide pour une répétition ou un concert passé, sans setlist. */
export function createSetlistButtons(band, event, refresh) {
  const linked = band.sls.filter(({ ev: eventId }) => eventId === event.id);
  const canChoose = event.ty === CONCERT && event.d >= getCurrentDay();
  if (!linked.length) return canChoose ? [createChoiceButton(band, event, refresh)] : [];
  return linked.map((setlist) => createLinkedSetlist(band, event, setlist, refresh));
}

function createChoiceButton(band, event, refresh) {
  const { content, refs } = render("event-choose-setlist");
  refs.choose.addEventListener("click", () => chooseSetlist(band, event, null, refresh));
  return content;
}

function createLinkedSetlist(band, event, setlist, refresh) {
  const { content, refs } = render("event-setlist");
  refs.open.textContent = `📋 ${setlist.name}`;
  refs.open.addEventListener("click", () => open(band, setlist));
  refs.change.addEventListener("click", () => chooseSetlist(band, event, setlist, refresh));
  return content;
}

const open = (band, { id }) => openBandSetlist(getBands().indexOf(band), id);

/** `current` : la setlist à remplacer, s'il y en a déjà une. */
function chooseSetlist(band, event, current, refresh) {
  const others = band.sls.filter(({ ev: eventId }) => eventId !== event.id);
  const free = others.filter((setlist) => !findOtherEvent(band, setlist));
  const used = others.filter((setlist) => findOtherEvent(band, setlist));
  const actions = [
    { label: "＋ Nouvelle setlist", action: () => create(band, event, current) },
    ...[...free, ...used].map((setlist) => ({
      label: `📋 ${setlist.name}`,
      detail: describeUse(band, setlist),
      action: () => {
        if (current) linkToEvent(current, null);
        pickForEvent(band, setlist, event, getMyPseudo());
        saveData();
        refresh();
      },
    })),
  ];
  if (current) {
    actions.push({
      label: "✕ Retirer du concert",
      detail: "La setlist reste dans Setlists.",
      action: () => {
        linkToEvent(current, null);
        saveData();
        refresh();
      },
    });
  }
  openActionSheet("Setlist du concert", actions);
}

const findOtherEvent = (band, { ev: eventId }) => band.ev.find(({ id }) => id === eventId);

function describeUse(band, setlist) {
  const event = findOtherEvent(band, setlist);
  return event ? `Déjà prévue : ${describeEvent(event)}. Une copie sera faite.` : "";
}

function create(band, event, current) {
  const name = event.ti || event.lieu || `Setlist ${band.sls.length + 1}`;
  const setlist = createSetlist({ name }, getMyPseudo());
  if (current) linkToEvent(current, null);
  linkToEvent(setlist, event);
  band.sls.push(setlist);
  logActivity(band, { action: CREATED, kind: SETLIST, name });
  saveData();
  open(band, setlist);
}
