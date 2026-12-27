/** Gabarits des réglages : compte, profils, notifications. */
import { loadTemplates } from "../../shared/dom.js";
import account from "./account.html";
import deleteAccount from "./delete-account.html";
import notifications from "./notifications.html";
import profiles from "./profiles.html";
import publicCatalogue from "./public-catalogue.html";

export const render = loadTemplates(
  account + deleteAccount + notifications + profiles + publicCatalogue,
);
