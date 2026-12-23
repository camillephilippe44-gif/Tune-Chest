/** Identifiant nouveau : une lettre qui dit ce que c'est, l'heure, et un peu de hasard. */
export const createRandomId = (prefix) =>
  prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
