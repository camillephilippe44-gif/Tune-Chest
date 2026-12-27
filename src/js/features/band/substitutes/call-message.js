/** Message prêt à envoyer à un remplaçant. Calcul pur, testé. */
import { describeWhere, listConcertDetails } from "../../../core/concerts.js";

/**
 * `day` : jour en clair ; `replaced` : musiciens absents ; `copy` : voir concert-copy.js.
 * Avec un compte (`address`), la setlist est dans l'appli : elle n'est pas recopiée ici.
 */
export function writeCallMessage({ copy, day, replaced, address }) {
  const { band, ev: event, fol: folder, sls: setlists = [] } = copy;
  const absent = replaced.length ? ` ${replaced.join(", ")}` : "";
  const what = event.ty === "c" ? "le concert" : "la répétition";
  const sure = event.opt ? " (pas encore confirmé)" : "";
  const lines = [
    `🎻 ${band} : peux-tu remplacer${absent} pour ${what} du ${day}${sure} ?`,
    event.ti,
    ...listConcertDetails(event),
    describeWhere(event) && `📍 ${describeWhere(event)}`,
    event.info,
    folder && `🎧 Enregistrements : ${folder}`,
    ...(address ? [] : setlists.flatMap(writeSetlist)),
    "",
    address
      ? `Réponds dans ReelMate → 💬 Messages : tu y trouveras aussi la setlist. ${address}`
      : "Dis-moi si tu es disponible !",
  ];
  return lines.filter((line) => line !== undefined && line !== false).join("\n");
}

function writeSetlist({ n: name, it: items }) {
  let number = 0;
  const lines = items.map(({ k: kind, t: title, s: details, l: links = [] }) => {
    if (kind === "t") return `— ${title} —`;
    number += 1;
    const line = `${number}. ${title}${details ? ` : ${details}` : ""}`;
    return [line, ...links.map(({ u: link }) => `    🎧 ${link}`)].join("\n");
  });
  return ["", `📋 ${name}`, ...lines];
}
