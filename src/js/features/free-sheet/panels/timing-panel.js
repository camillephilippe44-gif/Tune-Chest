/** « ⇆ Croches » : place l'accord sur une croche précise de la mesure. */
import { addOptions } from "../../../shared/dom.js";
import { createRest, getRhythmMeter } from "../../../bridges/sheet.js";
import { createChordName } from "../../../bridges/songs.js";
import {
  listChordStarts,
  readChordTiming,
  stripChordTiming,
} from "../../../shared/chord-timing.js";
import { formatChord } from "../../../shared/chord-notation.js";
import { getTimedChord, placeChordOn, resetTiming, shiftChosenChord } from "../bar-actions.js";
import { getBeatIndex, isChord, SILENCE } from "../../../shared/music/bar-places.js";
import { render } from "../templates.js";
import { METERS, readMeter } from "../meters.js";

/** Croche notée « avant la mesure ». */
const BEFORE_BAR = -1;
const USUAL_METER = "4/4";

const getMeter = (editor, element) =>
  element.ts || getRhythmMeter(editor.getSubject().rhythm) || USUAL_METER;

export function createTimingPanel(editor) {
  const { content, refs } = render("timing");
  const element = editor.getSelectedElement();
  const meter = getMeter(editor, element);
  const target = getTimedChord(editor);

  refs.eighths.append(...createEighths(editor, meter, target));
  for (const button of content.querySelectorAll("[data-beats], [data-eighths]")) {
    const { beats = 0, eighths = 0 } = button.dataset;
    const shift = { beats: Number(beats), eighths: Number(eighths) };
    button.disabled = !target;
    button.addEventListener("click", () => shiftChosenChord(editor, shift));
  }
  if (target) refs.chord.replaceChildren(createChordName(editor.showChord(target.chord)));
  const timing = target ? readChordTiming(target.chord) : { eighths: 0, beats: 0 };
  refs.reset.disabled = !timing.eighths && !timing.beats;
  refs.reset.addEventListener("click", () => resetTiming(editor));
  refs.help.textContent = target
    ? "Touche la croche où l’accord commence."
    : "Touche d’abord un accord dans la mesure.";

  const meters = [...new Set([meter, ...METERS])];
  addOptions(
    refs.meter,
    meters.map((value) => ({ value, label: value })),
  );
  refs.meter.value = meter;
  refs.meter.addEventListener("change", () => {
    element.ts = refs.meter.value;
    editor.update();
  });
  return content;
}

function createEighths(editor, meter, target) {
  const bar = editor.getBar();
  const { eighths: count, beat, length } = readMeter(meter);
  const starts = listChordStarts(bar, length);
  const targetIndex = target ? getBeatIndex(bar, target.part) : null;
  return Array.from({ length: count + 1 }, (_, index) => createEighth(index + BEFORE_BAR));

  function createEighth(eighth) {
    const isBefore = eighth === BEFORE_BAR;
    const isBeat = !isBefore && eighth % beat === 0;
    const chordIndexes = bar.flatMap((chord, index) => {
      const isHere = isBefore ? starts[index] < 0 : starts[index] === eighth;
      return isChord(chord) && isHere ? [index] : [];
    });
    const button = document.createElement("button");
    button.disabled = !target;
    button.ariaLabel = isBefore ? "Avant la mesure" : `Croche ${eighth + 1}`;
    button.classList.toggle("is-before", isBefore);
    button.classList.toggle("is-beat", isBeat);
    if (chordIndexes.includes(targetIndex)) button.classList.add("p");
    else button.classList.toggle("is-taken", chordIndexes.length > 0);
    if (chordIndexes.length) button.append(...chordIndexes.flatMap(createName));
    else if (isBefore) button.append("◀");
    else button.append(isBeat ? eighth / beat + 1 : "·");
    button.addEventListener("click", () => placeChordOn(editor, eighth, meter));
    return button;
  }

  function createName(index, position) {
    const name = editor.showChord(stripChordTiming(bar[index]));
    const label = name === SILENCE ? createRest() : formatChord(name);
    return position ? [" ", label] : [label];
  }
}
