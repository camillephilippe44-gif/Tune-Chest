/** Écrire et gommer sur une partition ou sur le bloc-notes : au stylet, à la souris ou au doigt. */
import { isPenKnown } from "../../shared/ink/known-pen.js";
import {
  createTracePath,
  isScrollingFinger,
  listMoves,
  notePen,
  redrawTrace,
} from "../../shared/ink/pen.js";
import { addLastPoint, addPoint, isTouching, toTracePoint } from "../../shared/ink/trace-points.js";
import { findTune, saveData } from "../../bridges/common.js";
import { UNITS, drawTraces, findLayer } from "./drawing.js";
import { pen } from "./pen.js";
import { CARD_LAYERS, getLinesMark, rememberLayer } from "./state.js";

const MIN_STEP = 2;
const MIN_LAST_STEP = 1;
const surfaces = new WeakSet();

/** `layer` : nom des traits dans le morceau. `isActive()` : écrit-on dessus en ce moment ? */
export function makeWritable(surface, { tuneId, layer, isActive }) {
  if (surfaces.has(surface)) return;
  surfaces.add(surface);
  let gesture = null;

  // Avant tout le reste : pendant l'annotation, toucher la partition ne joue pas la note.
  const options = { capture: true, passive: false };
  surface.addEventListener("touchstart", keepPageStill, options);
  surface.addEventListener("pointerdown", startGesture, options);
  surface.addEventListener("pointermove", continueGesture, options);
  surface.addEventListener("pointerup", endGesture, options);
  surface.addEventListener("pointercancel", endGesture, options);
  surface.addEventListener("click", ignoreClick, options);

  function keepPageStill(event) {
    if (!isActive()) return;
    const isPen = event.touches[0]?.touchType === "stylus";
    if (isPen) event.preventDefault();
    if (isPen || !isPenKnown()) event.stopPropagation();
  }

  function ignoreClick(event) {
    if (!isActive()) return;
    event.stopPropagation();
    event.preventDefault();
  }

  function startGesture(event) {
    notePen(event);
    if (!isActive() || gesture || event.button > 0 || isScrollingFinger(event)) return;
    event.preventDefault();
    event.stopPropagation();
    surface.setPointerCapture?.(event.pointerId);
    gesture = { pointerId: event.pointerId, box: surface.getBoundingClientRect() };
    if (pen.isErasing) erase(event);
    else startTrace(event);
  }

  function startTrace(event) {
    drawTraces(surface, findTune(tuneId)?.[layer], true);
    const point = toTracePoint(event, gesture.box, UNITS);
    gesture.trace = { c: pen.color, w: pen.width, p: [point] };
    gesture.path = createTracePath(gesture.trace);
    findLayer(surface).append(gesture.path);
  }

  function continueGesture(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    event.preventDefault();
    const { trace, path, box } = gesture;
    if (!trace) {
      erase(event);
      return;
    }
    for (const move of listMoves(event)) {
      addPoint(trace.p, toTracePoint(move, box, UNITS), MIN_STEP);
    }
    redrawTrace(path, trace);
  }

  function endGesture(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    const { trace, box } = gesture;
    gesture = null;
    // Le morceau est cherché à la fin : la synchro a pu remplacer le catalogue entre-temps.
    const tune = findTune(tuneId);
    if (!tune) return;
    if (trace) {
      if (event.type === "pointerup" && trace.p.length > 1) {
        addLastPoint(trace.p, toTracePoint(event, box, UNITS), MIN_LAST_STEP);
      }
      if (layer === CARD_LAYERS.score) Object.assign(trace, getLinesMark(tune));
      setTraces(tune, layer, [...(tune[layer] || []), trace]);
      rememberLayer(layer);
      drawTraces(surface, tune[layer], true);
    }
    saveData();
  }

  function erase(event) {
    const tune = findTune(tuneId);
    if (!tune?.[layer]) return;
    const { left, top, width } = gesture.box;
    const area = { left, top, scaleX: width / UNITS, scaleY: width / UNITS };
    const kept = tune[layer].filter(({ p: points }) => !isTouching(points, event, area));
    if (kept.length === tune[layer].length) return;
    setTraces(tune, layer, kept);
    drawTraces(surface, kept, true);
  }
}

export function setTraces(tune, layer, traces) {
  if (traces.length) tune[layer] = traces;
  else delete tune[layer];
}
