/** Remplaçant d'un groupe : ses invitations, et le concert en lecture seule. */
import { provide } from "../../bridges/registry.js";
import { createList } from "./list.js";
import { countInvitations, forget } from "./store.js";

provide({
  // Agenda du groupe, sessions et messages, par js/bridges/guest-concerts.js
  guestConcerts: { countInvitations, createList, forget },
});
