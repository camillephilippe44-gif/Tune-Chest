/** Mode « Écrire au stylet » de l'éditeur : mesures préparées, boutons et stylet. */
import {
  appendBlankBars,
  createBlankBars,
  hasBlankBars,
  writeBlanks,
} from "../../../../shared/music/blank-bars.js";
import { getUnit } from "../../../../shared/abc/lengths.js";
import { hasNotes } from "../abc/lines.js";
import { askBarCount } from "./bar-count-dialog.js";
import { watchNotePen } from "./note-pen.js";
import { createPenChoices } from "./pen-choices.js";

const USUAL_METER = { num: 4, den: 4 };
const ADDED_BARS = 4;
const HELP =
  "Touche la portée : chaque note est une croche. Pour une autre durée, touche-la avant. Touche " +
  "une note pour la choisir et la changer, glisse-la, griffonne pour l’effacer.";
/** Partition libre : un silence d'une mesure entière tient la place des notes. */
const PLACEHOLDER = /(^|[|\n]\s*)z(\d+)(?=\s*(?:\||$))/g;

/** `settings.fillsRests` : les notes jouées au clavier remplacent aussi les places libres. */
export function createPenMode(session, refs, { say, settings }) {
  const choices = createPenChoices(refs.editor, {
    changeChosen: (picks) => Boolean(pen?.change(picks)),
    addBars,
  });
  let pen = null;

  return {
    toggle,
    finish: () => pen?.finish(),
    /** Rend vrai si une note pas encore écrite a été retirée. */
    takeBack: () => Boolean(pen?.takeBack()),
    stop: () => pen?.stop(),
    showChosen: () => session.isWriting && choices.showChosen(session.score),
  };

  function toggle() {
    if (!session.isWriting && !hasNotes(session.score.abc)) {
      askBarCount((wanted) => {
        session.apply({ abc: prepare(wanted), selection: null });
        start();
      });
    } else if (session.isWriting) stop();
    else start();
  }

  function start() {
    if (settings.fillsRests) freePlaceholders();
    settings.fillsRests ||= hasBlankBars(session.score.abc);
    show(true);
    refs.paper.parentElement.before(choices.element);
    pen = watchNotePen(session, { paper: refs.paper, frame: refs.scroller }, { choices, say });
    session.hold(null);
    session.draw();
    say(HELP);
  }
  function stop() {
    pen.stop();
    pen = null;
    choices.element.remove();
    show(false);
    session.draw();
    say("");
  }
  function show(isWriting) {
    session.isWriting = isWriting;
    refs.writing.classList.toggle("p", isWriting);
    refs.writing.ariaPressed = String(isWriting);
    refs.editor.classList.toggle("is-writing", isWriting);
  }

  function readMeter() {
    const { num, den } = session.score.meter || USUAL_METER;
    return [num, den];
  }
  function prepare(wanted) {
    const { abc } = session.score;
    return `${abc.trimEnd()}\n${createBlankBars(readMeter(), { ...wanted, unit: getUnit(abc) })}`;
  }
  function addBars() {
    pen.finish();
    const { abc } = session.score;
    session.apply({
      abc: appendBlankBars(abc, readMeter(), { count: ADDED_BARS, unit: getUnit(abc) }),
      selection: null,
      message: "4 mesures ajoutées à la fin.",
    });
  }
  /** Les silences qui tiennent la place deviennent des places libres, invisibles. */
  function freePlaceholders() {
    const { abc } = session.score;
    const full = (readMeter()[0] * 8) / readMeter()[1];
    const unit = getUnit(abc);
    const changed = abc.replace(PLACEHOLDER, (rest, before, length) => {
      const isWhole = (Number(length) * 8 * unit[0]) / unit[1] === full;
      return isWhole ? before + writeBlanks(full, unit) : rest;
    });
    if (changed !== abc) session.apply({ abc: changed, selection: null });
  }
}
