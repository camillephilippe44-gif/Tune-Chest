/** Une piste détectée : écouter, choisir le bon morceau, dire qui joue. */
import { addOptions, selectValue } from "../../../../shared/dom.js";
import { notify, playTunes, renderScore, stopPlayback } from "../../../../bridges/common.js";
import { getOpeningBars, renderPreview } from "../../../../bridges/tune.js";
import { removeWrittenChords } from "../../../../shared/music/written-chords.js";
import { rememberDrawnScore } from "../../../../shared/score-view/drawn-scores.js";
import { formatDuration } from "../../format.js";
import { UNKNOWN } from "../segments.js";
import { replaceTitle, transcribePassage } from "../transcription.js";
import { pickTune } from "../tune-picker.js";
import { findDatabaseAbc } from "./database-score.js";
import { render } from "./templates.js";

const PICK = "__pick";
const NEW = "__new";
const COMPARE_LABEL = "🎼 ▶ Morceau proposé";

/**
 * Rend `{ element, readChoice() }`. `review` : `{ recording, listen(seconde), pauseAudio(),
 * onChange() }`.
 */
export function createTrackCard(track, review) {
  const { refs } = render("track");
  const state = { track, refs, review, abc: undefined };
  const link = (review.recording.links || []).find(({ a }) => a === track.a);

  refs.listen.textContent = `▶ ${formatDuration(track.a)}`;
  refs.length.textContent = formatDuration(track.b - track.a);
  if (track.lab !== UNKNOWN) refs.uncertain.remove();
  refs.who.value = link?.who || "";
  fillChoices(refs.tune, track.c, link?.k);
  refs.isKept.checked = Boolean(link) || (track.lab !== UNKNOWN && track.c.length > 0);
  mountTrack(state);
  showChoice(state);
  return { element: refs.card, readChoice: () => readChoice(state) };
}

function fillChoices(select, candidates, chosenKey) {
  const special = [...select.options];
  select.replaceChildren();
  addOptions(
    select,
    candidates.map(({ k, title, p }) => ({ value: k, label: `${title} · ${p} %` })),
  );
  select.append(...special);
  select.value = candidates.length ? candidates[0].k : "";
  if (chosenKey) selectValue(select, chosenKey);
}

function mountTrack(state) {
  const { refs, review, track } = state;
  let previous = refs.tune.value;
  refs.tune.addEventListener("change", async () => {
    if (refs.tune.value === PICK && !(await pickOther(state))) {
      refs.tune.value = previous;
      return;
    }
    previous = refs.tune.value;
    const isNew = previous === NEW;
    refs.isKept.checked = Boolean(isNew ? refs.newTitle.value.trim() : previous);
    showChoice(state);
    if (isNew) refs.newTitle.focus();
    review.onChange();
  });
  refs.newTitle.addEventListener("input", () => {
    refs.isKept.checked = Boolean(refs.newTitle.value.trim());
    review.onChange();
  });
  refs.isKept.addEventListener("change", review.onChange);
  refs.listen.addEventListener("click", () => review.listen(track.a));
  refs.compare.addEventListener("click", () => toggleComparison(state));
  refs.togglePreview.addEventListener("click", () => togglePreview(state));
}

/** Morceau cherché par son nom : il rejoint les propositions. Rend `false` si rien n'est choisi. */
async function pickOther({ refs, track }) {
  const entry = await pickTune();
  if (!entry) return false;
  if (!track.c.some(({ k }) => k === entry.k)) {
    track.c.unshift({ k: entry.k, title: entry.title, p: 100, pick: 1 });
    refs.tune.prepend(new Option(`${entry.title} · choisi`, entry.k));
  }
  refs.tune.value = entry.k;
  return true;
}

function showChoice({ refs }) {
  const { value } = refs.tune;
  const isNew = value === NEW;
  stopComparison(refs);
  refs.comparing.hidden = isNew || !value;
  refs.newTitle.hidden = !isNew;
  refs.togglePreview.hidden = !isNew;
  refs.preview.hidden = true;
}

function readChoice({ refs, track, abc }) {
  const { value } = refs.tune;
  const isNew = value === NEW;
  const known = track.c.find(({ k }) => k === value);
  const title = isNew ? refs.newTitle.value.trim() : known?.title;
  if (!refs.isKept.checked || !title) return null;
  const who = refs.who.value.trim();
  const passage = { a: track.a, b: track.b, title, ...(who ? { who } : {}) };
  return isNew ? { ...passage, isNew, abc } : { ...passage, k: value };
}

// Écouter le morceau proposé, à côté de l'enregistrement
async function toggleComparison({ refs, review }) {
  if (refs.compare.classList.contains("on")) {
    stopPlayback();
    stopComparison(refs);
    return;
  }
  const abc = await findDatabaseAbc(refs.tune.value);
  if (!abc) {
    notify("Pas de partition pour ce morceau.");
    return;
  }
  review.pauseAudio();
  review.stopComparisons();
  refs.opening.hidden = false;
  renderPreview(refs.opening, getOpeningBars(abc));
  playTunes([removeWrittenChords(abc)]);
  refs.compare.classList.add("on");
  refs.compare.textContent = "■ Arrêter";
}

export function stopComparison({ compare, opening }) {
  compare.classList.remove("on");
  compare.textContent = COMPARE_LABEL;
  opening.hidden = true;
}

// Partition tirée de l'enregistrement, pour un nouveau morceau
async function togglePreview(state) {
  const { refs, review, track } = state;
  const isOpen = !refs.preview.hidden;
  refs.preview.hidden = isOpen;
  if (isOpen) return;
  if (state.abc === undefined) {
    refs.preview.textContent = "🎼 Transcription…";
    state.abc = await transcribePassage(review.recording, track);
  }
  if (!state.abc) {
    refs.preview.textContent =
      "Pas assez de notes nettes sur cette piste pour en tirer une partition.";
    return;
  }
  const { content, refs: preview } = render("preview");
  refs.preview.replaceChildren(content);
  const title = refs.newTitle.value.trim();
  rememberDrawnScore(preview.score, { playedAbc: removeWrittenChords(state.abc) });
  renderScore(preview.score, title ? replaceTitle(state.abc, title) : state.abc);
  preview.playScore.addEventListener("click", () => {
    review.pauseAudio();
    playTunes([removeWrittenChords(state.abc)]);
  });
  preview.playAudio.addEventListener("click", () => review.listen(track.a));
  preview.stop.addEventListener("click", () => {
    review.pauseAudio();
    stopPlayback();
  });
}
