/** Nombres affichés sur les onglets : morceaux à apprendre et messages non lus. */
import { countMessages } from "../../shared/legacy-account.js";
import { getTunes } from "../../shared/legacy.js";

export function readCounts() {
  return {
    learn: getTunes().filter(({ learn: isToLearn }) => isToLearn).length,
    inb: countMessages(),
  };
}
