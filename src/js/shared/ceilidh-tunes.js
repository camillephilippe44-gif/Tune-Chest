/**
 * Répertoire Céilí : les morceaux marqués « jouable en céilí » (`kl`) de Mes morceaux, et ceux que
 * l'on ne joue qu'en céilí, gardés à part dans `ktunes` pour ne pas encombrer Mes morceaux.
 */
import { getData, getTunes } from "../bridges/common.js";

export const isCeilidhTune = (tune) => Boolean(tune?.kl);

const listOwnTunes = () => getData().ktunes || [];
/** Un morceau gardé seulement dans Céilí. */
export const findCeilidhOnlyTune = (id) =>
  listOwnTunes().find((tune) => String(tune.id) === String(id));
export const isCeilidhOnly = (tune) => listOwnTunes().includes(tune);

/** Mes morceaux et ceux du céilí seulement. */
export const listAllTunes = () => [...getTunes(), ...listOwnTunes()];
export const listCeilidhTunes = () => listAllTunes().filter(isCeilidhTune);

/** À enregistrer ensuite. */
export function addCeilidhOnly(tune) {
  tune.kl = true;
  getData().ktunes = [...listOwnTunes(), tune];
}
export function forgetCeilidhOnly(tune) {
  getData().ktunes = listOwnTunes().filter((other) => other !== tune);
}
/** Il garde son identifiant : les programmes le retrouvent. */
export function moveToOwnTunes(tune) {
  forgetCeilidhOnly(tune);
  getTunes().push(tune);
}
