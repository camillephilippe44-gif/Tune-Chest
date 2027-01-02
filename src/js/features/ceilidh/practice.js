/** Programme, ou un seul de ses sets, à réviser comme une setlist : un titre par morceau. */
import { practiseSetlist } from "../../bridges/practice.js";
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
