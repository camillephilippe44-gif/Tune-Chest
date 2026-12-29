/** Fenêtre « Anciennes versions » : versions remplacées et propositions terminées. */
import { getFirstName } from "../first-names.js";
import { formatTimeAgo } from "../../../shared/dates.js";
import { openDialog, setTextOrRemove } from "../../../shared/dom.js";
import { saveData, toast } from "../../../bridges/common.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { createMessage, render } from "../templates.js";
import { createChanges } from "./changes.js";
import { showProposal } from "./open-setlist.js";
import {
  ADOPTED,
  EDITED,
  isValidated,
  listClosedProposals,
  RESTORED,
  restoreVersion,
  startProposal,
  takeContent,
} from "./versions.js";

const REASONS = {
  [EDITED]: "Avant une modification",
  [ADOPTED]: "Avant une proposition adoptée",
  [RESTORED]: "Avant un retour en arrière",
};
const NO_VERSION =
  "Pas encore d’ancienne version. Avant chaque changement, l’appli garde ici ce qu’il y avait.";

export function openHistory(band, setlist, refresh) {
  const { refs } = render("setlist-history");
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  const versions = [...(setlist.hist || [])].reverse();
  refs.versions.append(
    ...(versions.length ? versions.map(createVersion) : [createMessage(NO_VERSION)]),
  );
  const closed = listClosedProposals(setlist).reverse();
  if (!closed.length) refs.closedTitle.remove();
  refs.closed.append(...closed.map(createClosedProposal));

  function createVersion(version, index) {
    const { content, refs: row } = render("setlist-version");
    row.reason.textContent = REASONS[version.a];
    setTextOrRemove(row.author, getFirstName(version.by));
    row.date.textContent = formatTimeAgo(version.at);
    // Ce qui a changé ensuite : jusqu'à la version suivante, ou jusqu'à aujourd'hui.
    const next = versions[index - 1]?.c || takeContent(setlist);
    row.details.addEventListener("toggle", () => {
      if (row.details.open) row.changes.replaceChildren(createChanges(version.c, next));
    });
    if (isValidated(setlist)) row.restore.textContent = "↩ Proposer d’y revenir";
    row.restore.addEventListener("click", () => goBackTo(version));
    return content;
  }

  /** Validée, la setlist ne change que par une proposition. */
  function goBackTo(version) {
    close();
    if (isValidated(setlist)) {
      const proposal = startProposal(setlist, getMyPseudo(), version.c);
      saveData();
      showProposal(proposal.id, refresh);
      return;
    }
    restoreVersion(setlist, version, getMyPseudo());
    saveData();
    toast("↩ Ancienne version reprise", "Celle d’avant reste dans la liste.");
    refresh();
  }

  function createClosedProposal(proposal) {
    const { content, refs: row } = render("closed-proposal");
    setTextOrRemove(row.author, getFirstName(proposal.by));
    row.date.textContent = formatTimeAgo(proposal.at);
    row.open.addEventListener("click", () => {
      close();
      showProposal(proposal.id, refresh);
    });
    return content;
  }
}
