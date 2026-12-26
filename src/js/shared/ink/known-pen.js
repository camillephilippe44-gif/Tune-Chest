/** Couleurs du stylet, et mémoire du fait qu'un stylet a déjà servi depuis l'ouverture. */

export const INK_COLORS = ["#c0392b", "#1f6feb", "#2a2118", "#2e9e44"];
/** La classe sert aussi aux feuilles de style : le doigt fait alors défiler la page. */
const PEN_SEEN = "penseen";

export const isPenKnown = () => document.documentElement.classList.contains(PEN_SEEN);
export function rememberPen() {
  if (isPenKnown()) return;
  document.documentElement.classList.add(PEN_SEEN);
  listeners.forEach((listener) => listener());
}

const listeners = [];
/** `listener` est appelé au premier contact du stylet. */
export const onPenSeen = (listener) => listeners.push(listener);
