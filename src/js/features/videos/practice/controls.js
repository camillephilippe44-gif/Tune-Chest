/** Travailler une vidéo : vitesse, boucle A-B, et passages gardés. */
import { notify } from "../../../bridges/common.js";
import * as loops from "./loop.js";
import { render } from "../templates.js";

const CHECK_MS = 50;
const USUAL_SPEED = 1;

/**
 * `film` : `{ getTime, isPlaying, seek, setSpeed }` ; `saved` : `{ sp, lo, ps }` ; `save(changes)`
 * les retient. Rend `{ element, stop }`.
 */
export function createControls(film, saved, save) {
  const { controls, ...refs } = render("video-practice").refs;
  let loop = { ...loops.EMPTY, ...saved.lo };
  let passages = saved.ps || [];
  let speed = saved.sp || USUAL_SPEED;

  refs.speeds.addEventListener("click", ({ target }) => {
    if (!target.dataset.speed) return;
    speed = Number(target.dataset.speed);
    save({ sp: speed === USUAL_SPEED ? null : speed });
    show();
  });
  refs.start.addEventListener("click", () => changeLoop(loops.setStart(loop, film.getTime())));
  refs.end.addEventListener("click", () => setEnd(film.getTime()));
  refs.toggle.addEventListener("click", () => {
    if (loops.isComplete(loop)) changeLoop({ ...loop, on: !loop.on });
    else notify("Pendant la vidéo, touche A au début du passage, puis B à la fin.");
  });
  refs.clear.addEventListener("click", () => changeLoop(loops.EMPTY));
  refs.adjust.addEventListener("click", ({ target }) => {
    const { end, step } = target.dataset;
    if (end === "a") changeLoop(loops.setStart(loop, loop.a + Number(step)), { replay: true });
    if (end === "b") setEnd(loop.b + Number(step));
  });
  refs.keep.addEventListener("click", () => {
    const others = passages.filter((passage) => !loops.isSame(passage, loop));
    const isKept = others.length < passages.length;
    keepPassages(isKept ? others : [...others, { a: loop.a, b: loop.b }]);
  });
  const timer = setInterval(() => {
    if (film.isPlaying() && loops.isPast(loop, film.getTime())) film.seek(loop.a);
  }, CHECK_MS);
  show();
  return { element: controls, stop: () => clearInterval(timer) };

  function setEnd(time) {
    const next = loops.setEnd(loop, time);
    if (next) changeLoop(next);
    else notify("Le point B doit être après le point A.");
  }
  function changeLoop(next, { replay = false } = {}) {
    const { a, b, on } = next;
    loop = next;
    save({ lo: a == null && b == null ? null : { a, b, on } });
    if (replay && loop.on) film.seek(a);
    show();
  }
  function keepPassages(next) {
    passages = next.sort((one, other) => one.a - other.a);
    save({ ps: passages.length ? passages : null });
    show();
  }

  function show() {
    film.setSpeed(speed);
    for (const button of refs.speeds.querySelectorAll("button")) {
      button.classList.toggle("on", Number(button.dataset.speed) === speed);
    }
    const isComplete = loops.isComplete(loop);
    refs.label.textContent = loops.describe(loop);
    refs.toggle.classList.toggle("on", loop.on);
    refs.toggle.ariaPressed = String(loop.on);
    refs.clear.disabled = loop.a == null && loop.b == null;
    refs.adjust.hidden = !isComplete;
    const isKept = passages.some((passage) => loops.isSame(passage, loop));
    refs.keep.textContent = isKept ? "🗑 Oublier" : "＋ Garder";
    refs.passages.replaceChildren(...passages.map(createPassage));
  }

  function createPassage(passage) {
    const { button } = render("video-passage").refs;
    button.textContent = loops.describePassage(passage);
    button.classList.toggle("on", loops.isSame(passage, loop));
    button.addEventListener("click", () => changeLoop({ ...passage, on: true }, { replay: true }));
    return button;
  }
}
