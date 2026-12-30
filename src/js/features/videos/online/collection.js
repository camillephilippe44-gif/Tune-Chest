/**
 * Mes vidéos en ligne : seulement leur adresse et mes réglages, jamais le film. Elles sont avec mes
 * notes (services/my-sets.js), `mySets["video/" + id] = { u: adresse, n: nom, t: date, sp: vitesse, lo:
 * boucle, ps: passages gardés, st: mise de côté }`, et se retrouvent donc sur mes autres appareils.
 */
import { createRandomId } from "../../../shared/ids.js";
import { describeLink } from "../../../shared/links.js";
import { getCatalogue } from "../../../services/catalogue.js";
import { changeMySet, getMySet } from "../../../services/my-sets.js";

const START = "video/";
const YOUTUBE_ID = /\/embed\/([\w-]+)/;

/** De la plus récente à la plus ancienne : `[{ id, u, n, t, … }]`. */
export const listMyVideos = () =>
  Object.entries(getCatalogue().mySets || {})
    .filter(([key, { u: url }]) => key.startsWith(START) && url)
    .map(([key, video]) => ({ ...video, id: key.slice(START.length) }))
    .sort((a, b) => b.t - a.t);

export const readMyVideo = (id) => getMySet(START + id);
/** À enregistrer ensuite (`saveData`), comme tout le reste ici. */
export function changeMyVideo(id, changes) {
  for (const [name, value] of Object.entries(changes)) changeMySet(START + id, name, value);
}

/** Rend son identifiant ; la même vidéo n'est gardée qu'une fois, et revient en haut. */
export function addMyVideo(url, name) {
  const [, youtubeId] = YOUTUBE_ID.exec(describeLink(url)?.source || "") || [];
  const known = listMyVideos().find((video) => video.id === youtubeId || video.u === url);
  if (known) {
    changeMyVideo(known.id, { t: Date.now() });
    return known.id;
  }
  const id = youtubeId || createRandomId("v");
  changeMyVideo(id, { u: url, n: name, t: Date.now() });
  return id;
}

export function removeMyVideo(id) {
  for (const name of Object.keys(readMyVideo(id))) changeMyVideo(id, { [name]: null });
}
