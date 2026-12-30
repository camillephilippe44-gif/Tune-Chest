/**
 * Accompagnement joué avec une partition : accords plaqués, ou « pompe » (basse puis accord) si la
 * personne l'a choisie. Un accord : `{ time, duration, chord: [[hauteur, volume]] }`, la basse en
 * premier ; `barStart` : début de sa mesure, s'il est connu. Temps en rondes.
 */
import { listChordNotes } from "../music/chord-notes.js";
import { getMeter, getPickup, listWrittenBars } from "../music/score-bars.js";
import { isChordName } from "../music/written-chords.js";
import { ensureTiming, getWholeDuration } from "../score-view/abcjs-timing.js";

const EIGHTH = 1 / 8;
const TOLERANCE = 1e-3;
const SILENCE = /^N\.?C\.?$/i;
/** Part de chaque temps où l'accord de la pompe sonne. */
const PUMP_LENGTH = 0.8;

/** Accords écrits au-dessus des notes, dans l'ordre où ils sont joués. */
export function listWrittenChords(visual) {
  const { length: barLength } = getMeter(visual);
  const elements = readElements(visual);
  if (!elements.some(({ name }) => name)) return [];
  const { played, end } = listPlayedElements(visual, elements);
  const strikes = [];
  let heard = "";
  let barStart = null;
  for (const { time, name, barDuration } of played) {
    const isFullBar = barDuration >= barLength - TOLERANCE;
    if (barStart === null) barStart = isFullBar ? time : time + barDuration - barLength;
    else if (isFullBar || time - barStart >= barLength - TOLERANCE) barStart = time;
    if (name) heard = name;
    // Sans nouvel accord, le précédent est rejoué au début de chaque mesure.
    if (name || (heard && isFullBar)) strikes.push({ time, name: heard, barStart });
  }
  return strikes
    .map(({ time, name, barStart: start }, index) => ({
      time,
      duration: (strikes[index + 1]?.time ?? end) - time,
      chord: SILENCE.test(name) ? null : listChordNotes(name),
      barStart: start,
    }))
    .filter(({ chord, duration }) => chord && duration > 0);
}

/** `barDuration` : durée de la mesure écrite, sur sa première note seulement. */
function readElements(visual) {
  return listWrittenBars(visual).flatMap((bar) => {
    const barDuration = bar.reduce((sum, { length }) => sum + length, 0);
    return bar.map(({ element, length }, index) => ({
      position: element.startChar,
      name: readChordName(element),
      length,
      barDuration: index ? 0 : barDuration,
    }));
  });
}

function readChordName({ chord }) {
  const names = (chord || []).map(({ name }) =>
    String(name || "")
      .split("\n")[0]
      .replace(/♭/g, "b")
      .replace(/♯/g, "#")
      .trim(),
  );
  return names.find((name) => isChordName(name) || SILENCE.test(name)) || "";
}

/** Reprises comprises. abcjs saute les notes liées à la précédente : on les retrouve ici. */
function listPlayedElements(visual, elements) {
  ensureTiming(visual);
  const wholeDuration = getWholeDuration(visual);
  if (!wholeDuration) return { played: [], end: 0 };
  const timings = visual.noteTimings || [];
  const places = new Map(elements.map(({ position }, index) => [position, index]));
  const moments = timings.flatMap(({ milliseconds, startChar, startCharArray }) => {
    const position = [startChar, ...(startCharArray || [])].find((start) => places.has(start));
    if (position === undefined) return [];
    return [{ time: milliseconds / wholeDuration, index: places.get(position) }];
  });
  const end = Math.max(0, ...timings.map(({ milliseconds }) => milliseconds / wholeDuration));
  const played = moments.flatMap(({ time, index }, rank) => {
    const next = moments[rank + 1]?.time ?? end;
    const run = [];
    let start = time;
    for (let place = index; place < elements.length; place += 1) {
      if (run.length && start >= next - TOLERANCE) break;
      run.push({ ...elements[place], time: start });
      start += elements[place].length;
    }
    return run;
  });
  return { played, end };
}

/** Accords plaqués → pompe : basse sur les temps forts, accord entre deux. */
export function pumpChords(chords, { num, den, length: barLength, pickup }) {
  const pump = choosePump(num, den);
  return chords.flatMap((event) => {
    const steps = listSteps(event, event.barStart ?? pickup, barLength, pump);
    const [bass, ...notes] = event.chord;
    return steps.map(({ time, isBass }, index) => {
      const next = steps[index + 1]?.time ?? event.time + event.duration;
      // Un accord trop court pour la pompe s'entend en entier.
      const chord = steps.length === 1 ? event.chord : isBass || !index ? [bass] : notes;
      return { time, duration: (next - time) * PUMP_LENGTH, chord, isShort: true };
    });
  });
}

/** `step` : écart entre deux places ; `roles` : ce qui est joué à chacune, à répéter. */
function choosePump(num, den) {
  const isTernary = num % 3 === 0;
  if (den === 8 && isTernary) return { step: EIGHTH, roles: ["bass", "", "chord"] };
  const isShortBar = num / den <= 1 / 2;
  const step = isShortBar ? EIGHTH : 2 * EIGHTH;
  const isWaltz = isTernary && den === 4;
  return { step, roles: isWaltz ? ["bass", "chord", "chord"] : ["bass", "chord"] };
}

function listSteps({ time, duration }, firstBar, barLength, { step, roles }) {
  const steps = [{ time, isBass: true }];
  const end = time + duration - TOLERANCE;
  let bar = firstBar + Math.floor((time - firstBar + TOLERANCE) / barLength) * barLength;
  for (; bar < end; bar += barLength) {
    for (let index = 0; index * step < barLength - TOLERANCE; index += 1) {
      const place = bar + index * step;
      const role = roles[index % roles.length];
      if (role && place > time + TOLERANCE && place < end) {
        steps.push({ time: place, isBass: role === "bass" });
      }
    }
  }
  return steps;
}

/** Accompagnement d'une partition dessinée ; `chords` : les siens, à la place de ceux écrits. */
export function prepareChords(visual, { chords, swing, isPumped }) {
  const played =
    chords || listWrittenChords(visual).map((event) => ({ ...event, time: swing(event.time) }));
  if (!isPumped) return played;
  return pumpChords(played, { ...getMeter(visual), pickup: getPickup(visual) });
}
