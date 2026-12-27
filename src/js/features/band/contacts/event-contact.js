/** Contact d'une date, sur sa carte : appeler, écrire, itinéraire. */
import { findEventContact } from "./send-sheet.js";
import { toMailLink, toMapLink, toPhoneLink } from "./links.js";

export function showEventContact(refs, band, event) {
  const contact = findEventContact(band, event);
  const address = contact?.adr || event.lieu;
  if (contact) refs.contactName.textContent = contact.n;
  else refs.contactNameLine.remove();
  setLink(refs.call, contact?.tel && toPhoneLink(contact.tel));
  setLink(refs.write, contact?.ml && toMailLink(contact.ml));
  setLink(refs.route, address && toMapLink(address));
}

function setLink(link, address) {
  if (address) link.href = address;
  else link.remove();
}
