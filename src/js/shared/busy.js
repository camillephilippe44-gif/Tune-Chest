/** La personne est-elle en train de faire quelque chose qu'un écran redessiné interromprait ? */

/** Fenêtres ouvertes ; les anciennes n'ont pas la classe `overlay`. */
const WINDOWS = '.overlay, [style*="inset:0"], [style*="inset: 0"]';

export const isWindowOpen = () => Boolean(document.querySelector(WINDOWS));
export const isTyping = () => Boolean(document.activeElement?.matches("input, textarea, select"));
export const isBusy = () => isWindowOpen() || isTyping();
