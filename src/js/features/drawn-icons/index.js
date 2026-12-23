/** Remplace partout les émojis qui servent d'icônes par les icônes dessinées de l'appli. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { drawIcons, drawIconsInText } from "./replace.js";

// Appelés à chaque changement de la page (js/legacy/11-beta-admin.js).
exposeToLegacy({ icDom: drawIcons, icNode: drawIconsInText });
