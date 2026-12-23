/** Annuler et rétablir : les 80 derniers états de la partition. */
const MAX_STATES = 80;

export function createHistory() {
  let past = [];
  let future = [];
  return {
    get canUndo() {
      return past.length > 0;
    },
    get canRedo() {
      return future.length > 0;
    },
    remember(state) {
      past = [...past, state].slice(-MAX_STATES);
      future = [];
    },
    /** Rend l'état d'avant, ou `null`. */
    undo(current) {
      if (!past.length) return null;
      future.push(current);
      return past.pop();
    },
    redo(current) {
      if (!future.length) return null;
      past.push(current);
      return future.pop();
    },
  };
}
