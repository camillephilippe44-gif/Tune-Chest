/**
 * Ce que voit la caméra, avant et pendant le film. L'iPhone refuse parfois de lancer l'image tout
 * seul, ou la laisse noire alors que la caméra marche : on la relance, puis on la rebranche.
 */
const CHECK_MS = 700;
const MAX_TRIES = 6;

/** L'image avance vraiment, pas seulement « en lecture ». */
const isMoving = (video, lastTime) => video.videoWidth > 0 && video.currentTime > lastTime;

/** `onStuck` : l'image reste noire malgré tout. Rend `{ show, close }`. */
export function createPreview(video, onStuck) {
  let timer = null;
  // L'attribut `muted` d'un gabarit ne suffit pas toujours, et l'iPhone refuse une image sonore.
  video.muted = true;
  const start = () => video.play().catch((error) => console.warn("Aperçu", error));
  const attach = (stream) => {
    video.srcObject = null;
    video.srcObject = stream;
    start();
  };

  function watch(stream) {
    let tries = 0;
    let lastTime = video.currentTime;
    clearInterval(timer);
    timer = setInterval(() => {
      if (isMoving(video, lastTime)) {
        clearInterval(timer);
        return;
      }
      tries += 1;
      lastTime = 0;
      if (tries >= MAX_TRIES) {
        clearInterval(timer);
        onStuck();
      } else if (tries % 2) start();
      else attach(stream);
    }, CHECK_MS);
  }

  // Dernier recours : un toucher donne à l'iPhone la permission qu'il attend.
  video.addEventListener("click", start);
  return {
    show(stream) {
      attach(stream);
      watch(stream);
    },
    close() {
      clearInterval(timer);
      video.srcObject = null;
    },
  };
}
