/**
 * Horaires et adresse d'une date du groupe, lus aussi par la page des remplaçants. Calcul pur,
 * testé par tests/unit/concerts.test.mjs.
 *
 * Noms enregistrés, en plus de h (heure du concert) : hg get-in, hb balances, dur durée en texte
 * libre, ses (1 : une session suit), lieu nom du lieu, adr son adresse.
 */
const CONCERT = "c";
const keepText = (text) => text;

/** Lignes à lire : les horaires, le temps de jeu, la session. Rien pour une répétition. */
export function listConcertDetails(event, translate = keepText) {
  const { ty: type, hg: getIn, hb: soundcheck, dur: duration, ses: hasSession } = event;
  if (type !== CONCERT) return [];
  const hours = [
    getIn && `${translate("Get-in")} ${getIn}`,
    soundcheck && `${translate("Balances")} ${soundcheck}`,
  ].filter(Boolean);
  return [
    hours.length && `🕒 ${hours.join(" · ")}`,
    duration && `⏱ ${translate("Temps de jeu")} : ${duration}`,
    hasSession && `🎶 ${translate("Session après le concert")}`,
  ].filter(Boolean);
}

/** « Le Manège, 10 Rue Colbert, 56100 Lorient ». */
export const describeWhere = ({ lieu: venue, adr: address }) =>
  [venue, address].filter(Boolean).join(", ");

/** Ce qu'on donne au plan : l'adresse, avec le nom du lieu si elle n'a pas de numéro. */
export const getDestination = (event) =>
  /^\d/.test(event.adr || "") ? event.adr : describeWhere(event);
