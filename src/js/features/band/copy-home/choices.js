/**
 * Ce qu'on peut copier du groupe vers chez soi, rangé par set. Calcul pur, testé par
 * tests/unit/band-copy.test.mjs.
 */
import { getKeySignature } from "../../../shared/music/transpose-abc.js";
import { normalizeTitle } from "../../../core/tunes/titles.js";
import { shortenKeys, splitKeys, readTuneKeys } from "../repertoire/keys.js";
import { describeSetItems, listSetTitles } from "../repertoire/sets.js";

const OTHER_TUNES = "Autres morceaux";
const SONGS = "Chansons";

/**
 * Groupes à cocher : `[{ name, isOwnName, areSongs, entries: [{ tune | song, title }] }]`. Un
 * morceau joué dans deux sets est dans les deux.
 */
export function listGroups(band) {
  const sets = band.zs
    .map((set) => ({
      name: set.name || listSetTitles(band, set),
      isOwnName: true,
      entries: describeSetItems(band, set).filter(hasTitle).map(toEntry),
    }))
    .sort(compareNames);
  const inSets = new Set(sets.flatMap(({ entries }) => entries.map(({ tune }) => tune.id)));
  const others = band.rt.filter(({ id }) => !inSets.has(id));
  const songs = band.songs.map((song) => ({ song, title: song.title }));
  return [
    ...sets,
    { name: OTHER_TUNES, entries: others.map((tune) => ({ tune, title: tune.title })) },
    { name: SONGS, areSongs: true, entries: songs.sort(compareTitles) },
  ].filter(({ entries }) => entries.length);
}

const hasTitle = ({ title }) => Boolean(title);
const compareNames = (a, b) => a.name.localeCompare(b.name);
const compareTitles = (a, b) => a.title.localeCompare(b.title);

/** Un titre sans partition devient un morceau, avec son rythme et sa tonalité. */
const toEntry = ({ item, tune, title, key, rhythm }) => ({
  title,
  tune: tune || { id: item.id, title, ...readTuneKeys(shortenKeys(key)), rhythm: rhythm || "?" },
});

/** « F# min » et « F#m » sont la même tonalité. */
const toKeyName = (key) =>
  (splitKeys(shortenKeys(key))[0] || "").replace(/\s|maj$/g, "").toLowerCase();

/**
 * Ai-je déjà ce morceau dans cette tonalité, comme version principale ou à côté ? « A » et « F#m »
 * ont les mêmes notes : c'est le même morceau, dont la tonalité a été corrigée.
 */
export function hasSameKey(mine, tune) {
  const wanted = toKeyName(tune.key);
  const signature = getKeySignature(wanted);
  return [mine, ...(mine.alts || [])].some(({ key }) => {
    const known = toKeyName(key);
    return known === wanted || (signature !== null && getKeySignature(known) === signature);
  });
}

/** Rend une fonction : ai-je déjà ce morceau, dans la même tonalité ? */
export function createOwnedFinder(ownTunes) {
  const byTitle = new Map();
  for (const tune of ownTunes) {
    const title = normalizeTitle(tune.title);
    byTitle.set(title, [...(byTitle.get(title) || []), tune]);
  }
  return (tune) =>
    (byTitle.get(normalizeTitle(tune.title)) || []).some((mine) => hasSameKey(mine, tune));
}

/** Sans ce qui est propre à un autre membre : niveau, répertoires, avancement… */
export function toOwnTune(tune) {
  const { by, lvl, added, pop, diff, wip, av, ctx, learn, ...content } = tune;
  return content;
}

/** Une seule fois chaque morceau, même coché dans deux sets. */
export function pickTunes(entries) {
  const tunes = entries.map(({ tune }) => tune).filter(Boolean);
  const byName = new Map(
    tunes.map((tune) => [`${normalizeTitle(tune.title)} ${toKeyName(tune.key)}`, tune]),
  );
  return [...byName.values()].map(toOwnTune);
}
export const pickSongs = (entries) =>
  entries
    .filter(({ song }) => song)
    .map(({ song: { lead, bv, ins, by, learn, ctx, rsv, ...content } }) => content);
