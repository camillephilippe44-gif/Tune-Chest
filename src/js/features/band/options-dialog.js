/** Fenêtre « ⋯ » du groupe : membres, photo, nom, autres groupes. */
import { getFirstName } from "./first-names.js";
import { openDialog, setTextOrRemove } from "../../shared/dom.js";
import { formatTimeAgo } from "../../shared/dates.js";
import {
  askText,
  canCreateBand,
  confirmAction,
  describeError,
  notify,
  saveData,
} from "../../bridges/common.js";
import { openMembers, startSharing } from "../../bridges/sharing.js";
import { getMembers, loadMembers } from "./members.js";
import { choosePhoto, createBandPhoto } from "./photo.js";
import { openBandSettings } from "./settings/settings-dialog.js";
import { createBand, deleteBand } from "./store.js";
import { render } from "./templates.js";

export function openBandOptions(band, refresh) {
  const { refs } = render("band-options");
  const close = openDialog(refs.dialog);
  const isShared = Boolean(band.sh);
  refs.photo.replaceWith(createBandPhoto(band, "large"));
  refs.name.textContent = band.name;
  refs.changePhoto.textContent = `🖼 ${band.img ? "Changer la photo" : "Ajouter une photo"}`;
  if (!band.img) refs.removePhoto.remove();
  refs.create.hidden = !canCreateBand();
  for (const part of isShared ? [refs.notShared, refs.deletion] : [refs.shared, refs.management]) {
    part.remove();
  }
  if (isShared) describeMembers(refs, band);
  else refs.leaveNotice.remove();

  refs.close.addEventListener("click", close);
  const actions = {
    settings: () => openBandSettings(band, refresh),
    addMember: () => manageMembers(band, refresh),
    manage: () => manageMembers(band, refresh),
    changePhoto: () => choosePhoto(band, refresh),
    removePhoto: () => {
      delete band.img;
      saveData();
      refresh();
    },
    rename: () => rename(band, refresh),
    create: () => createOther(refresh),
    remove: () => remove(band, refresh),
  };
  for (const [name, action] of Object.entries(actions)) {
    refs[name].addEventListener("click", () => {
      close();
      action();
    });
  }
}

function describeMembers(refs, band) {
  const members = getMembers(band);
  if (members.length) refs.members.replaceChildren(...members.map(createMember));
  const { by: author, at: date } = band.sh;
  setTextOrRemove(refs.author, author && `${getFirstName(author)},`);
  if (author) refs.date.textContent = formatTimeAgo(date);
  else refs.lastChange.remove();
}

function createMember({ role, pseudo, status }, index) {
  const { content, refs } = render("band-member");
  refs.icon.textContent = role === "owner" ? "👑" : "👤";
  if (role !== "admin") refs.admin.remove();
  refs.pseudo.textContent = getFirstName(pseudo) || "?";
  if (status !== "invited") refs.invited.remove();
  if (index) content.prepend(" · ");
  return content;
}

/** Partage le groupe s'il ne l'est pas encore, puis ouvre la liste des membres. */
export async function manageMembers(band, refresh) {
  try {
    if (!band.sh && !(await startSharing(band))) return;
    refresh();
    openMembers(band, () => {
      loadMembers(band, refresh);
      refresh();
    });
  } catch (error) {
    notify(describeError(error));
  }
}

async function rename(band, refresh) {
  const name = (await askText("Nom du groupe :", band.name))?.trim();
  if (!name) return;
  band.name = name;
  saveData();
  refresh();
}

async function createOther(refresh) {
  const name = (await askText("Nom du nouveau groupe :"))?.trim();
  if (!name) return;
  createBand(name);
  refresh();
}

async function remove(band, refresh) {
  if (!(await confirmAction(`Supprimer le groupe « ${band.name} » et tout son contenu ?`))) return;
  deleteBand(band);
  refresh();
}
