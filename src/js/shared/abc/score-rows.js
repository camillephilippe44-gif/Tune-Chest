/** Partition coupée en lignes de 4 mesures, pour n'en montrer que quelques-unes. Calcul pur. */
import { last } from "../lists.js";
import { arrangeBars } from "./bars-per-line.js";
import { getHeadEnd } from "./measures.js";

const BARS_PER_ROW = 4;
const SEVERAL_VOICES = /^V:/m;
const PART_NAME = /^P:/;
const WORDS = /^\s*w:/;
const COMMENT = /^\s*%/;
const FIELD = /^\s*[A-Za-z]:/;

/** `[{ lines, isRow }]` : une ligne de musique avec son nom de partie et ses paroles, ou un champ. */
function readRows(abc) {
  const rows = [];
  let partName = [];
  for (const line of abc.slice(getHeadEnd(abc)).split("\n")) {
    if (!line.trim() || COMMENT.test(line)) continue;
    if (PART_NAME.test(line)) partName = [line];
    else if (WORDS.test(line) && rows.length) last(rows).lines.push(line);
    else if (FIELD.test(line)) rows.push({ lines: [line], isRow: false });
    else {
      rows.push({ lines: [...partName, line], isRow: true });
      partName = [];
    }
  }
  return rows;
}

const arrange = (abc) => arrangeBars(String(abc).replace(/\r/g, ""), BARS_PER_ROW);

/** Nombre de lignes à choisir ; à plusieurs voix, la partition reste entière. */
export const countScoreRows = (abc) =>
  SEVERAL_VOICES.test(abc) ? 1 : readRows(arrange(abc)).filter(({ isRow }) => isRow).length;

/** Les lignes voulues seulement ; les changements de tonalité et de mesure sont gardés. */
export function takeScoreRows(abc, wanted) {
  if (countScoreRows(abc) < 2) return abc;
  const arranged = arrange(abc);
  let index = -1;
  const kept = readRows(arranged).filter(({ isRow }) => {
    if (!isRow) return true;
    index += 1;
    return wanted.includes(index);
  });
  const music = kept.flatMap(({ lines }) => lines).join("\n");
  return `${arranged.slice(0, getHeadEnd(arranged)).trimEnd()}\n${music}\n`;
}
