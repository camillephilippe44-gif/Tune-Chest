/**
 * Mention « Source : The Session · licence ODbL ». Leur licence la demande partout où leurs données
 * se voient : partitions, recherche et disques.
 */
import { loadTemplates } from "../dom.js";
import template from "./session-credit.html";

const TUNES = "https://thesession.org/tunes";
const render = loadTemplates(template);

/** `tuneId` : pour ouvrir la page du morceau plutôt que l'accueil du site. */
export function createSessionCredit(tuneId) {
  const { credit, source } = render("session-credit").refs;
  if (tuneId) source.href = `${TUNES}/${encodeURIComponent(tuneId)}`;
  return credit;
}
