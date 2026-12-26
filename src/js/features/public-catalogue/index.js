/** Catalogue visible par les autres musiciens : à chaque enregistrement, il est publié à nouveau. */
import { provide } from "../../bridges/registry.js";
import { onCatalogueSaved } from "../../services/catalogue.js";
import { checkPublication, publishNow, setPublication } from "./publish.js";
import {
  isPublicationPlanned,
  publishAfterSave,
  publishSoon,
  schedulePublication,
  sendPlanned,
} from "./schedule.js";

onCatalogueSaved(publishAfterSave);

provide({
  publicCatalogue: {
    check: checkPublication,
    isPlanned: isPublicationPlanned,
    publishNow,
    publishSoon,
    schedule: schedulePublication,
    sendPlanned,
    set: setPublication,
  },
});
