/** Programme, ou un seul de ses sets, à réviser comme une setlist : un titre par morceau. */
import { saveData, stopPlayback } from "../../bridges/common.js";
import { practiseSetlist } from "../../bridges/practice.js";
import { openTraining } from "../../bridges/sets.js";
import { toPercent } from "./figure-speed.js";
import { listDanced } from "./model/danced.js";
import { getTempo } from "./model/tempos.js";
import { createTempoControl } from "./tempo-control.js";
import { render } from "./templates.js";
import { describeTimes, getItemTune } from "./model/items.js";
import { listPrograms } from "./model/programs.js";

const TUNE = "m";

/** `part` : `{ name, sets }` ; le lot partagé (`pool`) est celui du programme. */
function toSetlist({ id, sh, pool }, { name, sets }) {
  const items = sets.flatMap((set) =>
    set.figs.flatMap((figure, index) =>
      figure.items.filter(getItemTune).map((item) => ({
        k: TUNE,
        tid: item.id,
        nsub: [set.name, `Fig. ${index + 1}`, describeTimes(item), item.n]
          .filter(Boolean)
          .join(" · "),
      })),
    ),
  );
  return { id: `kelly-${id}`, name, items, sh, pool };
}

/** Les morceaux sans partition ne sont que des titres : rien à réviser. Rend `false` si tout manque. */
export function practisePart(program, part, options) {
  const setlist = toSetlist(program, part);
  if (!setlist.items.length) return false;
  practiseSetlist(setlist, options);
  return true;
}

/** Programmes à réviser, le plus récent d'abord. */
export const listPracticeSetlists = () =>
  [...listPrograms()]
    .reverse()
    .map((program) => toSetlist(program, program))
    .filter(({ items }) => items.length);

/** Tout le set d'un trait, comme au céilí ; `onTempo` : le tempo d'une figure a changé. */
export function playLikeCeilidh(set, onTempo) {
  const pieces = listDanced(set).map(({ tune, figure, number, turns, family, tempo }) => ({
    tune,
    figure,
    turns,
    figureName: `Fig. ${number}`,
    abc: tune.abc,
    lastAbc: tune.abc,
    speed: toPercent(tempo, family),
    family,
  }));
  pieces.forEach((piece, index) => {
    if (piece.figure === pieces[index - 1]?.figure) return;
    piece.heading = createHeading(set, piece, { pieces, onTempo });
  });
  openTraining(set.name, pieces);
}

/** « Fig. 1 · reel » et son tempo ; le changer arrête la lecture, qui repartira avec. */
function createHeading(set, { figure, figureName }, { pieces, onTempo }) {
  const { refs } = render("danced-heading");
  refs.name.textContent = `${figureName} · ${figure.r}`;
  refs.tempo.replaceWith(
    createTempoControl(figure, set.name, () => {
      stopPlayback();
      for (const piece of pieces.filter((one) => one.figure === figure)) {
        piece.speed = toPercent(getTempo(figure, set.name), piece.family);
      }
      saveData();
      onTempo();
    }),
  );
  return refs.heading;
}
