/** Liste de morceaux trouvés : l'écouter, voir ses versions et sa partition, l'ajouter. */
import { createResultCard } from "./card.js";
import { createOwnedFinder } from "./owned.js";

/** Partitions dessinées à la fois, pour que la page reste fluide. */
const SCORES_AT_ONCE = 4;
const PAUSE_MS = 16;
/** Fiches dont les autres versions sont dépliées, dans toutes les listes. */
const expanded = new Set();

/**
 * `listRecords()` rend les fiches (voir ../tunes.js) ; elle est rappelée à chaque dessin.
 * Une fiche peut dire en plus : `tuneId` morceau du catalogue, `likeness` ressemblance en %,
 * `alias` autre nom trouvé, `remark` précision écrite sous le titre.
 * `choice` : `{ isAdded(fiche), onAdd(fiche) }`, pour choisir un morceau sans toucher au catalogue.
 */
export function createTuneList(container, listRecords, choice = null) {
  const drawer = createCardDrawer(draw, choice);
  function draw() {
    const cards = drawer.createCards(listRecords());
    container.replaceChildren(...cards.map(({ card }) => card));
    drawScores(cards);
  }
  return { draw, closeScore: drawer.closeScore };
}

/** Pour les écrans qui placent eux-mêmes les cartes. `redraw` redessine tout l'écran. */
export function createCardDrawer(redraw, choice = null) {
  /** `openKey` : fiche dont la partition est affichée en entier. */
  const state = { openKey: null };
  return {
    closeScore() {
      state.openKey = null;
    },
    /** Rend `[{ card, drawScore }]`. */
    createCards(records) {
      const findOwned = createOwnedFinder();
      return listRows(records).map((row) =>
        createResultCard(row, {
          tune: choice ? choice.isAdded(row.record) : findOwned(row.record),
          choice,
          isOpen: state.openKey === row.record.k,
          toggleScore() {
            state.openKey = state.openKey === row.record.k ? null : row.record.k;
            redraw();
          },
          toggleVersions() {
            const { k: key } = row.record;
            if (!expanded.delete(key)) expanded.add(key);
            state.openKey = null;
            redraw();
          },
          redraw,
        }),
      );
    },
  };
}

/** Chaque fiche, suivie de ses autres versions si elle est dépliée. */
function listRows(records) {
  return records.flatMap((record) => {
    const versions = expanded.has(record.k) ? record.alts || [] : [];
    const main = { record, isGroup: versions.length > 0 };
    return [
      main,
      ...versions.map((version, index) => ({
        record: createVersion(record, version, index),
        number: index + 2,
        isGroup: true,
        isLast: index === versions.length - 1,
      })),
    ];
  });
}

function createVersion(record, { abc, key, from, prof, cw, grid, galt }, index) {
  const version = { ...record, k: `${record.k}#${index}`, abc, key: key || record.key };
  for (const name of ["alts", "tuneId", "likeness"]) delete version[name];
  if (!from) return version;
  return { ...version, src: from, prof: prof || null, versionSource: from, cw, grid, galt };
}

/** Dessine les partitions des cartes, quelques-unes à la fois. */
export function drawScores(cards) {
  const waiting = cards.filter(({ card }) => card.isConnected);
  if (!waiting.length) return;
  for (const { drawScore } of waiting.slice(0, SCORES_AT_ONCE)) drawScore();
  setTimeout(() => drawScores(waiting.slice(SCORES_AT_ONCE)), PAUSE_MS);
}
