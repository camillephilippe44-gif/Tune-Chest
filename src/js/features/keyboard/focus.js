/** Touche Tab : elle reste dans la fenêtre ouverte. Entrée : comme un clic. */
import { findTopWindow } from "../../shared/keyboard.js";

const FOCUSABLE = [
  "button:not(:disabled)",
  "a[href]",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  "summary",
  '[tabindex="0"]',
].join(", ");
/** Cartes, titres et cases à cocher : le navigateur ne les actionne pas lui-même avec Entrée. */
const CLICKABLE =
  '[tabindex="0"]:not(button, a, input, select, textarea, summary), input[type="checkbox"]';

export function keepFocusInWindow(event) {
  const openWindow = findTopWindow();
  if (!openWindow) return;
  const places = [...openWindow.querySelectorAll(FOCUSABLE)].filter(
    (element) => element.getClientRects().length > 0,
  );
  if (!places.length) return;
  const first = places[0];
  const last = places[places.length - 1];
  const { activeElement } = document;
  const isOutside = !openWindow.contains(activeElement);
  if (event.shiftKey ? isOutside || activeElement === first : isOutside || activeElement === last) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

/** Rend `true` si la touche a actionné l'élément choisi. */
export function clickFocused(event) {
  const { key, target } = event;
  if (key !== "Enter") return false;
  if (!(target instanceof HTMLElement) || !target.matches(CLICKABLE)) return false;
  event.preventDefault();
  target.click();
  return true;
}
