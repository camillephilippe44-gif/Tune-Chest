/**
 * Stylet sur les paroles : chaque trait est accroché au mot le plus proche, et le suit quand la
 * taille du texte change.
 */
import { setCssVariables } from "../../../shared/dom.js";
import { saveData } from "../../../shared/legacy.js";
import { createRandomId } from "../../../shared/ids.js";
import {
  drawTraceOutline,
  isPenKnown,
  listInkColors,
  readInkSettings,
  rememberPen,
  saveInkSettings,
} from "../../../shared/legacy-songs.js";
import { readLyrics, storeChordsInText } from "../lyrics-model.js";
import { getLineMark } from "../song-text.js";
import { render } from "../templates.js";
import { createTraceLayer, createTracePath } from "../traces.js";
import { addPoint, addLastPoint, isTouching, toTracePoint } from "./trace-points.js";

const MAX_UNDO = 40;
/** Noir du papier : écrit avec la couleur du texte, pour rester lisible sur fond noir. */
const PAPER_BLACK = "#2a2118";
const TEXT_COLOR = "t";
const TRACE_LAYER = ":scope > .lyrics-traces";

export function createAnnotations(view, song, redrawLyrics) {
  const tool = { c: listInkColors()[0], w: 2.4, ...readInkSettings() };
  const undoList = [];
  let isErasing = false;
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
      isErasing = false;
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
    refs.eraser.classList.toggle("p", isErasing);
    refs.eraser.addEventListener("click", () => {
      isErasing = !isErasing;
      drawBar();
    });
    refs.colors.replaceWith(...listInkColors().map(createColorButton));
    for (const button of content.querySelectorAll("[data-width]")) {
      const width = Number(button.dataset.width);
      button.classList.toggle("p", tool.w === width);
      button.addEventListener("click", () => choose({ w: width }));
    }
    return content;
  }

  function createColorButton(inkColor) {
    const color = inkColor === PAPER_BLACK ? TEXT_COLOR : inkColor;
    const { content, refs } = render("annotation-color");
    setCssVariables(refs.color, { "--c": color === TEXT_COLOR ? "var(--fg)" : color });
    refs.color.classList.toggle("on", !isErasing && tool.c === color);
    refs.color.addEventListener("click", () => choose({ c: color }));
    return content;
  }

  function choose(change) {
    Object.assign(tool, change);
    isErasing = false;
    saveInkSettings({ c: tool.c, w: tool.w });
    drawBar();
  }

  function setTraces(traces) {
    if (traces.length) song.lnk = traces;
    else delete song.lnk;
  }

  function remember() {
    undoList.push(song.lnk || []);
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
    if (event.pointerType === "pen" && !isPenKnown()) {
      rememberPen();
      setTimeout(() => isActive && drawBar());
    }
    const isScrolling = event.pointerType === "touch" && isPenKnown();
    if (gesture || event.button > 0 || isScrolling) return;
    event.preventDefault();
    if (isErasing) {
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
    const { text } = storeChordsInText(readLyrics(song));
    const trace = {
      id: createRandomId("k"),
      c: tool.c,
      w: Number(((tool.w / box.width) * 100).toFixed(1)),
      l: line,
      m: Number(word.dataset.word),
      t: getLineMark(text.split("\n")[line] || ""),
      p: [toTracePoint(event, box)],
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
    const events = event.getCoalescedEvents?.() || [];
    for (const step of events.length ? events : [event]) {
      addPoint(trace.p, toTracePoint(step, box), box.width);
    }
    path.setAttribute("d", drawTraceOutline(trace));
  }

  function endGesture(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    const { trace, box } = gesture;
    if (trace) {
      if (event.type === "pointerup") addLastPoint(trace.p, toTracePoint(event, box));
      remember();
      setTraces([...(song.lnk || []), trace]);
    }
    gesture = null;
    saveData();
    redrawLyrics();
    drawBar();
  }

  function erase(event) {
    const erased = new Set();
    for (const layer of body.querySelectorAll(".lyrics-traces")) {
      const box = layer.getBoundingClientRect();
      for (const path of layer.children) {
        const trace = song.lnk?.find(({ id }) => id === path.dataset.trace);
        if (trace && isTouching(trace.p, event, box)) erased.add(path);
      }
    }
    if (!erased.size) return;
    if (!gesture.hasErased) remember();
    gesture.hasErased = true;
    const ids = [...erased].map((path) => path.dataset.trace);
    setTraces(song.lnk.filter(({ id }) => !ids.includes(id)));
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
