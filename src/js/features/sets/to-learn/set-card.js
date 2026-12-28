/** Suite d'un autre musicien en cours d'apprentissage : où j'en suis de chaque morceau. */
import {
  confirmAction,
  findTune,
  levelSymbol,
  refreshNavigation,
  saveData,
  toast,
} from "../../../bridges/common.js";
import { getLevelName } from "../../../bridges/musicians.js";
import { openActionSheet } from "../../../bridges/sets.js";
import {
  describeProgress,
  getProgress,
  markLearned,
  PROGRESS,
  setProgress,
} from "../../../shared/learning-progress.js";
import { moveToOwnSets, removeSetToLearn } from "../../../shared/sets-to-learn.js";
import { listTunesToLearn } from "../../../shared/tunes-to-learn.js";
import { getCategory } from "../category.js";
import { render } from "../templates.js";
import { showReadOnlySet } from "../visited-set.js";

/** Ce qui est déplié, par identifiant de suite, tant que l'appli reste ouverte. */
const states = new Map();
function getState({ uid }) {
  if (!states.has(uid)) states.set(uid, { isOpen: false, fullScores: new Set() });
  return states.get(uid);
}

/** `onLeave` : la suite a quitté « À apprendre ». */
export function showSetToLearn(container, set, onLeave) {
  const redraw = showReadOnlySet(container, {
    set: { ...set, cat: getCategory(set) },
    tunes: set.ids.map(findTune),
    state: getState(set),
    describe: () => describeSet(set),
    createMark: (tune) => createMark(tune),
    createTuneButton: (tune) => createProgressButton(tune, () => redraw()),
    createFooter: () => createFooter(set, onLeave),
  });
}

function describeSet(set) {
  const count = listTunesToLearn(set).length;
  const left = count ? `${count} sur ${set.ids.length} à apprendre` : "✓ apprise";
  return set.from ? `👥 ${set.from} · ${left}` : left;
}

function createMark(tune) {
  const mark = document.createElement("span");
  mark.className = "k";
  mark.textContent = tune.learn ? describeProgress(tune) : "✓";
  return mark;
}

function createProgressButton(tune, redraw) {
  if (!tune.learn) return "";
  const { button } = render("learnt-tune").refs;
  button.textContent = describeProgress(tune);
  button.addEventListener("click", () => chooseProgress(tune, redraw));
  return button;
}

function chooseProgress(tune, redraw) {
  const apply = (change) => {
    change();
    saveData();
    refreshNavigation();
    redraw();
  };
  const steps = PROGRESS.map(({ step, symbol, name }) => ({
    label: `${symbol} ${name}`,
    detail: getProgress(tune) === step ? "✓ choisi" : "",
    action: () => apply(() => setProgress(tune, step)),
  }));
  const learned = {
    label: "✅ Je l’ai appris",
    detail: "Il passe dans Mes morceaux.",
    action: () => chooseLevel(tune, apply),
  };
  openActionSheet(tune.title, [...steps, learned]);
}

/** Comme dans la liste des morceaux : le niveau décide aussi quand le réviser. */
function chooseLevel(tune, apply) {
  const createChoice = (level) => ({
    label: level ? `${levelSymbol(level)} ${getLevelName(level)}` : "Sans préciser",
    action() {
      apply(() => markLearned(tune, level));
      toast("✅ Dans Mes morceaux", tune.title);
    },
  });
  openActionSheet("Quel niveau as-tu maintenant ?", [1, 2, 3, 0].map(createChoice));
}

function createFooter(set, onLeave) {
  const { done, row, adopt, remove } = render("learnt-set-footer").refs;
  const leave = () => {
    refreshNavigation();
    onLeave();
  };
  adopt.addEventListener("click", () => {
    moveToOwnSets(set);
    toast("📑 Dans Mes suites", set.name);
    leave();
  });
  remove.addEventListener("click", async () => {
    const question = `Retirer « ${set.name} » des suites à apprendre ? Ses morceaux restent à apprendre.`;
    if (!(await confirmAction(question))) return;
    removeSetToLearn(set);
    leave();
  });
  return listTunesToLearn(set).length ? [row] : [done, row];
}
