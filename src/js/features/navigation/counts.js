/** Nombres affichés sur les onglets : morceaux à apprendre et messages non lus. */
import { countMessages } from "../../bridges/account.js";
import { getTunes } from "../../bridges/common.js";

export function readCounts() {
  return {
    learn: getTunes().filter(({ learn: isToLearn }) => isToLearn).length,
    inb: countMessages(),
  };
}
