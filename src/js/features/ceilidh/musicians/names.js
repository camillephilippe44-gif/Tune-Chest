/** Noms des musiciens d'un groupe de Céilí, tels qu'on les montre. */
import { getMusicianFirstName, listBandMusicians } from "../../../bridges/band-names.js";
import { isAccompanist } from "../../../shared/musician-parts.js";
import { joinAccounts, readMusicians } from "../model/musicians.js";
import { render } from "../templates.js";
import { listKnownAccounts } from "./accounts.js";

/** `entry` : `{ musician, account }` (model/musicians.js). */
export const getMusicianName = ({ musician, account }) =>
  getMusicianFirstName(account ? account.pseudo : musician.id);

/** « Camille, Tom 🎸 » : 🎸 marque ceux qui accompagnent. */
function describeNames(repertoire) {
  return listEntries(repertoire)
    .map((entry) => getMusicianName(entry) + (isAccompanist(entry.musician) ? " 🎸" : ""))
    .join(", ");
}

function listEntries(repertoire) {
  const { isBand, holder } = repertoire;
  if (!isBand) return joinAccounts(readMusicians(repertoire), listKnownAccounts());
  return listBandMusicians(holder).map((name) => ({
    musician: holder.mus?.find(({ id }) => id === name) || { id: name },
  }));
}

export function createMusiciansButton(repertoire, onOpen) {
  const { open, names } = render("musicians-button").refs;
  names.textContent = describeNames(repertoire);
  open.addEventListener("click", onOpen);
  return open;
}
