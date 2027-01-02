/** Lecteur : joue des partitions et leurs accords, au tempo de leur rythme, réglable en cours. */
import { getMeter, getPickup } from "../music/score-bars.js";
import { renderAbc } from "../score-view/draw.js";
import { readSettingText } from "../storage.js";
import { showNotice } from "../toast/toast.js";
import { prepareChords } from "./accompaniment.js";
import { clearCursor, showCursor } from "./cursor.js";
import { arrangeEvents, createCountIn, startFrom } from "./events.js";
import { markPlayingButton, resetButtons } from "./play-button.js";
import { createSpeedReader } from "./rhythm-tempo.js";
import { CHORD_INSTRUMENT } from "./instruments.js";
import { getCountIn, getInstrument, getInstrumentId, isMelodyMuted, isPumped } from "./settings.js";
import { loadSamples } from "./samples.js";
import { closeSoundGraph, createSoundGraph, resumeQuietly } from "./sound-graph.js";
import { createSwing } from "./swing.js";
import { createTimeline } from "./timeline.js";
import { pauseSilentAudio, unlockSound } from "./unlock-sound.js";
import { playChord, playClick, playNote } from "./voices.js";

const TICK_MS = 30;
/** Les notes sont programmées un peu à l'avance : la page peut ralentir sans trou dans le son. */
const AHEAD_SECONDS = 0.2;
const FIRST_NOTE_SECONDS = 0.1;
/** Première écoute d'un instrument : au-delà, la lecture part avec un son fabriqué. */
const MAX_WAIT_MS = 2500;
const MIN_NOTE_SECONDS = 0.08;
const MIN_CHORD_SECONDS = 0.15;
/** Une note touchée un peu en retard est jouée quand même. */
const START_MARGIN = 0.03;
/** Le temps que la dernière note s'éteigne. */
const END_DELAY_MS = 2500;
/** L'horloge du son n'avance plus : l'iPhone l'a interrompu. */
const FROZEN_MS = 2500;
const MAX_RESTARTS = 2;
const TOLERANCE = 1e-6;
const SWING = "tc_swing";

/** Lecture en cours, ou `null`. */
let current = null;
let timer = null;
let follower = null;
let starts = [];
/** Vitesse voulue, en pour cent du tempo du rythme. */
let percent = 100;

export const isPlaying = () => Boolean(current);

let notifyChange = () => {};
/** `listener` reçoit `true` juste avant le premier son, puis `false` à l'arrêt. */
export function onPlaybackChange(listener) {
  notifyChange = listener;
}
/** La page le sait aussi : ses boutons « Stop » ne se voient que pendant l'écoute. */
function announcePlayback(isOn) {
  document.documentElement.classList.toggle("is-playing", isOn);
  notifyChange(isOn);
}
/** `follow(moment)` reçoit le temps écoulé, en rondes ; un nombre négatif à l'arrêt. */
export function followPlayback(follow) {
  follower = follow;
}
export const getFollower = () => follower;
/** Début de chaque morceau joué, en rondes. */
export const getScoreStarts = () => starts;

/**
 * `scores` : partitions ABC, jouées à la suite ; `visual` : dessin à suivre ; `start` : départ, en
 * rondes, ou `{ index, time }` dans l'une des partitions ; `chords` : accords
 * `[{ s: moment, d: durée, c: [[hauteur, volume]] }]` joués à la place de ceux écrits ;
 * `chordsByScore` : la même chose pour chaque partition (`null` : ses accords écrits) ;
 * `isPlain` : jamais de pompe, pour entendre un seul accord ; `repeats` : nombre de tours ;
 * `pause` : silence entre deux partitions, en rondes (sans lui, elles s'enchaînent en mesure) ;
 * `speed` : vitesse, en pour cent du tempo du rythme ; `speeds` : la même chose pour chaque
 * partition, en plus ; `passage` : `{ start, end }`, partie à jouer de la première partition ;
 * `cuts` et `rests` : voir events.js.
 */
export function play({
  scores,
  visual = null,
  start = 0,
  chords = null,
  chordsByScore = null,
  isPlain = false,
  repeats = 1,
  pause = null,
  speed = 100,
  speeds = [],
  passage = null,
  cuts = [],
  rests = [],
}) {
  stopPlayback();
  percent = speed;
  markPlayingButton();
  announcePlayback(true);
  unlockSound();
  try {
    const hasOwnChords = Boolean(chords || chordsByScore);
    const arrangement = arrangeEvents({
      scores: prepareScores(scores, {
        getChords: (index) => (chordsByScore ? chordsByScore[index] : chords),
        isPumped: isPumped() && !isPlain,
      }),
      repeats,
      pause,
      passage,
      cuts,
      rests,
    });
    starts = arrangement.starts;
    const timeline = createScoreTimeline(scores, speeds, arrangement);
    startPlayback({
      ...arrangement,
      timeline,
      visual,
      start: typeof start === "number" ? start : starts[start.index] + start.time,
      offset: passage?.start || 0,
      hasOwnChords,
      firstAbc: scores[0],
    });
  } catch (error) {
    console.error(error);
    stopPlayback();
    showNotice("Lecture audio indisponible sur cet appareil.");
  }
}

/** Un morceau joué plusieurs fois avec les mêmes accords n'est lu qu'une fois. */
function prepareScores(scores, { getChords, isPumped: hasPump }) {
  const known = [];
  return scores.map((abc, index) => {
    const chords = getChords(index);
    const same = known.find((one) => one.abc === abc && one.chords === chords);
    if (same) return same.score;
    const score = prepareScore(abc, { chords, isPumped: hasPump });
    known.push({ abc, chords, score });
    return score;
  });
}

/** L'accompagnement d'abcjs, toujours en pompe, est coupé : ReelMate joue le sien. */
function prepareScore(abc, { chords, isPumped: hasPump }) {
  const [visual] = renderAbc("*", abc);
  const { tracks } = visual.setUpAudio({ chordsOff: true });
  const swing = createSwing(abc, readSettingText(SWING) || "auto");
  const { length: barLength } = getMeter(visual);
  const options = { chords: chords?.map(readChord), swing, isPumped: hasPump };
  const played = prepareChords(visual, options);
  return { tracks, swing, barLength, pickup: getPickup(visual), chords: played };
}

/** Accords écrits d'une partition, comme ReelMate les joue. */
export const listAccompaniment = (abc) => prepareScore(abc, { isPumped: isPumped() }).chords;

function createScoreTimeline(scores, speeds, { starts: scoreStarts, loopLength }) {
  const readers = scores.map(createSpeedReader);
  const getSpeed = (index) => (readers[index]() * percent * (speeds[index] || 100)) / 10000;
  return createTimeline({ starts: scoreStarts, loopLength, getSpeed });
}

/** Change la vitesse pendant la lecture. */
export function setPlaybackSpeed(newPercent) {
  percent = newPercent;
}

const readChord = ({ s: time, d: duration, c: chord }) => ({ time, duration, chord });

function startPlayback({ events, start, firstAbc, ...arrangement }) {
  const graph = createSoundGraph();
  const beats = getCountIn();
  const countIn = createCountIn(firstAbc, beats, start);
  const remaining = start > 0 ? startFrom(events, start, START_MARGIN) : events;
  current = {
    ...arrangement,
    start,
    graph,
    events: [...countIn, ...remaining],
    next: 0,
    /** Moment de la partition joué à l'instant `clock` de l'horloge du son. */
    position: countIn[0]?.time ?? start,
    clock: graph.context.currentTime + FIRST_NOTE_SECONDS,
    lastClock: -1,
    lastMove: Date.now(),
    restarts: 0,
  };
  waitForSamples(current);
  timer = setInterval(tick, TICK_MS);
  tick();
}

/** Le son est déjà autorisé par la touche de la personne : seule la première note attend. */
function waitForSamples(playback) {
  const { events } = playback;
  const needed = [
    events.some(({ pitch }) => pitch) && getInstrument().recording && getInstrumentId(),
    events.some(({ chord }) => chord) && !getInstrument().hasOwnChords && CHORD_INSTRUMENT,
  ].filter(Boolean);
  const start = () => {
    playback.isWaiting = false;
  };
  playback.isWaiting = needed.length > 0;
  Promise.all(needed.map(loadSamples)).then(start);
  setTimeout(start, MAX_WAIT_MS);
}

function tick() {
  const playback = current;
  const now = playback.graph.context.currentTime;
  if (!checkClock(playback, now)) return;
  if (playback.isWaiting) {
    playback.clock = now + FIRST_NOTE_SECONDS;
    return;
  }
  if (now > playback.clock) {
    const { timeline, position, clock } = playback;
    playback.position = timeline.advance(position, now - clock);
    playback.clock = now;
  }
  showPosition(playback);
  if (playback === current) scheduleEvents(playback, now);
}

/** Rend `false` si l'horloge du son est arrêtée. */
function checkClock(playback, now) {
  if (now !== playback.lastClock) {
    playback.lastClock = now;
    playback.lastMove = Date.now();
    return true;
  }
  if (Date.now() - playback.lastMove <= FROZEN_MS) return true;
  const { context } = playback.graph;
  if (context.state === "running" || playback.restarts >= MAX_RESTARTS) {
    stopPlayback();
    return false;
  }
  playback.restarts += 1;
  playback.lastMove = Date.now();
  unlockSound();
  resumeQuietly(context);
  return true;
}

function showPosition({ position, start, offset, visual, loopLength }) {
  if (position < start - TOLERANCE) return;
  const time = offset + (loopLength ? position % loopLength : position);
  if (visual) showCursor(visual, time);
  follower?.(time);
}

function scheduleEvents(playback, now) {
  const { events, position, clock, length, timeline } = playback;
  const limit = timeline.advance(position, now + AHEAD_SECONDS - clock);
  while (playback.next < events.length && events[playback.next].time < limit) {
    const event = events[playback.next++];
    const speed = timeline.getSpeedAt(event.time);
    // Page ralentie : une note en retard part tout de suite, sans claquement.
    const time = Math.max(now, clock + timeline.measure(position, event.time));
    playEvent(playback, event, time, speed);
  }
  if (playback.next >= events.length && position >= length) finish(playback);
}

function playEvent({ graph, hasOwnChords }, { click, chord, pitch, duration }, time, speed) {
  if (click) playClick(graph, click, time);
  else if (chord) playChord(graph, chord, time, Math.max(duration / speed, MIN_CHORD_SECONDS));
  else if (!isMelodyMuted() || !hasOwnChords) {
    playNote(graph, pitch, time, Math.max(duration / speed, MIN_NOTE_SECONDS));
  }
}

function finish(playback) {
  clearInterval(timer);
  clearCursor();
  setTimeout(() => {
    if (current === playback) stopPlayback();
  }, END_DELAY_MS);
}

export function stopPlayback() {
  try {
    follower?.(-1);
  } catch (error) {
    console.warn("Suivi de la lecture", error);
  }
  announcePlayback(false);
  pauseSilentAudio();
  resetButtons();
  clearCursor();
  clearInterval(timer);
  if (!current) return;
  closeSoundGraph(current.graph);
  current = null;
}
