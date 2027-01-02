/** Un air trouvé dans une base ou en l'écoutant : le mien si je l'ai déjà, sinon gardé dans Céilí. */
import { addCeilidhOnly, listAllTunes } from "../../shared/ceilidh-tunes.js";
import { isSameTune } from "./model/repeats.js";

/** Rend le morceau rangé, jouable en céilí. À enregistrer ensuite. */
export function storeFound(tune) {
  const own = listAllTunes().find((other) => isSameTune(other, tune));
  if (own) own.kl = true;
  else addCeilidhOnly(tune);
  return own || tune;
}
