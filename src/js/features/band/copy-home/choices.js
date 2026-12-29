/**
 * Ce qu'on peut copier du groupe vers chez soi, rangé par set. Calcul pur, testé par
 * tests/unit/band-copy.test.mjs.
 */
import { getKeySignature } from "../../../shared/music/transpose-abc.js";
import { normalizeAbc } from "../../../shared/music/abc-text.js";
import { normalizeTitle } from "../../../core/tunes/titles.js";
import { shortenKeys, splitKeys } from "../repertoire/keys.js";
import { describeSetItems, listSetTitles } from "../repertoire/sets.js";

const OTHER_TUNES = "Autres morceaux";
const SONGS = "Chansons";

/**
 * Groupes à cocher : `[{ name, isOwnName, areSongs, entries: [{ tune | song, title }] }]`. Un
 * morceau joué dans deux sets est dans les deux ; un titre sans partition n'y est pas.
 */
export function listGroups(band) {
  const sets = band.zs
    .map((set) => ({
      name: set.name || listSetTitles(band, set),
      isOwnName: true,
      entries: describeSetItems(band, set)
        .filter(({ tune }) => tune?.abc)
        .map(({ tune, title }) => ({ tune, title })),
    }))
    .sort(compareNames);
  const inSets = new Set(sets.flatMap(({ entries }) => entries.map(({ tune }) => tune.id)));
  const others = band.rt.filter(({ id, abc }) => abc && !inSets.has(id));
  const songs = band.songs.map((song) => ({ song, title: song.title }));
  return [
    ...sets,
    { name: OTHER_TUNES, entries: others.map((tune) => ({ tune, title: tune.title })) },
    { name: SONGS, areSongs: true, entries: songs.sort(compareTitles) },
  ].filter(({ entries }) => entries.length);
}

/** Nombre de titres du groupe qui n'ont pas encore de partition. */
export function countWithoutScore(band) {
  const titles = [...band.zs.flatMap((set) => describeSetItems(band, set)), ...band.rt]
    .filter((entry) => entry.title && !(entry.tune || entry).abc)
    .map(({ title }) => normalizeTitle(title));
  return new Set(titles).size;
}

const compareNames = (a, b) => a.name.localeCompare(b.name);
const compareTitles = (a, b) => a.title.localeCompare(b.title);

/** « F# min » et « F#m » sont la même tonalité. */
const toKeyName = (key) =>
  (splitKeys(shortenKeys(key))[0] || "").replace(/\s|maj$/g, "").toLowerCase();

/** « A » et « F#m » ont les mêmes notes : c'est la même tonalité, dont le nom a été corrigé. */
function isSameKey(key, other) {
  const [name, otherName] = [toKeyName(key), toKeyName(other)];
  const signature = getKeySignature(name);
  return name === otherName || (signature !== null && getKeySignature(otherName) === signature);
}

export const SAME = "same";
export const OTHER_VERSION = "version";
export const OTHER_KEY = "key";
export const NO_SCORE = "no-score";

/**
 * Rend une fonction qui dit si j'ai déjà un morceau : `null`, ou `{ kind, keys }`. `keys` : mes
 * tonalités, quand le groupe le joue dans une autre.
 */
export function createOwnedFinder(ownTunes) {
  const byTitle = new Map();
  for (const tune of ownTunes) {
    const title = normalizeTitle(tune.title);
    byTitle.set(title, [...(byTitle.get(title) || []), tune, ...(tune.alts || [])]);
  }
  return (tune) => {
    const mine = byTitle.get(normalizeTitle(tune.title));
    return mine ? compareVersions(mine, tune) : null;
  };
}

function compareVersions(mine, tune) {
  const versions = mine.filter(({ abc }) => abc);
  if (!versions.length) return { kind: NO_SCORE };
  const notes = normalizeAbc(tune.abc);
  if (versions.some(({ abc }) => normalizeAbc(abc) === notes)) return { kind: SAME };
  const keys = [...new Set(versions.map(({ key }) => shortenKeys(key)))].filter(isKnownKey);
  const isOtherKey =
    isKnownKey(tune.key) && keys.length && !keys.some((key) => isSameKey(key, tune.key));
  return isOtherKey ? { kind: OTHER_KEY, keys } : { kind: OTHER_VERSION };
}

const isKnownKey = (key) => Boolean(key) && key !== "?";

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
