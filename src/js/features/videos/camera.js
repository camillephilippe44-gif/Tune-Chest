/**
 * Filmer avec l'appareil : image en 720p, son laissé naturel pour la musique, environ 20 Mo par
 * minute. Rien ne sort de l'appareil.
 */
const VIDEO_BIT_RATE = 2_500_000;
const AUDIO_BIT_RATE = 128_000;
const PIECE_MS = 1000;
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

export const openCamera = (side) =>
  navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: side,
      width: { ideal: 1280 },
      height: { ideal: 720 },
      frameRate: { ideal: 30 },
    },
    // Ces réglages, faits pour la voix, abîment la musique.
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
export const closeCamera = (stream) => stream?.getTracks().forEach((track) => track.stop());

/**
 * Commence à filmer. `onEnd({ blob, dur, mime })` est appelée une seule fois : à l'arrêt voulu, ou si
 * le téléphone coupe la caméra. Rend `{ stop, getSeconds }`.
 */
export function startFilming(stream, onEnd) {
  const mimeType = FORMATS.find((format) => MediaRecorder.isTypeSupported(format));
  const recorder = new MediaRecorder(stream, {
    ...(mimeType && { mimeType }),
    videoBitsPerSecond: VIDEO_BIT_RATE,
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
