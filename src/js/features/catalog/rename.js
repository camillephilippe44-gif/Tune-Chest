/** Changer le titre d'un morceau. */
import {
  cleanSetName,
  displayTitle,
  getSets,
  suggestSetName,
  toast,
} from "../../bridges/common.js";
import { rememberSessionId } from "../../bridges/tune.js";

/**
 * Le titre d'origine (`ot`) est gardé pour la recherche, les versions et les morceaux en commun.
 * Les suites au nom automatique suivent. Rend `false` si le titre est vide ou inchangé.
 */
export function renameTune(tune, text) {
  const title = displayTitle(text);
  if (!title || title === tune.title) return false;
  rememberSessionId(tune);
  const autoNamed = getSets().filter(
    ({ name, ids }) => name && cleanSetName(name) === suggestSetName(ids),
  );

  tune.ot ||= tune.title;
  tune.title = title;
  if (tune.ot === title) delete tune.ot;
  if (tune.abc) tune.abc = tune.abc.replace(/^T:.*$/m, () => `T:${title}`);
  for (const set of autoNamed) set.name = suggestSetName(set.ids);
  toast("✏️ Titre modifié", title);
  return true;
}
