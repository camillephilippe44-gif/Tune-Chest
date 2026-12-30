/** Quelles vidéos montrer, et dans quel ordre. Calcul pur, testé par tests/unit/video-filters.test.mjs. */

export const ONLINE = "online";
export const FILMED = "filmed";
export const IMPORTED = "imported";
/** Mises de côté avec ⭐. */
export const STARRED = "starred";
export const ALL = "";
export const NO_FILTERS = { kind: ALL, text: "", lesson: "" };

/** Champ `src` des vidéos gardées ici ; avant lui, le nom donné en filmant fait foi. */
const FILMED_NAME = /^Vidéo du \d/;
export function findKind({ src: source, name }) {
  if (source) return source;
  return FILMED_NAME.test(name) ? FILMED : IMPORTED;
}

const isOfKind = (video, kind) => (kind === STARRED ? video.isStarred() : video.kind === kind);

/** Sans accents ni majuscules ; les mots « jig » ou « reel » comptent, contrairement aux titres. */
const simplify = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** `video` : `{ name, kind, lesson, isStarred() }`. */
export function matchesFilters(video, { kind, text, lesson }) {
  if (kind && !isOfKind(video, kind)) return false;
  if (lesson && video.lesson !== lesson) return false;
  const name = simplify(video.name);
  return simplify(text)
    .split(" ")
    .every((word) => name.includes(word));
}
export const isFiltering = (filters) => Object.values(filters).some(Boolean);

/** `[{ kind, count }]` : tout, puis les sortes qui existent vraiment. */
export function countKinds(videos) {
  const count = (kind) => videos.filter((video) => isOfKind(video, kind)).length;
  const kinds = [STARRED, ONLINE, FILMED, IMPORTED].map((kind) => ({ kind, count: count(kind) }));
  return [{ kind: ALL, count: videos.length }, ...kinds.filter(({ count: number }) => number)];
}

const byName = (a, b) => a.name.localeCompare(b.name, "fr", { numeric: true }) || b.t - a.t;
const ORDERS = { recent: (a, b) => b.t - a.t, oldest: (a, b) => a.t - b.t, name: byName };
export const sortVideos = (videos, order) => [...videos].sort(ORDERS[order] || ORDERS.recent);
