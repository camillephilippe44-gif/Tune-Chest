/**
 * Filmer avec l'appareil : image à la qualité choisie (quality.js), son laissé naturel pour la
 * musique. Rien ne sort de l'appareil.
 */
import { allowRecording } from "../../shared/playback/audio-session.js";
import { AUDIO_BIT_RATE, getBitRate, getWantedSize } from "./quality.js";

const PIECE_MS = 1000;
/** En 1080p, le format habituel ne suffit plus. */
const LARGE_FORMAT = "video/mp4;codecs=avc1.640028,mp4a.40.2";
const LARGE_RATE = 5_000_000;
/** Du plus facile à relire partout au dernier recours. */
const FORMATS = [
  "video/mp4;codecs=avc1.42E01F,mp4a.40.2",
  "video/mp4",
  "video/webm;codecs=vp8,opus",
  "video/webm",
];
export const BACK = "environment";
export const FRONT = "user";

export const canFilm = () =>
  Boolean(navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder);

export function openCamera(side) {
  const { width, height } = getWantedSize();
  allowRecording();
  return navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: side,
      width: { ideal: width },
      height: { ideal: height },
      frameRate: { ideal: 30 },
    },
    // Ces réglages, faits pour la voix, abîment la musique.
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
}
export const getVideoSize = (stream) => stream.getVideoTracks()[0].getSettings();
/** Un micro coupé par le téléphone donnerait un film muet. */
export const hasSound = (stream) =>
  stream.getAudioTracks().some(({ readyState, muted }) => readyState === "live" && !muted);
export const closeCamera = (stream) => stream?.getTracks().forEach((track) => track.stop());

/**
 * Commence à filmer. `onEnd({ blob, dur, mime })` est appelée une seule fois : à l'arrêt voulu, ou si
 * le téléphone coupe la caméra. Rend `{ stop, getSeconds }`.
 */
export function startFilming(stream, onEnd) {
  const videoBitsPerSecond = getBitRate(getVideoSize(stream));
  const formats = videoBitsPerSecond > LARGE_RATE ? [LARGE_FORMAT, ...FORMATS.slice(1)] : FORMATS;
  const mimeType = formats.find((format) => MediaRecorder.isTypeSupported(format));
  const recorder = new MediaRecorder(stream, {
    ...(mimeType && { mimeType }),
    videoBitsPerSecond,
    audioBitsPerSecond: AUDIO_BIT_RATE,
  });
  const pieces = [];
  const startedAt = performance.now();
  let endedAt = null;
  const getSeconds = () => ((endedAt ?? performance.now()) - startedAt) / 1000;
  function stop() {
    if (recorder.state === "inactive") return;
    endedAt = performance.now();
    recorder.stop();
  }
  recorder.addEventListener("dataavailable", ({ data }) => data.size && pieces.push(data));
  recorder.addEventListener("stop", () => {
    endedAt ??= performance.now();
    const [mime] = (recorder.mimeType || mimeType || "video/mp4").split(";");
    onEnd({ blob: new Blob(pieces, { type: mime }), dur: getSeconds(), mime });
  });
  recorder.start(PIECE_MS);
  return { stop, getSeconds };
}
