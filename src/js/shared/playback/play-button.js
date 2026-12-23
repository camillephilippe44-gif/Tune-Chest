/**
 * Bouton « ▶ » qui devient « ■ » pendant la lecture.
 *
 * Classe `tg` : bouton remis à son texte (`data-l`) quand la lecture s'arrête ; `data-pl="1"` : c'est
 * lui qui joue ; `data-auto="1"` : bouton ordinaire, transformé le temps de la lecture.
 */
const PLAYING = "1";
/** Un bouton qui n'a qu'un symbole garde sa taille. */
const MAX_SYMBOL_LENGTH = 3;

/** Bouton touché à l'instant : c'est lui qui a lancé la lecture. */
let touchedButton = null;

export const isPlayingButton = (button) => button.dataset.pl === PLAYING;
export const isAutomatic = (button) => button.dataset.auto === "1";
const isOwnToggle = (button) => button.classList.contains("tg") && !isAutomatic(button);

export function rememberTouchedButton(button) {
  touchedButton = button;
  setTimeout(() => {
    touchedButton = null;
  }, 0);
}

/** Transforme le bouton touché en « ■ », sauf s'il s'en occupe lui-même. */
export function markPlayingButton() {
  const button = touchedButton;
  if (!button?.isConnected || isOwnToggle(button)) return;
  button.classList.add("tg");
  button.dataset.auto = "1";
  showStop(button);
}

function showStop(button) {
  button.dataset.l ??= button.textContent;
  button.dataset.pl = PLAYING;
  const isSymbol = button.dataset.l.trim().length <= MAX_SYMBOL_LENGTH;
  button.textContent = isSymbol ? "■" : "■ Stop";
}

export function resetButtons() {
  for (const button of document.querySelectorAll(".tg")) {
    button.textContent = button.dataset.l;
    button.dataset.pl = "";
  }
}

/** Lance `start` comme si l'on avait touché `button`. */
export function playAs(button, start) {
  const isOwn = button && isOwnToggle(button);
  touchedButton = isOwn ? null : button;
  start();
  touchedButton = null;
  if (isOwn) showStop(button);
}
