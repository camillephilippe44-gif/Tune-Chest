/** Ce que les autres musiciens voient d'un catalogue : ni brouillons, ni éléments privés. Calcul pur. */
import { isCorrected } from "../../shared/music/corrections.js";
import { listVisibleTunes } from "../../shared/visible-tunes.js";

const FORMAT_VERSION = 1;
const MAX_HISTORY_LENGTH = 3000;
const MAX_LINKS = 10;

/**
 * `tools` : ce que les autres écrans savent faire — `getGrid(morceau)`, `getOtherGrids(morceau)`,
 * `getCategory(suite)`, `packSong(chanson)`.
 */
export function buildPublicCatalogue(catalogue, tools) {
  const { sets = [], songs = [], ctx = [] } = catalogue;
  const shown = listVisibleTunes(catalogue);
  const ids = new Set(shown.map(({ id }) => String(id)));
  return {
    v: FORMAT_VERSION,
    // Nombre de partitions corrigées, pour les meilleurs contributeurs.
    cor: shown.filter(isCorrected).length || undefined,
    tunes: shown.map((tune) => describeTune(tune, tools)),
    sets: sets
      .filter((set) => !set.priv && !set.draft && set.ids.some((id) => ids.has(String(id))))
      .map((set) => ({
        name: set.name,
        ids: set.ids.map(String).filter((id) => ids.has(id)),
        // Morceaux de la suite qui restent cachés, annoncés au visiteur.
        hid: set.ids.filter((id) => !ids.has(String(id))).length || undefined,
        cat: tools.getCategory(set),
        tr: set.tr || undefined,
        kb: set.kb || undefined,
      })),
    ctx,
    songs: songs.filter((song) => song.pub).map((song) => tools.packSong(hideWebLyrics(song))),
  };
}

/** Des paroles trouvées sur internet (`lweb`) restent chez la personne : elles ne sont pas publiées. */
const hideWebLyrics = (song) => (song.lweb ? { ...song, ltx: undefined, lfm: undefined } : song);

function describeTune(tune, { getGrid, getOtherGrids }) {
  return {
    id: String(tune.id),
    fin: tune.fin ? 1 : undefined,
    cor: isCorrected(tune) ? 1 : undefined,
    title: tune.title,
    ot: tune.ot || undefined,
    rhythm: tune.rhythm,
    key: tune.key,
    parts: tune.parts || 0,
    bars: tune.bars || 0,
    comp: tune.comp || "",
    sty: tune.sty || "",
    kl: tune.kl ? 1 : 0,
    abc: tune.abc || "",
    grid: getGrid(tune),
    galt: getOtherGrids(tune),
    lvl: tune.lvl || 0,
    pop: tune.pop || 0,
    diff: tune.diff || 0,
    src: tune.src || "",
    added: tune.added || 0,
    hist: tune.hist ? String(tune.hist).slice(0, MAX_HISTORY_LENGTH) : undefined,
    vs: tune.vs || undefined,
    links: tune.links?.length ? tune.links.slice(0, MAX_LINKS).map(describeLink) : undefined,
  };
}

const describeLink = ({ u, n, fav, c }) => ({
  u,
  n: n || undefined,
  fav: fav || undefined,
  c: c || undefined,
});
