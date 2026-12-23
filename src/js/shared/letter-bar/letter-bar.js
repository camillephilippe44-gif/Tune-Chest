/** Index alphabétique au bord d'une liste : on y glisse le doigt pour sauter à une lettre. */
import { loadTemplates, updateCssVariables } from "../dom.js";
import html from "./letter-bar.html";
import { findNearestLetter } from "./letters.js";

const BUBBLE_RADIUS = 36;
const BUBBLE_OFFSET = 50;
const BUBBLE_DELAY_MS = 350;

const render = loadTemplates(html);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * Crée la barre, à placer dans la page.
 * - `letters` : lettres écrites ; `present` : celles qui ont au moins une ligne, mises en couleur.
 * - `listReachable()` : lettres où l'on peut aller, relues au début de chaque geste.
 * - `onLetter(letter)` : aller à cette lettre.
 */
export function createLetterBar({ letters, present, isLeft = false, listReachable, onLetter }) {
  const { bar, bubble } = render("letter-bar").refs;
  bar.classList.toggle("is-left", isLeft);
  const places = letters.map((letter) => createLetter(letter, present.has(letter)));
  bubble.before(...places);

  /** Place des lettres au début du geste : elle ne doit pas bouger sous le doigt. */
  let area = null;
  let reachable = present;
  let current = "";

  const goTo = (y) => {
    const position = Math.floor(((y - area.top) / area.height) * letters.length);
    const letter = findNearestLetter(letters, clamp(position, 0, letters.length - 1), reachable);
    if (!letter) return;
    const height = clamp(y - area.top - BUBBLE_OFFSET, BUBBLE_RADIUS, area.height - BUBBLE_RADIUS);
    updateCssVariables(bubble, { "--bubble-top": `${height}px` });
    bubble.textContent = letter;
    bubble.classList.add("on");
    if (letter === current) return;
    current = letter;
    onLetter(letter);
    navigator.vibrate?.(5);
  };
  const release = () => {
    area = null;
    setTimeout(() => bubble.classList.remove("on"), BUBBLE_DELAY_MS);
  };

  bar.addEventListener("pointerdown", (event) => {
    area = measureLetters(places);
    reachable = listReachable();
    current = "";
    bar.setPointerCapture(event.pointerId);
    event.preventDefault();
    goTo(event.clientY);
  });
  bar.addEventListener("pointermove", (event) => {
    if (!area) return;
    event.preventDefault();
    goTo(event.clientY);
  });
  bar.addEventListener("pointerup", release);
  bar.addEventListener("pointercancel", release);

  return { bar, isInUse: () => area !== null };
}

function createLetter(letter, isPresent) {
  const element = document.createElement("span");
  element.textContent = letter;
  element.classList.toggle("on", isPresent);
  return element;
}

function measureLetters(places) {
  const { top } = places[0].getBoundingClientRect();
  const { bottom } = places[places.length - 1].getBoundingClientRect();
  return { top, height: bottom - top };
}
