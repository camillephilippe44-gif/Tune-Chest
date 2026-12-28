/** Boutons A, B, Boucle, et ce qu'ils affichent. */
import { notify } from "../../../bridges/common.js";
import { formatDuration } from "../format.js";
import { clearLoop, hasEnd, hasStart, isLoopComplete } from "./state.js";

const SHORTEST_SECTION = 0.3;
const HELP = "Glisse sur la forme d’onde pour choisir une section";

export function mountLoopControls(player) {
  const { refs, state } = player;
  const { loop } = state;
  const actions = {
    loopStart: () => setStart(loop, player.time),
    loopEnd: () => setEnd(loop, player.time),
    toggleLoop: () => toggleLoop(loop),
    clearLoop: () => clearLoop(loop),
  };
  for (const [name, action] of Object.entries(actions)) {
    refs[name].addEventListener("click", () => {
      action();
      player.refresh();
    });
  }
}

function setStart(loop, time) {
  loop.start = time;
  if (hasEnd(loop) && loop.end <= time + SHORTEST_SECTION) loop.end = null;
}

function setEnd(loop, time) {
  loop.start ??= 0;
  const isAfterStart = time > loop.start + SHORTEST_SECTION;
  loop.end = isAfterStart ? time : null;
  if (isAfterStart) loop.isOn = true;
  else notify("Le point B doit être après le point A.");
}

function toggleLoop(loop) {
  if (hasStart(loop) || hasEnd(loop)) loop.isOn = !loop.isOn;
  else notify("Choisis d’abord une section : A puis B, ou glisse sur la forme d’onde.");
}

export function showLoop({ loopLabel, toggleLoop: button, trim }, loop) {
  const describe = (letter, time) => `${letter} ${time === null ? "—" : formatDuration(time)}`;
  loopLabel.textContent =
    hasStart(loop) || hasEnd(loop)
      ? `${describe("A", loop.start)} → ${describe("B", loop.end)}`
      : HELP;
  button.classList.toggle("p", loop.isOn);
  trim.disabled = !isLoopComplete(loop);
}

/** Boucle à donner au son : `{ start, end }`, ou `null` si elle est arrêtée. */
export function getActiveLoop(loop, duration) {
  if (!loop.isOn || !hasStart(loop)) return null;
  return { start: loop.start, end: loop.end ?? duration };
}
