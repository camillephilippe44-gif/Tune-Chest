/** Recherche de l'onglet Ajouter : morceaux, artistes et disques. */
import { addOptions, setTextOrRemove } from "../../../shared/dom.js";
import { listProfileTunes, listSharedTunes } from "../other-musicians.js";
import { createTuneList } from "../results/list.js";
import { render } from "../templates.js";
import { isOldFormat } from "../the-session/update.js";
import { loadTunes, THE_SESSION } from "../tunes.js";
import { putUsualFirst } from "../versions/usual-version.js";
import { showDiscResults } from "./disc-results.js";
import { createDownload } from "./download.js";
import { searchRecords } from "./engine.js";
import { showFilterBar } from "./filter-bar.js";
import { showOnlineResults, stopOnlineSearch } from "./online-results.js";
import { acceptsRecord, getKeyFilter, hasFilters, keepOwned } from "./filters.js";

const TUNES_ONLY = "t";
const ARTISTS_ONLY = "a";
const DISCS_ONLY = "d";

let searchText = "";
export const getSearchText = () => searchText;
export function setSearchText(text) {
  searchText = text;
}

/** Morceaux des bases, des autres profils et des autres musiciens. */
export const loadAllTunes = async () => [
  ...(await loadTunes()),
  ...listProfileTunes(),
  ...listSharedTunes(refreshSearch),
];

/** Recherche affichée, relancée quand de nouveaux morceaux arrivent. */
let shownPanel = null;
export function refreshSearch() {
  if (shownPanel?.isShown()) shownPanel.run();
}

/**
 * `refs` : `search` (champ), `filters`, `sources`, `discs`, `results`. `getKind()` rend ce que l'on
 * cherche : tout, « t » morceaux, « a » artistes ou « d » disques. Rend `{ run, closeScore }`.
 */
export function mountSearch(refs, getKind) {
  const { heading, list: listElement, online } = render("results").refs;
  refs.results.replaceChildren(online, heading, listElement);
  let records = [];
  const list = createTuneList(listElement, () => records);
  const panel = { run, closeScore: list.closeScore, isShown: () => refs.search.isConnected };
  shownPanel = panel;
  showFilterBar(refs.filters, run);
  return panel;

  async function run() {
    setSearchText(refs.search.value);
    const query = searchText.trim();
    const tunes = await loadAllTunes();
    if (refs.search.value.trim() !== query) return;
    stopOnlineSearch(online);
    const isDownloaded = tunes.some(({ src }) => src === THE_SESSION);
    const isForTunes = ![ARTISTS_ONLY, DISCS_ONLY].includes(getKind());
    if (!isDownloaded && isForTunes) showOnlineResults(online, query);
    if (!tunes.length) {
      show([], createDownload("no-database", refreshSearch));
      return;
    }
    fillSources(refs.sources, tunes, run);
    const kind = getKind();
    if (kind === TUNES_ONLY || !query) refs.discs.replaceChildren();
    else showDiscResults(refs.discs, query, kind);
    if (kind === ARTISTS_ONLY || kind === DISCS_ONLY || (!query && !hasFilters())) {
      show([]);
      return;
    }
    const options = {
      source: getSource(refs.sources),
      accepts: hasFilters() && acceptsRecord,
      isWantedKey: getKeyFilter(),
      prepare: putUsualFirst,
    };
    const found = keepOwned(searchRecords(tunes, query, options));
    if (isDownloaded || found.length) show(found, createHeading(found.length));
    else show([], createDownload("no-database", refreshSearch));
  }

  function show(newRecords, headingContent = "") {
    records = newRecords;
    heading.replaceChildren(headingContent);
    list.draw();
  }
}

function createHeading(count) {
  const { content, refs } = render("results-heading");
  if (isOldFormat()) content.prepend(createDownload("old-database", refreshSearch));
  if (count) refs.nothing.remove();
  else refs.title.remove();
  setTextOrRemove(refs.count, count ? String(count) : "");
  return content;
}

const getSource = (container) => container.querySelector("select")?.value || "";

/** Choix de la base, s'il y en a plusieurs. */
function fillSources(container, tunes, onChange) {
  const sources = [...new Set(tunes.map(({ src }) => src))].sort();
  if (sources.length < 2 || container.querySelector("select")) return;
  const { content, refs } = render("sources");
  addOptions(
    refs.source,
    sources.map((source) => ({ value: source, label: source })),
  );
  refs.source.addEventListener("change", onChange);
  container.replaceChildren(content);
}
