/** Ce que propose chaque filtre du catalogue d'un musicien : `{ value, label }`. */
import { compareRhythms, levelSymbol } from "../../../shared/legacy.js";
import {
  getDifficultyName,
  getLevelName,
  getPopularityName,
} from "../../../shared/legacy-musicians.js";
import { splitStyles, UNKNOWN } from "./filters.js";

const choice = (value, label = String(value)) => ({ value: String(value), label });

/** Valeurs différentes et renseignées, triées. */
function listValues(tunes, getValue, compare) {
  const values = new Set(tunes.map(getValue).filter(Boolean));
  return [...values].sort(compare);
}
const compareNumbers = (a, b) => a - b;

/** Un filtre sans valeur à proposer n'est pas montré. */
const offer = (all, choices) => (choices.length ? [choice("", all), ...choices] : []);

export const describeLevel = (level) => `${levelSymbol(level)} ${getLevelName(level)}`;

export const FIXED_FILTERS = {
  sortBy: () => [
    choice("title", "Tri : titre (A-Z)"),
    choice("added", "Tri : ajoutés récemment d’abord"),
    choice("lvl", "Tri : son meilleur niveau"),
  ],
  rhythm: (tunes) => [
    choice("", "Tous rythmes"),
    ...listValues(tunes, (tune) => tune.rhythm, compareRhythms).map((rhythm) =>
      choice(rhythm, rhythm === UNKNOWN ? "Rythme non précisé" : rhythm),
    ),
  ],
  key: (tunes) => [
    choice("", "Toutes tonalités"),
    ...listValues(tunes, (tune) => tune.key).map((key) => choice(key)),
  ],
  groupBy: () => [
    choice("rhythm", "Grouper : rythme"),
    choice("key", "Grouper : tonalité"),
    choice("lvl", "Grouper : son niveau"),
    choice("mine", "Grouper : dans mon catalogue"),
    choice("bars", "Grouper : mesures"),
    choice("comp", "Grouper : compositeur"),
    choice("", "Sans groupe"),
  ],
};

/** Filtres ajoutés avec « ＋ Ajouter un filtre ». */
export const OPTIONAL_FILTERS = [
  {
    id: "shared",
    name: "Dans mon catalogue ?",
    choices: () => [
      choice("", "Mon catalogue : tous"),
      choice("com", "🤝 En commun avec moi"),
      choice("new", "✨ Que je n’ai pas"),
    ],
  },
  {
    id: "level",
    name: "Son niveau",
    choices: () => [
      choice("", "Tous ses niveaux"),
      ...[3, 2, 1].map((level) => choice(level, describeLevel(level))),
      choice(0, "Pas de niveau"),
    ],
  },
  {
    id: "bars",
    name: "Mesures",
    choices: (tunes) => {
      const counts = listValues(tunes, (tune) => tune.bars, compareNumbers);
      return offer(
        "Toutes mesures",
        counts.map((bars) => choice(bars, `${bars} mesures`)),
      );
    },
  },
  {
    id: "parts",
    name: "Parties",
    choices: (tunes) => {
      const counts = listValues(tunes, (tune) => tune.parts, compareNumbers);
      return offer(
        "Toutes parties",
        counts.map((parts) => choice(parts, `${parts} parties`)),
      );
    },
  },
  {
    id: "style",
    name: "Style",
    choices: (tunes) => {
      const styles = [...new Set(tunes.flatMap((tune) => splitStyles(tune.sty)))].sort();
      return offer(
        "Tous styles",
        styles.map((style) => choice(style, `🗺 ${style}`)),
      );
    },
  },
  {
    id: "composer",
    name: "Compositeur",
    choices: (tunes) => {
      const composers = listValues(tunes, (tune) => tune.comp);
      return offer(
        "Tous compositeurs",
        composers.map((name) => choice(name, `✍ ${name}`)),
      );
    },
  },
  {
    id: "popularity",
    name: "Notoriété",
    choices: (tunes) => {
      const isKnown = tunes.some((tune) => tune.pop);
      const levels = isKnown ? [3, 2, 4, 1] : [];
      return offer(
        "Toute notoriété",
        levels.map((id) => choice(id, getPopularityName(id))),
      );
    },
  },
  {
    id: "difficulty",
    name: "Difficulté",
    choices: (tunes) => {
      const levels = tunes.some((tune) => tune.diff) ? [1, 2, 3] : [];
      return offer(
        "Toute difficulté",
        levels.map((id) => choice(id, getDifficultyName(id))),
      );
    },
  },
  {
    id: "source",
    name: "Source",
    choices: (tunes) =>
      offer(
        "Toutes sources",
        listValues(tunes, (tune) => tune.src).map((name) => choice(name)),
      ),
  },
  {
    id: "added",
    name: "Date d’ajout",
    choices: (tunes) =>
      tunes.some((tune) => tune.added)
        ? [
            choice("", "Ajoutés : toutes dates"),
            choice(7, "7 derniers jours"),
            choice(30, "30 derniers jours"),
            choice(365, "12 derniers mois"),
          ]
        : [],
  },
];
