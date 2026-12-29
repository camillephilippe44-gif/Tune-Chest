/** Contact d'une date, sur sa carte : appeler, écrire, itinéraire. */
import { getDestination } from "../../../core/concerts.js";
import { mountDirections } from "../../../bridges/directions.js";
import { findEventContact } from "./send-sheet.js";
import { toMailLink, toPhoneLink } from "./links.js";

export function showEventContact(refs, band, event) {
  const contact = findEventContact(band, event);
  // L'adresse du concert d'abord : celle du contact peut être son bureau.
  const address = (event.adr && getDestination(event)) || contact?.adr || event.lieu;
  if (contact) refs.contactName.textContent = contact.n;
  else refs.contactNameLine.remove();
  setLink(refs.call, contact?.tel && toPhoneLink(contact.tel));
  setLink(refs.write, contact?.ml && toMailLink(contact.ml));
  mountDirections(refs.route, address && { address });
}

function setLink(link, address) {
  if (address) link.href = address;
  else link.remove();
}
