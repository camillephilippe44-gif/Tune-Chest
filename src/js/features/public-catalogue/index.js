/** Catalogue visible par les autres musiciens : à chaque enregistrement, il est publié à nouveau. */
import { onCatalogueSaved } from "../../services/catalogue.js";
import { exposeToLegacy } from "../../shared/legacy.js";
import {
  checkPublication,
  isPublicationPlanned,
  publishChanges,
  publishNow,
  schedulePublication,
  setPublication,
} from "./publish.js";

onCatalogueSaved(schedulePublication);

exposeToLegacy({
  PublicCatalogue: {
    check: checkPublication,
    isPlanned: isPublicationPlanned,
    publishChanges,
    publishNow,
    schedule: schedulePublication,
    set: setPublication,
  },
});
