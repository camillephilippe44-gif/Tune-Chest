/**
 * Abonnements aux suites d'autres musiciens : `abo` dans le catalogue, `[{ id, name }]`. Ils suivent
 * donc la personne sur ses appareils ; les suites, elles, restent chez leur musicien.
 */
import { getData, saveData } from "../../../bridges/common.js";

export const listSubscriptions = () => getData().abo || [];
export const isSubscribed = (userId) => listSubscriptions().some(({ id }) => id === userId);

export function subscribe({ user_id: id, pseudo }) {
  if (isSubscribed(id)) return;
  getData().abo = [...listSubscriptions(), { id, name: pseudo || "?" }];
  saveData();
}
export function unsubscribe(userId) {
  getData().abo = listSubscriptions().filter(({ id }) => id !== userId);
  saveData();
}

/** Musicien dont on regarde les suites. */
let shownId = null;
export const chooseShown = (userId) => {
  shownId = userId;
};
/** À défaut, le premier abonnement : après une mise à jour, l'écran se rouvre. */
export const getShown = () =>
  listSubscriptions().find(({ id }) => id === shownId) || listSubscriptions()[0];
