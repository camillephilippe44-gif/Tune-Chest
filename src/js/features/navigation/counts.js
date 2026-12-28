/** Nombres affichés sur les onglets : morceaux, suites et chansons à apprendre, messages non lus. */
import { countMessages } from "../../bridges/account.js";
import { getSets, getSongs, getTunes } from "../../bridges/common.js";
import { listSetsToLearn } from "../../shared/sets-to-learn.js";

export function readCounts() {
  const tunes = getTunes().filter(({ learn: isToLearn }) => isToLearn);
  const tuneIds = new Set(tunes.map(({ id }) => String(id)));
  const isSetToLearn = ({ draft, ids }) => !draft && ids.some((id) => tuneIds.has(String(id)));
  return {
    learn: tunes.length,
    learnsets: getSets().filter(isSetToLearn).length + listSetsToLearn().length,
    learnsongs: getSongs().filter(({ learn: isToLearn }) => isToLearn).length,
    inb: countMessages(),
  };
}
