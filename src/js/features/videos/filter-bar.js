/** Recherche, tri et filtres au-dessus des vidéos : en ligne, filmées, importées, mises de côté. */
import { addOptions, selectValue } from "../../shared/dom.js";
import { listLessons } from "../../bridges/videos.js";
import {
  ALL,
  countKinds,
  FILMED,
  IMPORTED,
  isFiltering,
  matchesFilters,
  NO_FILTERS,
  ONLINE,
  sortVideos,
  STARRED,
} from "./list-filters.js";
import { render } from "./templates.js";

const FEWEST_VIDEOS = 2;
const LABELS = {
  [ALL]: "Toutes",
  [STARRED]: "⭐ De côté",
  [ONLINE]: "🔗 En ligne",
  [FILMED]: "🎥 Filmées",
  [IMPORTED]: "📂 Importées",
};

/** Choix gardés jusqu'à la fermeture de l'appli. */
let filters = { ...NO_FILTERS };
let order = "recent";

export const forgetFilters = () => {
  filters = { ...NO_FILTERS };
};

/**
 * `videos` : `[{ name, t, kind, lesson, isStarred(), card }]` ; `list` : l'élément qui reçoit les
 * cartes. Rend `{ element, refresh }` ; `refresh` est à appeler quand une étoile a changé.
 */
export function createFilterBar(videos, list) {
  if (videos.length < FEWEST_VIDEOS) forgetFilters();
  const { bar, ...refs } = render("filter-bar").refs;
  mountLessons();
  refs.text.value = filters.text;
  refs.order.value = order;
  refs.text.addEventListener("input", () => change({ text: refs.text.value.trim() }));
  refs.lesson.addEventListener("change", () => change({ lesson: refs.lesson.value }));
  refs.order.addEventListener("change", () => {
    order = refs.order.value;
    placeCards();
  });
  refs.clear.addEventListener("click", () => {
    refs.text.value = "";
    refs.lesson.value = "";
    change(NO_FILTERS);
  });
  placeCards();
  refresh();
  return { element: videos.length < FEWEST_VIDEOS ? "" : bar, refresh };

  function mountLessons() {
    const used = new Set(videos.map(({ lesson }) => lesson).filter(Boolean));
    const lessons = listLessons().filter(({ value }) => used.has(value));
    addOptions(refs.lesson, lessons);
    refs.lesson.hidden = !lessons.length;
    selectValue(refs.lesson, filters.lesson);
    filters.lesson = refs.lesson.value;
  }
  function change(changes) {
    filters = { ...filters, ...changes };
    refresh();
  }
  function placeCards() {
    list.append(...sortVideos(videos, order).map(({ card }) => card));
  }
  /** Les cartes sont cachées, pas refaites : la vidéo en cours continue. */
  function refresh() {
    const kinds = countKinds(videos);
    if (!kinds.some(({ kind }) => kind === filters.kind)) filters.kind = ALL;
    refs.kinds.replaceChildren(...kinds.map(createChip));
    const shown = videos.filter((video) => matchesFilters(video, filters));
    for (const video of videos) video.card.hidden = !shown.includes(video);
    refs.result.hidden = !isFiltering(filters);
    refs.count.textContent = shown.length ? `${shown.length} / ${videos.length}` : "";
    refs.nothing.hidden = shown.length > 0;
  }
  function createChip({ kind, count }) {
    const { chip, name, number } = render("filter-chip").refs;
    const isOn = kind === filters.kind;
    name.textContent = LABELS[kind];
    number.textContent = count;
    chip.classList.toggle("on", isOn);
    chip.setAttribute("aria-pressed", isOn);
    chip.addEventListener("click", () => change({ kind }));
    return chip;
  }
}
