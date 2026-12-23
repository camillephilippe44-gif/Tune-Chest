/** Annuler et rétablir. Chaque état est gardé en texte. Aucun accès à l'écran. */
const MAX_STATES = 120;

export function createHistory(initialState) {
  let states = [JSON.stringify(initialState)];
  let position = 0;

  return {
    canUndo: () => position > 0,
    canRedo: () => position < states.length - 1,
    record(state) {
      const text = JSON.stringify(state);
      if (text === states[position]) return;
      states = [...states.slice(0, position + 1), text].slice(-MAX_STATES);
      position = states.length - 1;
    },
    /** `step` : -1 pour annuler, 1 pour rétablir. Rend l'état retrouvé, ou `null`. */
    move(step) {
      if (!(position + step in states)) return null;
      position += step;
      return JSON.parse(states[position]);
    },
  };
}
