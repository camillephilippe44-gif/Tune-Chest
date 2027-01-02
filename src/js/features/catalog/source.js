/**
 * D'où viennent les morceaux de la liste : Mes morceaux, ou un autre écran qui la reprend, comme le
 * répertoire Céilí.
 *
 * Une source a un `tab` et une fonction `listTunes`, et si elle le veut :
 * - `createHeader`, `createFooter` : au-dessus et au-dessous de la liste ;
 * - `getEmptyText` : ce qui est dit quand elle est vide ;
 * - `getAside` : un dernier groupe replié, avec `label` et `tunes` ;
 * - `describe` : une ligne de plus sur la carte d'un morceau ;
 * - `changeActions` : reçoit un morceau et ses boutons, rend les boutons à montrer ;
 * - `isForeign` : il n'est pas à moi, je peux le lire et l'écouter, pas le modifier.
 */
import { getActiveTab, getTunes } from "../../bridges/common.js";

let source = null;

export const setSource = (newSource) => {
  source = newSource;
};
/** Rien dans Mes morceaux et À apprendre. */
export const getSource = () => (source?.tab === getActiveTab() ? source : null);

export const listTunes = () => getSource()?.listTunes() ?? getTunes();
export const isForeign = (tune) => Boolean(getSource()?.isForeign?.(tune));
