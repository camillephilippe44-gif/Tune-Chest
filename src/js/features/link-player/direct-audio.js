/** Son d'un lien, lu en continu depuis son site, avec le lecteur condensé de l'appli. */
import { createMiniTransport } from "../../shared/mini-transport/mini-transport.js";
import { createAudioVolume } from "../../shared/volume/audio-volume.js";

/** Moments où le lecteur se redessine. */
const EVENTS = [
  "timeupdate",
  "durationchange",
  "play",
  "pause",
  "ended",
  "waiting",
  "playing",
  "seeked",
];

/** `audio` est déjà réglé sur son adresse. Rend la ligne à montrer, qui contient l'élément audio. */
export function mountMiniAudio(audio) {
  const { row, show } = createMiniTransport({
    onToggle: () => {
      if (!audio.paused) audio.pause();
      else audio.play().catch((error) => console.warn("Lecture refusée", error));
    },
    onSeek: (time) => (audio.currentTime = time),
    volumeBar: createAudioVolume(audio, { isShared: Boolean(audio.crossOrigin) }),
  });
  const update = () =>
    show({
      time: audio.currentTime,
      duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      isPlaying: !audio.paused,
      isLoading: !audio.paused && audio.readyState < HTMLMediaElement.HAVE_FUTURE_DATA,
    });
  for (const name of EVENTS) audio.addEventListener(name, update);
  row.append(audio);
  update();
  return row;
}
