/**
 * Ce que voit la caméra, avant et pendant le film. Dans une appli installée, l'iPhone peut laisser
 * la balise `<video>` noire alors que la caméra marche. L'image est donc redessinée sur un `<canvas>`
 * posé dessus ; si la balise ne donne rien, elle est lue directement sur la caméra (frame-reader.js).
 */
import { readFrames } from "./frame-reader.js";
import { isBlank, isLyingDown } from "./picture.js";

const CHECK_MS = 500;
/** Contrôles sans image avant de lire la caméra directement, puis avant de prévenir. */
const TRIES_BEFORE_READER = 2;
const TRIES_BEFORE_WARNING = 10;
const SAMPLE_SIZE = 16;

/** `onStuck(détail)` : l'image reste noire malgré tout. Rend `{ show, close }`. */
export function createPreview({ video, canvas }, onStuck) {
  const context = canvas.getContext("2d");
  const sample = document.createElement("canvas");
  sample.width = sample.height = SAMPLE_SIZE;
  const sampleContext = sample.getContext("2d", { willReadFrequently: true });
  let timer = null;
  let animation = null;
  let stopReader = null;
  let frameCount = 0;
  // L'attribut `muted` d'un gabarit ne suffit pas toujours, et l'iPhone refuse une image sonore.
  video.muted = true;
  const start = () => video.play().catch((error) => console.warn("Aperçu", error));

  function resize(width, height) {
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
  }
  function drawVideo() {
    animation = requestAnimationFrame(drawVideo);
    // Dès que la caméra est lue directement, ses images remplacent celles de la balise.
    if (frameCount || !video.videoWidth) return;
    resize(video.videoWidth, video.videoHeight);
    context.drawImage(video, 0, 0);
  }
  function drawFrame(frame, film) {
    frameCount += 1;
    const image = { width: frame.displayWidth, height: frame.displayHeight };
    if (isLyingDown(image, film)) {
      resize(image.height, image.width);
      context.setTransform(0, 1, -1, 0, image.height, 0);
      context.drawImage(frame, 0, 0);
      context.resetTransform();
    } else {
      resize(image.width, image.height);
      context.drawImage(frame, 0, 0);
    }
    frame.close();
  }
  function hasPicture() {
    // Lire un dessin vide est une erreur.
    if (!canvas.width) return false;
    sampleContext.clearRect(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    sampleContext.drawImage(canvas, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    return !isBlank(sampleContext.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data);
  }

  function watch(stream) {
    const film = stream.getVideoTracks()[0].getSettings();
    let tries = 0;
    timer = setInterval(() => {
      if (hasPicture()) {
        clearInterval(timer);
        return;
      }
      tries += 1;
      if (video.paused) start();
      if (tries === TRIES_BEFORE_READER) {
        stopReader = readFrames(stream, (frame) => drawFrame(frame, film));
      }
      if (tries < TRIES_BEFORE_WARNING) return;
      clearInterval(timer);
      onStuck(describe(stream));
    }, CHECK_MS);
  }
  /** De quoi comprendre sans l'appareil sous la main : balise, images lues, caméra. */
  function describe(stream) {
    const [{ muted, readyState }] = stream.getVideoTracks();
    const size = `${video.videoWidth}×${video.videoHeight}`;
    return [size, video.paused ? "p" : "l", frameCount, muted ? "m" : "s", readyState].join(" ");
  }

  function stop() {
    clearInterval(timer);
    cancelAnimationFrame(animation);
    stopReader?.();
    stopReader = null;
    frameCount = 0;
    resize(0, 0);
  }
  return {
    show(stream) {
      stop();
      video.srcObject = stream;
      start();
      drawVideo();
      watch(stream);
    },
    close() {
      stop();
      video.srcObject = null;
    },
  };
}
