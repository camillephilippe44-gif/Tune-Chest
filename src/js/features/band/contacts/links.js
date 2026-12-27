/** Adresses qui ouvrent le téléphone, le mail ou l'itinéraire. Calcul pur, testé. */
const encode = encodeURIComponent;

export const toPhoneLink = (phone) => `tel:${phone.replace(/[^\d+]/g, "")}`;
export const toMapLink = (address) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encode(address)}`;
export const toMailLink = (address, { subject, body } = {}) =>
  `mailto:${encode(address).replace(/%40/g, "@")}` +
  (subject ? `?subject=${encode(subject)}&body=${encode(body)}` : "");

/** Adresse internet d'une fiche : `null` si ce n'en est pas une. */
export function readWebLink(text) {
  try {
    const link = new URL(text.trim());
    return /^https?:$/.test(link.protocol) ? link.href : null;
  } catch {
    return null;
  }
}

/** Mail prêt à envoyer. `event` : `{ day: jour en clair, place }`, ou rien. */
export function writeSheetMail({ bandName, contactName, sheets, event, author, details = [] }) {
  const concert = event ? ` pour le concert du ${event.day}` : "";
  const place = event?.place ? ` (${event.place})` : "";
  const title = sheets.length > 1 ? "les fiches techniques" : "la fiche technique";
  const links = sheets.map(({ n: name, u: link }) => `${name} : ${link}`);
  const body = [
    contactName ? `Bonjour ${contactName},` : "Bonjour,",
    "",
    `Voici ${title} de ${bandName}${concert}${place} :`,
    ...links,
    "",
    "N’hésitez pas à nous contacter pour toute question.",
    "",
    "À bientôt,",
    author ? `${author}, pour ${bandName}` : bandName,
    ...details,
  ];
  const subject = `Fiche technique · ${bandName}${event ? ` · ${event.day}` : ""}`;
  return { subject, body: body.join("\r\n") };
}
