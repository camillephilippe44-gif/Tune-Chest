/** Version d'un morceau d'une figure : en choisir une autre, ou corriger sa partition. */
import { displayTitle, findTune, toast } from "../../bridges/common.js";
import { editTuneScore, setShownVersion } from "../../bridges/tune.js";
import { addOrComplete } from "../../shared/catalog-tunes.js";
import { listAllTunes } from "../../shared/ceilidh-tunes.js";
import { preferVersion } from "../../shared/music/versions.js";
import { completeVersion } from "../../shared/tune-panel/version-choice/complete-version.js";
import { openVersionChoice } from "../../shared/tune-panel/version-choice/version-choice.js";
import { FRIENDS, MINE } from "../../shared/tune-panel/version-choice/versions-found.js";
import { keepOwnTitle, placeTune } from "./missing/add-known.js";
import { getItemTune } from "./model/items.js";
import { isSameTune } from "./model/repeats.js";
import { followVersion, isVersionOn } from "./model/versions.js";

const TEXTS = {
  hint:
    "Touche une partition pour la voir en entier. Ton choix vaut dans tes morceaux et tous tes " +
    "programmes ; ta version d’avant reste dans ses versions.",
  current: "✓ ta version",
};

/** « 🔀 Changer la version » d'un morceau que l'on a. */
export function chooseVersion(item, onChange) {
  const tune = getItemTune(item);
  openVersionChoice(
    tune,
    (version, origins) => {
      // La synchro a pu remplacer le morceau pendant le choix.
      const current = findTune(tune.id);
      if (!current) return;
      const former = { ...current };
      prefer(current, version, origins);
      followVersion(item, former);
      onChange();
      toast("🎼 Version changée", describeChange(current, former.bars));
    },
    { ...TEXTS, accepts: (version) => isVersionOn(tune.rhythm, version) },
  );
}

/** « 🎼 Éditeur » : la partition du morceau, dans Mes morceaux. */
export function editScoreOf(item, onChange) {
  const former = { ...getItemTune(item) };
  editTuneScore(former.id, () => {
    followVersion(item, former);
    onChange();
  });
}

/** Toutes les versions d'un titre que l'on n'a pas ; `line` : voir listMissing. */
export function findVersion(line, onPlaced) {
  const { id, title, rhythm, key } = line;
  const wanted = { title: displayTitle(title), rhythm, key, abc: "" };
  const accepts = (version) => isVersionOn(rhythm, version);
  openVersionChoice(
    wanted,
    (version, origins) => {
      const owned = listAllTunes().find((tune) => isSameTune(tune, wanted));
      if (owned) prefer(owned, version, origins);
      const tune = owned || addOrComplete(readTune(version, wanted), {});
      placeTune(id, tune);
      onPlaced();
      toast("Morceau ajouté", "Dans Mes morceaux et dans les programmes");
    },
    { hint: "Touche une partition pour la voir en entier.", accepts },
  );
}

/** Un morceau neuf : rien de la fiche de l'autre musicien que sa partition. */
function readTune(version, wanted) {
  const { abc, key, bars, parts, rhythm, id, src } = completeVersion({ ...version, id: 0 }, wanted);
  const tune = { id, title: displayTitle(version.title || wanted.title), rhythm, key, abc, src };
  Object.assign(tune, { bars, parts });
  keepOwnTitle(tune, wanted.title);
  return tune;
}

function prefer(tune, version, origins) {
  const isMine = origins.some(({ source }) => source === MINE);
  const friend = origins.find(({ source }) => source === FRIENDS);
  preferVersion(tune, completeVersion(version, tune), isMine ? undefined : friend?.name);
  setShownVersion(tune.id, 0);
}

function describeChange({ title, bars }, former) {
  const name = displayTitle(title);
  return bars === former ? name : `${name} · ${former || "?"} → ${bars} mes.`;
}
