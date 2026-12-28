/**
 * Chemin parcouru, pour revenir sur ses pas. Chaque endroit quitté a une entrée dans l'historique du
 * navigateur : le bouton retour d'Android et le glissement depuis le bord y ramènent aussi.
 */
import { last } from "../../shared/lists.js";

/** `history` : celui du navigateur ; `restore(place)` montre à nouveau un endroit quitté. */
export function createTrail({ history, restore }) {
  const places = [];
  return { remember, getLast: () => last(places), goBack, follow, keepPlace };

  function remember(place) {
    places.push(place);
    keepPlace();
  }

  /** Ajoute à l'historique l'endroit affiché. */
  function keepPlace() {
    try {
      history.pushState({ depth: places.length }, "");
    } catch (error) {
      console.warn("Retour non retenu", error);
    }
  }

  function goBack() {
    if (history.state?.depth === places.length) history.back();
    else returnTo(places.length - 1);
  }

  /** Le navigateur est revenu en arrière : `state` est celui de l'entrée retrouvée. */
  function follow(state) {
    returnTo(state?.depth || 0);
  }

  function returnTo(depth) {
    if (depth < 0 || depth >= places.length) return;
    const [place] = places.splice(depth);
    restore(place);
  }
}
