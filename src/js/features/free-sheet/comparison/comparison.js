/** Deux grilles d'un même titre comparées : la mienne, ou celle que je regarde, et une autre. */
import { translate } from "../../../bridges/common.js";
import { createChordName } from "../../../bridges/songs.js";
import { addOptions } from "../../../shared/dom.js";
import { listSheets } from "../../../shared/member-sheets.js";
import { transposeChord } from "../../../shared/music/chord-names.js";
import { nameSheet } from "../ownership/sheet-names.js";
import { createSheet } from "../sheet-view.js";
import { render } from "../templates.js";
import { compareSheets } from "./compare.js";

const NO_CHORD = "–";
const BAR_LINE = " | ";

/** Autre grille à comparer d'abord : la première qui n'est pas celle affichée. */
export const findOther = ({ shared, commonField }, owner) =>
  listSheets(shared, commonField).find((sheet) => sheet.owner !== owner);

/**
 * `{ banner, sheet, isMarked }`, ou `null` si l'une des grilles n'existe plus. `isMarked` : une seule
 * feuille, où les différences ressortent. `onChoose({ owner, comparedTo })` ouvre une autre
 * comparaison, ou la grille seule.
 */
export function createComparison(subject, comparedTo, { shift, onChoose }) {
  const { shared, commonField, owner } = subject;
  const sheets = listSheets(shared, commonField);
  const [own, other] = [owner, comparedTo].map((searched) =>
    sheets.find((sheet) => sheet.owner === searched),
  );
  if (!own || !other) return null;
  const result = compareSheets(own.sheet, other.sheet);
  return { banner: createBanner(), ...drawSheets() };

  function drawSheets() {
    const { isClose: isMarked } = result;
    return { isMarked, sheet: isMarked ? createMarked() : createBoth() };
  }

  function createBanner() {
    const {
      banner,
      own: name,
      other: select,
      result: text,
      close,
    } = render("comparison-banner").refs;
    name.textContent = nameSheet(own);
    const others = sheets.filter((sheet) => sheet !== own);
    addOptions(
      select,
      others.map((sheet) => ({ value: sheet.owner, label: nameSheet(sheet) })),
    );
    select.value = comparedTo;
    select.addEventListener("change", () => onChoose({ owner, comparedTo: select.value }));
    close.addEventListener("click", () => onChoose({ owner }));
    text.textContent = describe(result);
    return banner;
  }

  /** Mes mesures ; sous celles qui diffèrent, les accords de l'autre. */
  function createMarked() {
    const content = document.createDocumentFragment();
    content.append(createSheet(own.sheet, shift));
    const findItem = (id) => content.querySelector(`[data-element="${id}"]`);
    for (const { elementId, barIndex, chords } of result.changed) {
      const cell = findItem(elementId).querySelector(`[data-bar="${barIndex}"]`);
      const compared = document.createElement("div");
      compared.className = "compared-bar";
      cell.replaceWith(compared);
      const label = document.createElement("span");
      label.className = "other-chords";
      label.translate = false;
      label.append(...(chords ? writeChords(chords, elementId) : [translate("en plus")]));
      compared.append(cell, label);
    }
    for (const { elementId, bars } of result.missing) {
      const { line, owner: name, bars: written } = render("missing-bars").refs;
      name.textContent = translate("En plus dans l’autre :");
      bars.forEach((chords, index) => {
        written.append(index ? BAR_LINE : "", ...writeChords(chords, elementId));
      });
      if (elementId) findItem(elementId).after(line);
      else content.prepend(line);
    }
    return content;
  }

  function writeChords(chords, elementId) {
    const { semitones = 0, spelling } = shift.byElement?.[elementId] || shift;
    if (!chords.length) return [NO_CHORD];
    return chords.flatMap((chord, index) => [
      index ? " " : "",
      createChordName(transposeChord(chord, -semitones, spelling)),
    ]);
  }

  /** Trop différentes : l'une sous l'autre. */
  function createBoth() {
    const content = document.createDocumentFragment();
    for (const entry of [own, other]) {
      const { name } = render("compared-sheet").refs;
      name.textContent = nameSheet(entry);
      content.append(name, createSheet(entry.sheet, shift));
    }
    return content;
  }
}

function describe({ count, isClose }) {
  if (!isClose)
    return "Trop différentes pour être comparées mesure par mesure : les voici toutes les deux.";
  if (!count) return "Aucune différence : ce sont les mêmes accords.";
  return count > 1
    ? `${count} mesures différentes · en couleur, les accords de l’autre`
    : "1 mesure différente · en couleur, les accords de l’autre";
}
