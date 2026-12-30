/** Un film de l'appareil, lu par la balise `<video>` : ce que les commandes en attendent. */
import { notify } from "../../../bridges/common.js";
import { isSoundRecording } from "../../../bridges/videos.js";
import { allowPlayback } from "../../../shared/playback/audio-session.js";

/** Une durée infinie devient connue quand on demande la fin du film. */
const VERY_FAR = 1e7;

/** `readBlob` : promesse du fichier. Rend `{ getTime, isPlaying, seek, setSpeed, close }`. */
export function openElementFilm(film, readBlob) {
  let url = null;
  let isClosed = false;
  readBlob().then((blob) => {
    if (!blob) notify("Cette vidéo est introuvable sur cet appareil.");
    if (!blob || isClosed) return;
    url = URL.createObjectURL(blob);
    film.src = url;
  });
  film.addEventListener("loadedmetadata", () => {
    if (Number.isFinite(film.duration)) return;
    film.addEventListener("durationchange", () => (film.currentTime = 0), { once: true });
    film.currentTime = VERY_FAR;
  });
  film.addEventListener("play", () => {
    if (!isSoundRecording()) allowPlayback();
  });
  // La hauteur des notes ne change pas quand on ralentit.
  film.preservesPitch = film.webkitPreservesPitch = true;
  return {
    getTime: () => film.currentTime,
    // Une boucle qui finit avec le film : il s'arrête juste avant de repartir.
    isPlaying: () => !film.paused || film.ended,
    seek(time) {
      const hadEnded = film.ended;
      film.currentTime = time;
      if (hadEnded) film.play().catch((error) => console.warn("Lecture refusée", error));
    },
    setSpeed(speed) {
      film.defaultPlaybackRate = speed;
      film.playbackRate = speed;
    },
    close() {
      isClosed = true;
      film.pause();
      film.removeAttribute("src");
      film.load();
      if (url) URL.revokeObjectURL(url);
    },
  };
}
