/** Suites d'un musicien. */
import { displayTitle } from "../../../shared/legacy.js";
import { describeMusician } from "../../../shared/legacy-messages.js";
import { createGridMark } from "../../../shared/legacy-musicians.js";
import { categoryLabel } from "../../../shared/legacy-setlists.js";
import { hasGrid } from "../../../shared/legacy-tune.js";
import { importTunes } from "../importing/import-tunes.js";
import { createNote, render } from "../templates.js";
import { findKnownTune } from "./own-tunes.js";

export function showSets(container, context) {
  const { sets } = context.catalogue;
  if (sets.length) container.append(...sets.map((set) => createSet(set, context)));
  else container.append(createNote("Pas de suite."));
}

function createSet(set, { musician, catalogue, ownTunes }) {
  const { card, ...refs } = render("musician-set").refs;
  const tunes = set.ids.map((id) => catalogue.tunes.find((tune) => tune.id === id));
  const found = tunes.filter(Boolean);
  const gridCount = found.filter(hasGrid).length;
  refs.name.textContent = set.name;
  refs.category.textContent = categoryLabel(set.cat);
  refs.count.textContent = `${tunes.length} morceaux`;
  refs.grids.textContent =
    gridCount === tunes.length ? "🎸 grilles" : `🎸 ${gridCount}/${tunes.length}`;
  if (!gridCount) refs.grids.remove();
  tunes.forEach((tune, index) => {
    if (index) refs.tunes.append(" → ");
    refs.tunes.append(...describeTune(tune, ownTunes));
  });
  refs.tunes.normalize();
  refs.import.addEventListener("click", () => {
    importTunes(found, [set], describeMusician(musician.user_id, musician.pseudo));
  });
  return card;
}

/** « Titre 🎸 ✓ » ; `?` si le morceau n'est pas dans le catalogue. */
function describeTune(tune, ownTunes) {
  if (!tune) return ["?"];
  const parts = [displayTitle(tune.title)];
  if (hasGrid(tune)) {
    const { mark } = render("grid-mark").refs;
    mark.append(createGridMark(tune));
    parts.push(" ", mark);
  }
  if (findKnownTune(ownTunes, tune)) parts.push(" ✓");
  return parts;
}
