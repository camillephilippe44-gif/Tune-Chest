/** Disques où sont joués les morceaux de The Session, retrouvés à partir des morceaux. */
import { DISCS, readAll, readRecord } from "../../../shared/database.js";

const SEPARATOR = "\u0001";
const LAST = 999;
const LAST_POSITION = 99;

export const getAlbumKey = ({ artist, title }) => artist + SEPARATOR + title;

let loading = null;

/**
 * Rend `{ albums, hasOrder }`. `albums` : clé → `{ key, artist, title, tracks }`, et `tracks` :
 * `[{ tuneId, number, name, position }]`. Sans `hasOrder`, l'ordre dans une piste est inconnu.
 */
export function loadAlbums() {
  loading ??= readAll(DISCS)
    .then(groupByAlbum)
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}
export function forgetAlbums() {
  loading = null;
}

/** `records` : voir createDiscRecords dans ../the-session/records.js. */
export function groupByAlbum(records) {
  const albums = new Map();
  let hasOrder = false;
  for (const { k: tuneId, l: discs } of records) {
    for (const [artist, title, number, name = "", position = 0] of discs) {
      const key = getAlbumKey({ artist, title });
      if (!albums.has(key)) albums.set(key, { key, artist, title, tracks: [] });
      if (position) hasOrder = true;
      addTrack(albums.get(key).tracks, { tuneId, number, name: name || "", position });
    }
  }
  return { albums, hasOrder };
}

function addTrack(tracks, track) {
  const isKnown = tracks.some(
    ({ tuneId, number, position }) =>
      tuneId === track.tuneId && number === track.number && position === track.position,
  );
  if (!isKnown) tracks.push(track);
}

/** Dans l'ordre du disque : par piste, puis par place dans la piste. */
export function sortTracks(tracks) {
  const getNumber = ({ number }) => parseFloat(number) || LAST;
  const getPosition = ({ position }) => position || LAST_POSITION;
  return [...tracks].sort((a, b) => getNumber(a) - getNumber(b) || getPosition(a) - getPosition(b));
}

/** Pistes groupées par numéro : numéro → morceaux, dans l'ordre. */
export function groupTracks(tracks) {
  const groups = new Map();
  for (const track of sortTracks(tracks)) {
    groups.set(track.number, [...(groups.get(track.number) || []), track]);
  }
  return groups;
}

export const nameTrackSet = ({ artist, title }, number) =>
  `${nameAlbum({ artist, title: title || "Disque" })} – piste ${number}`;
export const nameAlbum = ({ artist, title }) => (artist ? `${artist} – ${title}` : title);

/** Disques d'un morceau : `[{ artist, title, number }]`, ou `null` si on ne le sait pas. */
export async function findTuneDiscs(tuneId) {
  let record;
  try {
    record = await readRecord(DISCS, String(tuneId));
  } catch (error) {
    console.warn("Disques illisibles", error);
  }
  return record ? record.l.map(([artist, title, number]) => ({ artist, title, number })) : null;
}
