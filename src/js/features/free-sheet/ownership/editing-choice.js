/** Modifier une grille que je n'ai pas écrite : pour moi, en proposant une correction, ou pour tous. */
import { confirmAction, saveData } from "../../../bridges/common.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { openActionSheet } from "../../../bridges/songs.js";
import { GROUP, listSheets } from "../../../shared/member-sheets.js";
import { startProposal, toProposalOwner } from "../../../shared/sheet-proposals.js";
import { chooseOwner, writeMine } from "../sheet-choice.js";
import { findShared, getWriter } from "../subject.js";
import { nameReceiver, nameSheet } from "./sheet-names.js";

/** `onChoose` reçoit les options de `openFreeSheet`. */
export function chooseEditing(id, owner, onChoose) {
  const found = findShared(id);
  const me = getWriter();
  const sheets = listSheets(found.shared, found.commonField);
  const sheet = sheets.find((other) => other.owner === owner);
  if (!sheet) return;
  const hasMine = sheets.some((other) => other.owner === me);
  const copy = () => writeMine(id, sheet.sheet, onChoose);
  openActionSheet(nameSheet(sheet), [
    ...(hasMine ? [editMine(), copyAgain()] : [createMine()]),
    propose(),
    ...(owner === GROUP ? [editForAll()] : []),
  ]);

  function createMine() {
    return {
      label: "👤 En faire ma version",
      detail: "Une copie que tu changes comme tu veux ; celle-ci reste comme elle est",
      action: copy,
    };
  }

  function editMine() {
    return {
      label: "👤 Modifier ma grille",
      detail: "Celle que tu as déjà ; les autres ne changent pas",
      action() {
        chooseOwner(id, me);
        onChoose({ owner: me, isEditing: true });
      },
    };
  }

  function copyAgain() {
    return {
      label: "⧉ Refaire ma version d’après celle-ci",
      detail: "Ta grille actuelle est remplacée par une copie",
      async action() {
        const question = "Remplacer ma grille par une copie de celle-ci ?";
        if (await confirmAction(question)) copy();
      },
    };
  }

  function propose() {
    const name = nameReceiver(found, owner);
    return {
      label: name ? `💡 Proposer une correction à ${name}` : "💡 Proposer une correction au groupe",
      detail: "Rien ne change tant que ce n’est pas accepté",
      action() {
        const { shared, commonField } = findShared(id);
        const writer = { id: me, by: getMyPseudo() };
        const proposal = startProposal(shared, owner, writer, commonField);
        saveData();
        onChoose({ owner: toProposalOwner(proposal), isEditing: true });
      },
    };
  }

  function editForAll() {
    return {
      label: "👥 Modifier pour tout le monde",
      detail: "Cette grille change chez tous les musiciens du groupe",
      action: () => onChoose({ owner, isForAll: true, isEditing: true }),
    };
  }
}
