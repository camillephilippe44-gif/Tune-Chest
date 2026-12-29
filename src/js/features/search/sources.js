/**
 * Où chercher : chaque source rend ses résultats, `[{ label, detail, open }]`.
 * `open` affiche l'élément trouvé dans son écran.
 */
import { openTuneCard } from "../../bridges/catalog.js";
import {
  canUseBandSpace,
  displayTitle,
  formatLongDay,
  formatShortDay,
  getBands,
  getBandSetName,
  getHelpSections,
  getSetlists,
  getSets,
  getSongs,
  getTunes,
  openBandAgenda,
  openBandSetlist,
  openBandSets,
  openBandTunes,
  openHelp,
  openSet,
  openSetlist,
  openSong,
  translate,
} from "../../bridges/common.js";
import { anyMatches, findSnippet, joinDetails, matches } from "./matching.js";

const MAX_RESULTS = 30;

const SOURCES = [
  { heading: "🎶 Morceaux", search: searchTunes },
  { heading: "📑 Suites", search: searchSets },
  { heading: "🎵 Chansons", search: searchSongs },
  { heading: "🎤 Setlists", search: searchSetlists, bandOnly: true },
  { heading: "👥 Groupe", search: searchBands, bandOnly: true },
  { heading: "💡 Aide", search: searchHelp },
];

/** Rend les groupes qui ont des résultats : `[{ heading, results }]`. */
export function searchEverywhere(query, typedText) {
  return SOURCES.filter((source) => !source.bandOnly || canUseBandSpace())
    .map(({ heading, search }) => ({
      heading,
      results: search(query, typedText).slice(0, MAX_RESULTS),
    }))
    .filter((group) => group.results.length);
}

function searchTunes(query) {
  return getTunes()
    .filter((tune) => anyMatches([tune.title, ...(tune.alt || []), tune.comp], query))
    .map((tune) => ({
      label: displayTitle(tune.title),
      detail: joinDetails(tune.rhythm, tune.key),
      open: () => openTuneCard(tune),
    }));
}

function searchSets(query) {
  return getSets()
    .map((set, index) => ({ set, index }))
    .filter(({ set }) => matches(set.name, query))
    .map(({ set, index }) => ({
      label: set.name,
      detail: `${(set.ids || []).length} ${translate("morceaux")}`,
      open: () => openSet(index),
    }));
}

/** Mes chansons, puis celles de mes groupes (avec le nom du groupe). */
function searchSongs(query) {
  const mine = getSongs().map((song) => ({ song, bandLabel: "" }));
  const shared = getBands().flatMap((band) =>
    (band.songs || []).map((song) => ({ song, bandLabel: `👥 ${band.name || ""}` })),
  );
  return [...mine, ...shared]
    .filter(({ song }) => anyMatches([song.title, song.sub, song.text], query))
    .map(({ song, bandLabel }) => ({
      label: song.title,
      detail: joinDetails(bandLabel, describeSong(song, query)),
      open: () => openSong(song),
    }));
}

/** Trouvée par ses paroles : on montre le passage ; sinon, son sous-titre. */
function describeSong(song, query) {
  const foundInLyrics = !matches(song.title, query) && matches(song.text, query);
  return foundInLyrics ? `« ${findSnippet(song.text, query)} »` : song.sub || "";
}

function searchSetlists(query) {
  return getSetlists()
    .map((setlist, index) => ({ setlist, index }))
    .filter(({ setlist }) => anyMatches([setlist.name, setlist.lieu], query))
    .map(({ setlist, index }) => ({
      label: setlist.name,
      detail: joinDetails(setlist.date, setlist.lieu),
      open: () => openSetlist(index),
    }));
}

function searchBands(query) {
  return getBands().flatMap((band, index) => [
    ...searchBandSets(band, index, query),
    ...searchBandTunes(band, index, query),
    ...searchBandEvents(band, index, query),
    ...searchBandSetlists(band, index, query),
  ]);
}

function searchBandSetlists(band, bandIndex, query) {
  return (band.sls || [])
    .filter(({ name, lieu }) => anyMatches([name, lieu], query))
    .map(({ id, name, date }) => ({
      label: name,
      detail: joinDetails(`📋 ${translate("Setlist")} · ${band.name || ""}`, date),
      open: () => openBandSetlist(bandIndex, id),
    }));
}

function searchBandSets(band, bandIndex, query) {
  return (band.zs || [])
    .map((set) => getBandSetName(band, set))
    .filter((name) => matches(name, query))
    .map((name) => ({
      label: name,
      detail: `🎤 ${translate("Suite")} · ${band.name || ""}`,
      open: () => openBandSets(bandIndex),
    }));
}

function searchBandTunes(band, bandIndex, query) {
  return (band.rt || [])
    .filter((tune) => matches(tune.title, query))
    .map((tune) => ({
      label: displayTitle(tune.title),
      detail: `🎶 ${band.name || ""}`,
      open: () => openBandTunes(bandIndex),
    }));
}

function searchBandEvents(band, bandIndex, query) {
  return (band.ev || [])
    .filter((event) => anyMatches([event.ti, event.lieu, event.info], query))
    .map((event) => ({
      label: event.ti || formatLongDay(event.d),
      detail: `📅 ${formatShortDay(event.d)} · ${band.name || ""}`,
      open: () => openBandAgenda(bandIndex),
    }));
}

function searchHelp(query, typedText) {
  return getHelpSections()
    .flatMap((section) => section.articles)
    .filter((topic) => anyMatches([topic.title, topic.keywords], query))
    .map((topic) => ({ label: topic.title, detail: "", open: () => openHelp(typedText) }));
}
