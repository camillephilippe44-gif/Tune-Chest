/** Setlists du groupe : partager une de ses setlists invite tous les membres à la modifier. */
import { addOptions } from "../../shared/dom.js";
import {
  describeError,
  getMyId,
  getSetlists,
  notify,
  openSetlist,
  requestServer,
  saveData,
  toast,
} from "../../shared/legacy.js";
import { startSharing } from "../../shared/legacy-sharing.js";
import { loadMembers } from "./members.js";
import { createMessage, render } from "./templates.js";

const ALL_SETLISTS = -1;

export function createSetlists(band, refresh) {
  const { content, refs } = render("setlists");
  refs.all.addEventListener("click", () => openSetlist(ALL_SETLISTS));
  if (band.sh) {
    refs.inviteFirst.remove();
    mountSharing(refs, band, refresh);
  } else refs.sharing.remove();

  const cards = band.sl.map((shared) => createSetlistCard(band, shared, refresh));
  const empty = createMessage("Aucune setlist partagée avec le groupe.");
  refs.setlists.replaceWith(...(cards.length ? cards : [empty]));
  return content;
}

function mountSharing(refs, band, refresh) {
  const isShared = ({ sh }) => band.sl.some(({ id }) => id === sh?.id);
  const choices = getSetlists().map((setlist, index) => ({ setlist, index }));
  addOptions(
    refs.choice,
    choices
      .filter(({ setlist }) => !isShared(setlist))
      .map(({ setlist, index }) => ({ value: index, label: setlist.name })),
  );
  refs.share.addEventListener("click", async () => {
    if (!refs.choice.value) {
      notify("Choisis une setlist.");
      return;
    }
    refs.share.disabled = true;
    try {
      const setlist = getSetlists()[Number(refs.choice.value)];
      if (await shareWithBand(band, setlist)) refresh();
    } catch (error) {
      notify(describeError(error));
    }
    refs.share.disabled = false;
  });
}

async function shareWithBand(band, setlist) {
  if (!setlist.sh && !(await startSharing(setlist))) return false;
  const others = (await loadMembers(band)).filter(
    ({ user_id: userId }) => userId && userId !== getMyId(),
  );
  let invitationCount = 0;
  for (const { user_id: userId } of others) {
    if (await invite(setlist.sh.id, userId)) invitationCount++;
  }
  if (!band.sl.some(({ id }) => id === setlist.sh.id)) {
    band.sl.push({ id: setlist.sh.id, name: setlist.name });
  }
  saveData();
  toast(
    "🎤 Setlist partagée avec le groupe",
    invitationCount ? `${invitationCount} invitation(s) envoyée(s)` : "Les membres l’ont déjà",
  );
  return true;
}

/** Rend `false` si la personne est déjà invitée. */
async function invite(documentId, userId) {
  try {
    await requestServer("/rest/v1/doc_members", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ doc_id: documentId, user_id: userId }),
    });
    return true;
  } catch (error) {
    if (!/duplicate|23505/.test(error.message + error.code)) notify(describeError(error));
    return false;
  }
}

function createSetlistCard(band, shared, refresh) {
  const { content, refs } = render("shared-setlist");
  const index = getSetlists().findIndex(({ sh }) => sh?.id === shared.id);
  const isReceived = index >= 0;
  refs.name.textContent = `🎤 ${isReceived ? getSetlists()[index].name : shared.name}`;
  if (isReceived) refs.waiting.remove();
  else refs.open.remove();
  refs.open.addEventListener("click", () => openSetlist(index));
  refs.remove.addEventListener("click", () => {
    band.sl = band.sl.filter(({ id }) => id !== shared.id);
    saveData();
    refresh();
  });
  return content;
}
