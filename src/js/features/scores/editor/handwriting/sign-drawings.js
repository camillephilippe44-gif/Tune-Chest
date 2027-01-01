/**
 * Silences et chiffre 3, avec leurs façons habituelles de les tracer, et ce avec quoi il ne faut pas
 * les confondre. Un tracé : des traits séparés par « | », chacun une suite de points `x,y`.
 */
import { createCloud } from "../../../../shared/ink/chord-reader/clouds.js";

const DRAWINGS = {
  quarter: [
    ".1,0 .4,.28 .12,.5 .42,.78 .1,.74 .22,1",
    "0,0 .38,.3 .08,.52 .4,.82 .1,.8 .05,.9 .25,1",
    "0,0 .35,.3 .05,.55 .4,1",
    ".1,0 .4,.25 .1,.45 .4,.7 .08,.72 .3,1",
    "0,0 .3,.2 .05,.45 .35,.68 .1,.75 .08,.95 .3,1",
  ],
  eighth: [
    "0,.1 .1,.25 .35,.2 .5,0 .25,1",
    "0,.05 .05,.2 .3,.2 .55,.02 .2,1",
    "0,0 .5,0 .2,1",
    ".1,.05 .02,.15 .15,.25 .5,.05 .3,1",
    ".05,.1 .1,.12|0,.2 .5,.05 .2,1",
  ],
  sixteenth: [
    "0,.05 .15,.2 .6,0 .2,1|-.1,.42 .05,.55 .42,.42",
    "0,0 .6,0 .2,1|0,.4 .42,.4",
    ".2,.05 .3,.18 .7,0 .55,.38 .1,.42 .5,.38 .25,1",
  ],
  three: [
    ".02,.1 .3,0 .5,.2 .2,.46 .52,.62 .45,.92 .15,1 0,.88",
    "0,0 .5,0 .2,.4 .5,.6 .45,.92 0,.95",
    "0,.05 .35,0 .45,.25 .15,.48 .5,.7 .3,1 0,.95",
  ],
  other: [
    ".5,0 .1,.2 0,.55 .25,.95 .65,.95 .95,.6 .85,.18 .5,0",
    "0,0 0,1",
    ".5,0 0,1",
    "0,0 .5,1",
    "0,0 1,0",
    ".6,.05 .15,.2 0,.5 .15,.85 .6,.95",
    "0,0 .4,.35 .45,.7 .3,1",
    "0,1 .5,0 1,1",
    "0,0 .5,1 1,0",
  ],
};

const readStroke = (text) => text.split(" ").map((point) => point.split(",").map(Number));

/** Écriture droite, ou penchée d'un côté ou de l'autre. */
const LEANS = [-0.14, 0, 0.14];
const lean = (strokes, slope) =>
  strokes.map((stroke) => stroke.map(([x, y]) => [x - y * slope, y]));

/** `[{ name, cloud }]` */
export const CLOUDS = Object.entries(DRAWINGS).flatMap(([name, drawings]) =>
  drawings.flatMap((drawing) => {
    const strokes = drawing.split("|").map(readStroke);
    return LEANS.map((slope) => ({ name, cloud: createCloud(lean(strokes, slope)) }));
  }),
);
