/**
 * Sets du groupe : `{ id, name, it: morceaux, rh: rythme choisi, du: durée en secondes,
 * ins: instruments, nt: note, au: enregistrements, by }`,
 * et ses grilles libres, une par musicien (js/shared/member-sheets.js).
 *
 * Un morceau d'un set : `{ id, tid: morceau du répertoire, ti: titre, nm: autre nom dans ce set,
 * key, rh, ins: instruments (tune-instruments.js) }` ; il a aussi ses grilles libres.
 */
import { listWrittenInstruments } from "./tune-instruments.js";
import { getMySet } from "../../../services/my-sets.js";
import { describeKey, getCommonCapo } from "../../../shared/capo/capos.js";
import { createRandomId } from "../../../shared/ids.js";
import { listSheets, pickSheet } from "../../../shared/member-sheets.js";
import { copyTuneForSharing, getMyPseudo } from "../../../bridges/sharing.js";
import { cleanSetName, getMyId, normalizeTitle, translate } from "../../../bridges/common.js";
import { canUseCapo, getUsedCapo } from "../my-instruments.js";
import { joinKeys, lowerKeys, readTuneKeys } from "./keys.js";

export const UNKNOWN = "?";
export const MEDLEY = "medley";

export const findBandTune = (band, id) => band.rt.find((tune) => tune.id === id);

/** Ajoute un morceau au répertoire du groupe, ou rend celui qui a déjà ce titre. */
export function addBandTune(band, tune) {
  const title = normalizeTitle(tune.title);
  const known = band.rt.find((other) => normalizeTitle(other.title) === title);
  if (known) return known;
  const { grid, ...copy } = copyTuneForSharing(tune);
  const author = getMyPseudo();
  const added = { ...copy, id: createRandomId("gt"), ...(grid && { grid }) };
  if (author) added.by = author;
  band.rt.push(added);
  return added;
}

/** Morceau à mettre dans un set. */
export const toSetItem = ({ id, title }) => ({ id: createRandomId("zi"), tid: id, ti: title });

/** `addSet(band)` crée un set vide ; `name` et `items` sont facultatifs. */
export function addSet(band, name = "", items = []) {
  const author = getMyPseudo();
  const set = { id: createRandomId("gz"), name, it: items, ...(author && { by: author }) };
  band.zs.push(set);
  return set;
}

/** Morceaux d'un set, avec ce que dit le répertoire : `{ item, tune, title, ownKey, … }`. */
export function describeSetItems(band, set) {
  return (set.it || []).map((item) => {
    const tune = item.tid && findBandTune(band, item.tid);
    const ownRhythm = tune?.rhythm && tune.rhythm !== UNKNOWN ? tune.rhythm : "";
    const ownKey = tune ? joinKeys([tune.key, ...(tune.pk || [])]) : "";
    return {
      item,
      tune,
      title: item.nm || (tune ? tune.title : item.ti || ""),
      ownKey,
      ownRhythm,
      key: item.key || ownKey,
      rhythm: ownRhythm || item.rh || "",
    };
  });
}

export const listSetTitles = (band, set) =>
  describeSetItems(band, set)
    .map(({ title }) => cleanSetName(title))
    .join(" / ");

/** Le nom écrit garde ses articles ; il s'affiche et se range sans eux. */
export const getSetName = (band, set) =>
  cleanSetName(set.name) || listSetTitles(band, set) || translate("Suite sans nom");

/** Set de l'un des groupes, prêt à montrer dans une setlist ; `null` s'il n'existe plus. */
export function findBandSet(bands, id) {
  for (const band of bands) {
    const set = band.zs?.find((other) => other.id === id);
    if (set) return describeSet(band, set);
  }
  return null;
}

function describeSet(band, set) {
  const rhythm = getSetRhythm(band, set);
  const tunes = describeSetItems(band, set).map(
    ({ item, tune, title, key, rhythm: tuneRhythm }) => {
      const sheet = findShownSheet(item, `${set.id}/${item.id}`);
      const capo = getUsedCapo(band, set.id, item.id);
      if (tune && !item.key && !item.nm) return { ...tune, capo, ...(sheet && { sheet }) };
      return {
        rhythm: tuneRhythm,
        ...tune,
        title,
        pk: undefined,
        ...readTuneKeys(key),
        capo,
        ...(sheet && { sheet }),
      };
    },
  );
  return {
    name: getSetName(band, set),
    titles: listSetTitles(band, set),
    parts: listSetParts(band, set),
    canUseCapo: canUseCapo(band),
    rhythm: rhythm === UNKNOWN ? "" : rhythm,
    rhythms: describeSetItems(band, set).map((described) => described.rhythm),
    tunes,
    sheet: findShownSheet(set, set.id),
    duration: set.du || 0,
    note: set.nt || "",
    recordings: set.au || [],
    instruments: set.ins || "",
    bandInstruments: listWrittenInstruments(band),
  };
}

/** Grille que je regarde : la mienne, ou celle du musicien que j'ai choisi. */
const findShownSheet = (holder, id) =>
  pickSheet(holder, { wanted: getMySet(id).gv, me: getMyId() })?.sheet || null;

/** Rythme du set : celui choisi à la main, sinon celui de ses morceaux. */
export function getSetRhythm(band, set) {
  if (set.rh) return set.rh;
  const rhythms = describeSetItems(band, set).map(({ rhythm }) => rhythm);
  return combineRhythms(rhythms.filter((rhythm) => rhythm && rhythm !== UNKNOWN));
}

function combineRhythms(rhythms) {
  const distinct = [...new Set(rhythms)];
  if (distinct.length === 2 && distinct.includes("reel") && distinct.includes("single reel")) {
    return "reel";
  }
  if (distinct.length > 1) return MEDLEY;
  return distinct[0] || UNKNOWN;
}

/** Morceaux tels que je les joue : `{ id, title, key, capo, heardKey }`, `key` suivant mon capo. */
export const listSetParts = (band, set) =>
  describeSetItems(band, set).map(({ item, title, key: heardKey }) => {
    const capo = getUsedCapo(band, set.id, item.id);
    const key = lowerKeys(heardKey, capo);
    return { id: item.id, title: cleanSetName(title), key, capo, heardKey };
  });

/** « Capo 2 · Dm → G », ou « Dm · capo 2 → A » si les morceaux n'ont pas le même capo. */
export function describePlayedKeys(band, set) {
  const parts = listSetParts(band, set);
  const common = getCommonCapo(parts);
  const keys = parts
    .map((part) => (common === null ? describeKey(part) : part.key))
    .filter((key, index, all) => key && key !== all[index - 1]);
  return [common && `Capo ${common}`, keys.join(" → ")].filter(Boolean).join(" · ");
}

export const hasSheet = (holder) => listSheets(holder).length > 0;

export const isEmptySet = (set) =>
  !set.name && !set.it?.length && !set.nt && !set.au?.length && !hasSheet(set);

/** Un morceau quitte le répertoire : les sets gardent son titre, sa tonalité et son rythme. */
export function detachTune(band, tune) {
  const items = band.zs.flatMap((set) => set.it || []).filter(({ tid }) => tid === tune.id);
  for (const item of items) {
    item.ti = item.nm || tune.title;
    delete item.nm;
    if (!item.key && tune.key !== UNKNOWN) item.key = joinKeys([tune.key, ...(tune.pk || [])]);
    item.rh = tune.rhythm;
    delete item.tid;
  }
}
