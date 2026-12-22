/** Fiches d'élèves et d'ateliers : lecture, changements, morceaux joints. */
import { getActiveTab, getCollection, getData, saveData } from "../../shared/legacy.js";
import { copyTuneForSharing } from "../../shared/legacy-sharing.js";

/** Fiche ouverte (sa position dans la liste, ou -1) et parcours choisi. */
export const view = { sheetIndex: -1, path: "" };

export function openSheet(index) {
  view.sheetIndex = index;
  view.path = "";
}
export function closeSheet() {
  view.sheetIndex = -1;
}

/** Fiches où la personne est professeur, et celles où elle est élève. */
export const getSheets = () => getCollection("studs");
/** Vrai pour les fiches dont la personne est le professeur. */
export const isTeacherOf = (sheet) => !sheet.sh || sheet.sh.own;
export const isTeachingTab = () => /^cr[slq]$/.test(getActiveTab());

/** Vrai si l'invitation reçue concerne une fiche de cours. */
export function isCourseInvitation(invitation) {
  const document = invitation?.shared_docs;
  if (!document) return false;
  return document.kind === "cours" || /^🎓 Cours · /.test(document.title || "");
}

/** Complète une fiche ancienne ou reçue : chaque liste existe. */
export function normalizeSheet(sheet) {
  if (!Array.isArray(sheet.les)) sheet.les = [];
  if (!Array.isArray(sheet.qa)) sheet.qa = [];
  sheet.pool ??= { t: {} };
  return sheet;
}

export function addSheet(name, isWorkshop) {
  const sheet = { cours: 1, ...(isWorkshop && { grp: 1 }), name, les: [], qa: [], pool: { t: {} } };
  const sheets = getSheets();
  sheets.push(sheet);
  saveData();
  openSheet(sheets.length - 1);
}

export function deleteSheet(sheet) {
  getData().studs = getSheets().filter((other) => other !== sheet);
  saveData();
  closeSheet();
}

export function saveSheet(sheet) {
  if (isTeacherOf(sheet)) attachTunes(sheet);
  saveData();
}

/** Joint à la fiche une copie des morceaux des cours : l'élève les voit sans les avoir chez lui. */
function attachTunes(sheet) {
  const attached = {};
  for (const lesson of sheet.les || []) {
    for (const tuneId of lesson.tun || []) {
      const tune = findOwnTune(tuneId);
      const copy = tune ? copyTuneForSharing(tune) : sheet.pool?.t?.[tuneId];
      if (copy) attached[tuneId] = copy;
    }
  }
  sheet.pool = { t: attached };
}

const findOwnTune = (id) => getCollection("tunes").find((tune) => String(tune.id) === String(id));

/** Morceau d'un cours : celui du catalogue, sinon la copie jointe à la fiche. */
export const findLessonTune = (sheet, id) => findOwnTune(id) || sheet.pool?.t?.[String(id)];
