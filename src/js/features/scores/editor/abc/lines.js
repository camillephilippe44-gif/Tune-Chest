/**
 * Lignes d'une partition. L'écran montre 4 mesures par ligne, ou tout sur une seule ligne, sans
 * changer le texte de la personne. Aucun accès à l'écran.
 */
const FIELD_OR_COMMENT = /^\s*([A-Za-z]:|%)/;
const KEY_FIELD = /^K:/;
const BARS_PER_LINE = 4;

const isFieldLine = (line) => FIELD_OR_COMMENT.test(line);
const isMusicLine = (line) => line != null && Boolean(line.trim()) && !isFieldLine(line);

/** Musique seule, sans les champs ni les commentaires. */
export const getMusic = (abc) =>
  abc
    .split("\n")
    .filter((line) => !isFieldLine(line))
    .join(" ");
export const hasNotes = (abc) => /[A-Ga-gzx]/.test(getMusic(abc).replace(/"[^"]*"|![^!]*!/g, ""));

/** Tout sur une ligne. Le titre et l'auteur sont cachés ; aucune position ne change. */
export function joinLines(abc) {
  const lines = abc.split("\n");
  return lines
    .map((line, index) => {
      const shown = /^[TRC]:/.test(line) ? `%${line.slice(1)}` : line;
      if (index === lines.length - 1) return shown;
      return shown + (isMusicLine(line) && isMusicLine(lines[index + 1]) ? " " : "\n");
    })
    .join("");
}

/**
 * Remet 4 mesures par ligne. Rend `{ abc, insertions }` : positions, dans le nouveau texte, des
 * retours à la ligne ajoutés ; `toOriginalPosition` s'en sert pour revenir au texte d'origine.
 */
export function breakLines(abc) {
  const lines = abc.split("\n");
  const keyLine = lines.findIndex((line) => KEY_FIELD.test(line));
  if (keyLine < 0) return { abc, insertions: [] };

  let text = lines.slice(0, keyLine + 1).join("\n");
  const insertions = [];
  for (const line of joinMusicLines(lines.slice(keyLine + 1))) {
    text += "\n";
    if (isFieldLine(line)) text += line;
    else {
      for (const { content, isBroken, isInserted } of splitMusicLine(line)) {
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
const MUSIC = /"[^"]*"|![^!]*!|\[[A-Za-z]:[^\]]*\]|((?:\||:(?=[:|]))[|:\]]*[\d,]*)|[A-Ga-gzx]/g;

/**
 * Coupe après chaque groupe de 4 mesures. L'espace qui suit la barre laisse sa place au retour à
 * la ligne ; sans espace, le retour est ajouté (`isInserted`), et les positions se décalent.
 */
function splitMusicLine(line) {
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
    if (barCount % BARS_PER_LINE || end === line.length) continue;
    const isInserted = line[end] !== " ";
    pieces.push({ content: line.slice(start, end), isBroken: true, isInserted });
    start = isInserted ? end : end + 1;
  }
  return [...pieces, { content: line.slice(start) }];
}

export const toOriginalPosition = (position, insertions) =>
  position - insertions.filter((insertion) => insertion < position).length;
