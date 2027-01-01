/**
 * Lignes d'une partition. L'écran montre 4 mesures par ligne, chaque partie sur une nouvelle ligne,
 * ou tout sur une seule ligne, sans changer le texte de la personne. Aucun accès à l'écran.
 */
import { listLineStarts } from "../../../../shared/abc/parts.js";

const FIELD_OR_COMMENT = /^\s*([A-Za-z]:|%)/;
const KEY_FIELD = /^K:/;
const PART_LINE = /^P:/;
const SEVERAL_VOICES = /^V:/m;
const LYRICS = /^w:/m;
const BARS_PER_LINE = 4;

const isFieldLine = (line) => FIELD_OR_COMMENT.test(line);
const isMusicLine = (line) => line != null && Boolean(line.trim()) && !isFieldLine(line);

/** Musique seule, sans les champs ni les commentaires. */
export const getMusic = (abc) =>
  abc
    .split("\n")
    .filter((line) => !isFieldLine(line))
    .join(" ");
export const hasNotes = (abc) =>
  /[A-Ga-gzx]/.test(getMusic(abc).replace(/"[^"]*"|![^!\s|]*!/g, ""));

/**
 * L'éditeur dessine lui-même le nom des parties (`part-labels.js`) : les lignes `P:` de la musique
 * deviennent des espaces, de la même longueur.
 */
function hidePartLines(abc) {
  const lines = abc.split("\n");
  const keyLine = lines.findIndex((line) => KEY_FIELD.test(line));
  return lines
    .map((line, index) => {
      const isHidden = index > keyLine && PART_LINE.test(line);
      const shown = isHidden ? " ".repeat(line.length) : line;
      const next = lines[index + 1];
      const isJoined = isHidden ? isMusicLine(next) : isMusicLine(line) && PART_LINE.test(next);
      if (index === lines.length - 1) return shown;
      return shown + (isJoined && keyLine >= 0 && index > keyLine ? " " : "\n");
    })
    .join("");
}

/** Tout sur une ligne. Le titre et l'auteur sont cachés ; aucune position ne change. */
export const joinLines = (abc) => joinMusic(abc).replace(/^[TRC](?=:)/gm, "%");

function joinMusic(abc) {
  const lines = hidePartLines(abc).split("\n");
  return lines
    .map((line, index) => {
      if (index === lines.length - 1) return line;
      return line + (isMusicLine(line) && isMusicLine(lines[index + 1]) ? " " : "\n");
    })
    .join("");
}

/**
 * Remet `barsPerLine` mesures par ligne. Rend `{ abc, insertions }` : positions, dans le nouveau texte, des
 * retours à la ligne ajoutés ; `toOriginalPosition` s'en sert pour revenir au texte d'origine.
 */
export function breakLines(abc, barsPerLine = BARS_PER_LINE) {
  const shown = hidePartLines(abc);
  // Des paroles suivent leur ligne de notes : elle reste entière.
  if (LYRICS.test(abc)) return { abc: shown, insertions: [] };
  if (SEVERAL_VOICES.test(abc)) return breakEveryLine(shown, barsPerLine);
  return breakAt(joinMusic(abc), listLineStarts(abc, barsPerLine).slice(1));
}

/** Va à la ligne avant chaque position ; l'espace d'avant laisse sa place au retour à la ligne. */
function breakAt(abc, positions) {
  const insertions = [];
  let text = "";
  let start = 0;
  for (const position of positions) {
    const hasSpace = /[ \n]/.test(abc[position - 1]);
    text += abc.slice(start, hasSpace ? position - 1 : position);
    if (!hasSpace) insertions.push(text.length);
    text += "\n";
    start = position;
  }
  return { abc: text + abc.slice(start), insertions };
}

/** Plusieurs voix : chaque ligne de musique est coupée toutes les `barsPerLine` mesures. */
function breakEveryLine(abc, barsPerLine) {
  const lines = abc.split("\n");
  const keyLine = lines.findIndex((line) => KEY_FIELD.test(line));
  if (keyLine < 0) return { abc, insertions: [] };

  let text = lines.slice(0, keyLine + 1).join("\n");
  const insertions = [];
  for (const line of joinMusicLines(lines.slice(keyLine + 1))) {
    text += "\n";
    if (isFieldLine(line)) text += line;
    else {
      for (const { content, isBroken, isInserted } of splitMusicLine(line, barsPerLine)) {
        text += content;
        if (isInserted) insertions.push(text.length);
        if (isBroken) text += "\n";
      }
    }
  }
  return { abc: text, insertions };
}

/** Deux lignes de musique qui se suivent n'en font qu'une, avec une espace entre les deux. */
function joinMusicLines(lines) {
  const joined = [];
  lines.forEach((line, index) => {
    if (isMusicLine(line) && isMusicLine(lines[index - 1])) {
      joined[joined.length - 1] += ` ${line}`;
    } else joined.push(line);
  });
  return joined;
}

/** Textes, ornements et champs à ignorer ; barres de mesure (1) ; notes. */
const MUSIC = /"[^"]*"|![^!\s|]*!|\[[A-Za-z]:[^\]]*\]|((?:\||:(?=[:|]))[|:\]]*[\d,]*)|[A-Ga-gzx]/g;

/**
 * Coupe après chaque groupe de mesures. L'espace qui suit la barre laisse sa place au retour à
 * la ligne ; sans espace, le retour est ajouté (`isInserted`), et les positions se décalent.
 */
function splitMusicLine(line, barsPerLine) {
  const pieces = [];
  let start = 0;
  let barCount = 0;
  let hasNote = false;
  for (const match of line.matchAll(MUSIC)) {
    const [content, barLine] = match;
    if (/^[A-Ga-gzx]/.test(content)) hasNote = true;
    if (!barLine || !hasNote) continue;
    hasNote = false;
    barCount++;
    const end = match.index + content.length;
    if (barCount % barsPerLine || end === line.length) continue;
    const isInserted = line[end] !== " ";
    pieces.push({ content: line.slice(start, end), isBroken: true, isInserted });
    start = isInserted ? end : end + 1;
  }
  return [...pieces, { content: line.slice(start) }];
}

export const toOriginalPosition = (position, insertions) =>
  position - insertions.filter((insertion) => insertion < position).length;
