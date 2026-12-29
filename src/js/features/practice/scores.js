/** Partitions d'un titre, en entier, avec leur écoute et leur tempo. */
import { createTempoControls, displayTitle } from "../../bridges/common.js";
import {
  arrangeBars,
  closeBottomPlayer,
  openTraining,
  pauseRecordings,
  play,
  renderPlayableScore,
  togglePlayback,
} from "../../bridges/practice.js";
import { getKeyLabel } from "../../shared/music/tune-keys.js";
import { removeWrittenChords } from "../../shared/music/written-chords.js";
import { hasLargeNotes } from "./settings.js";
import { render } from "./templates.js";

const PLAYING = "■";
const HEADINGS = /^(T|R|C|Z|S|N|H|O|B):.*\n/gm;
const BARS_PER_LINE = 4;
const LARGE_BARS_PER_LINE = 2;
const STAFF_WIDTH = 560;
const LARGE_STAFF_WIDTH = 380;
const PADDING = 4;

/** Partitions à dessiner une fois la page à l'écran : elles prennent la largeur de leur place. */
const waiting = new WeakMap();

export function createScores({ song, tunes }) {
  if (song) return createPart([{ title: "", abc: song.abc }]);
  return createPart(tunes);
}

function createPart(tunes) {
  const { content, refs } = render("practice-scores");
  const scores = tunes.map(({ abc }) => abc).filter(Boolean);
  refs.tempos.append(...createTempoControls(scores));
  if (scores.length < 2) refs.playAll.remove();
  refs.playAll.addEventListener("click", () => listen(refs.playAll, { scores: scores.map(clean) }));
  refs.scores.append(...tunes.map(createScore));
  return content;
}

const clean = (abc) => removeWrittenChords(abc);

function listen(button, playback) {
  togglePlayback(button, PLAYING, () => {
    pauseRecordings();
    play(playback);
  });
}

function createScore(tune) {
  const { content, refs } = render("practice-score");
  refs.title.textContent = displayTitle(tune.title);
  refs.key.textContent = tune.title ? getKeyLabel(tune) : "";
  if (!tune.abc) {
    for (const part of [refs.play, refs.train, refs.score]) part.remove();
    return content;
  }
  refs.noScore.remove();
  const drawing = { abc: tune.abc, visual: null };
  waiting.set(refs.score, drawing);
  refs.play.addEventListener("click", () =>
    listen(refs.play, { scores: [clean(tune.abc)], visual: drawing.visual }),
  );
  if (!tune.id) refs.train.remove();
  refs.train.addEventListener("click", () => {
    // Le lecteur du bas couvrirait les boutons de l'entraînement.
    closeBottomPlayer();
    openTraining(tune);
  });
  return content;
}

export function drawScores(page) {
  for (const holder of page.querySelectorAll(".practice-paper")) {
    const drawing = waiting.get(holder);
    if (drawing) drawing.visual = drawScore(holder, drawing.abc);
  }
}

function drawScore(holder, abc) {
  const isLarge = hasLargeNotes();
  try {
    const bars = isLarge ? LARGE_BARS_PER_LINE : BARS_PER_LINE;
    return renderPlayableScore(holder, arrangeBars(abc, bars).replace(HEADINGS, ""), {
      staffwidth: isLarge ? LARGE_STAFF_WIDTH : STAFF_WIDTH,
      paddingtop: PADDING,
      paddingbottom: PADDING,
      paddingleft: PADDING,
      paddingright: PADDING,
    });
  } catch (error) {
    console.warn("Partition illisible", error);
    holder.textContent = "Impossible d’afficher la partition.";
    return null;
  }
}
