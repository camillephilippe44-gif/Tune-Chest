/** Classement de la liste des musiciens : par pseudo, nom, prénom ou instrument. Logique pure. */

export const OTHER_LETTER = "#";
const UNKNOWN_INSTRUMENT = "Instrument non précisé";
/** Au-delà, les amis sont rappelés en haut de la liste. */
const LONG_LIST = 14;

/** Première lettre, sans accent ; `#` si ce n'est pas une lettre. */
export function getFirstLetter(text) {
  const plain = String(text || "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const letter = plain.charAt(0).toUpperCase();
  return /[A-Z]/.test(letter) ? letter : OTHER_LETTER;
}

const compareText = (a, b) => (a || "").localeCompare(b || "", "fr", { sensitivity: "base" });
const comparePseudos = (a, b) => compareText(a.pseudo, b.pseudo);
export const sortByPseudo = (musicians) => [...musicians].sort(comparePseudos);

/**
 * Rend `[{ title, letter, startsAll, musicians }]`. `title` manque quand il n'y a rien à écrire ;
 * `letter` est là quand l'index alphabétique peut y mener.
 */
export function buildSections(musicians, options) {
  if (options.order === "i") return groupByInstrument(musicians, options.getInstruments);
  if (options.order === "n") return groupByName(musicians, options.getLastName, "Nom");
  if (options.order === "p") return groupByName(musicians, options.getFirstName, "Prénom");
  return groupByPseudo(musicians, options);
}

function groupByLetter(musicians, getText) {
  const sections = [];
  for (const musician of musicians) {
    const letter = getFirstLetter(getText(musician));
    const latest = sections[sections.length - 1];
    if (latest?.letter === letter) latest.musicians.push(musician);
    else sections.push({ title: letter, letter, musicians: [musician] });
  }
  return sections;
}

function groupByPseudo(musicians, { myId, isFriend, recallsFriends }) {
  const me = musicians.filter((musician) => musician.user_id === myId);
  const others = sortByPseudo(musicians.filter((musician) => musician.user_id !== myId));
  const friends = recallsFriends && others.length > LONG_LIST ? others.filter(isFriend) : [];
  const sections = me.length ? [{ musicians: me }] : [];
  if (friends.length) {
    sections.push({ title: `🤝 Mes amis · ${friends.length}`, musicians: friends });
    const title = `👥 Tous les musiciens · ${others.length}`;
    sections.push({ title, startsAll: true, musicians: [] });
  }
  return [...sections, ...groupByLetter(others, ({ pseudo }) => pseudo)];
}

function groupByName(musicians, getName, label) {
  const named = musicians
    .filter(getName)
    .sort((a, b) => compareText(getName(a), getName(b)) || comparePseudos(a, b));
  const unnamed = musicians.filter((musician) => !getName(musician));
  const sections = groupByLetter(named, getName);
  if (unnamed.length) {
    sections.push({ title: `${label} non renseigné · ${unnamed.length}`, musicians: unnamed });
  }
  return sections;
}

/** Un musicien qui joue de deux instruments apparaît deux fois. */
function groupByInstrument(musicians, getInstruments) {
  const groups = new Map();
  for (const musician of musicians) {
    const instruments = getInstruments(musician);
    for (const name of instruments.length ? instruments : [UNKNOWN_INSTRUMENT]) {
      const key = name.toLowerCase();
      if (!groups.has(key)) groups.set(key, { name, players: [] });
      groups.get(key).players.push(musician);
    }
  }
  const isUnknown = ({ name }) => name === UNKNOWN_INSTRUMENT;
  const sorted = [...groups.values()].sort(
    (a, b) => isUnknown(a) - isUnknown(b) || a.name.localeCompare(b.name, "fr"),
  );
  let previous = "";
  return sorted.map((group) => {
    const letter = isUnknown(group) ? OTHER_LETTER : getFirstLetter(group.name);
    const isNew = letter !== previous;
    previous = letter;
    const title = `${group.name} · ${group.players.length}`;
    return { title, letter: isNew ? letter : "", musicians: group.players };
  });
}
