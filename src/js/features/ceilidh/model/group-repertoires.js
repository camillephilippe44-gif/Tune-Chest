/** Répertoire Céilí de chaque groupe : le choisir, le remplir, et y prendre les morceaux. */
import { findTune, getBands, getData, normalizeTitle } from "../../../bridges/common.js";
import { copyTuneForSharing } from "../../../bridges/sharing.js";
import {
  findGroupTune,
  getHolderTunes,
  listSeparateRepertoires,
} from "../../../shared/ceilidh-groups.js";
import { listAllTunes } from "../../../shared/ceilidh-tunes.js";
import { createRandomId } from "../../../shared/ids.js";
import { getGroup, isInGroup, listGroups } from "./groups.js";
import { listUnknownKeys } from "./knowledge.js";
import {
  isPlayableOn,
  listFigures,
  listFigureTunes,
  listPlayableTunes,
  listPrograms,
  usesAllTunes,
} from "./programs.js";
import { isSameTune } from "./repeats.js";

const isSameName = (a, b) => normalizeTitle(a) === normalizeTitle(b);

/**
 * `[{ key, name, isBand, holder }]` : un par groupe. `holder` manque tant que rien n'est ajouté au
 * répertoire d'un groupe qui n'existe que dans Céilí.
 */
export function listRepertoires() {
  const bands = getBands().map((band) => ({
    key: `b:${band.sh?.id || band.name}`,
    name: band.name,
    isBand: true,
    holder: band,
  }));
  const separate = listSeparateRepertoires().map((holder) => ({
    key: `r:${holder.id}`,
    name: holder.name,
    isBand: false,
    holder,
  }));
  const known = [...bands, ...separate];
  const others = listGroups()
    .filter(({ name }) => !known.some((one) => isSameName(one.name, name)))
    .map(({ name }) => ({ key: `n:${name}`, name, isBand: false, holder: null }));
  return [...known, ...others];
}

/** Une clé `n:` reste bonne quand son répertoire vient d'être créé. */
export const findRepertoire = (key) =>
  listRepertoires().find(
    (one) => one.key === key || (key.startsWith("n:") && isSameName(one.name, key.slice(2))),
  );
export const findRepertoireNamed = (name) => findRepertoire(`n:${name}`);
export const getRepertoireTunes = (repertoire) => getHolderTunes(repertoire?.holder);

/** Répertoire à part, pour un groupe qui n'existe que dans Céilí. Rend sa clé. */
export function createRepertoire(name) {
  const known = listRepertoires().find((one) => isSameName(one.name, name));
  if (known?.holder) return known.key;
  const now = Date.now();
  const holder = { id: now, name, rep: 1, sets: [], tunes: [], t: now };
  getData().kreps = [...listSeparateRepertoires(), holder];
  return `r:${now}`;
}

export function removeRepertoire({ holder }) {
  getData().kreps = listSeparateRepertoires().filter((other) => other !== holder);
}

/** Sans l'identifiant : d'un musicien à l'autre, il peut désigner deux morceaux. */
const hasSameAir = (a, b) => isSameTune({ ...a, id: null }, { ...b, id: null });
const findIn = (list, tune) => list.find((known) => hasSameAir(known, tune));
/** `w` : pseudos des musiciens qui le jouent. */
const isPlayedBy = ({ w: players = [] }, pseudo) => !pseudo || players.includes(pseudo);

/** Ceux qui n'y sont pas encore, ou que ce musicien joue sans que ce soit noté. */
export function listNewTunes(repertoire, tunes, pseudo) {
  const list = getRepertoireTunes(repertoire);
  return tunes.filter((tune) => {
    const known = findIn(list, tune);
    return !known || !isPlayedBy(known, pseudo);
  });
}
export const isInRepertoire = (repertoire, tune) =>
  Boolean(findIn(getRepertoireTunes(repertoire), tune));

/**
 * Ajoute des copies, sans notes personnelles ; `pseudo` : le musicien qui les joue. Rend
 * `{ key, count }` : le répertoire vient peut-être d'être créé.
 */
export function addToRepertoire(repertoire, tunes, pseudo) {
  const key = repertoire.holder ? repertoire.key : createRepertoire(repertoire.name);
  const { holder } = findRepertoire(key);
  const list = holder.rep ? holder.tunes : (holder.krt ??= []);
  let count = 0;
  for (const tune of tunes) {
    const known = findIn(list, tune);
    if (known && isPlayedBy(known, pseudo)) continue;
    if (known) known.w = [...(known.w || []), pseudo];
    else list.push(copyInto(tune, pseudo));
    count += 1;
  }
  return { key, count };
}

/** Chez un autre musicien, le même identifiant peut désigner un autre morceau. */
function copyInto(tune, pseudo) {
  const taken = [findGroupTune(tune.id), listAllTunes().find(({ id }) => `${id}` === `${tune.id}`)];
  const isTaken = taken.some((other) => other && !hasSameAir(other, tune));
  const id = isTaken ? createRandomId("k") : String(tune.id);
  return { ...copyTuneForSharing(tune), id, kl: 1, w: pseudo ? [pseudo] : undefined };
}

export function removeFromRepertoire(repertoire, { id }) {
  const list = getRepertoireTunes(repertoire);
  const place = list.findIndex((tune) => String(tune.id) === String(id));
  if (place >= 0) list.splice(place, 1);
}

/** Morceaux des programmes de ce groupe, une fois chacun. */
export function listProgramTunes({ name }) {
  const tunes = listPrograms()
    .filter((program) => isInGroup(program, name))
    .flatMap(listFigures)
    .flatMap(listFigureTunes);
  return [...new Set(tunes)];
}

/**
 * `{ usable, setAside }` : ceux que quelqu'un du groupe ne connaît pas sont mis de côté. Rien n'est
 * effacé : dès qu'il les connaît ou les apprend, ils reviennent.
 */
export function splitRepertoire(repertoire) {
  const tunes = getRepertoireTunes(repertoire);
  const keys = listUnknownKeys(listPrograms().filter((one) => isInGroup(one, repertoire.name)));
  const unknown = keys.map(findTune).filter(Boolean);
  const isUnknown = (tune) => keys.includes(String(tune.id)) || Boolean(findIn(unknown, tune));
  return {
    usable: tunes.filter((tune) => !isUnknown(tune)),
    setAside: tunes.filter(isUnknown),
  };
}

/** Répertoire du groupe d'un programme, sans les morceaux mis de côté ; vide s'il n'y en a pas. */
export function listGroupTunes(program) {
  const name = program && getGroup(program);
  if (!name) return [];
  return listRepertoires()
    .filter((one) => isSameName(one.name, name))
    .flatMap((one) => splitRepertoire(one).usable);
}

/**
 * Morceaux à proposer pour une figure : ceux du groupe s'il a un répertoire, sinon les miens.
 * `includesOthers` : les miens aussi ; `isSearch` : un titre cherché se trouve partout.
 */
export function listTunesFor(figure, program, { includesOthers, isSearch = false }) {
  const group = listGroupTunes(program);
  if (!group.length) return listPlayableTunes(figure, isSearch || usesAllTunes(includesOthers));
  const fitting = group.filter(
    ({ abc, bars, rhythm }) => abc && bars > 0 && isPlayableOn(figure.r, rhythm),
  );
  if (!isSearch && !includesOthers) return fitting;
  const own = listPlayableTunes(figure, isSearch || usesAllTunes(false));
  return [...fitting, ...own.filter((tune) => !group.some((known) => isSameTune(known, tune)))];
}
