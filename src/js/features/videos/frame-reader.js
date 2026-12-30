/**
 * Images prises directement sur la caméra, sans passer par une balise `<video>` : secours quand
 * l'iPhone la laisse noire (iOS 18 et plus).
 */
import workerSource from "./frame-reader.worker.js";

/** `onFrame(image)` : à fermer après usage. Rend la fonction qui arrête tout. */
export function readFrames(stream, onFrame) {
  const script = URL.createObjectURL(new Blob([workerSource], { type: "text/javascript" }));
  const worker = new Worker(script);
  // Une copie : l'originale sert au film.
  const track = stream.getVideoTracks()[0].clone();
  worker.addEventListener("message", ({ data: { frame, error } }) => {
    if (frame) onFrame(frame);
    else console.warn("Images de la caméra", error);
  });
  const stop = () => {
    worker.terminate();
    URL.revokeObjectURL(script);
    track.stop();
  };
  try {
    worker.postMessage({ track }, [track]);
  } catch (error) {
    // Ce navigateur ne sait pas confier la caméra à un autre fil.
    console.warn("Images de la caméra", error);
    stop();
    return () => {};
  }
  return stop;
}
