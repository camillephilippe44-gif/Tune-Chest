/** Gestes sur la forme d'onde : toucher pour se placer, glisser pour choisir la section A–B. */
import { clearLoop, isLoopComplete, loop } from "../state.js";
import { toTime, toX } from "./view.js";

const MOUSE_REACH = 8;
const FINGER_REACH = 16;
const DRAG_DISTANCE = 6;
const SHORTEST_SECTION = 0.3;
const SHORTEST_DRAWN_SECTION = 0.4;

/** `player` : le lecteur (panel.js), avec `getView()`, `refresh()`, `sound` et `duration`. */
export function mountGestures(canvas, player) {
  let drag = null;
  const readTime = ({ clientX }) => {
    const { left, width } = canvas.getBoundingClientRect();
    const time = toTime(clientX - left, player.getView(), width);
    return Math.max(0, Math.min(player.duration, time));
  };

  canvas.addEventListener("pointerdown", (event) => {
    if (!player.sound) return;
    drag = {
      startTime: readTime(event),
      startX: event.clientX,
      hasMoved: false,
      edge: findEdge(canvas, player, event),
    };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drag) {
      const isNearEdge = event.pointerType === "mouse" && findEdge(canvas, player, event);
      canvas.classList.toggle("near-edge", Boolean(isNearEdge));
      return;
    }
    if (drag.edge || Math.abs(event.clientX - drag.startX) > DRAG_DISTANCE) drag.hasMoved = true;
    if (!drag.hasMoved) return;
    if (drag.edge) moveEdge(drag.edge, readTime(event), player.duration);
    else selectSection(drag.startTime, readTime(event));
    player.refresh();
  });
  canvas.addEventListener("pointerup", () => {
    if (!drag) return;
    const { hasMoved, edge, startTime } = drag;
    drag = null;
    if (!hasMoved) player.sound.currentTime = startTime;
    else if (edge) returnToSection(edge, player.sound);
    else keepOrForgetSection(player.sound);
    player.refresh();
  });
  canvas.addEventListener("pointercancel", () => {
    drag = null;
  });
}

/** Bord A ou B sous le doigt, s'il y en a un. */
function findEdge(canvas, player, { clientX, pointerType }) {
  if (!isLoopComplete()) return null;
  const { left, width } = canvas.getBoundingClientRect();
  const getDistance = (time) => Math.abs(clientX - left - toX(time, player.getView(), width));
  const toStart = getDistance(loop.start);
  const toEnd = getDistance(loop.end);
  const reach = pointerType === "mouse" ? MOUSE_REACH : FINGER_REACH;
  if (Math.min(toStart, toEnd) > reach) return null;
  return toStart <= toEnd ? "start" : "end";
}

function moveEdge(edge, time, duration) {
  if (edge === "start") loop.start = Math.max(0, Math.min(time, loop.end - SHORTEST_SECTION));
  else loop.end = Math.min(duration, Math.max(time, loop.start + SHORTEST_SECTION));
}

function selectSection(from, to) {
  Object.assign(loop, { start: Math.min(from, to), end: Math.max(from, to), isOn: true });
}

function returnToSection(edge, sound) {
  const isOutside = sound.currentTime < loop.start || sound.currentTime > loop.end;
  if (edge === "start" || isOutside) sound.currentTime = loop.start;
}

function keepOrForgetSection(sound) {
  if (loop.end - loop.start < SHORTEST_DRAWN_SECTION) clearLoop();
  else sound.currentTime = loop.start;
}
