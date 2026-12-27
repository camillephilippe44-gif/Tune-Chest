/** Suite d'un autre musicien, montrée comme les miennes avant de l'importer. */
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { displayTitle, stopPlayback } from "../../bridges/common.js";
import { createTuneDiscsButton } from "../../bridges/discography.js";
import { createGridMark } from "../../bridges/musicians.js";
import { getRhythmColor, hasGrid } from "../../bridges/tune.js";
import { getKeyLabel } from "../../shared/music/tune-keys.js";
import { toggle } from "./card-state.js";
import { getCategoryLabel } from "./category.js";
import { openSetTraining, playOpenings, playWholeTune } from "./playback.js";
import { drawTuneScore } from "./set-tune.js";
import { render } from "./templates.js";
import { showViewer } from "./viewer.js";
import { describeMissing } from "./visibility.js";

/**
 * Ajoute la carte à `container`. `tunes` : les morceaux de son catalogue, vides s'ils y manquent.
 * `state` : `{ isOpen, fullScores }`, gardé pendant la visite. `isOwned(tune)` : je l'ai déjà ;
 * `isKnown` : j'ai déjà une suite avec les mêmes morceaux.
 */
export function showVisitedSet(container, visited) {
  let current = createCard(visited, redraw);
  container.append(current.card);
  drawScores(current);

  function redraw() {
    const next = createCard(visited, redraw);
    current.card.replaceWith(next.card);
    current = next;
    drawScores(current);
  }
}

/** Les partitions ne se dessinent bien qu'une fois la carte dans la page. */
function drawScores({ scoreDrawings }) {
  for (const drawScore of scoreDrawings) drawScore();
}

function createCard(visited, redraw) {
  const { set, tunes, state, isOwned, isKnown, onImport } = visited;
  const { card, ...refs } = render("set").refs;
  const found = tunes.filter(Boolean);
  const scoreDrawings = [];
  for (const element of [refs.check, refs.number, refs.lock, refs.learning]) element.remove();
  setCssVariables(card, { "--rc": getRhythmColor(set.cat) });
  refs.name.textContent = set.name;
  const barCount = found.reduce((total, { bars }) => total + (bars || 0), 0);
  refs.meta.textContent = `${getCategoryLabel(set.cat)} · ${barCount} mes.`;
  refs.tunes.append(...tunes.map((tune, index) => createTuneName(tune, index, isOwned)));
  refs.contexts.remove();
  fillButtons(refs, { set, found, state, redraw });
  if (state.isOpen) {
    const { details, list, train, grids } = render("visited-set-details").refs;
    grids.addEventListener("click", () => showViewer({ set, tunes: found }, "grids"));
    if (!found.some(hasGrid)) grids.remove();
    train.addEventListener("click", () => openSetTraining(set, found));
    if (!found.some(({ abc }) => abc)) train.parentElement.remove();
    const showTune = (tune, index) => createTune(tune, index, { state, redraw, scoreDrawings });
    list.replaceWith(...tunes.map(showTune));
    card.append(details);
  }
  const { row, button, missing, known } = render("visited-set-import").refs;
  button.addEventListener("click", () => onImport(found));
  if (!isKnown) known.remove();
  setTextOrRemove(missing, describeMissing(set.hid));
  card.append(missing, row);
  return { card, scoreDrawings };
}

/** « 1 Titre Ré majeur 🎸 ✓ » ; `?` si le morceau n'est pas dans son catalogue. */
function createTuneName(tune, index, isOwned) {
  const { row, ...refs } = render("set-tune-name").refs;
  refs.position.textContent = index + 1;
  refs.learning.remove();
  refs.title.textContent = tune ? displayTitle(tune.title) : "?";
  setTextOrRemove(refs.key, tune?.key && tune.key !== "?" ? getKeyLabel(tune) : "");
  if (!tune) return row;
  const { grid, owned } = render("visited-tune-marks").refs;
  if (hasGrid(tune)) {
    grid.append(createGridMark(tune));
    row.append(grid);
  }
  if (isOwned(tune)) row.append(owned);
  return row;
}

function fillButtons(refs, { set, found, state, redraw }) {
  const toggleDetails = () => {
    stopPlayback();
    state.isOpen = !state.isOpen;
    redraw();
  };
  refs.unfold.addEventListener("click", toggleDetails);
  refs.toggle.addEventListener("click", toggleDetails);
  refs.toggle.classList.toggle("p", state.isOpen);
  refs.toggle.textContent = state.isOpen ? "▴" : "▾";
  refs.toggle.setAttribute("aria-label", state.isOpen ? "Réduire" : "Détails");
  if (!found.some(({ abc }) => abc)) {
    for (const button of [refs.reminder, refs.open, refs.practice]) button.remove();
    return;
  }
  refs.reminder.addEventListener("click", () => playOpenings(found));
  refs.open.addEventListener("click", () => showViewer({ set, tunes: found }));
  refs.practice.addEventListener("click", () => openSetTraining(set, found));
}

/** Partition d'un morceau : le début, ou l'entière quand on la touche. */
function createTune(tune, index, { state, redraw, scoreDrawings }) {
  const { content, refs } = render("set-tune");
  const isFull = state.fullScores.has(index);
  refs.ending.remove();
  refs.position.textContent = index + 1;
  refs.title.textContent = tune ? displayTitle(tune.title) : "?";
  if (!tune?.abc) {
    for (const element of [refs.play, refs.score, refs.arrow]) element.remove();
    return content;
  }
  const toggleScore = (event) => {
    if (event.target.closest(".abcsw")) return;
    toggle(state.fullScores, index);
    redraw();
  };
  if (isFull) content.append(createTuneDiscsButton(tune));
  refs.arrow.textContent = isFull ? "▴" : "▾";
  refs.toggle.addEventListener("click", toggleScore);
  refs.score.addEventListener("click", toggleScore);
  refs.play.addEventListener("click", () => playWholeTune(tune));
  scoreDrawings.push(() => drawTuneScore(refs.score, tune, isFull));
  return content;
}
