/** Modifier une grille que je n'ai pas écrite : j'en fais ma version, la sienne ne bouge pas. */
import { confirmAction, saveData } from "../../../bridges/common.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { openActionSheet } from "../../../bridges/songs.js";
import { claimFirstSheet, findMine, listSheets } from "../../../shared/member-sheets.js";
import { chooseOwner, writeMine } from "../sheet-choice.js";
import { findShared, getWriter } from "../subject.js";
import { nameSheet } from "./sheet-names.js";

/** `onChoose` reçoit les options de `openFreeSheet`. */
export function chooseEditing(id, owner, onChoose) {
  const found = findShared(id);
  const me = getWriter();
  const sheets = listSheets(found.shared, found.commonField);
  const sheet = sheets.find((other) => other.owner === owner);
  if (!sheet) return;
  const mine = findMine(found.shared, me, found.commonField);
  const copy = () => writeMine(id, sheet.sheet, onChoose);
  openActionSheet(nameSheet(sheet), [
    ...(mine ? [editMine(), copyAgain()] : [createMine()]),
    ...(sheet.author || mine ? [] : [claim()]),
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
        chooseOwner(id, mine.owner);
        onChoose({ owner: mine.owner, isEditing: true });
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

  function claim() {
    return {
      label: "✍️ C’est moi qui l’ai écrite",
      detail: "Elle prend ton nom chez tout le monde, et tu peux la modifier",
      action() {
        claimFirstSheet(findShared(id).shared, { id: me, by: getMyPseudo() });
        saveData();
        onChoose({ owner, isEditing: true });
      },
    };
  }
}
