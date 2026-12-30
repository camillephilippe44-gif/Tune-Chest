/**
 * Grilles d'un set ou d'une chanson du groupe : regarder celle d'un autre, écrire la sienne, ou
 * partir d'une copie.
 */
import { changeMySet } from "../../services/my-sets.js";
import { addOptions } from "../../shared/dom.js";
import {
  findMine,
  GROUP,
  isSheetFilled,
  listSheets,
  startCommonSheet,
  startSheet,
} from "../../shared/member-sheets.js";
import { confirmAction, saveData, translate } from "../../bridges/common.js";
import { convertCellGrid, hasCellGrid } from "../../bridges/sheet.js";
import { getMyPseudo } from "../../bridges/sharing.js";
import { openActionSheet } from "../../bridges/songs.js";
import { findOther } from "./comparison/comparison.js";
import { nameSheet } from "./ownership/sheet-names.js";
import { canWriteSheet, findShared, findShownSheet, getWriter } from "./subject.js";
import { render } from "./templates.js";

const WRITE_MINE = "+";

/**
 * Menu des grilles. `onChoose({ owner, isEditing, comparedTo })` : à montrer sur place, ou à ouvrir en
 * grand si `isEditing`. `null` s'il n'y a que ma grille, ou aucune.
 */
export function createSheetChoice(id, onChoose) {
  const shown = findShownSheet(id);
  if (!shown) return null;
  const found = findShared(id);
  const { shared, commonField } = found;
  const sheets = listSheets(shared, commonField);
  const mine = findMine(shared, getWriter(), commonField);
  if (sheets.length === 1 && canWriteSheet(found, shown.owner)) return null;

  const { choice, select, copy, compare } = render("sheet-choice").refs;
  const options = sheets.map((sheet) => ({ value: sheet.owner, label: nameSheet(sheet) }));
  if (!mine) options.push({ value: WRITE_MINE, label: translate("＋ Écrire ma grille") });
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
  if (shown.owner === mine?.owner) copy.remove();
  copy.addEventListener("click", async () => {
    const question = "Remplacer ma grille par une copie de celle-ci ?";
    if (mine && !(await confirmAction(question))) return;
    writeMine(id, findShownSheet(id)?.sheet, onChoose);
  });
  const other = findOther(found, shown.owner);
  if (!other) compare.remove();
  compare.addEventListener("click", () =>
    onChoose({ owner: shown.owner, comparedTo: other.owner, isEditing: true }),
  );
  return choice;
}

export function chooseOwner(id, owner) {
  changeMySet(findShared(id).choiceId, "gv", owner);
  saveData();
}

/**
 * Première grille d'une chanson, au nom de celui qui l'écrit ; sur un set, feuille vierge ou copie de
 * la grille du répertoire.
 */
export function startFirst(id, onStart) {
  const { song, shared, commonField } = findShared(id);
  if (!song) {
    chooseStart(id, onStart);
    return;
  }
  startCommonSheet(shared, commonField, { id: getWriter(), by: getMyPseudo() });
  onStart({ owner: GROUP, isEditing: true });
}

/** Feuille vierge, ou copie d'une grille déjà écrite. */
function chooseStart(id, onStart) {
  const { title, shared, commonField, tune } = findShared(id);
  const copies = listSheets(shared, commonField).map((entry) => ({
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

export function writeMine(id, source, onStart) {
  const { shared, commonField } = findShared(id);
  const writer = { owner: getWriter(), by: getMyPseudo() };
  const owner = startSheet(shared, writer, source, commonField);
  if (isSheetFilled(source)) saveData();
  chooseOwner(id, owner);
  onStart({ owner, isEditing: true });
}
