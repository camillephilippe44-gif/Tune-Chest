/** Sur une seule ligne, la partition défile sous le doigt et continue sur sa lancée. */
const MIN_DISTANCE = 8;
/** Le doigt doit avoir bougé juste avant d'être levé pour lancer la partition. */
const MAX_PAUSE = 80;
const MIN_LAUNCH_SPEED = 0.15;
const MIN_SPEED = 0.02;
const FRICTION = 0.94;
const FRAME = 16;
const MAX_FRAME = 40;

const EDGE = 30;
/** Au stylet, la place libre reste à droite : la suite s'écrit là. */
const WRITING_LIMIT = 0.5;
const WRITING_PLACE = 0.25;

/** Ramène la note choisie au milieu si elle est cachée ou au bord. */
export function centerNote(paper, note, { isWriting = false } = {}) {
  requestAnimationFrame(() => {
    const box = note?.shapes[0]?.getBoundingClientRect();
    if (!box) return;
    const frame = paper.getBoundingClientRect();
    const end = isWriting ? frame.left + frame.width * WRITING_LIMIT : frame.right - EDGE;
    const isVisible = box.left >= frame.left + EDGE && box.right <= end;
    const place = frame.width * (isWriting ? WRITING_PLACE : 1 / 2);
    if (!isVisible) paper.scrollLeft += box.left - frame.left - place;
  });
}

export function createLineScroll(paper) {
  let touch = null;
  let frame = 0;

  function launch(initialSpeed) {
    let speed = initialSpeed;
    let previous = performance.now();
    const step = (now) => {
      const elapsed = Math.min(MAX_FRAME, now - previous);
      previous = now;
      paper.scrollLeft -= speed * elapsed;
      speed *= FRICTION ** (elapsed / FRAME);
      if (Math.abs(speed) > MIN_SPEED) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  return {
    start({ touches }) {
      cancelAnimationFrame(frame);
      const [{ clientX: x, clientY: y }] = touches;
      touch =
        touches.length === 1
          ? { x, y, scrollLeft: paper.scrollLeft, lastX: x, lastTime: performance.now(), speed: 0 }
          : null;
    },
    move(event) {
      if (!touch) return;
      const [{ clientX: x, clientY: y }] = event.touches;
      const distanceX = x - touch.x;
      const distanceY = y - touch.y;
      if (touch.isHorizontal == null && Math.hypot(distanceX, distanceY) > MIN_DISTANCE) {
        touch.isHorizontal = Math.abs(distanceX) > Math.abs(distanceY);
      }
      if (!touch.isHorizontal) return;
      paper.scrollLeft = touch.scrollLeft - distanceX;
      const now = performance.now();
      if (now > touch.lastTime) {
        const speed = (x - touch.lastX) / (now - touch.lastTime);
        touch.speed = touch.speed * 0.6 + speed * 0.4;
      }
      touch.lastX = x;
      touch.lastTime = now;
      if (event.cancelable) event.preventDefault();
    },
    end() {
      const isLaunched =
        touch?.isHorizontal &&
        performance.now() - touch.lastTime < MAX_PAUSE &&
        Math.abs(touch.speed) > MIN_LAUNCH_SPEED;
      if (isLaunched) launch(touch.speed);
      touch = null;
    },
  };
}
