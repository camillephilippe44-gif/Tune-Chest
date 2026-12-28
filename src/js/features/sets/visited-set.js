/** Suite d'un autre musicien, montrée comme les miennes : avant de l'importer, ou à apprendre. */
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
 * Ajoute la carte à `container`, avant de l'importer. `tunes` : les morceaux de son catalogue, vides
 * s'ils y manquent. `state` : `{ isOpen, fullScores }`, gardé pendant la visite. `isOwned(tune)` et
 * `isToLearn(tune)` : je l'ai déjà ; `isKnown` et `isLearning` : la suite, chez moi ou à apprendre.
 */
export function showVisitedSet(container, visited) {
  const { set, tunes, isOwned, isToLearn, onImport, onImportTune } = visited;
  const getMark = (tune) => (isOwned(tune) && "owned") || (isToLearn(tune) && "learning") || "";
  showReadOnlySet(container, {
    ...visited,
    createMark: (tune) => getMark(tune) && render("visited-tune-marks").refs[getMark(tune)],
    createTuneButton(tune) {
      if (getMark(tune)) return "";
      const { button } = render("visited-tune-import").refs;
      button.addEventListener("click", () => onImportTune(tune));
      return button;
    },
    createFooter() {
      const { row, button, missing, known, learning } = render("visited-set-import").refs;
      button.addEventListener("click", () => onImport(tunes.filter(Boolean)));
      if (!visited.isKnown) known.remove();
      if (visited.isKnown || !visited.isLearning) learning.remove();
      setTextOrRemove(missing, describeMissing(set.hid));
      return [missing, row];
    },
  });
}

/**
 * Carte d'une suite que l'on ne modifie pas ; rend une fonction qui la redessine.
 * `createMark(tune)` : à côté du titre ; `createTuneButton(tune)` : à côté du morceau déplié ;
 * `createFooter()` : bas de la carte ; `describe()` : texte sous les morceaux.
 */
export function showReadOnlySet(container, visited) {
  let current = createCard(visited, redraw);
  container.append(current.card);
  drawScores(current);
  return redraw;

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
  const { set, tunes, state, createMark, createTuneButton, createFooter, describe } = visited;
  const { card, ...refs } = render("set").refs;
  const found = tunes.filter(Boolean);
  const scoreDrawings = [];
  for (const element of [refs.check, refs.number, refs.lock, refs.learning]) element.remove();
  setCssVariables(card, { "--rc": getRhythmColor(set.cat) });
  refs.name.textContent = set.name;
  const barCount = found.reduce((total, { bars }) => total + (bars || 0), 0);
  refs.meta.textContent = `${getCategoryLabel(set.cat)} · ${barCount} mes.`;
  refs.tunes.append(...tunes.map((tune, index) => createTuneName(tune, index, createMark)));
  setTextOrRemove(refs.contexts, describe?.());
  fillButtons(refs, { set, found, state, redraw });
  if (state.isOpen) {
    const { details, list, train, grids } = render("visited-set-details").refs;
    grids.addEventListener("click", () => showViewer({ set, tunes: found }, "grids"));
    if (!found.some(hasGrid)) grids.remove();
    train.addEventListener("click", () => openSetTraining(set, found));
    if (!found.some(({ abc }) => abc)) train.parentElement.remove();
    const context = { state, redraw, scoreDrawings, createTuneButton };
    const showTune = (tune, index) => createTune(tune, index, context);
    list.replaceWith(...tunes.map(showTune));
    card.append(details);
  }
  card.append(...createFooter());
  return { card, scoreDrawings };
}

/** « 1 Titre Ré majeur 🎸 ✓ » ; `?` si le morceau n'est pas dans son catalogue. */
function createTuneName(tune, index, createMark) {
  const { row, ...refs } = render("set-tune-name").refs;
  refs.position.textContent = index + 1;
  refs.learning.remove();
  refs.title.textContent = tune ? displayTitle(tune.title) : "?";
  setTextOrRemove(refs.key, tune?.key && tune.key !== "?" ? getKeyLabel(tune) : "");
  if (!tune) return row;
  const { grid } = render("visited-tune-marks").refs;
  if (hasGrid(tune)) {
    grid.append(createGridMark(tune));
    row.append(grid);
  }
  row.append(createMark(tune));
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
function createTune(tune, index, { state, redraw, scoreDrawings, createTuneButton }) {
  const { content, refs } = render("set-tune");
  const isFull = state.fullScores.has(index);
  refs.ending.remove();
  refs.position.textContent = index + 1;
  refs.title.textContent = tune ? displayTitle(tune.title) : "?";
  if (tune) refs.row.append(createTuneButton(tune));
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
