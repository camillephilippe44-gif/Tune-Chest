/**
 * Mode Auto : quelles mesures remettre justes après un geste, et quelles durées ont été choisies par
 * la personne. Les notes sont désignées par leur numéro dans la partition. Aucun accès à l'écran.
 */
import { balanceBar, inspectBar } from "./balance-bars.js";

export function createAutoRhythm() {
  /** Numéros des notes dont la durée a été choisie. */
  let fixed = new Set();
  /** Texte laissé par le dernier geste : changé ailleurs, les numéros ne valent plus rien. */
  let known = null;

  const check = ({ abc }) => {
    if (abc !== known) fixed = new Set();
  };
  return {
    /** À appeler après chaque geste, avec la partition à jour. */
    remember: ({ abc }) => (known = abc),

    /** Note `index` corrigée ; `isLengthChosen` : la personne a choisi sa durée. */
    followCorrection(score, index, { isLengthChosen }) {
      check(score);
      if (isLengthChosen) fixed.add(index);
      if (!inspectBar(score, index).isFull) return [];
      return [(changed) => balanceBar(changed, index, { fixed, near: index })];
    },

    /**
     * Notes et barres ajoutées (`placed` : voir `locate`) et notes effacées (`erased` : numéros).
     */
    followWriting(score, placed, erased) {
      check(score);
      const before = score.notes.map((_, index) => inspectBar(score, index));
      const added = placed.filter(({ isBar }) => !isBar);
      /** Nouveau numéro d'une note déjà écrite. */
      const move = (index) =>
        index +
        added.filter(({ at }) => at <= index).length -
        erased.filter((one) => one < index).length;
      const moved = [...fixed].filter((index) => !erased.includes(index)).map(move);
      const numbers = new Map();
      added.forEach((note, index) => {
        numbers.set(note, note.at + index - erased.filter((one) => one < note.at).length);
      });
      fixed = new Set([
        ...moved,
        ...added.filter(({ isFree }) => !isFree).map((note) => numbers.get(note)),
      ]);

      const targets = [];
      placed.forEach((item, position) => {
        if (item.isBar) {
          // Une barre tracée ferme la mesure en cours ; au milieu de l'écrit, elle ne change rien.
          const previous = placed[position - 1];
          const isAfterNew = previous && !previous.isBar && previous.at === item.at;
          const isOpen = item.at === 0 || !before[item.at - 1].isClosed;
          const index = isAfterNew ? numbers.get(previous) : move(item.at - 1);
          if (item.at === before.length && (isOpen || isAfterNew) && index >= 0) {
            targets.push({ index, near: null });
          }
        } else {
          // À la fin, des durées imposées ont pu fermer une mesure trop longue.
          if (item.at === before.length) targets.push({ index: numbers.get(item), near: null });
          const neighbour = [item.at - 1, item.at].find((index) =>
            isInFullBar(before, index, item),
          );
          if (neighbour != null)
            targets.push({ index: numbers.get(item), near: numbers.get(item) });
        }
      });
      for (const index of erased) {
        const { first, last, isFull, isClosed } = before[index];
        const kept = [];
        for (let one = first; one <= last; one++) if (!erased.includes(one)) kept.push(one);
        if (!isFull || !isClosed || !kept.length) continue;
        const near = move(kept.filter((one) => one < index).pop() ?? kept[0]);
        targets.push({ index: near, near });
      }
      return targets.map(
        ({ index, near }) =>
          (changed) =>
            balanceBar(changed, index, { fixed, near }),
      );
    },
  };
}

/** La note ajoutée tombe-t-elle dans une mesure complète, entre deux de ses notes ou contre l'une ? */
function isInFullBar(before, index, { at, isBeforeBar }) {
  const bar = before[index];
  if (!bar?.isFull || !bar.isClosed) return false;
  const isInside = at > bar.first && at <= bar.last;
  return isInside || (index === at - 1 ? isBeforeBar : !isBeforeBar);
}
