/** Corrections proposées sur les grilles d'un groupe : les annoncer, les lire, les accepter ou non. */
import { getMusicianFirstName } from "../../../bridges/band-names.js";
import { logSheetChange } from "../../../bridges/band.js";
import { confirmAction, getBands, saveData, toast } from "../../../bridges/common.js";
import { listSheets } from "../../../shared/member-sheets.js";
import {
  adoptProposal,
  canDecide,
  dropProposal,
  isUnchanged,
  listCorrections,
  listProposals,
  toProposalOwner,
} from "../../../shared/sheet-proposals.js";
import { findShared, getWriter } from "../subject.js";
import { render } from "../templates.js";
import { nameReceiver, nameSheet } from "./sheet-names.js";

/** Nature du titre dans le fil du groupe : chanson, morceau d'une suite, ou suite. */
const getKind = (id, { song }) => (song ? "c" : id.includes("/") ? "m" : "s");
const getAuthorName = ({ by }) => getMusicianFirstName(by) || "?";

/** Une ligne par proposition en attente ; `onOpen` reçoit les options de `openFreeSheet`. */
export function createProposalLines(id, onOpen) {
  const found = findShared(id);
  return listProposals(found.shared, getWriter(), found.commonField).map((proposal) => {
    const { line, text, open } = render("proposal-line").refs;
    text.textContent =
      proposal.u === getWriter()
        ? "💡 Ma correction proposée"
        : `💡 Correction proposée par ${getAuthorName(proposal)}`;
    // `isEditing` : ouverte en grand ; seul celui qui propose peut y écrire.
    const options = { owner: toProposalOwner(proposal), isEditing: true };
    open.addEventListener("click", () => onOpen(options));
    return line;
  });
}

/** Tout ce qui attend ma décision dans un groupe : `[{ id, owner, title, by }]`. */
export function listSheetsToDecide(band) {
  const songs = (band.songs || []).map((song) => song.id);
  const sets = (band.zs || []).flatMap(({ id, it: items = [] }) => [
    id,
    ...items.map((item) => `${id}/${item.id}`),
  ]);
  return [...songs, ...sets].flatMap((id) => {
    const found = hasProposals(band, id) && findShared(id);
    if (!found) return [];
    const { shared, commonField, title } = found;
    return listProposals(shared, getWriter(), commonField)
      .filter((proposal) => canDecide(shared, proposal, getWriter()))
      .map((proposal) => ({ id, owner: toProposalOwner(proposal), title, by: proposal.by }));
  });
}

/** Sans décrire chaque titre du répertoire, ce qui serait long. */
function hasProposals(band, id) {
  const [ownerId, itemId] = id.split("/");
  const owner = [...(band.songs || []), ...(band.zs || [])].find((other) => other.id === ownerId);
  const holder = itemId ? owner?.it?.find((item) => item.id === itemId) : owner;
  return Boolean(holder?.gp?.length);
}

/** En lisant une proposition : de qui, pour quelle grille, et ce qu'on peut en faire. */
export function createProposalBanner(id, { shared, commonField, proposal }, { reopen, close }) {
  const { banner, title, help, accept, refuse, withdraw } = render("proposal-banner").refs;
  const isMine = proposal.u === getWriter();
  const target = listSheets(shared, commonField).find(({ owner }) => owner === proposal.o);
  title.textContent = isMine
    ? "💡 Ma correction proposée"
    : `💡 Correction proposée par ${getAuthorName(proposal)}`;
  help.textContent = `${target ? nameSheet(target) : ""}`;
  if (!canDecide(shared, proposal, getWriter()))
    for (const button of [accept, refuse]) button.remove();
  if (!isMine) withdraw.remove();
  accept.addEventListener("click", () => {
    const found = findShared(id);
    adoptProposal(found.shared, proposal, found.commonField);
    logSheetChange(found.band, { isAdopted: true, kind: getKind(id, found), name: found.title });
    saveData();
    toast("✓ Correction acceptée");
    reopen({ owner: proposal.o });
  });
  refuse.addEventListener("click", () =>
    remove("Refuser cette correction ? La grille reste comme elle est."),
  );
  withdraw.addEventListener("click", () => remove("Retirer ta correction proposée ?"));
  return banner;

  async function remove(question) {
    if (!(await confirmAction(question))) return;
    dropProposal(findShared(id).shared, proposal);
    saveData();
    close();
  }
}

/** Entoure les mesures corrigées. */
export function markCorrections(sheet, proposal) {
  for (const { elementId, barIndex } of listCorrections(proposal)) {
    const item = sheet.querySelector(`[data-element="${elementId}"]`);
    const cell = barIndex == null ? item : item?.querySelector(`[data-bar="${barIndex}"]`);
    cell?.classList.add("is-corrected");
  }
}

/** À la fermeture : la proposition part, ou disparaît si rien n'a été corrigé. */
export function finishProposal(id, proposal) {
  const found = findShared(id);
  if (!found || proposal.u !== getWriter()) return;
  if (isUnchanged(proposal)) {
    dropProposal(found.shared, proposal);
    return;
  }
  if (proposal.at) return;
  proposal.at = new Date().toISOString();
  logSheetChange(found.band, { kind: getKind(id, found), name: found.title });
  const name = nameReceiver(found, proposal.o);
  toast(
    name ? `💡 Correction proposée à ${name}` : "💡 Correction proposée au groupe",
    found.title,
  );
}
