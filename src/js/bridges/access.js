/** Droits sur les trois applis (js/features/navigation/access.js) et demande d'accès. */
import { app } from "./registry.js";

/** Applis que la personne peut ouvrir : `[{ id, icon, name, summary }]`. */
export const listApps = () => app.navigation.listApps();
export const hasSeveralApps = () => app.navigation.hasSeveralApps();
/** Demande à l'administrateur, dans la boîte à retours ; attend sur l'appareil sans connexion. */
export const requestAccess = (appName) => app.requestAccess(appName);
