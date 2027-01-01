/** Dessine la partition en cours d'écriture et relit ses notes. */
import { drawAbc, getTabInstrument, getTablatureOptions } from "../../../bridges/scores.js";
import { last } from "../../../shared/lists.js";
import { createLengthReader } from "../../../shared/music/score-bars.js";
import { hasWrittenChords } from "../../../shared/music/written-chords.js";
import { getEndSpace, getStartSpace } from "./abc/notes.js";
import { breakLines, getMusic, hasNotes, joinLines, toOriginalPosition } from "./abc/lines.js";

const SELECTION_COLOR = "#1e6fd9";
const ERROR_COLOR = "#d97706";
const COPIED_COLOR = "#9b1fb5";
const EMPTY_BARS = "\nx8|x8|]";
const FIELD_LINE = /^[A-Za-z]:/;
const PADDING = 6;
/** Place des accolades A, B… : à gauche de la page, ou au-dessus de la ligne. */
const PART_LABELS_WIDTH = 46;
const PART_LABELS_HEIGHT = 24;

const LINE_SCALE = 1.45;
/** Au stylet, une portée plus grande, et des mesures vides pour continuer. */
const WRITING_SCALE = 2.1;
const LARGE_WRITING_SCALE = 2.7;
const LARGE_WIDTH = 900;
/** Place des notes graves, sous la dernière portée. */
const WRITING_BOTTOM = 36;
const WRITING_BAR_WIDTH = 300;
/** Sans barre : elles viennent toutes seules, là où la mesure est complète. */
const BLANK_BAR = "x2x2x2x2";
const BARS_PER_LINE = 4;
/** En page : deux mesures par ligne, pour que le stylet ait la place. */
const WRITING_BARS_PER_LINE = 2;
const WRITING_PAGE_WIDTH = 400;
const LINE_BAR_WIDTH = 120;
const MIN_LINE_WIDTH = 600;
const MAX_PAGE_WIDTH = 760;
const DEFAULT_PAGE_WIDTH = 360;

/**
 * Rend `{ visual, notes, bars, meter, signature, findNote }` ; lève une erreur si le texte est
 * illisible. `isLine` : tout sur une seule ligne. `isWriting` :
 * on écrit au stylet. `onTouch` reçoit l'élément d'abcjs touché.
 */
export function drawScore(paper, abc, { isLine, isWriting, onTouch }) {
  const isEmpty = !hasNotes(abc);
  const { abc: shown, insertions } = layOut(abc, { isEmpty, isLine, isWriting });
  // abcjs écrit la taille de la page sur l'élément : l'ancienne est retirée d'abord.
  if (isLine) paper.removeAttribute("style");
  const visual = drawAbc(paper, shown, {
    add_classes: true,
    selectTypes: getTabInstrument() ? ["note", "tabNumber"] : ["note"],
    selectionColor: SELECTION_COLOR,
    clickListener: onTouch,
    paddingtop: isLine ? PART_LABELS_HEIGHT : PADDING,
    paddingbottom: isWriting ? WRITING_BOTTOM : PADDING,
    paddingleft: isLine || isEmpty ? PADDING : PART_LABELS_WIDTH,
    paddingright: PADDING,
    ...getTablatureOptions(),
    ...(isLine ? getLineSize(abc, isWriting, paper) : getPageSize(abc, paper, isWriting)),
  });
  if (isLine) trimWidth(paper);
  const toPosition = (position) => toOriginalPosition(position, insertions);
  // Donne à chaque note les hauteurs entendues (`midiPitches`).
  attempt(() => visual.setUpAudio({}));
  const { notes, bars } = isEmpty ? { notes: [], bars: [] } : readVoices(visual, abc, toPosition);
  return {
    visual,
    notes,
    bars,
    meter: attempt(() => visual.getMeterFraction()) || null,
    signature: readSignature(visual),
    toPosition,
  };
}

/** abcjs agrandit aussi la marge de droite : rien ne doit défiler après la fin de la portée. */
function trimWidth(paper) {
  const svg = paper.querySelector("svg");
  const staff = svg?.querySelector(".abcjs-staff")?.getBoundingClientRect();
  const drawn = svg?.getBoundingClientRect();
  if (!staff?.width || !drawn.width) return;
  const scale = drawn.width / Number(svg.getAttribute("width"));
  svg.setAttribute("width", (staff.right - drawn.left) / scale + PADDING);
}

function layOut(abc, { isEmpty, isLine, isWriting }) {
  if (isWriting) return addBlankBars(abc, { isEmpty, isLine });
  if (isEmpty) return { abc: abc.trimEnd() + EMPTY_BARS, insertions: [] };
  return isLine ? { abc: joinLines(abc), insertions: [] } : breakLines(abc);
}

function addBlankBars(abc, { isEmpty, isLine }) {
  const music = abc.trimEnd();
  const blanks = (count) => BLANK_BAR.repeat(count);
  if (isLine) {
    const start = joinLines(music) + (isEmpty ? "\n" : " ");
    return { abc: start + blanks(BARS_PER_LINE), insertions: [] };
  }
  const count = WRITING_BARS_PER_LINE;
  if (isEmpty) return { abc: `${music}\n${blanks(count)}\n${blanks(count)}`, insertions: [] };
  const { abc: shown, insertions } = breakLines(music, count);
  const lastLine = last(shown.split("\n"));
  const missing = FIELD_LINE.test(lastLine) ? 0 : count - lastLine.split("|").length + 1;
  const end = missing > 0 ? ` ${blanks(missing)}` : "";
  return { abc: `${shown}${end}\n${blanks(count)}`, insertions };
}

function getLineSize(abc, isWriting, paper) {
  const barCount = (getMusic(abc).match(/:?\|+:?|::/g) || []).length + 2;
  const count = barCount + (isWriting ? BARS_PER_LINE : 0);
  return {
    scale: isWriting ? getWritingScale(paper) : LINE_SCALE,
    staffwidth: Math.max(MIN_LINE_WIDTH, count * (isWriting ? WRITING_BAR_WIDTH : LINE_BAR_WIDTH)),
  };
}
const getWritingScale = ({ clientWidth }) =>
  clientWidth >= LARGE_WIDTH ? LARGE_WRITING_SCALE : WRITING_SCALE;
function getPageSize(abc, paper, isWriting) {
  if (isWriting) return { responsive: "resize", staffwidth: WRITING_PAGE_WIDTH };
  const minWidth = hasWrittenChords(abc) ? 600 : 520;
  const width = (paper.clientWidth || DEFAULT_PAGE_WIDTH) - 10;
  return {
    responsive: "resize",
    staffwidth: Math.max(minWidth, Math.min(MAX_PAGE_WIDTH, width)),
  };
}

/** abcjs échoue sur certaines partitions incomplètes : la suite doit continuer. */
function attempt(read) {
  try {
    return read();
  } catch (error) {
    console.warn("Partition incomplète", error);
    return undefined;
  }
}

/** Portées de chaque ligne, sans les tablatures. */
const listStaves = (visual) =>
  (visual.lines || []).map(({ staff = [] }) => staff.filter(({ clef }) => clef?.type !== "TAB"));

/** Notes de toutes les voix, dans l'ordre du texte, et mesures de la première voix. */
function readVoices(visual, abc, toPosition) {
  const notes = [];
  const bars = [[]];
  const lengthReaders = {};
  listStaves(visual).forEach((staves) =>
    staves.forEach(({ voices = [] }, staffIndex) =>
      voices.forEach((elements, voiceIndex) => {
        const voice = `${staffIndex}.${voiceIndex}`;
        lengthReaders[voice] ??= createLengthReader();
        const isMain = voice === "0.0";
        for (const element of elements) {
          if (isMain && element.el_type === "bar") bars.push([]);
          if (element.el_type !== "note" || element.startChar == null) continue;
          // Mesures vides ajoutées pour écrire à la suite.
          if (toPosition(element.startChar) >= abc.trimEnd().length) continue;
          const note = readElement(element, abc, toPosition, lengthReaders[voice]);
          notes.push(note);
          if (isMain) last(bars).push(note);
        }
      }),
    ),
  );
  notes.sort((a, b) => a.start - b.start);
  return { notes, bars: bars.filter((bar) => bar.length) };
}

function readElement(element, abc, toPosition, readLength) {
  const start = toPosition(element.startChar);
  const end = toPosition(element.endChar);
  const text = abc.slice(start, end);
  return {
    element,
    start,
    end,
    textStart: start + getStartSpace(text).length,
    textEnd: end - getEndSpace(text).length,
    length: readLength(element),
    isRest: Boolean(element.rest),
    pitches: (element.midiPitches || []).map(({ pitch }) => pitch),
    shapes: element.abselem?.elemset || [],
  };
}

const ACCIDENTAL_SHIFTS = { sharp: 1, flat: -1 };
function readSignature(visual) {
  const { accidentals = [] } = listStaves(visual).flat()[0]?.key || {};
  return Object.fromEntries(
    accidentals.map(({ note, acc }) => [String(note).toUpperCase(), ACCIDENTAL_SHIFTS[acc] || 0]),
  );
}

// Couleurs
function colorNote({ shapes, element }, color) {
  const heads = element.abselem?.heads || [];
  for (const { graphelem } of heads) {
    graphelem?.removeAttribute("fill");
    graphelem?.removeAttribute("stroke");
  }
  for (const shape of shapes) {
    shape.setAttribute("fill", color);
    shape.setAttribute("stroke", color);
    // Chiffre de tablature relié à la note (js/features/tablature/).
    (shape._tb || []).forEach((tabNumber) => tabNumber.setAttribute("fill", color));
  }
}
/** `headShape` : dessin de la seule note choisie dans une double note. */
export function showSelected(note, headShape) {
  if (!headShape) {
    colorNote(note, SELECTION_COLOR);
    return;
  }
  showNormal(note);
  headShape.setAttribute("fill", SELECTION_COLOR);
  headShape.setAttribute("stroke", SELECTION_COLOR);
}
export const showCopied = (note) => colorNote(note, COPIED_COLOR);
/** `note.isWrong` : note d'une mesure fausse, orange tant qu'elle n'est pas choisie. */
export function showWrong(note) {
  note.isWrong = true;
  colorNote(note, ERROR_COLOR);
}
export const showNormal = (note) => colorNote(note, note.isWrong ? ERROR_COLOR : "#000");
