/** Setlists du groupe : la liste, à venir puis passées. */
import { getFirstName } from "../first-names.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { formatTimeAgo } from "../../../shared/dates.js";
import { getSetlists, goToTab, saveData } from "../../../bridges/common.js";
import { countItems, describeEvent } from "../../../bridges/setlists.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { CREATED, logActivity } from "../activity.js";
import { getCurrentDay } from "../agenda/events.js";
import { SETLIST } from "../bin.js";
import { updateView, view } from "../store.js";
import { createMessage, render } from "../templates.js";
import { stopWatching } from "./edits.js";
import { showSetlist } from "./open-setlist.js";
import { isAlreadyStored, storeSetlist } from "./store-setlist.js";
import {
  createSetlist,
  findDraft,
  isValidated,
  listOpenProposals,
  sortSetlists,
} from "./versions.js";

const NO_SETLIST =
  "Aucune setlist. Donne un nom à la première : tous les membres du groupe pourront la compléter.";

export function createSetlists(band, refresh) {
  stopWatching();
  const { content, refs } = render("band-setlists");
  refs.create.addEventListener("click", () => {
    const name = refs.newName.value.trim() || `Setlist ${band.sls.length + 1}`;
    const setlist = createSetlist({ name }, getMyPseudo());
    band.sls.push(setlist);
    logActivity(band, { action: CREATED, kind: SETLIST, name });
    saveData();
    showSetlist(setlist.id, refresh);
  });
  if (band.sls.length) refs.help.remove();
  refs.personal.addEventListener("click", () => goToTab("setlist"));
  if (!getSetlists().length) refs.personalRow.remove();

  const { upcoming, past } = sortSetlists(band.sls, getCurrentDay());
  const toCard = (setlist) => createCard(setlist, refresh);
  refs.former.append(
    ...listFormerShared(band).map((former) => createFormer(band, former, refresh)),
  );
  refs.upcoming.append(...(band.sls.length ? upcoming.map(toCard) : [createMessage(NO_SETLIST)]));
  if (past.length) mountPast(refs, past.map(toCard), refresh);
  else refs.pastRow.remove();
  return content;
}

function mountPast(refs, cards, refresh) {
  refs.togglePast.textContent = view.pl
    ? "Masquer les setlists passées"
    : `Setlists passées (${cards.length})`;
  refs.togglePast.addEventListener("click", () => {
    updateView({ pl: view.pl ? 0 : 1 });
    refresh();
  });
  if (view.pl) refs.past.append(...cards);
}

function createCard(setlist, refresh) {
  const { content, refs } = render("band-setlist-card");
  const { sets, tunes, songs } = countItems(setlist);
  const proposals = listOpenProposals(setlist).length;
  refs.name.textContent = setlist.name;
  setTextOrRemove(refs.event, describeEvent(setlist));
  refs.count.textContent = `${sets + tunes + songs} titres`;
  (isValidated(setlist) ? refs.preparing : refs.validated).remove();
  setTextOrRemove(refs.proposals, proposals && `💡 ${proposals} proposition(s)`);
  if (!findDraft(setlist, getMyPseudo())) refs.draft.remove();
  if (setlist.mod?.by) {
    refs.author.textContent = getFirstName(setlist.mod.by);
    refs.date.textContent = formatTimeAgo(setlist.mod.at);
  } else refs.change.remove();
  refs.card.addEventListener("click", () => showSetlist(setlist.id, refresh));
  return content;
}

// Setlists partagées une par une, avant la 6.17
const listFormerShared = (band) => band.sl.filter(({ id }) => !isAlreadyStored(band, id));

function createFormer(band, former, refresh) {
  const { content, refs } = render("former-setlist");
  const received = getSetlists().find(({ sh }) => sh?.id === former.id);
  refs.name.textContent = received?.name || former.name;
  (received ? refs.waiting : refs.store).remove();
  refs.store.addEventListener("click", () => {
    showSetlist(storeSetlist(band, received).id, refresh);
  });
  refs.remove.addEventListener("click", () => {
    band.sl = band.sl.filter(({ id }) => id !== former.id);
    saveData();
    refresh();
  });
  return content;
}
