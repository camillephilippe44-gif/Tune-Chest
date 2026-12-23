/** Index alphabétique à droite de la liste : on y glisse le doigt pour sauter à une lettre. */
import { updateCssVariables } from "../../shared/dom.js";
import { OTHER_LETTER } from "./sections.js";
import { render } from "./templates.js";

const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", OTHER_LETTER];
const MIN_SECTIONS = 3;
const MIN_MUSICIANS = 14;
const SPACE_ABOVE = 70;
const BUBBLE_RADIUS = 36;
const BUBBLE_OFFSET = 50;
const BUBBLE_DELAY_MS = 350;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Lettre présente la plus proche de celle touchée ; à égale distance, la suivante. */
export function findNearestLetter(index, available) {
  for (let distance = 0; distance < LETTERS.length; distance += 1) {
    for (const letter of [LETTERS[index + distance], LETTERS[index - distance]]) {
      if (available.has(letter)) return letter;
    }
  }
  return null;
}

/** Les titres de la liste sont repérés par `data-az="lettre"`, les musiciens par `data-mu`. */
export function mountLetterBar(list) {
  document.getElementById("azbar")?.remove();
  const headings = new Map();
  for (const heading of list.querySelectorAll("[data-az]")) {
    if (!headings.has(heading.dataset.az)) headings.set(heading.dataset.az, heading);
  }
  const count = list.querySelectorAll("[data-mu]").length;
  if (headings.size < MIN_SECTIONS || count < MIN_MUSICIANS) return;

  const { bar, bubble } = render("letter-bar").refs;
  bubble.before(...LETTERS.map((letter) => createLetter(letter, headings.has(letter))));
  document.getElementById("v").append(bar);
  followFinger(bar, bubble, headings);
}

function createLetter(letter, isAvailable) {
  const element = document.createElement("span");
  element.textContent = letter;
  element.classList.toggle("on", isAvailable);
  return element;
}

function followFinger(bar, bubble, headings) {
  const available = new Set(headings.keys());
  /** Place de la barre au début du geste : elle ne doit pas bouger sous le doigt. */
  let area = null;
  let current = "";

  const goTo = (y) => {
    const position = Math.floor(((y - area.top) / area.height) * LETTERS.length);
    const letter = findNearestLetter(clamp(position, 0, LETTERS.length - 1), available);
    if (letter === current) return;
    current = letter;
    const top = headings.get(letter).getBoundingClientRect().top + window.scrollY - SPACE_ABOVE;
    window.scrollTo({ top, behavior: "auto" });
    const height = clamp(y - area.top - BUBBLE_OFFSET, BUBBLE_RADIUS, area.height - BUBBLE_RADIUS);
    updateCssVariables(bubble, { "--bubble-top": `${height}px` });
    bubble.textContent = letter;
    bubble.classList.add("on");
    navigator.vibrate?.(5);
  };
  const release = () => {
    area = null;
    setTimeout(() => bubble.classList.remove("on"), BUBBLE_DELAY_MS);
  };

  bar.addEventListener("pointerdown", (event) => {
    area = bar.getBoundingClientRect();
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
}
