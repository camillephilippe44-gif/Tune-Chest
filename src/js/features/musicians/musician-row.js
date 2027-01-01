/** Une ligne de la liste : photo, pseudo, instruments, taille du catalogue et boutons. */
import { setTextOrRemove } from "../../shared/dom.js";
import { createAvatar } from "../../shared/avatar/avatar.js";
import {
  getFullName,
  getLocale,
  getMyId,
  getSpace,
  isAdministrator,
} from "../../bridges/common.js";
import {
  canSeeCatalogue,
  createFriendButtons,
  getInstruments,
  isOnline,
} from "../../bridges/musicians.js";
import { isBannedByAdmin } from "../../bridges/roles.js";
import { isLearning } from "../../bridges/teaching.js";
import { SESSION } from "../../shared/apps.js";
import { createShortSubscribeButton } from "./subscriptions/subscribe-button.js";
import { createMemberButton } from "./space-member.js";
import { render } from "./templates.js";

const AVATAR_SIZE = 44;

export function createMusicianRow(musician, { isBest }) {
  const { row, ...refs } = render("musician").refs;
  const { user_id: userId, pseudo } = musician;
  const isMe = userId === getMyId();
  const fullName = getFullName(userId);
  row.dataset.mu = userId;
  refs.avatar.replaceWith(createAvatar(userId, pseudo, AVATAR_SIZE));
  refs.pseudo.textContent = pseudo || "?";
  // La présence est mise à jour par `data-onl` (js/features/presence/).
  refs.presence.dataset.onl = userId;
  refs.presence.classList.toggle("on", isOnline(userId));
  refs.presence.textContent = isOnline(userId) ? "● en ligne" : "";
  if (!isAdministrator() || !isBannedByAdmin(userId)) refs.banned.remove();
  setTextOrRemove(refs.fullName, fullName && ` · ${fullName}`);
  if (!isMe) refs.me.remove();
  if (!isBest) refs.best.remove();
  setTextOrRemove(refs.instruments, getInstruments(userId).join(", "));
  refs.catalogue.textContent = describeCatalogue(musician);
  refs.actions.append(createFriendButtons(userId));
  // Les suites se lisent dans ReelMate : ailleurs, le bouton ne mènerait nulle part.
  const hasSets = canSeeCatalogue(userId) && musician.nt != null;
  if (getSpace() === SESSION && !isMe && hasSets) {
    refs.actions.append(createShortSubscribeButton(musician));
  }
  // Un élève n'ajoute personne à une fiche.
  const canAdd = getSpace() !== "s" && !isLearning();
  if (canAdd && !isMe) refs.actions.append(createMemberButton(musician));
  return row;
}

function describeCatalogue({ user_id: userId, nt: tuneCount, ns: setCount, updated_at: date }) {
  if (tuneCount == null) {
    return canSeeCatalogue(userId)
      ? "Pas de catalogue visible"
      : "🔒 Ses morceaux sont visibles par ses amis";
  }
  const day = new Date(date).toLocaleDateString(getLocale());
  return `${tuneCount} morceaux · ${setCount} suites · mis à jour le ${day}`;
}
