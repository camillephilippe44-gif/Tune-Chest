/** Façons de proposer une grille, et celle que la personne a choisie. */
import { canTryNewColors } from "../../../../shared/legacy-grids.js";
import { readSetting, writeSetting } from "../../../../shared/storage.js";

const KEY = "tc_austy";
const SIMPLE = "simple";
export const RICH = "riche";

export const BASES = [
  { id: SIMPLE, icon: "🙂", name: "Simple", detail: "Accords de base, peu de changements" },
  {
    id: RICH,
    icon: "🎶",
    name: "Plus riche",
    detail: "Plus de changements, et des couleurs à combiner",
  },
];

/** Dans l'ordre où elles s'ajoutent. `isTrial` : visible de l'administrateur seulement. */
const COLORS = [
  {
    id: "dervish",
    name: "🧪 Dervish (labo)",
    detail:
      "Essai tiré de 15 enregistrements : tonique tenue, accords à vide (5), ♭VII. Visible par toi seul",
    isTrial: true,
  },
  {
    id: "surf",
    name: "🧪 Surf (labo)",
    detail: "III, IV et V en septième quand la mélodie le permet. Visible par toi seul",
    isTrial: true,
  },
  {
    id: "7e",
    name: "🎨 Septièmes",
    detail: "Quelques m7, 7 ou maj7, là où la mélodie s’y prête",
  },
  {
    id: "jazz",
    name: "🎷 Jazz",
    detail: "Accords de passage chromatiques (dim, m7♭5) entre deux accords à un ton",
  },
];

/** Les couleurs à l'essai passent en dernier. */
export function listColors() {
  const usual = COLORS.filter(({ isTrial }) => !isTrial);
  return canTryNewColors() ? [...usual, ...COLORS.filter(({ isTrial }) => isTrial)] : usual;
}

/** `{ b: base, c: [couleurs], d: décalé }`. Une ancienne version n'avait qu'un style, `s`. */
export function readStyle() {
  const { s: formerStyle, ...saved } = readSetting(KEY, {});
  const former =
    formerStyle && !saved.b
      ? {
          b: formerStyle === SIMPLE ? SIMPLE : RICH,
          c: COLORS.some(({ id }) => id === formerStyle) ? [formerStyle] : [],
        }
      : {};
  const style = { b: RICH, c: [], d: false, ...saved, ...former };
  if (!Array.isArray(style.c)) style.c = [];
  return style;
}

export const saveStyle = (style) => writeSetting(KEY, style);

/** Couleurs à ajouter à une proposition, dans l'ordre. */
export function listChosenColors({ b: base, c: chosen }) {
  if (base !== RICH) return [];
  const available = new Set(listColors().map(({ id }) => id));
  return COLORS.map(({ id }) => id).filter((id) => chosen.includes(id) && available.has(id));
}
