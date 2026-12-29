/** Annoter la feuille au stylet, ou au doigt : chaque trait va à l'élément le plus proche. */
import { createRandomId } from "../../shared/ids.js";
import {
  createPen,
  isScrollingFinger,
  listMoves,
  notePen,
  redrawTrace,
} from "../../shared/ink/pen.js";
import { addLastPoint, addPoint, isTouching, toTracePoint } from "../../shared/ink/trace-points.js";
import { ANNOTATE } from "./editor.js";
import { countRows } from "./elements.js";
import { INK_UNITS } from "./ink-margins.js";
import { createSheetTrace, createTraceLayer } from "./sheet-view.js";

const MIN_STEP = 2;
const TRACE_LAYER = ":scope > .free-traces";

/** `blank` : bloc d'écriture vide en bas de la feuille, ajouté au premier trait. */
export function createInkLayer(root, editor, { getBlank, renewBlank }) {
  const pen = createPen();
  let gesture = null;

  // Avant tout le reste : pendant l'annotation, toucher la feuille n'appuie sur rien.
  const options = { capture: true, passive: false };
  root.addEventListener("touchstart", keepPageStill, options);
  root.addEventListener("pointerdown", startGesture, options);
  root.addEventListener("pointermove", continueGesture, options);
  root.addEventListener("pointerup", endGesture, options);
  root.addEventListener("pointercancel", endGesture, options);
  root.addEventListener("click", ignoreClick, options);
  return { pen };

  function isOnPage({ target }) {
    const { isEditing, inkMode } = editor.state;
    return isEditing && inkMode === ANNOTATE && target.closest?.(".free-body");
  }

  function keepPageStill(event) {
    if (isOnPage(event) && event.touches[0]?.touchType === "stylus") event.preventDefault();
  }

  function ignoreClick(event) {
    if (!isOnPage(event)) return;
    event.stopPropagation();
    event.preventDefault();
  }

  function startGesture(event) {
    if (!isOnPage(event)) return;
    event.stopPropagation();
    if (notePen(event)) setTimeout(editor.redraw);
    if (gesture || event.button > 0 || isScrollingFinger(event)) return;
    event.preventDefault();
    if (pen.isErasing) {
      gesture = { pointerId: event.pointerId, isErasing: true };
      erase(event);
    } else gesture = startTrace(event);
  }

  function startTrace(event) {
    const item = findNearestItem(root, event);
    if (!item) return null;
    const { element: elementId } = item.dataset;
    const element = editor.findElement(elementId) || getBlank();
    const box = item.getBoundingClientRect();
    const toUnits = (size) => Number(((size / box.width) * INK_UNITS).toFixed(1));
    const trace = {
      id: createRandomId("k"),
      c: pen.color,
      w: toUnits(pen.width),
      h: toUnits(box.height / countRows(element)),
      p: [toTracePoint(event, box, INK_UNITS)],
    };
    let layer = item.querySelector(TRACE_LAYER);
    if (!layer) {
      layer = createTraceLayer({ ...element, ink: [] });
      item.append(layer);
    }
    const path = createSheetTrace(trace);
    layer.append(path);
    return { pointerId: event.pointerId, box, elementId, trace, path };
  }

  function continueGesture(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    event.preventDefault();
    event.stopPropagation();
    if (gesture.isErasing) {
      erase(event);
      return;
    }
    const { trace, box, path } = gesture;
    for (const move of listMoves(event)) {
      addPoint(trace.p, toTracePoint(move, box, INK_UNITS), MIN_STEP);
    }
    redrawTrace(path, trace);
  }

  function endGesture(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    event.stopPropagation();
    const { isErasing, trace, box, path, elementId } = gesture;
    gesture = null;
    if (isErasing) {
      editor.update();
      return;
    }
    if (event.type === "pointerup") {
      addLastPoint(trace.p, toTracePoint(event, box, INK_UNITS), MIN_STEP);
      redrawTrace(path, trace);
    }
    const element = editor.findElement(elementId);
    if (element) {
      (element.ink ??= []).push(trace);
      editor.record();
      return;
    }
    const { tx: text, ...blank } = getBlank();
    editor.getElements().push({ ...blank, ink: [trace] });
    renewBlank();
    editor.update();
  }

  function erase(event) {
    for (const item of root.querySelectorAll(".free-item")) {
      const element = editor.findElement(item.dataset.element);
      if (!element?.ink?.length) continue;
      const { left, top, width, height } = item.getBoundingClientRect();
      const rowHeight = height / countRows(element);
      const isErased = ({ p: points, h: writtenHeight }) =>
        isTouching(points, event, {
          left,
          top,
          scaleX: width / INK_UNITS,
          scaleY: rowHeight / writtenHeight,
        });
      const kept = element.ink.filter((trace) => !isErased(trace));
      if (kept.length === element.ink.length) continue;
      if (kept.length) element.ink = kept;
      else delete element.ink;
      item.querySelector(TRACE_LAYER)?.replaceWith(createTraceLayer(element));
    }
  }
}

function findNearestItem(root, { clientY }) {
  let nearest = null;
  let shortest = Infinity;
  for (const item of root.querySelectorAll(".free-item")) {
    const { top, bottom } = item.getBoundingClientRect();
    const distance = Math.max(top - clientY, 0, clientY - bottom);
    if (distance < shortest) {
      shortest = distance;
      nearest = item;
    }
  }
  return nearest;
}
