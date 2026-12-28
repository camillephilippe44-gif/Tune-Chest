/** Une piste détectée : écouter, choisir le bon morceau, dire qui joue. */
import { addOptions, selectValue } from "../../../../shared/dom.js";
import {
  findTune,
  notify,
  playTunes,
  renderScore,
  stopPlayback,
} from "../../../../bridges/common.js";
import { getOpeningBars, renderPreview } from "../../../../bridges/tune.js";
import { removeWrittenChords } from "../../../../shared/music/written-chords.js";
import { rememberDrawnScore } from "../../../../shared/score-view/drawn-scores.js";
import { formatDuration } from "../../format.js";
import { UNKNOWN } from "../segments.js";
import { writeInKey } from "../add-tune.js";
import { replaceTitle, transcribePassage } from "../transcription.js";
import { pickTune } from "../tune-picker.js";
import { createDestination } from "./destination.js";
import { render } from "./templates.js";

const PICK = "__pick";
const NEW = "__new";
const COMPARE_LABEL = "🎼 ▶ Morceau proposé";

/**
 * Rend `{ element, readChoice() }`. `review` : `{ recording, findEntry(clé), listen(seconde),
 * pauseAudio(), onChange() }`.
 */
export function createTrackCard(track, review) {
  const { refs } = render("track");
  const state = { track, refs, review, abc: undefined };
  state.destination = createDestination(review.recording, track, () => stopTune(state));
  refs.destination.replaceWith(state.destination.element);
  const link = (review.recording.links || []).find(({ a }) => a === track.a);

  refs.listen.textContent = `▶ ${formatDuration(track.a)}`;
  refs.length.textContent = formatDuration(track.b - track.a);
  if (track.lab !== UNKNOWN) refs.uncertain.remove();
  refs.who.value = link?.who || "";
  fillChoices(refs.tune, track.c, link?.k);
  refs.isKept.checked = Boolean(link) || (track.lab !== UNKNOWN && track.c.length > 0);
  mountTrack(state);
  showChoice(state, findTune(link?.tid)?.key);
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
    const choice = refs.tune.selectedOptions[0];
    showChoice(state).then(() => {
      // Choisi par son nom : personne n’a encore écouté dans quelle tonalité il est joué.
      if (choice.dataset.picked) state.destination.hear();
    });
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
    const option = new Option(`${entry.title} · choisi`, entry.k);
    option.dataset.picked = "1";
    refs.tune.prepend(option);
  }
  refs.tune.value = entry.k;
  return true;
}

/** `chosenKey` : tonalité du morceau déjà validé pour cette piste. */
async function showChoice({ refs, review, track, destination }, chosenKey) {
  const { value } = refs.tune;
  const isNew = value === NEW;
  stopComparison(refs);
  refs.comparing.hidden = isNew || !value;
  refs.newTitle.hidden = !isNew;
  refs.togglePreview.hidden = !isNew;
  refs.preview.hidden = true;
  destination.hide();
  const entry = !isNew && value ? await review.findEntry(value) : null;
  if (refs.tune.value !== value) return;
  destination.show(
    entry,
    track.c.find(({ k }) => k === value),
    chosenKey,
  );
}

/** Le morceau proposé doit être réécouté dans sa nouvelle tonalité. */
function stopTune({ refs }) {
  if (!refs.compare.classList.contains("on")) return;
  stopPlayback();
  stopComparison(refs);
}

function readChoice({ refs, track, abc, destination }) {
  const { value } = refs.tune;
  const isNew = value === NEW;
  const known = track.c.find(({ k }) => k === value);
  const title = isNew ? refs.newTitle.value.trim() : known?.title;
  if (!refs.isKept.checked || !title) return null;
  const who = refs.who.value.trim();
  const passage = { a: track.a, b: track.b, title, ...(who ? { who } : {}) };
  return isNew ? { ...passage, isNew, abc } : { ...passage, k: value, ...destination.read() };
}

// Écouter le morceau proposé, à côté de l'enregistrement
async function toggleComparison(state) {
  const { refs, review } = state;
  if (refs.compare.classList.contains("on")) {
    stopTune(state);
    return;
  }
  const abc = await findChosenAbc(state);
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

/** Partition du morceau proposé, dans la tonalité choisie. */
async function findChosenAbc({ refs, review, destination }) {
  const entry = await review.findEntry(refs.tune.value);
  if (!entry?.abc) return null;
  try {
    return writeInKey(entry, destination.read().key || entry.key);
  } catch (error) {
    notify(error.message);
    return entry.abc;
  }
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
