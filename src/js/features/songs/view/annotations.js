/**
 * Stylet sur les paroles : chaque trait est accroché au mot le plus proche, et le suit quand la
 * taille du texte change.
 */
import { createRandomId } from "../../../shared/ids.js";
import {
  createPen,
  createPenTools,
  createTracePath,
  isScrollingFinger,
  listMoves,
  notePen,
  redrawTrace,
} from "../../../shared/ink/pen.js";
import {
  addLastPoint,
  addPoint,
  isTouching,
  toTracePoint,
} from "../../../shared/ink/trace-points.js";
import { saveData } from "../../../bridges/common.js";
import { isPenKnown } from "../../../shared/ink/known-pen.js";
import { readLyrics, storeChordsInText } from "../lyrics-model.js";
import { getShownLyrics } from "../lyrics-versions.js";
import { getLineMark } from "../song-text.js";
import { render } from "../templates.js";
import { createTraceLayer } from "../traces.js";

const MAX_UNDO = 40;
/** Un trait est écrit en centièmes de la taille du texte. */
const UNITS = 100;
/** Écart, en pixels, entre deux points ; et en unités pour le dernier. */
const MIN_STEP = 1.5;
const MIN_LAST_STEP = 3;
const TRACE_LAYER = ":scope > .lyrics-traces";

export function createAnnotations(view, song, redrawLyrics) {
  const pen = createPen();
  const undoList = [];
  let isActive = false;
  let body = null;
  let toggleButton = null;
  let gesture = null;

  // Avant tout le reste : pendant l'annotation, toucher les paroles n'appuie sur rien.
  const options = { capture: true, passive: false };
  view.addEventListener("touchstart", keepPageStill, options);
  view.addEventListener("pointerdown", startGesture, options);
  view.addEventListener("pointermove", continueGesture, options);
  view.addEventListener("pointerup", endGesture, options);
  view.addEventListener("pointercancel", endGesture, options);
  view.addEventListener("click", ignoreClick, options);
  return { attach, stop };

  /** La page vient d'être dessinée. `button` : `null` si les paroles ne sont pas montrées. */
  function attach(newBody, button) {
    body = newBody;
    toggleButton = button;
    if (!button) isActive = false;
    button?.addEventListener("click", () => {
      isActive = !isActive;
      pen.isErasing = false;
      drawBar();
    });
    drawBar();
  }

  function stop() {
    if (!isActive) return;
    isActive = false;
    drawBar();
  }

  function drawBar() {
    view.querySelector(".annotation-bar")?.remove();
    body.classList.toggle("is-annotating", isActive);
    body.classList.toggle("is-pen-only", isActive && isPenKnown());
    toggleButton?.classList.toggle("p", isActive);
    if (isActive) view.append(createBar());
  }

  function createBar() {
    const { content, refs } = render("annotation-bar");
    refs.undo.disabled = !undoList.length;
    refs.undo.addEventListener("click", undo);
    refs.close.addEventListener("click", stop);
    refs.help.textContent = isPenKnown()
      ? "Écris au stylet, fais défiler avec le doigt."
      : "Écris au stylet ou au doigt sur les paroles.";
    refs.tools.replaceWith(createPenTools(pen, drawBar));
    return content;
  }

  function setTraces(traces) {
    if (traces.length) getShownLyrics(song).lnk = traces;
    else delete getShownLyrics(song).lnk;
  }

  function remember() {
    undoList.push(getShownLyrics(song).lnk || []);
    if (undoList.length > MAX_UNDO) undoList.shift();
  }

  function undo() {
    if (!undoList.length) return;
    setTraces(undoList.pop());
    saveData();
    redrawLyrics();
    drawBar();
  }

  // Gestes
  function isOnPage({ target }) {
    return isActive && body.contains(target);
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
    if (notePen(event)) setTimeout(() => isActive && drawBar());
    if (gesture || event.button > 0 || isScrollingFinger(event)) return;
    event.preventDefault();
    if (pen.isErasing) {
      gesture = { pointerId: event.pointerId, isErasing: true, hasErased: false };
      erase(event);
    } else gesture = startTrace(event);
  }

  function startTrace(event) {
    const word = findNearestWord(body, event);
    if (!word) return null;
    let layer = word.querySelector(TRACE_LAYER);
    if (!layer) {
      layer = createTraceLayer();
      word.append(layer);
    }
    const box = layer.getBoundingClientRect();
    const line = Number(word.closest("[data-line]").dataset.line);
    const { text } = storeChordsInText(readLyrics(getShownLyrics(song)));
    const trace = {
      id: createRandomId("k"),
      c: pen.color,
      w: Number(((pen.width / box.width) * UNITS).toFixed(1)),
      l: line,
      m: Number(word.dataset.word),
      t: getLineMark(text.split("\n")[line] || ""),
      p: [toTracePoint(event, box, UNITS)],
    };
    const path = createTracePath(trace);
    layer.append(path);
    return { pointerId: event.pointerId, box, trace, path };
  }

  function continueGesture(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    event.preventDefault();
    if (gesture.isErasing) {
      erase(event);
      return;
    }
    const { trace, box, path } = gesture;
    const minStep = (MIN_STEP / box.width) * UNITS;
    for (const move of listMoves(event)) {
      addPoint(trace.p, toTracePoint(move, box, UNITS), minStep);
    }
    redrawTrace(path, trace);
  }

  function endGesture(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    const { trace, box } = gesture;
    if (trace) {
      if (event.type === "pointerup") {
        addLastPoint(trace.p, toTracePoint(event, box, UNITS), MIN_LAST_STEP);
      }
      remember();
      setTraces([...(getShownLyrics(song).lnk || []), trace]);
    }
    gesture = null;
    saveData();
    redrawLyrics();
    drawBar();
  }

  function erase(event) {
    const erased = new Set();
    for (const layer of body.querySelectorAll(".lyrics-traces")) {
      const { left, top, width } = layer.getBoundingClientRect();
      const area = { left, top, scaleX: width / UNITS, scaleY: width / UNITS };
      for (const path of layer.children) {
        const trace = getShownLyrics(song).lnk?.find(({ id }) => id === path.dataset.trace);
        if (trace && isTouching(trace.p, event, area)) erased.add(path);
      }
    }
    if (!erased.size) return;
    if (!gesture.hasErased) remember();
    gesture.hasErased = true;
    const ids = [...erased].map((path) => path.dataset.trace);
    setTraces(getShownLyrics(song).lnk.filter(({ id }) => !ids.includes(id)));
    for (const path of erased) path.remove();
  }
}

/** Un mot de la même ligne est préféré : l'écart en hauteur compte double. */
function findNearestWord(body, { clientX, clientY }) {
  let nearest = null;
  let shortest = Infinity;
  for (const word of body.querySelectorAll(".lyrics-word")) {
    const { left, right, top, bottom } = word.getBoundingClientRect();
    const across = Math.max(left - clientX, 0, clientX - right);
    const down = Math.max(top - clientY, 0, clientY - bottom);
    const distance = Math.hypot(across, down * 2);
    if (distance < shortest) {
      shortest = distance;
      nearest = word;
    }
  }
  return nearest;
}
