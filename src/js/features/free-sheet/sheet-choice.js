/** Grilles d'un set du groupe : regarder celle d'un autre, écrire la sienne, ou partir d'une copie. */
import { getMusicianFirstName } from "../../bridges/band-names.js";
import { changeMySet } from "../../services/my-sets.js";
import { addOptions } from "../../shared/dom.js";
import { GROUP, isSheetFilled, listSheets, startSheet } from "../../shared/member-sheets.js";
import { confirmAction, saveData, translate } from "../../bridges/common.js";
import { convertCellGrid, hasCellGrid } from "../../bridges/sheet.js";
import { getMyPseudo } from "../../bridges/sharing.js";
import { openActionSheet } from "../../bridges/songs.js";
import { findShared, findShownSheet, getWriter } from "./subject.js";
import { render } from "./templates.js";

const WRITE_MINE = "+";

function nameSheet({ owner, by }) {
  if (owner === GROUP) return translate("Grille du groupe");
  if (owner === getWriter()) return translate("Ma grille");
  return by
    ? `${translate("Grille de")} ${getMusicianFirstName(by)}`
    : translate("Grille d’un autre musicien");
}

/** `onChoose({ owner, isEditing })` ; `null` s'il n'y a que ma grille, ou aucune. */
export function createSheetChoice(id, onChoose) {
  const shown = findShownSheet(id);
  if (!shown) return null;
  const sheets = listSheets(findShared(id).shared);
  const hasMine = sheets.some(({ owner }) => owner === getWriter());
  if (hasMine && sheets.length === 1) return null;

  const { choice, select, copy } = render("sheet-choice").refs;
  const options = sheets.map((sheet) => ({ value: sheet.owner, label: nameSheet(sheet) }));
  if (!hasMine) options.push({ value: WRITE_MINE, label: translate("＋ Écrire ma grille") });
  addOptions(select, options);
  select.value = shown.owner;
  select.addEventListener("change", () => {
    if (select.value === WRITE_MINE) {
      select.value = shown.owner;
      chooseStart(id, onChoose);
      return;
    }
    chooseOwner(id, select.value);
    onChoose({ owner: select.value, isEditing: false });
  });
  if (shown.owner === getWriter()) copy.remove();
  copy.addEventListener("click", async () => {
    const question = "Remplacer ma grille par une copie de celle-ci ?";
    if (hasMine && !(await confirmAction(question))) return;
    writeMine(id, findShownSheet(id)?.sheet, onChoose);
  });
  return choice;
}

function chooseOwner(id, owner) {
  changeMySet(id, "gv", owner);
  saveData();
}

/** Feuille vierge, ou copie d'une grille déjà écrite. */
export function chooseStart(id, onStart) {
  const { title, shared, tune } = findShared(id);
  const copies = listSheets(shared).map((entry) => ({
    label: `⧉ ${translate("Copier")} : ${nameSheet(entry)}`,
    action: () => writeMine(id, entry.sheet, onStart),
  }));
  if (tune && hasCellGrid(tune)) {
    copies.push({
      label: "⧉ Copier la grille du répertoire",
      action: () => writeMine(id, convertCellGrid(tune.grid), onStart),
    });
  }
  const startBlank = () => writeMine(id, null, onStart);
  if (!copies.length) startBlank();
  else openActionSheet(title, [{ label: "📄 Feuille vierge", action: startBlank }, ...copies]);
}

function writeMine(id, source, onStart) {
  const { shared } = findShared(id);
  startSheet(shared, { owner: getWriter(), by: getMyPseudo() }, source);
  if (isSheetFilled(source)) saveData();
  chooseOwner(id, getWriter());
  onStart({ owner: getWriter(), isEditing: true });
}
