/** Page d'un concert reçu : tout se lit, seules les notes personnelles s'écrivent. */
import { openDialog, setTextOrRemove } from "../../shared/dom.js";
import { getDestination, listConcertDetails } from "../../core/concerts.js";
import { formatLongDay, translate } from "../../bridges/common.js";
import { loadNamesOfPseudos } from "../../bridges/band-names.js";
import { addToPhoneCalendar } from "../../bridges/guest-concerts.js";
import { openLink } from "../../bridges/songs.js";
import { describeKind } from "./concerts.js";
import { GENERAL } from "./notes.js";
import { mountNote } from "./note-field.js";
import { createItem } from "./setlist-item.js";
import { findConcert, hasChanged, markAsSeen } from "./store.js";
import { render } from "./templates.js";

const ROUTE = "https://www.google.com/maps/dir/?api=1&destination=";

export function openConcert(id, onClose) {
  const concert = findConcert(id);
  if (!concert) return;
  const { refs } = render("concert-page");
  const close = openDialog(refs.dialog, onClose);
  refs.close.addEventListener("click", close);
  const { band, ev: event, fol: folder, mb: members = [], sls: setlists } = concert.data;
  refs.band.textContent = band;
  refs.kind.textContent = describeKind(concert);
  setTextOrRemove(refs.title, event.ti && ` · ${event.ti}`);
  refs.date.textContent = formatLongDay(event.d) + (event.h ? ` · ${event.h}` : "");
  setTextOrRemove(refs.place, event.lieu && `📍 ${event.lieu}`);
  setTextOrRemove(refs.address, event.adr);
  setTextOrRemove(refs.schedule, listConcertDetails(event, translate).join("\n"));
  setTextOrRemove(refs.info, event.info);
  if (!event.opt) refs.option.remove();
  if (!hasChanged(concert)) refs.changed.remove();
  markAsSeen(concert);

  const destination = getDestination(event);
  if (destination) refs.route.href = ROUTE + encodeURIComponent(destination);
  else refs.route.remove();
  refs.calendar.addEventListener("click", () => addToPhoneCalendar(band, event));
  if (!folder) refs.folder.remove();
  refs.folder.addEventListener("click", () => openLink(folder, band));
  mountNote(refs.note, id, GENERAL);
  if (setlists.length) refs.noSetlist.remove();
  const drawSetlists = () =>
    refs.setlists.replaceChildren(...setlists.map((setlist) => createSetlist(id, setlist, close)));
  drawSetlists();
  // Les prénoms arrivent après, la première fois ; ils sont ensuite gardés sur l'appareil.
  loadNamesOfPseudos(members).then((hasNewNames) => {
    if (hasNewNames && refs.dialog.isConnected) drawSetlists();
  });
}

function createSetlist(concertId, { n: name, ok: isValidated, it: items }, onLeave) {
  const { content, refs } = render("guest-setlist");
  refs.name.textContent = name;
  if (isValidated) refs.preparing.remove();
  let number = 0;
  for (const item of items) {
    if (item.k !== "t") number += 1;
    refs.items.append(createItem(concertId, item, { number, onLeave }));
  }
  return content;
}
