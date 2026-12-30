/** Paroles en colonnes : un couplet n'est pas coupé en deux, ni un vers séparé de ses accords. */
import { last } from "../../shared/lists.js";

/** Au-delà, un couplet passe d'une colonne à l'autre, entre deux vers. */
const LONGEST_VERSE = 12;

/**
 * Couplets, d'après la nature de chaque ligne (« part », « gap », « chords » ou « line ») : listes
 * de vers, eux-mêmes des listes de positions. Calcul pur.
 */
export function findVerses(kinds) {
  const verses = [];
  let isNewVerse = true;
  let isNewLine = true;
  kinds.forEach((kind, index) => {
    const isPart = kind === "part";
    if ((isNewVerse || isPart) && kind !== "gap") verses.push([]);
    if (!verses.length) verses.push([]);
    const verse = last(verses);
    if (isNewLine || isPart || !verse.length) verse.push([]);
    last(verse).push(index);
    isNewVerse = kind === "gap";
    // Un titre de partie et des accords restent avec le vers qui les suit.
    isNewLine = kind === "line";
  });
  return verses;
}

const KINDS = { "lyrics-part": "part", "lyrics-gap": "gap", "lyrics-chords": "chords" };
const readKind = ({ classList }) =>
  KINDS[Object.keys(KINDS).find((name) => classList.contains(name))] || "line";

export function groupVerses(lyrics) {
  const lines = [...lyrics.children];
  const verses = findVerses(lines.map(readKind)).map((verse) => {
    const holder = createGroup("live-verse");
    holder.classList.toggle("is-whole", verse.length <= LONGEST_VERSE);
    for (const indexes of verse) {
      const group = createGroup("live-verse-line");
      group.append(...indexes.map((index) => lines[index]));
      holder.append(group);
    }
    return holder;
  });
  lyrics.replaceChildren(...verses);
}

function createGroup(name) {
  const group = document.createElement("div");
  group.className = name;
  return group;
}
