/**
 * « 👥 Musiciens » : qui fait partie du groupe, ce que chacun joue, et qui inviter. Ceux d'un groupe de
 * ReelMate Band se règlent dans sa propre fenêtre.
 */
import { openBandMusicians } from "../../../bridges/band-names.js";
import { getMyId, translate } from "../../../bridges/common.js";
import { createSharingBar, openMembers } from "../../../bridges/sharing.js";
import { openDialog, setTextOrRemove } from "../../../shared/dom.js";
import { getPartName } from "../../../shared/musician-parts.js";
import { findRepertoireNamed } from "../model/group-repertoires.js";
import { joinAccounts, readMusicians } from "../model/musicians.js";
import { render } from "../templates.js";
import { listKnownAccounts, loadAccounts } from "./accounts.js";
import { openMusician } from "./editor.js";
import { listUpcoming } from "./group-programs.js";
import { mountInvitation } from "./invitation.js";
import { getMusicianName } from "./names.js";

/** `onClose` : la liste ou le partage a pu changer. */
export function openMusicians(groupName, onClose) {
  const group = findRepertoireNamed(groupName);
  if (group.isBand) {
    openBandMusicians(group.holder, onClose);
    return;
  }
  const { refs } = render("musicians");
  const close = openDialog(refs.dialog, onClose);
  refs.close.addEventListener("click", close);
  refs.group.textContent = groupName;
  let accounts = listKnownAccounts();
  // Le répertoire se relit à chaque fois : il vient peut-être d'être créé, ou synchronisé.
  const read = () => findRepertoireNamed(groupName);
  const listEntries = () => joinAccounts(readMusicians(read()), accounts);
  mountInvitation(refs, { read, listEntries, refresh });
  draw();
  refresh();

  async function refresh() {
    draw();
    try {
      accounts = await loadAccounts(read());
      draw();
    } catch (error) {
      console.warn("Membres non chargés", error);
    }
  }

  function draw() {
    const { holder } = read();
    const canInvite = !holder?.sh || Boolean(holder.sh.own);
    refs.invite.hidden = !canInvite;
    refs.notice.hidden = canInvite;
    const programs = listUpcoming(groupName);
    refs.programs.hidden = !programs.length;
    refs.programNames.textContent = programs.map(({ name }) => name).join(", ");
    refs.list.replaceChildren(
      ...listEntries().map((entry) =>
        createRow(entry, () => openMusician(read(), entry, { canInvite, refresh })),
      ),
    );
    refs.sharing.replaceChildren(
      ...(holder?.sh ? [createSharingBar(holder, { onMembers: showMembers })] : []),
    );
  }

  function showMembers() {
    openMembers(read().holder, () => {
      // Le partage a pu s'arrêter.
      if (!read().holder?.sh) accounts = listKnownAccounts();
      refresh();
    });
  }
}

function createRow(entry, onOpen) {
  const { content, refs } = render("musician");
  const { musician, account } = entry;
  refs.name.textContent = getMusicianName(entry);
  if (account?.userId !== getMyId() || !account) refs.me.remove();
  if (account?.status !== "invited") refs.invited.remove();
  const details = [musician?.ins, translate(getPartName(musician))].filter(Boolean).join(" · ");
  setTextOrRemove(refs.details, details);
  refs.open.addEventListener("click", onOpen);
  return content;
}
