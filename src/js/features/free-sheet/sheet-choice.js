/**
 * Grilles d'un set ou d'une chanson du groupe : regarder celle d'un autre, écrire la sienne, ou
 * partir d'une copie.
 */
import { changeMySet } from "../../services/my-sets.js";
import { addOptions } from "../../shared/dom.js";
import {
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
import { createProposalLines } from "./ownership/proposals.js";
import { nameSheet } from "./ownership/sheet-names.js";
import { findShared, findShownSheet, getWriter } from "./subject.js";
import { render } from "./templates.js";

const WRITE_MINE = "+";

/**
 * Menu des grilles, puis les corrections proposées. `onChoose({ owner, isEditing })` : à montrer sur
 * place, ou à ouvrir en grand si `isEditing`. `null` s'il n'y a que ma grille, ou aucune.
 */
export function createSheetChoice(id, onChoose) {
  const shown = findShownSheet(id);
  if (!shown) return null;
  const parts = document.createDocumentFragment();
  parts.append(createMenu(id, shown, onChoose) || "", ...createProposalLines(id, onChoose));
  return parts.children.length ? parts : null;
}

function createMenu(id, shown, onChoose) {
  const { shared, commonField } = findShared(id);
  const sheets = listSheets(shared, commonField);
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

export function chooseOwner(id, owner) {
  changeMySet(findShared(id).choiceId, "gv", owner);
  saveData();
}

/**
 * Première grille : celle d'une chanson est montrée à tout le groupe ; sur un set, chacun a la
 * sienne.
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
  const { shared } = findShared(id);
  startSheet(shared, { owner: getWriter(), by: getMyPseudo() }, source);
  if (isSheetFilled(source)) saveData();
  chooseOwner(id, getWriter());
  onStart({ owner: getWriter(), isEditing: true });
}
