/** Bulle qui montre, en grand, la note choisie pendant qu'on la monte ou qu'on la descend. */
import { setCssVariables } from "../../../../shared/dom.js";
import { getAccidentalSign, namePitch } from "../../../../shared/abc/pitches.js";
import { render } from "../templates.js";

/** Distance entre deux degrés sur la portée de la bulle, et place du mi grave (`E`). */
const DEGREE_HEIGHT = 5;
const BOTTOM_LINE = { pitch: 2, y: 70 };
const LOW_LEDGER = 0;
const HIGH_LEDGER = 12;
const MIDDLE_LINE_PITCH = 6;
const FINGER_GAP = 45;
const SCREEN_MARGIN = 6;

const getY = (pitch) => BOTTOM_LINE.y - (pitch - BOTTOM_LINE.pitch) * DEGREE_HEIGHT;

export function createPitchBubble() {
  const { refs } = render("pitch-bubble");
  const { bubble } = refs;

  function place(x, y) {
    const { offsetWidth: width, offsetHeight: height } = bubble;
    const isLeftHidden = x - width - FINGER_GAP < SCREEN_MARGIN;
    const left = isLeftHidden ? x + FINGER_GAP : x - width - FINGER_GAP;
    const top = y - height / 2 - 30;
    const clamp = (value, max) => Math.max(SCREEN_MARGIN, Math.min(max - SCREEN_MARGIN, value));
    setCssVariables(bubble, {
      "--x": `${clamp(left, innerWidth - width)}px`,
      "--y": `${clamp(top, innerHeight - height)}px`,
    });
  }

  return {
    /** `steps` : degrés déjà parcourus depuis la note d'origine. */
    show({ pitch, accidental, steps, x, y }) {
      const shownAccidental = steps ? "" : accidental;
      const isStemDown = pitch >= MIDDLE_LINE_PITCH;
      refs.note.setAttribute("transform", `translate(0 ${getY(pitch)})`);
      refs.stem.setAttribute("d", isStemDown ? "M51.5 0v30" : "M64.5 0v-30");
      refs.ledgers.setAttribute("d", drawLedgers(pitch));
      refs.accidental.textContent = getAccidentalSign(shownAccidental);
      refs.name.textContent = namePitch(pitch, shownAccidental);
      refs.steps.textContent = describeSteps(steps);
      if (bubble.isConnected) return;
      document.body.append(bubble);
      place(x, y);
    },
    hide: () => bubble.remove(),
  };
}

/** Petites lignes sous ou au-dessus de la portée. */
function drawLedgers(pitch) {
  const ledgers = [];
  for (let line = LOW_LEDGER; line >= pitch; line -= 2) ledgers.push(line);
  for (let line = HIGH_LEDGER; line <= pitch; line += 2) ledgers.push(line);
  return ledgers.map((line) => `M44 ${getY(line)}h28`).join("");
}
function describeSteps(steps) {
  if (!steps) return "";
  return steps > 0 ? `▲ +${steps}` : `▼ ${steps}`;
}
