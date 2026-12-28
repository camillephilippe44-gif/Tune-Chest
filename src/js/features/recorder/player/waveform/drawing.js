/** Dessin de la forme d'onde, de la section A–B et de la tête de lecture. */
import { hasEnd, hasStart } from "../state.js";
import { toX } from "./view.js";

const BAR_STEP = 2.2;
const MIN_BARS = 60;
const MAX_BARS = 600;
const BAR_GAP = 0.4;
const MARGIN = 6;
const SAMPLES_PER_BAR = 64;
const HIGHEST_PEAK = 255;

const GREY = "rgba(128,128,128,.55)";
const EMPTY_LINE = "rgba(128,128,128,.3)";
const LOOP_COLOR = "#3b8fe0";
const LOOP_FILL = "rgba(59,143,224,.22)";
const SELECTION_FILL = "rgba(128,128,128,.16)";
const DEFAULT_ACCENT = "#c85a0f";
const TAG = { width: 18, height: 16, radius: 4, textY: 12, font: "bold 11px system-ui,sans-serif" };

/** `getLevels(vue, nombre de barres)` rend des hauteurs de 0 à 1, ou `null` si elles manquent. */
export function drawWaveform(canvas, { duration, time, view, loop, getLevels }) {
  const { context, width, height } = prepareCanvas(canvas);
  const accent = readAccentColor();
  if (hasStart(loop) || hasEnd(loop)) drawLoop({ context, view, width, height, duration, loop });

  const playhead = toX(time, view, width);
  const barCount = Math.max(MIN_BARS, Math.min(MAX_BARS, Math.floor(width / BAR_STEP)));
  const levels = getLevels(view, barCount);
  if (levels) drawBars({ context, levels, width, height, playhead, accent });
  else {
    context.fillStyle = EMPTY_LINE;
    context.fillRect(0, height / 2 - 1, width, 2);
  }
  if (playhead < 0 || playhead > width) return;
  context.fillStyle = accent;
  context.fillRect(playhead - 1, 0, 2, height);
}

function prepareCanvas(canvas) {
  const { clientWidth: width, clientHeight: height } = canvas;
  const density = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(width * density)) {
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
  }
  const context = canvas.getContext("2d");
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, width, height);
  return { context, width, height };
}

const readAccentColor = () =>
  getComputedStyle(document.documentElement).getPropertyValue("--ac").trim() || DEFAULT_ACCENT;

function drawBars({ context, levels, width, height, playhead, accent }) {
  const step = width / levels.length;
  levels.forEach((level, index) => {
    const x = index * step;
    const barHeight = Math.max(1, Math.min(1, level) * (height - MARGIN));
    context.fillStyle = x <= playhead ? accent : GREY;
    context.fillRect(x, (height - barHeight) / 2, Math.max(1, step - BAR_GAP), barHeight);
  });
}

function drawLoop({ context, view, width, height, duration, loop }) {
  const startX = toX(loop.start ?? 0, view, width);
  const endX = toX(loop.end ?? duration, view, width);
  context.fillStyle = loop.isOn ? LOOP_FILL : SELECTION_FILL;
  context.fillRect(startX, 0, endX - startX, height);
  if (hasStart(loop)) drawTag(context, startX, height, "A");
  if (hasEnd(loop)) drawTag(context, endX, height, "B");
}

function drawTag(context, x, height, letter) {
  context.fillStyle = LOOP_COLOR;
  context.fillRect(x - 1, 0, 2, height);
  context.beginPath();
  const box = [x - TAG.width / 2, 0, TAG.width, TAG.height];
  if (context.roundRect) context.roundRect(...box, TAG.radius);
  else context.rect(...box);
  context.fill();
  context.fillStyle = "#fff";
  context.font = TAG.font;
  context.textAlign = "center";
  context.fillText(letter, x, TAG.textY);
}

/** Hauteurs lues dans le son lui-même : précises même très agrandies. */
export function readSampleLevels({ samples, sampleRate }, gain, view, barCount) {
  const first = Math.floor(view.start * sampleRate);
  const perBar = Math.max(1, Math.floor((view.length * sampleRate) / barCount));
  const step = Math.max(1, Math.floor(perBar / SAMPLES_PER_BAR));
  return Array.from({ length: barCount }, (_, bar) => {
    const start = first + bar * perBar;
    let highest = 0;
    for (let index = start; index < start + perBar; index += step) {
      highest = Math.max(highest, Math.abs(samples[index] || 0));
    }
    return highest * gain;
  });
}

/** Hauteurs lues dans la forme d'onde déjà calculée. */
export function readPeakLevels(peaks, duration, view, barCount) {
  return Array.from({ length: barCount }, (_, bar) => {
    const time = view.start + ((bar + 0.5) / barCount) * view.length;
    const index = Math.min(peaks.length - 1, Math.floor((time / duration) * peaks.length));
    return peaks[index] / HIGHEST_PEAK;
  });
}
