/** Garde la page à la bonne hauteur sur iPhone et iPad (voir js/shared/viewport.js). */
import { rememberPen } from "../../shared/ink/known-pen.js";
import { isTypingIn } from "../../shared/keyboard.js";
import { settleViewport } from "../../shared/viewport.js";

const DELAYS_MS = { focus: 250, resize: 150, back: 300, touch: 350, rotation: 400 };
const TOLERANCE = 30;

const isTyping = () => isTypingIn(document.activeElement);
const settleAfter = (delay) => setTimeout(() => !isTyping() && settleViewport(), delay);

function isBarMisplaced() {
  const bar = document.getElementById("tbar");
  const { visualViewport } = window;
  if (!bar || !visualViewport || getComputedStyle(bar).display === "none") return false;
  const bottom = visualViewport.height + visualViewport.offsetTop;
  return Math.abs(bar.getBoundingClientRect().bottom - bottom) > TOLERANCE;
}

export function keepViewportSettled() {
  document.addEventListener("focusout", () => settleAfter(DELAYS_MS.focus));
  window.visualViewport?.addEventListener("resize", () => settleAfter(DELAYS_MS.resize));
  window.addEventListener("orientationchange", () => settleAfter(DELAYS_MS.rotation));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) settleAfter(DELAYS_MS.back);
  });
  const settleIfNeeded = () => {
    if (!isTyping() && isBarMisplaced()) settleViewport();
  };
  const options = { capture: true };
  document.addEventListener(
    "pointerup",
    () => setTimeout(settleIfNeeded, DELAYS_MS.touch),
    options,
  );
}

/** Dès qu'un stylet touche l'écran, le doigt sert à faire défiler les pages que l'on annote. */
export function noticePen() {
  const notice = ({ pointerType }) => {
    if (pointerType === "pen") rememberPen();
  };
  // Le stylet de certains iPad s'annonce avant de toucher l'écran.
  document.addEventListener("pointerover", notice, { capture: true });
  document.addEventListener("pointerdown", notice, { capture: true });
}
