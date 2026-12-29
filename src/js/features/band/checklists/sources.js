/**
 * D'où vient une liste à cocher : du groupe, partagée entre ses membres, ou de moi seul.
 * Une source sait lire ses listes, en ajouter une et en retirer une. Une liste se relit à chaque
 * geste (`find`) : la synchro remplace les objets.
 */
import { getMyPseudo } from "../../../bridges/sharing.js";
import { changeMySet, getMySet } from "../../../services/my-sets.js";
import { listActive, removeRecord } from "../accounts/records.js";

/** Mes listes, dans ce que je note pour moi seul (services/my-sets.js). */
const MINE = "lists";

export const createBandSource = (band) => ({
  isShared: true,
  getAuthor: getMyPseudo,
  removalQuestion: "Retirer cette liste ? Chaque membre pourra la remettre.",
  list: () => listActive(band.chk),
  find: (id) => band.chk.find((list) => list.id === id),
  add: (list) => band.chk.push(list),
  remove: removeRecord,
});

const listMine = () => getMySet(MINE).ls || [];
export const MY_SOURCE = {
  isShared: false,
  getAuthor: () => "",
  removalQuestion: "Supprimer cette liste ?",
  list: listMine,
  find: (id) => listMine().find((list) => list.id === id),
  add: (list) => changeMySet(MINE, "ls", [...listMine(), list]),
  remove({ id }) {
    const others = listMine().filter((list) => list.id !== id);
    changeMySet(MINE, "ls", others.length ? others : null);
  },
};
