/**
 * Morceaux, suites et chansons joints à une setlist ou à un programme : chaque membre peut les
 * afficher, même s'il ne les a pas. `{ t: morceaux, s: suites, c: chansons }`, par identifiant.
 */
import { createRandomId } from "../../shared/ids.js";
import { CEILIDH, getKind, SETLIST } from "./kinds.js";

const createItemId = () => createRandomId("x");

/**
 * Refait le lot à joindre ; ce qui y était déjà reste tel quel.
 * `catalog` : `{ findTune, findSet, findSong }`, qui rendent une copie à partager, ou rien.
 */
export function fillPool(shared, catalog) {
  const kind = getKind(shared);
  if (kind === CEILIDH) shared.pool = createCeilidhPool(shared, catalog);
  else if (kind === SETLIST) shared.pool = createSetlistPool(shared, catalog);
}

function createCeilidhPool({ sets = [], pool, props: proposals = {} }, catalog) {
  const collector = createCollector(pool, catalog);
  for (const set of sets) {
    set.uid ||= createItemId();
    for (const figure of set.figs || []) {
      figure.uid ||= createItemId();
      for (const item of figure.items || []) {
        if (item?.id != null) collector.addTune(item.id);
      }
    }
  }
  // Les remplacements proposés s'écoutent aussi chez les autres.
  for (const { item } of Object.values(proposals)) {
    if (item.id != null) collector.addTune(item.id);
  }
  return collector.pool;
}

function createSetlistPool({ items, pool }, catalog) {
  const collector = createCollector(pool, catalog);
  for (const item of items) {
    item.uid ||= createItemId();
    if (item.k === "m") collector.addTune(item.tid);
    else if (item.k === "s" && item.u) collector.addSet(item.u);
    else if (item.k === "c" && item.sid != null) collector.addSong(item.sid);
  }
  return collector.pool;
}

function createCollector(previous, { findTune, findSet, findSong }) {
  const known = { t: {}, s: {}, c: {}, ...previous };
  const pool = { t: {}, s: {}, c: {} };
  const add = (type, id, find) => {
    const key = String(id);
    const content = pool[type][key] || known[type]?.[key] || find(id);
    if (content) pool[type][key] = content;
    return content;
  };
  const addTune = (id) => add("t", id, findTune);
  return {
    pool,
    addTune,
    addSet: (uid) => add("s", uid, findSet)?.ids.forEach(addTune),
    addSong: (id) => add("c", id, findSong),
  };
}

/**
 * Lot commun à toutes les setlists d'un groupe, leurs versions et leurs propositions. `binned` :
 * setlists dans la corbeille.
 */
export function fillBandPool(band, binned, catalog) {
  const setlists = [...(band.sls || []), ...binned];
  if (!setlists.length && !band.pool) return;
  const items = setlists.flatMap((setlist) => [
    ...setlist.items,
    ...(setlist.hist || []).flatMap(({ c: content }) => content.items),
    ...(setlist.props || []).flatMap((proposal) => [...proposal.items, ...proposal.base.items]),
  ]);
  band.pool = createSetlistPool({ items, pool: band.pool }, catalog);
}

/** Cherche dans les lots de plusieurs partages. */
export function findInPools(shared, type, id) {
  for (const { pool } of shared) {
    const content = pool?.[type]?.[String(id)];
    if (content) return content;
  }
  return null;
}
