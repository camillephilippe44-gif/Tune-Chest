/** Boutons d'un morceau ouvert dans le répertoire Céilí : ceux de Mes morceaux, et les siens. */
import { copyToOwnTunes } from "../../bridges/band.js";
import { openTuneInCatalog } from "../../bridges/catalog.js";
import {
  displayTitle,
  redrawTuneList,
  refreshNavigation,
  saveData,
  toast,
} from "../../bridges/common.js";
import { isCeilidhOnly, moveToOwnTunes } from "../../shared/ceilidh-tunes.js";
import { getRepertoireTunes, removeFromRepertoire } from "./model/group-repertoires.js";
import { findInGroup } from "./repertoire-tunes.js";

/** Un morceau gardé dans Céilí n'est ni dans À apprendre, ni dans les brouillons. */
const ONLY_IN_OWN_TUNES = ["learn", "draft"];
/** Le morceau d'un autre se lit et s'imprime ; pour le changer, il faut en prendre une copie. */
const FOR_ALL = ["discs", "export"];

const saveAndRedraw = () => {
  saveData();
  refreshNavigation();
  redrawTuneList();
};

const createOpening = (tune) => ({
  icon: "📂",
  label: "Ouvrir",
  title: "Ouvrir dans Mes morceaux",
  onClick: () => openTuneInCatalog(tune),
});
const createRemoval = (onClick) => ({
  icon: "✕",
  label: "Retirer",
  title: "Retirer du répertoire",
  onClick,
});

export function changeOwnActions(tune, actions) {
  if (isCeilidhOnly(tune)) {
    const move = {
      icon: "＋",
      label: "Ajouter",
      title: "Ajouter à Mes morceaux",
      onClick: () => moveTune(tune),
    };
    return [...actions.filter(({ id }) => !ONLY_IN_OWN_TUNES.includes(id)), move];
  }
  return [...actions, createOpening(tune), createRemoval(() => removeFromOwn(tune))];
}

function moveTune(tune) {
  moveToOwnTunes(tune);
  saveAndRedraw();
  toast("Ajouté à Mes morceaux", displayTitle(tune.title));
}

/** Il reste dans Mes morceaux, et dans les programmes. */
function removeFromOwn(tune) {
  tune.kl = false;
  saveAndRedraw();
  toast("Retiré du répertoire Céilí", "Il reste dans Mes morceaux");
}

export function changeGroupActions(repertoire, tune, actions) {
  const removal = createRemoval(() => removeFromGroup(repertoire, tune));
  if (!getRepertoireTunes(repertoire).includes(tune)) {
    return [...actions, createOpening(tune), removal];
  }
  const copy = {
    icon: "＋",
    label: "Ajouter",
    title: "Ajouter à Mes morceaux, pour le modifier",
    onClick: () => copyTune(repertoire, tune),
  };
  return [copy, ...actions.filter(({ id }) => FOR_ALL.includes(id)), removal];
}

function copyTune({ name }, tune) {
  const { w: musicians, ...copy } = tune;
  copyToOwnTunes(copy, name);
  redrawTuneList();
}

function removeFromGroup(repertoire, tune) {
  removeFromRepertoire(repertoire, findInGroup(repertoire, tune));
  saveAndRedraw();
  toast("Retiré du répertoire du groupe", displayTitle(tune.title));
}
