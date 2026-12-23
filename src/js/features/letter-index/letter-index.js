/** Barre A–Z : suit la liste affichée, et saute à une lettre dans le groupe où l'on se trouve. */
import { createLetterBar } from "../../shared/letter-bar/letter-bar.js";
import { LETTERS } from "../../shared/letter-bar/letters.js";
import { readList } from "./lines.js";

const MIN_LINES = 8;
const MIN_LETTERS = 2;
/** Un titre au-dessus de cette hauteur est celui du groupe en cours de lecture. */
const TOP_AREA = 90;

/** Barre en place : `{ bar, isInUse, list, signature, lines }`. */
let current = null;

export function refreshLetterIndex() {
  if (current?.isInUse()) return;
  const shown = readList();
  const present = new Set(shown?.lines.map(({ letter }) => letter).filter(isLetter));
  if (!shown || shown.lines.length < MIN_LINES || present.size < MIN_LETTERS) {
    removeBar();
    return;
  }
  const signature = [...present].sort().join("");
  if (current?.bar.isConnected && current.list === shown.list && current.signature === signature) {
    Object.assign(current, shown);
    return;
  }
  removeBar();
  placeBar(shown, present, signature);
}

const isLetter = (letter) => LETTERS.includes(letter);

function removeBar() {
  current?.bar.remove();
  current = null;
}

function placeBar(shown, present, signature) {
  let lines = shown.lines;
  const letterBar = createLetterBar({
    letters: LETTERS,
    present,
    isLeft: true,
    listReachable() {
      lines = findCurrentGroup(current.lines, current.headings);
      return new Set(lines.map(({ letter }) => letter));
    },
    onLetter(letter) {
      const line = lines.find((candidate) => candidate.letter === letter);
      const element = line.element || line.reveal();
      element?.scrollIntoView({ block: "start", behavior: "auto" });
    },
  });
  current = { ...letterBar, ...shown, signature };
  document.body.append(letterBar.bar);
}

/** Lignes du groupe en haut de l'écran ; toutes s'il n'y a pas de groupes. */
function findCurrentGroup(lines, headings) {
  if (headings.length < 2) return lines;
  const passed = headings.filter((heading) => heading.getBoundingClientRect().top <= TOP_AREA);
  const index = Math.max(0, passed.length - 1);
  const [start, end] = [headings[index], headings[index + 1]];
  const group = lines.filter(({ element }) => {
    return isBefore(start, element) && (!end || isBefore(element, end));
  });
  return group.length ? group : lines;
}

const isBefore = (first, second) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
