/** « Grilles à vérifier » : les morceaux marqués par le créateur, pour les accompagnateurs. */
import { displayTitle, stopPlayback } from "../../bridges/common.js";
import { openDialog, setTextOrRemove } from "../../shared/dom.js";
import { listAllTunes } from "../../shared/ceilidh-tunes.js";
import { createWatch } from "../../shared/score-view/tune-opening.js";
import { getGridNote, listGridChecks } from "./model/grid-check.js";
import { describePlace, isSameTune } from "./model/repeats.js";
import { playScores } from "./play-scores.js";
import { render } from "./templates.js";
import { createExtras, mountGrids } from "./tune-extras.js";

/** `part` : un programme, ou un seul set. */
export function openGridChecks(part, onClose) {
  const { refs } = render("grid-checks");
  const close = openDialog(refs.dialog, () => {
    stopPlayback();
    onClose();
  });
  refs.close.addEventListener("click", close);
  const watch = createWatch();
  const draw = () =>
    refs.list.replaceChildren(
      ...listGridChecks(part).map((place) => createRow(place, { watch, onChange: draw })),
    );
  draw();
}

function createRow(place, { watch, onChange }) {
  const { tune, item } = place;
  const { refs } = render("grid-check");
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = [tune.key, describePlace(place)].filter(Boolean).join(" · ");
  setTextOrRemove(refs.note, getGridNote(item));
  refs.play.disabled = !tune.abc;
  refs.play.addEventListener("click", () => playScores(refs.play, [tune.abc]));
  refs.extras.replaceWith(createExtras(tune, { watch, onChange }));
  // Le programme montre la grille de son créateur ; la mienne est dans mon morceau.
  const own = listAllTunes().find((other) => isSameTune(other, tune));
  if (!own || own === tune) refs.mine.remove();
  else {
    mountGrids(refs.mine, own, onChange);
    refs.mine.prepend("Ma grille : ");
  }
  return refs.row;
}
