/**
 * Vidéos gardées sur cet appareil seulement. Une fiche vaut `{ id, t: date, dur: secondes, name,
 * mime, sz: taille, ls: cours, src: filmée ou importée, st: mise de côté }`. Le film a sa propre
 * base, où il n'est écrit qu'une fois : changer la fiche ne le réécrit jamais (voir
 * recorder/storage/stored-sounds.js).
 */
import { openStore } from "../../services/open-store.js";

const runCards = openStore("tunechest-videos", "fiches");
const runFilms = openStore("tunechest-videos-films", "films");

/** De la plus récente à la plus ancienne ; vide si la base est illisible. */
export async function listVideos() {
  try {
    const videos = (await runCards("readonly", (store) => store.getAll())) || [];
    return videos.sort((a, b) => b.t - a.t);
  } catch (error) {
    console.warn("Vidéos illisibles", error);
    return [];
  }
}

/** Le film d'abord : une fiche a toujours son film. */
export async function addVideo(video, blob) {
  await runFilms("readwrite", (store) => store.put({ id: video.id, blob }));
  await saveVideo(video);
}
export const saveVideo = (video) => runCards("readwrite", (store) => store.put(video));
export async function readFilm(id) {
  const film = await runFilms("readonly", (store) => store.get(id));
  return film?.blob;
}
export async function deleteVideo(id) {
  await runCards("readwrite", (store) => store.delete(id));
  await runFilms("readwrite", (store) => store.delete(id));
}
