/** Annuler et rétablir, dans une version de la grille. Aucun accès à l'écran. */
import { copyData, last } from "../../../shared/lists.js";

const MAX_STATES = 150;
/** Tapés à la suite, les accords ne font qu'une étape. */
const TYPING_DELAY = 900;
const PROPERTIES = ["m", "rep", "k", "pp", "ps", "capo", "src", "asig", "ok", "pn", "pl"];

export function createHistory(grid) {
  const read = () => JSON.stringify(PROPERTIES.map((name) => grid[name] ?? null));
  let states = [{ text: read(), isTyping: false, time: 0 }];
  let position = 0;

  return {
    canUndo: () => position > 0,
    canRedo: () => position < states.length - 1,
    /** `isTyping` : le changement vient du champ de texte. */
    record({ isTyping = false } = {}) {
      const text = read();
      if (text === states[position].text) return;
      states = states.slice(0, position + 1);
      const previous = last(states);
      const time = Date.now();
      const isSameTyping = isTyping && previous.isTyping && time - previous.time < TYPING_DELAY;
      if (isSameTyping && position > 0) states.pop();
      states.push({ text, isTyping, time });
      states = states.slice(-MAX_STATES);
      position = states.length - 1;
    },
    /** `step` : -1 pour annuler, 1 pour rétablir. Rend `false` s'il n'y a plus rien. */
    move(step) {
      const state = states[position + step];
      if (!state) return false;
      position += step;
      const values = JSON.parse(state.text);
      PROPERTIES.forEach((name, index) => {
        if (values[index] === null) delete grid[name];
        else grid[name] = copyData(values[index]);
      });
      return true;
    },
  };
}
