/** Concerts où la personne remplace un musicien (js/features/guest-concerts/). */
import { app } from "./registry.js";

/** Cartes de ces concerts ; vide s'il n'y en a pas. `onlyInvited` : seulement ceux sans réponse. */
export const createGuestConcerts = (options) => app.guestConcerts.createList(options);
/** Nombre d'invitations sans réponse, relues sur le serveur. */
export const countGuestInvitations = () => app.guestConcerts.countInvitations();

/** Propose une date à l'agenda du téléphone. */
export const addToPhoneCalendar = (bandName, event) =>
  app.addToPhoneCalendar({ name: bandName }, event);
