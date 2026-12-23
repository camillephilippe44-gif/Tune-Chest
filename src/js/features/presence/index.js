/**
 * Présence : quels musiciens sont connectés en ce moment, parmi ceux qui acceptent de le montrer.
 * Rien n'est enregistré sur le serveur.
 */
import { provide } from "../../bridges/registry.js";
import { connect, disconnect, reconnect } from "./connection.js";
import { isOnline } from "./online-list.js";

const FIRST_CONNECTION_DELAY_MS = 2500;
const RETURN_DELAY_MS = 1000;

// Pour les autres écrans (js/bridges/account.js).
provide({ presence: { isOnline, reconnect } });

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") disconnect();
  else setTimeout(connect, RETURN_DELAY_MS);
});
setTimeout(connect, FIRST_CONNECTION_DELAY_MS);
