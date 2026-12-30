/** Morceau déplié : partition entière, lecture, import, grilles, histoire. */
import { setTextOrRemove } from "../../../shared/dom.js";
import { createSourceLabel } from "../../../shared/version-source/source-label.js";
import { getGrids } from "../../../bridges/common.js";
import { createTuneDiscsButton } from "../../../bridges/discography.js";
import { describeMusician } from "../../../bridges/messages.js";
import { isFilledGrid, openGridOf, playWrittenScore } from "../../../bridges/musicians.js";
import { hasGrid, renderPlayableScore, togglePlayback } from "../../../bridges/tune.js";
import { importGrids } from "../importing/import-grids.js";
import { importTunes } from "../importing/import-tunes.js";
import { listInfoChanges } from "../importing/info-changes.js";
import { openInfoDialog } from "../importing/info-dialog.js";
import { createNote, render } from "../templates.js";

export function createOpenTune(tune, ownTune, context) {
  const { content, refs } = render("open-musician-tune");
  const { musician, redraw } = context;
  const knownTune = ownTune && !ownTune.learn ? ownTune : null;
  const owner = describeMusician(musician.user_id, musician.pseudo);
  // La partition se dessine à la largeur de la page : il faut d'abord qu'elle y soit.
  requestAnimationFrame(() => drawScore(refs.score, tune));

  refs.play.addEventListener("click", () => {
    if (tune.abc) togglePlayback(refs.play, "■ Stop", () => playWrittenScore(tune.abc));
  });
  refs.import.textContent = ownTune ? "＋ Importer sa version" : "＋ Ajouter à mes morceaux";
  refs.import.addEventListener("click", () => importTunes([tune], [], owner));
  if (ownTune) refs.learn.remove();
  refs.learn.addEventListener("click", () => importTunes([{ ...tune, learn: true }], [], owner));
  if (!knownTune || !listInfoChanges(tune, knownTune).length) refs.importInfo.remove();
  refs.importInfo.addEventListener("click", () => {
    openInfoDialog({ tune, ownTune, owner, onDone: redraw });
  });
  fillGridButtons(refs, { tune, knownTune, owner, redraw });
  setTextOrRemove(refs.composer, tune.comp && `✍ ${tune.comp}`);
  const source = createSourceLabel(tune.vs);
  if (source) refs.source.append("Source de la version :", " ", source);
  else refs.source.remove();
  setTextOrRemove(refs.story, tune.hist && `📖 ${tune.hist}`);
  content.append(createTuneDiscsButton(tune));
  return content;
}

function drawScore(element, { abc }) {
  if (!element.isConnected) return;
  if (!abc) {
    element.replaceChildren(createNote("Pas de partition."));
    return;
  }
  try {
    renderPlayableScore(element, abc);
  } catch (error) {
    console.warn("Partition illisible", error);
  }
}

function fillGridButtons(refs, { tune, knownTune, owner, redraw }) {
  if (!hasGrid(tune)) {
    refs.grids.remove();
    return;
  }
  const count = getGrids(tune).filter(isFilledGrid).length;
  const grids = count > 1 ? "ses grilles" : "sa grille";
  refs.showGrid.textContent = `🎸 Voir ${count > 1 ? `ses ${count} grilles` : "sa grille"}`;
  refs.showGrid.addEventListener("click", () => openGridOf(tune));
  if (!knownTune) refs.importGrid.remove();
  refs.importGrid.textContent = `＋ Ajouter ${grids} à mon morceau`;
  refs.importGrid.addEventListener("click", () => {
    importGrids(tune, { owner, onDone: redraw });
  });
}
