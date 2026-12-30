/** Dessin d'une suite de mesures : repères à gauche, mesures, répétitions et textes à droite. */
import { setCssVariables } from "../../shared/dom.js";
import { areCellsSlanted, createPlaceMark, createSlantedCell } from "../../bridges/sheet.js";
import { createChordName } from "../../bridges/songs.js";
import { transposeChord } from "../../shared/music/chord-names.js";
import { createPartPill } from "../../shared/part-pill/part-pill.js";
import { listParts } from "../../shared/music/bar-places.js";
import { countRows, getLabel, getOffset } from "./elements.js";
import { getLabelPosition, hasLabelPerRow, isLabelCentered } from "./left-labels.js";
import { findMark, listMarks } from "./right-marks.js";
import { render } from "./templates.js";

/** Nombre de signes : au-delà, le texte est plus petit, puis écrit à la verticale. */
const LARGE_LENGTH = 2;
const FLAT_LENGTH = 3;
const ONE_LINE_LENGTH = 7;
/** Un « ×2 » en clair ferait croire que la ligne se joue encore deux fois. */
const ADD_SIGN = "＋";

export function createBars(element, options) {
  const { isEditing, isSelected, selection, span = [] } = options;
  const inSpan = span.filter(({ elementId }) => elementId === element.id);
  const template = render("bars");
  const { bars, handle, repeats } = template.refs;
  const offset = getOffset(element);
  bars.classList.toggle("is-diagonal", areCellsSlanted());

  if (offset) {
    const space = document.createElement("span");
    space.className = "free-offset";
    setCssVariables(space, { "--offset": offset });
    if (element.lb || isEditing) space.append(createLabel(element, 0));
    bars.append(space);
  } else handle.append(...createLabels(element, isEditing, isSelected && selection));

  bars.append(
    ...element.m.map((bar, index) => {
      const isChosen = isSelected && selection.barIndex === index;
      const isInSpan = inSpan.some(({ barIndex }) => barIndex === index);
      const part = isChosen ? selection.part || 0 : null;
      return createBar(bar, index, { ...options, part, isInSpan });
    }),
  );
  repeats.append(...createMarks(element, isEditing, isSelected && selection));
  return template;
}

function createLabels(element, isEditing, selection) {
  const rowCount = countRows(element);
  if (!hasLabelPerRow(element)) return element.lb ? [createBlockLabel(element)] : [];
  const selectedRow =
    selection && selection.barIndex == null ? Math.min(selection.row || 0, rowCount - 1) : null;
  return Array.from({ length: rowCount }, (_, row) => {
    const label = createLabel(element, row);
    label.classList.add("free-row-label");
    label.classList.toggle("on", row === selectedRow);
    return label;
  });
}

/** Repère de toute la suite : au milieu de sa hauteur, sinon face à une ligne ou entre deux. */
function createBlockLabel(element) {
  const isCentered = isLabelCentered(element);
  const label = createLabel(element, 0, isCentered ? countRows(element) : 1);
  const rowHeight = 100 / countRows(element);
  label.classList.add("free-block-label");
  setCssVariables(label, {
    "--top": isCentered ? 0 : `${(getLabelPosition(element) * rowHeight) / 2}%`,
    "--height": isCentered ? "100%" : `${rowHeight}%`,
  });
  return label;
}

/** `rows` : nombre de lignes que le nom peut longer. */
function createLabel(element, row, rows = 1) {
  const label = document.createElement("b");
  const name = getLabel(element, row);
  if (name) label.append(createPartPill(name, rows));
  return label;
}

/** Texte dans la marge de droite : grand s'il est court, à la verticale s'il est long. */
function createSideText(text) {
  const label = document.createElement("b");
  const { length } = [...text];
  label.textContent = text;
  label.translate = false;
  label.classList.toggle("is-large", length > 0 && length <= LARGE_LENGTH);
  label.classList.toggle("is-vertical", length > FLAT_LENGTH);
  label.classList.toggle("is-small", length > ONE_LINE_LENGTH);
  return label;
}

/** À droite : « ×2 » ou un texte. En écriture, une ligne sans rien montre un « ＋ », en clair. */
function createMarks(element, isEditing, selection) {
  const selectedRow = selection && selection.barIndex == null ? selection.row || 0 : null;
  const marks = listMarks(element);
  if (isEditing) {
    for (let row = 0; row < countRows(element); row++) {
      if (!findMark(element, row)) marks.push({ row, span: 1, isProposal: true });
    }
  }
  return marks.map(({ row, span, text = ADD_SIGN, isProposal }) => {
    const mark = document.createElement(isEditing ? "button" : "span");
    mark.className = "free-mark";
    mark.classList.toggle("is-braced", span > 1);
    mark.classList.toggle("is-proposal", Boolean(isProposal));
    const isChosen = selectedRow !== null && selectedRow >= row && selectedRow < row + span;
    mark.classList.toggle("on", isChosen && !isProposal);
    setCssVariables(mark, { "--row": row + 1, "--span": span });
    mark.append(createSideText(text));
    if (!isEditing) return mark;
    mark.dataset.mark = row;
    mark.ariaLabel = isProposal ? "Jouer cette ligne 2 fois" : "Régler le texte de droite";
    mark.title = mark.ariaLabel;
    return mark;
  });
}

/** `part` : place choisie dans la mesure, ou `null` ; `isInSpan` : choisie avec d'autres. */
export function createBar(bar, index, { semitones = 0, spelling, part = null, isInSpan }) {
  const cell = document.createElement("div");
  cell.className = "grid-bar";
  cell.classList.toggle("is-selected", part != null || Boolean(isInSpan));
  cell.dataset.bar = index;
  const parts = listParts(bar);
  if (areCellsSlanted()) {
    if (part != null && parts.length > 1) cell.append(createPlaceMark(bar, part));
    cell.append(createSlantedCell(bar, { semitones, spelling }));
    return cell;
  }
  cell.append(
    ...parts.map(({ chord, length }, position) => {
      const place = document.createElement("div");
      place.className = "bar-chord";
      place.classList.toggle("is-chosen", parts.length > 1 && position === part);
      setCssVariables(place, { "--beats": length });
      if (chord) {
        const name = transposeChord(chord, -semitones, spelling);
        place.append(createChordName(name));
      }
      return place;
    }),
  );
  return cell;
}
