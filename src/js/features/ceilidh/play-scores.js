/** Boutons ▶ / ■ d'un ou plusieurs morceaux. */
import { notify, playTunes } from "../../bridges/common.js";
import { playOpenings, togglePlayback } from "../../bridges/tune.js";

export function playScores(button, scores, options) {
  if (scores.length) togglePlayback(button, "■ Stop", () => playTunes(scores, options));
  else notify("Pas de partition à lire.");
}

/** Le début de chaque morceau, une seule fois même s'il revient : pour se les rappeler vite. */
export function playBeginnings(button, tunes) {
  const playable = [...new Set(tunes)].filter(({ abc }) => abc);
  if (playable.length) togglePlayback(button, "■ Stop", () => playOpenings(playable));
  else notify("Pas de partition à lire.");
}
