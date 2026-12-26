/** Ajoute une date du groupe à l'agenda du téléphone. */
import { notify } from "../../../bridges/common.js";
import { download } from "../../../shared/save-file.js";
import { writeCalendarFile } from "./calendar-file.js";

/** L'iPhone montre aussitôt la date, prête à ajouter ; ailleurs, le fichier s'ouvre dans l'agenda. */
export function addToPhoneCalendar(band, event) {
  const file = new File([writeCalendarFile(event, band.name)], `reelmate-${event.d}.ics`, {
    type: "text/calendar;charset=utf-8",
  });
  if (!download(file)) notify("Impossible d’ouvrir l’agenda sur cet appareil.");
}
