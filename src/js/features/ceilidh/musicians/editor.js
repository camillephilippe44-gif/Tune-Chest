/** Un musicien du groupe : ses instruments, mélodie ou accompagnement, ou le retirer. */
import {
  confirmAction,
  describeError,
  getMyId,
  notify,
  saveData,
} from "../../../bridges/common.js";
import { getInstruments } from "../../../bridges/musicians.js";
import { removeFrom } from "../../../bridges/sharing.js";
import { openDialog } from "../../../shared/dom.js";
import { mountPartChoice } from "../../../shared/musician-parts.js";
import { readMusicians } from "../model/musicians.js";
import { render } from "../templates.js";
import { ensureRepertoire, saveMusician } from "./accounts.js";
import { removeFromPrograms } from "./group-programs.js";
import { getMusicianName } from "./names.js";

/** `entry` : `{ musician, account }` (model/musicians.js). */
export function openMusician(repertoire, entry, { canInvite, refresh }) {
  const { musician, account } = entry;
  const { refs } = render("musician-dialog");
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  refs.name.textContent = getMusicianName(entry);
  refs.instruments.value = musician?.ins || listOwnInstruments(account);
  const part = mountPartChoice(refs.part, musician);
  refs.save.addEventListener("click", () => {
    const changes = { ins: refs.instruments.value.trim(), ro: part.getValue() };
    saveMusician(repertoire, entry, changes);
    close();
    refresh();
  });
  // Je quitte le partage dans « Membres » ; un membre n'est retiré que par le créateur.
  if (account && (account.userId === getMyId() || !canInvite)) refs.remove.remove();
  refs.remove.addEventListener("click", async () => {
    const question = account
      ? "Retirer ce musicien du groupe et de ses programmes à venir ?"
      : "Retirer ce musicien ?";
    if (!(await confirmAction(question))) return;
    if (!(await remove(repertoire, entry))) return;
    close();
    refresh();
  });
}

/** Ceux de son profil, s'il en a donné. */
const listOwnInstruments = (account) =>
  account ? getInstruments(account.userId).join(", ").toLowerCase() : "";

async function remove(repertoire, { musician, account }) {
  const { holder } = ensureRepertoire(repertoire);
  try {
    if (account?.role && holder.sh) {
      await removeFromPrograms(repertoire.name, account.userId);
      await removeFrom(holder, account.userId);
    }
  } catch (error) {
    notify(describeError(error));
    return false;
  }
  holder.mus = readMusicians({ name: repertoire.name, holder }).filter(
    ({ id }) => id !== musician?.id,
  );
  saveData();
  return true;
}
