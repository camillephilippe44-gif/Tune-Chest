/** Morceaux montrés dans le répertoire Céilí, et la ligne ajoutée sur leur carte. */
import { getMusicianFirstName } from "../../bridges/band-names.js";
import { getTunes, normalizeTitle } from "../../bridges/common.js";
import { isCeilidhOnly, listCeilidhTunes } from "../../shared/ceilidh-tunes.js";
import { getRepertoireTunes, splitRepertoire } from "./model/group-repertoires.js";
import { isSameTune } from "./model/repeats.js";

export const listOwn = listCeilidhTunes;
export const describeOwnTune = (tune) => (isCeilidhOnly(tune) ? "Seulement dans Céilí" : "");

/** Un morceau du groupe que j'ai aussi est montré avec ma version, que je peux modifier. */
export function listGroup(repertoire) {
  const { usable, setAside } = splitRepertoire(repertoire);
  const findOwn = createOwnFinder();
  const prefersOwn = (tunes) => [...new Set(tunes.map((tune) => findOwn(tune) || tune))];
  return { usable: prefersOwn(usable), setAside: prefersOwn(setAside) };
}

/** Rangés d'avance par titre et par numéro : un groupe peut avoir des centaines de morceaux. */
function createOwnFinder() {
  const places = new Map();
  for (const tune of getTunes()) {
    for (const name of listNames(tune)) places.set(name, [...(places.get(name) || []), tune]);
  }
  return (tune) =>
    listNames(tune)
      .flatMap((name) => places.get(name) || [])
      .find((own) => isSameTune(own, tune));
}
const listNames = ({ id, tsid, title }) =>
  [`id:${id}`, tsid && `ts:${tsid}`, `t:${normalizeTitle(title)}`].filter(Boolean);

/** Celui du groupe, d'après le mien. */
export const findInGroup = (repertoire, tune) => {
  const tunes = getRepertoireTunes(repertoire);
  return tunes.find((one) => one === tune) || tunes.find((one) => isSameTune(one, tune));
};

/** « 🎵 Camille, Tom » : ceux qui le jouent. */
export function describeGroupTune(repertoire, tune) {
  const { w: players = [] } = findInGroup(repertoire, tune) || {};
  return players.length ? `🎵 ${players.map(getMusicianFirstName).join(", ")}` : "";
}
