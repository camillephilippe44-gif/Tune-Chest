/** « Doublons possibles » : écouter les deux versions, puis en garder une, ou les deux. */
import { openDialog } from "../../shared/dom.js";
import {
  confirmAction,
  displayTitle,
  getActiveTab,
  getData,
  getTunes,
  openTab,
  saveData,
  stopPlayback,
} from "../../bridges/common.js";
import { declareDeletions, playPreview, togglePlayback } from "../../bridges/tune.js";
import { createWatch, mountOpening } from "../../shared/score-view/tune-opening.js";
import { completeWith, findDuplicates, keepBoth } from "./model.js";
import { render } from "./templates.js";
import { countUses, replaceEverywhere } from "./uses.js";

export function openDuplicates() {
  const { refs } = render("duplicates-dialog");
  let hasChanged = false;
  const close = openDialog(refs.dialog, () => {
    stopPlayback();
    // L’écran derrière montrait peut-être un morceau supprimé.
    if (hasChanged) openTab(getActiveTab());
  });
  refs.close.addEventListener("click", close);
  const watch = createWatch();

  const draw = () => {
    stopPlayback();
    const pairs = findDuplicates(getTunes());
    refs.count.textContent = `Doublons possibles : ${pairs.length}`;
    refs.none.hidden = pairs.length > 0;
    refs.hint.hidden = !pairs.length;
    refs.list.replaceChildren(...pairs.map((pair) => createPair(pair, watch, redraw)));
  };
  const redraw = () => {
    hasChanged = true;
    draw();
  };
  draw();
}

function createPair([first, second], watch, redraw) {
  const { refs } = render("duplicates-pair");
  const create = (tune, other) =>
    createVersion(tune, watch, async () => {
      if (await keepOne(tune, other)) redraw();
    });
  refs.versions.replaceWith(create(first, second), create(second, first));
  refs.both.addEventListener("click", () => {
    keepBoth(first, second);
    saveData();
    redraw();
  });
  return refs.pair;
}

function createVersion(tune, watch, onKeep) {
  const { refs } = render("duplicates-version");
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = describe(tune);
  refs.uses.textContent = describeUses(tune);
  refs.play.disabled = !tune.abc;
  refs.play.addEventListener("click", () =>
    togglePlayback(refs.play, "■", () => playPreview(tune)),
  );
  if (tune.abc) mountOpening({ ...refs, holder: refs.version }, tune, watch);
  else refs.toggle.remove();
  refs.keep.addEventListener("click", onKeep);
  return refs.version;
}

/** La question laisse un bandeau « Annuler », qui remet aussi les suites et les programmes. */
async function keepOne(kept, removed) {
  if (!(await confirmAction(`Supprimer le morceau « ${removed.title} » ?`))) return false;
  completeWith(kept, removed);
  replaceEverywhere(removed, kept);
  declareDeletions(1);
  getData().tunes = getTunes().filter((tune) => tune !== removed);
  saveData();
  return true;
}

const describe = ({ rhythm, key, bars, parts, src: source, draft }) =>
  [
    rhythm,
    key,
    bars && `${bars} mes.`,
    parts && `${parts} parties`,
    /thesession/i.test(source) && "The Session",
    draft && "brouillon",
  ]
    .filter(Boolean)
    .join(" · ");

function describeUses(tune) {
  const { sets, figures, setlists } = countUses(tune);
  const uses = [
    sets && `suites : ${sets}`,
    figures && `céilí : ${figures}`,
    setlists && `setlists : ${setlists}`,
  ].filter(Boolean);
  return uses.join(" · ") || "joué nulle part pour l’instant";
}
