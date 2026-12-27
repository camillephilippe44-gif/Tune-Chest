/** Touches du clavier quand le curseur est dans la tablature (tablature/cursor.js). */
const DIGIT = /^(?:Digit|Numpad)(\d)$/;
const STRING_STEPS = { ArrowUp: -1, ArrowDown: 1 };

/** Sur les claviers AZERTY, les chiffres du haut s'écrivent sans la touche Maj. */
export const readDigit = ({ code }) => {
  const digit = DIGIT.exec(code)?.[1];
  return digit == null ? null : Number(digit);
};

/** Rend ce que fait la touche, ou `null` si elle garde son rôle habituel. */
export function findTabAction(event, cursor) {
  const { key, shiftKey } = event;
  if (event.altKey || event.metaKey || event.ctrlKey) return null;
  const digit = readDigit(event);
  if (digit != null) return () => cursor.typeDigit(digit);
  if (key in STRING_STEPS) {
    const move = shiftKey ? cursor.moveToString : cursor.changeString;
    return () => move(STRING_STEPS[key]);
  }
  if (key.toLowerCase() === "i") return cursor.startAdding;
  if (shiftKey) return null;
  if (key === "ArrowRight") return cursor.advance;
  return key === "ArrowLeft" ? cursor.goBack : null;
}
