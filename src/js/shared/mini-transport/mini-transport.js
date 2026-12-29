/**
 * Lecteur condensé, commun aux liens (js/features/link-player/) et au dictaphone (recorder/player/).
 * Il ne joue rien : il montre l'état qu'on lui donne et prévient quand on le touche.
 */
import { padSeconds, toMinutes } from "../duration/duration.js";
import { loadTemplates, updateCssVariables } from "../dom.js";
import html from "./mini-transport.html";

const render = loadTemplates(html);

const formatTime = (seconds) => {
  const total = Math.round(seconds);
  return `${toMinutes(total)}:${padSeconds(total)}`;
};

/**
 * `volumeBar` : barre de volume du son, s'il peut en avoir une.
 * Rend `{ row, show }` ; `show` reçoit `{ time, duration, isPlaying, isLoading }`.
 */
export function createMiniTransport({ onToggle, onSeek, volumeBar }) {
  const { refs } = render("mini-transport");
  const { row, play, bar, position } = refs;
  if (volumeBar) refs.side.append(volumeBar);
  let shown = { time: 0, duration: 0, isPlaying: false, isLoading: false };
  let isDragging = false;

  const draw = (time) => {
    const { duration } = shown;
    position.max = String(duration || 1);
    position.value = String(time);
    updateCssVariables(bar, { "--part": String(duration ? Math.min(1, time / duration) : 0) });
    refs.time.textContent = `${formatTime(time)} / ${duration ? formatTime(duration) : "–:––"}`;
  };
  const show = (state) => {
    shown = state;
    play.textContent = state.isPlaying ? "⏸\uFE0E" : "▶";
    play.setAttribute("aria-label", state.isPlaying ? "Pause" : "Lecture");
    row.classList.toggle("is-loading", Boolean(state.isLoading));
    if (!isDragging) draw(state.time);
  };

  const getTimeAt = ({ clientX }) => {
    const { left, width } = bar.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - left) / width)) * shown.duration;
  };
  const stopDragging = (event) => {
    if (!isDragging) return;
    isDragging = false;
    if (event.type === "pointerup") onSeek(getTimeAt(event));
  };
  bar.addEventListener("pointerdown", (event) => {
    if (!shown.duration) return;
    isDragging = true;
    bar.setPointerCapture(event.pointerId);
    draw(getTimeAt(event));
  });
  bar.addEventListener("pointermove", (event) => isDragging && draw(getTimeAt(event)));
  bar.addEventListener("pointerup", stopDragging);
  bar.addEventListener("pointercancel", stopDragging);
  // Au clavier et avec VoiceOver.
  position.addEventListener("input", () => onSeek(Number(position.value)));
  play.addEventListener("click", onToggle);

  show(shown);
  return { row, show };
}
