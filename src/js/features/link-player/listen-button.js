/** Boutons « ▶ » qui deviennent « ■ » tant que le lecteur du bas montre leur enregistrement. */
const LISTEN = { symbol: "▶", name: "Écouter" };
const STOP = { symbol: "■", name: "Arrêter" };

/** `hasLabel` : le bouton montre aussi le mot, « ▶ Écouter ». */
export function prepareListenButton(button, { url, hasLabel }) {
  button.dataset.listen = url;
  if (hasLabel) button.dataset.label = "1";
}

export const isListening = (button) => button.ariaPressed === "true";

/** `openUrl` : lien montré par le lecteur ; vide s'il est fermé. */
export function showListening(button, openUrl) {
  const isOpen = button.dataset.listen === openUrl;
  const { symbol, name } = isOpen ? STOP : LISTEN;
  button.textContent = button.dataset.label ? `${symbol} ${name}` : symbol;
  button.ariaLabel = name;
  button.title = name;
  button.ariaPressed = String(isOpen);
  button.classList.toggle("p", isOpen);
}

export function refreshListenButtons(openUrl) {
  for (const button of document.querySelectorAll("[data-listen]")) showListening(button, openUrl);
}
