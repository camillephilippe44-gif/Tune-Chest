/** Lecture de la partition dans l'éditeur ; sur une seule ligne, la partition suit la musique. */
import { getTempo, setTempo } from "../../../shared/legacy.js";
import { playFrom, preparePlayback, toPlaybackTime } from "../../../shared/legacy-scores.js";
import { togglePlayback } from "../../../shared/legacy-tune.js";

const PLAYING = "■";
/** Part du chemin parcourue à chaque image, pour un défilement doux. */
const SCROLL_SPEED = 0.14;
const TOUCH_PAUSE = 1500;

export function setUpTempo({ tempo, tempoText }) {
  tempo.value = getTempo();
  tempoText.textContent = getTempo();
  tempo.addEventListener("input", () => setTempo(tempo.value));
}

export function createPlayer(session, refs, { say }) {
  const follower = createFollower(session, refs);

  /** `isFromSelection` : depuis la note choisie ; sinon depuis le début. */
  return function togglePlay({ isFromSelection, isLooping }) {
    const button = isFromSelection ? refs.playSelection : refs.playAll;
    const { abc, visual, selection, toPosition } = session.score;
    if (!visual) return;
    try {
      togglePlayback(button, PLAYING, () => {
        preparePlayback(visual);
        setTempo(refs.tempo.value);
        const time =
          isFromSelection && selection ? findTime(visual, selection.start, toPosition) : 0;
        playFrom(abc, visual, time, isLooping);
      });
      follower.start();
    } catch (error) {
      console.warn("Lecture impossible", error);
      say("Lecture impossible.", true);
    }
  };
}

/** Moment de la dernière note qui commence avant la position choisie. */
function findTime(visual, position, toPosition) {
  const event = (visual.noteTimings || [])
    .filter(({ type, startChar }) => type === "event" && startChar != null)
    .map((timing) => ({ ...timing, start: toPosition(timing.startChar) }))
    .filter(({ start }) => start <= position)
    .reduce((best, timing) => (!best || timing.start > best.start ? timing : best), null);
  return event ? toPlaybackTime(visual, event.milliseconds) : 0;
}

/** Garde la note jouée au milieu de l'écran, sauf quand la personne fait défiler elle-même. */
function createFollower(session, { paper, editor }) {
  let frame = 0;
  let isTouched = false;
  let releaseTimer = 0;
  const hold = () => {
    isTouched = true;
    clearTimeout(releaseTimer);
  };
  const release = () => {
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => (isTouched = false), TOUCH_PAUSE);
  };
  paper.addEventListener("touchstart", hold, { passive: true });
  paper.addEventListener("touchend", release);
  paper.addEventListener(
    "wheel",
    () => {
      hold();
      release();
    },
    { passive: true },
  );

  function follow() {
    if (!editor.isConnected || !editor.querySelector('[data-pl="1"]')) return;
    if (session.isLine && !isTouched) scrollToPlayed(paper);
    frame = requestAnimationFrame(follow);
  }
  return {
    start() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(follow);
    },
  };
}

function scrollToPlayed(paper) {
  const boxes = [...paper.querySelectorAll(".hl")]
    .map((shape) => shape.getBoundingClientRect())
    .filter(({ width, height }) => width || height);
  if (!boxes.length) return;
  const left = Math.min(...boxes.map((box) => box.left));
  const right = Math.max(...boxes.map((box) => box.right));
  const center = (left + right) / 2 - paper.getBoundingClientRect().left;
  const wanted = paper.scrollLeft + center - paper.clientWidth / 2;
  const target = Math.max(0, Math.min(paper.scrollWidth - paper.clientWidth, wanted));
  const distance = target - paper.scrollLeft;
  if (Math.abs(distance) > 0.5) paper.scrollLeft += distance * SCROLL_SPEED;
}
