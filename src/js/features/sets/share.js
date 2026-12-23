/** Envoi de suites, avec leurs morceaux, à un autre musicien. */
import { getSets } from "../../shared/legacy.js";
import { openShareWindow } from "../../shared/legacy-sharing.js";
import { listDistinctTunes } from "./category.js";

export function shareSets(indexes) {
  const sets = indexes.map((index) => getSets()[index]).filter(Boolean);
  if (!sets.length) return;
  const label = sets.length === 1 ? sets[0].name || "suite" : `${sets.length} suites`;
  openShareWindow({ tunes: listDistinctTunes(sets), sets, label });
}

export const shareSet = (index) => shareSets([index]);
