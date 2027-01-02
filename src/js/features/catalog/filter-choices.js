/** Ce que propose chaque filtre du catalogue : `{ value, label }`. */
import { compareRhythms } from "../../bridges/common.js";
import { PROGRESS } from "../../shared/learning-progress.js";
import { UNKNOWN } from "./filters.js";
import { DIFFICULTIES, POPULARITIES, POPULARITY_ORDER, getLevelLabel } from "./labels.js";
import { listTunes } from "./source.js";
import { hasStyle, listComposers, listDistinct, listStyles } from "./styles.js";

const ALWAYS_OFFERED = ["march", "slow air", "mazurka", "polska"];

const choice = (value, label = String(value)) => ({ value: String(value), label });

const listValues = (name) => listDistinct(listTunes().map((tune) => tune[name]));

function listNumbers(name, unit) {
  const numbers = new Set(listTunes().map((tune) => tune[name] || 0));
  numbers.delete(0);
  return [...numbers].sort((a, b) => a - b).map((number) => choice(number, `${number} ${unit}`));
}

/** Un filtre qui a un `name` est facultatif : il s’ajoute avec « ＋ Ajouter un filtre ». */
export const FILTERS = [
  {
    id: "o",
    choices: () => [
      choice("title", "Tri : titre (A-Z)"),
      choice("added", "Tri : ajoutés récemment d’abord"),
      choice("oldest", "Tri : ajoutés il y a longtemps d’abord"),
      choice("stars", "Tri : meilleure note"),
      choice("lvl", "Tri : meilleur niveau"),
    ],
  },
  {
    id: "wip",
    choices: () => [
      choice("", "Tout l’apprentissage"),
      ...PROGRESS.map(({ step, symbol, name }) => choice(String(step), `${symbol} ${name}`)),
    ],
  },
  {
    id: "r",
    choices: () => {
      const rhythms = new Set([...listTunes().map((tune) => tune.rhythm), ...ALWAYS_OFFERED]);
      const sorted = [...rhythms].sort(compareRhythms);
      return [choice("", "Tous rythmes"), ...sorted.map((rhythm) => choice(rhythm))];
    },
  },
  {
    id: "k",
    choices: () => {
      const keys = [...new Set(listTunes().map((tune) => tune.key))].sort();
      return [choice("", "Toutes tonalités"), ...keys.map((key) => choice(key))];
    },
  },
  {
    id: "fin",
    choices: () => [
      choice("", "Versions : toutes"),
      choice("1", "✓ Versions validées"),
      choice("0", "Versions non validées"),
    ],
  },
  {
    id: "g",
    choices: () => [
      choice("rhythm", "Grouper : rythme"),
      choice("added", "Grouper : date d’ajout"),
      choice("diff", "Grouper : difficulté"),
      choice("pop", "Grouper : notoriété"),
      choice("sty", "Grouper : style"),
      choice("comp", "Grouper : compositeur"),
      choice("ctx", "Grouper : répertoire"),
      choice("key", "Grouper : tonalité"),
      choice("stars", "Grouper : note"),
      choice("bars", "Grouper : mesures"),
      choice("parts", "Grouper : parties"),
      choice("src", "Grouper : source"),
      choice("from", "Grouper : origine"),
      choice("lvl", "Grouper : niveau"),
      choice("", "Sans groupe"),
    ],
  },
  {
    id: "d",
    choices: () => [
      choice("", "Ajoutés : toutes dates"),
      choice("1", "Aujourd’hui"),
      choice("7", "7 derniers jours"),
      choice("30", "30 derniers jours"),
      choice("365", "12 derniers mois"),
    ],
  },
  {
    id: "or",
    name: "Origine",
    choices: () => [
      choice("", "Toutes origines"),
      choice("me", "👤 Ajoutés par moi (The Session, créés…)"),
      choice("oth", "👥 Importés d’autres musiciens"),
      ...listValues("from").map((name) => choice(`u:${name}`, `👥 De ${name}`)),
    ],
  },
  {
    id: "sty",
    name: "Style",
    choices: () => [
      choice("", "Tous styles"),
      ...listStyles()
        .filter((style) => listTunes().some((tune) => hasStyle(tune, style)))
        .map((style) => choice(style, `🗺 ${style}`)),
      choice(UNKNOWN, "Style non renseigné"),
    ],
  },
  {
    id: "comp",
    name: "Compositeur",
    choices: () => [
      choice("", "Tous compositeurs"),
      ...listComposers().map((composer) => choice(composer, `✍ ${composer}`)),
      choice(UNKNOWN, "Compositeur non renseigné"),
    ],
  },
  {
    id: "lv",
    name: "Niveau",
    choices: () => [
      choice("", "Tous niveaux"),
      ...[3, 2, 1, -1].map((level) => choice(level, getLevelLabel(level))),
      choice(0, "Pas de niveau"),
    ],
  },
  {
    id: "pop",
    name: "Notoriété",
    choices: () => [
      choice("", "Toute notoriété"),
      ...POPULARITY_ORDER.map((popularity) => choice(popularity, POPULARITIES[popularity])),
      choice(0, "Non renseignée"),
    ],
  },
  {
    id: "diff",
    name: "Difficulté",
    choices: () => [
      choice("", "Toute difficulté"),
      ...[1, 2, 3].map((difficulty) => choice(difficulty, DIFFICULTIES[difficulty])),
      choice(0, "Non renseignée"),
    ],
  },
  {
    id: "n",
    name: "Mesures",
    choices: () => [choice("", "Toutes mesures"), ...listNumbers("bars", "mesures")],
  },
  {
    id: "p",
    name: "Parties",
    choices: () => [choice("", "Toutes parties"), ...listNumbers("parts", "parties")],
  },
  {
    id: "src",
    name: "Source",
    choices: () => [
      choice("", "Toutes sources"),
      ...listValues("src").map((source) => choice(source)),
    ],
  },
];

export const OPTIONAL_FILTERS = FILTERS.filter(({ name }) => name);
