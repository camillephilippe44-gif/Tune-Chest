/** Portée d'une partition libre : quelques mesures, écrites avec l'éditeur de partition. */
import {
  arrangeBars,
  getRhythmMeter,
  isKnownKey,
  renderPlayableScore,
} from "../../bridges/sheet.js";
import { render } from "./templates.js";

const USUAL_METER = "4/4";
const USUAL_KEY = "C";
const HEADINGS = /^(T|R|C|Z|S|N|H|O|B|Q):.*\n/gm;
const NOTES = /[A-Ga-g]/g;
const PADDING = 4;
/** Les mêmes sur tous les écrans : une annotation au stylet reste en face des mêmes notes. */
const SPARSE = { barsPerLine: 4, staffwidth: 440 };
const DENSE = { barsPerLine: 2, staffwidth: 400 };
const MOST_SPARSE_NOTES = 4;

/** Portées à dessiner une fois à l'écran. */
const waiting = new WeakMap();

const readField = (abc, name) => new RegExp(`^${name}:(.*)$`, "m").exec(abc || "")?.[1].trim();

/** Mesures vides : un silence dans chacune, que les notes écrites remplacent. */
export function createBlankScore({ barCount, previous, rhythm, key }) {
  const meter = readField(previous, "M") || getRhythmMeter(rhythm) || USUAL_METER;
  const known = isKnownKey(key) ? String(key).replace(/\s+/g, "") : USUAL_KEY;
  const [beats, unit] = meter.split("/").map(Number);
  const rest = `z${(beats * 8) / unit}`;
  const bars = Array.from({ length: barCount }, () => rest).join(" | ");
  const signature = readField(previous, "K") || known;
  return `X:1\nM:${meter}\nL:1/8\nK:${signature}\n${bars} |\n`;
}

export function createScoreBlock({ abc }) {
  const template = render("score");
  waiting.set(template.refs.score, abc);
  return template;
}

/** À appeler quand la feuille est à l'écran : une partition ne se mesure pas avant. */
export function drawSheetScores(root) {
  for (const holder of root.querySelectorAll(".free-score")) {
    const abc = waiting.get(holder);
    if (abc) drawScore(holder, abc);
  }
}

function drawScore(holder, abc) {
  const { barsPerLine, staffwidth } = isDense(abc) ? DENSE : SPARSE;
  try {
    renderPlayableScore(holder, arrangeBars(abc, barsPerLine).replace(HEADINGS, ""), {
      staffwidth,
      paddingtop: PADDING,
      paddingbottom: PADDING,
      paddingleft: PADDING,
      paddingright: PADDING,
    });
  } catch (error) {
    console.warn("Partition illisible", error);
    holder.textContent = "Impossible d’afficher la partition.";
  }
}

/** Des mesures pleines de croches ne tiendraient pas à quatre sur une ligne. */
function isDense(abc) {
  const music = abc
    .slice(abc.search(/^K:/m))
    .replace(/^.*\n/, "")
    .replace(/"[^"]*"/g, "");
  return music.split("|").some((bar) => (bar.match(NOTES) || []).length > MOST_SPARSE_NOTES);
}
