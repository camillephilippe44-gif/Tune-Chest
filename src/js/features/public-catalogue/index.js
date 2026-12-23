/** Catalogue visible par les autres musiciens : à chaque enregistrement, il est publié à nouveau. */
import { provide } from "../../bridges/registry.js";
import { onCatalogueSaved } from "../../services/catalogue.js";
import {
  checkPublication,
  isPublicationPlanned,
  publishChanges,
  publishNow,
  schedulePublication,
  setPublication,
} from "./publish.js";

onCatalogueSaved(schedulePublication);

provide({
  publicCatalogue: {
    check: checkPublication,
    isPlanned: isPublicationPlanned,
    publishChanges,
    publishNow,
    schedule: schedulePublication,
    set: setPublication,
  },
});
