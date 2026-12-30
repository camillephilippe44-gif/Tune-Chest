/** Une vidéo YouTube dans son lecteur : elle joue depuis le site, rien n'est gardé. */
import { isSoundRecording } from "../../../bridges/videos.js";
import { allowPlayback } from "../../../shared/playback/audio-session.js";
import { followPlayer } from "../../../shared/youtube/player.js";

/** Après un saut, le lecteur donne encore un peu l'ancien instant. */
const JUMP_MS = 600;
const NEAR_SECONDS = 1.5;

/** `source` : adresse du lecteur ; `onRefused` : la vidéo ne se lit que sur YouTube. */
export function openYoutubeFilm(frame, source, onRefused) {
  let known = { time: 0, at: 0 };
  let speed = 1;
  let jump = { time: 0, at: -Infinity };
  const player = followPlayer(frame, onRefused, ({ currentTime: time }) => {
    if (time == null) return;
    const now = performance.now();
    const isOld = now - jump.at < JUMP_MS && Math.abs(time - jump.time) > NEAR_SECONDS;
    if (!isOld) known = { time, at: now };
  });
  player.onStart(() => {
    if (!isSoundRecording()) allowPlayback();
    player.setSpeed(speed);
  });
  frame.src = `${source}&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;

  return {
    /** Le lecteur ne donne l'instant que quelques fois par seconde : on compte entre deux. */
    getTime() {
      const elapsed = player.isPlaying() ? (performance.now() - known.at) / 1000 : 0;
      return known.time + elapsed * speed;
    },
    isPlaying: player.isPlaying,
    seek(time) {
      const at = performance.now();
      known = { time, at };
      jump = { time, at };
      player.seek(time);
    },
    setSpeed(next) {
      known = { time: this.getTime(), at: performance.now() };
      speed = next;
      player.setSpeed(next);
    },
    close() {
      player.stop();
      frame.remove();
    },
  };
}
