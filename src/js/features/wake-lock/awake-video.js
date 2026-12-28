/**
 * Vidéo invisible et silencieuse, pour les iPhone dont le verrou de veille est absent ou sans effet.
 *
 * Safari ne garde l'écran allumé que pour une vidéo qui a une piste de son, sans l'attribut `muted`
 * et sans lecture en boucle (`HTMLMediaElement::shouldDisableSleep`). On revient donc au début à la
 * main. Il refuse aussi de la lancer sans geste : elle est préparée au premier toucher.
 */
import { SILENT_VIDEO } from "./silent-video.js";

const REWIND_AT_SECONDS = 1;

let video = null;

/** À appeler pendant un toucher : la vidéo pourra ensuite démarrer à tout moment. */
export function prepareVideo() {
  if (video) return;
  video = document.createElement("video");
  video.className = "wake-lock-video";
  video.setAttribute("playsinline", "");
  video.setAttribute("aria-hidden", "true");
  video.src = SILENT_VIDEO;
  video.addEventListener("timeupdate", () => {
    if (video.currentTime > REWIND_AT_SECONDS) video.currentTime = 0;
  });
  document.body.append(video);
  video.load();
}

export const isVideoPlaying = () => Boolean(video && !video.paused);

export async function playVideo() {
  // Relancer une vidéo déjà en route couperait le son des morceaux.
  if (!video?.paused) return;
  const interrupted = listPlayingAudio();
  try {
    await video.play();
  } catch {
    // Refusée : l'écran s'éteindra, mais la lecture continue.
  }
  for (const audio of interrupted) if (audio.paused && !audio.ended) audio.play().catch(() => {});
}

/** L'iPhone met en pause ce qui joue quand la vidéo démarre : il faut savoir quoi relancer. */
export const listPlayingAudio = () =>
  [...document.querySelectorAll("audio")].filter((audio) => !audio.paused);

export function stopVideo() {
  video?.pause();
}
