/** Onglet Tonalité : le dé des tonalités. */
import { selectValue } from "../../shared/dom.js";
import { getTunes, notify } from "../../bridges/common.js";
import { countTunesInKey, listKeys, pickKey, pickOne } from "./draw.js";

const BODHRAN = "bod";
const TUMBLE_STEPS = 14;
const FIRST_DELAY_MS = 55;
const EXTRA_DELAY_MS = 16;

// Gardés tant que l'appli est ouverte, même si l'on change d'écran.
const state = { instrument: "", lastKey: undefined, rolling: false };

export function mountKeyDie({ dieFace, dieCount, instrument, rollDie }) {
  selectValue(instrument, state.instrument);
  instrument.addEventListener("change", () => {
    state.instrument = instrument.value;
  });
  rollDie.addEventListener("click", () => roll(dieFace, dieCount));
}

async function roll(dieFace, dieCount) {
  if (state.rolling) return;
  const keys = listKeys(getTunes(), state.instrument);
  if (!keys.length) {
    notify("Aucune tonalité dans le catalogue.");
    return;
  }

  // Petite blague : le bodhrán n'a pas de tonalité.
  const isBodhran = state.instrument === BODHRAN;
  const result = isBodhran ? "?" : pickKey(keys, state.lastKey, Math.random);

  state.rolling = true;
  dieCount.textContent = "";
  await tumble(dieFace, keys);
  state.rolling = false;
  if (!dieFace.isConnected) return;

  dieFace.textContent = result;
  if (isBodhran) return;
  state.lastKey = result;
  dieCount.textContent = describeCount(countTunesInKey(getTunes(), result));
}

/** Fait défiler des tonalités, de plus en plus lentement ; s'arrête si l'on quitte l'écran. */
async function tumble(dieFace, keys) {
  for (let step = 1; step < TUMBLE_STEPS && dieFace.isConnected; step++) {
    const tiltLeft = step % 2 === 1;
    dieFace.textContent = pickOne(keys, Math.random);
    dieFace.classList.toggle("tilt-left", tiltLeft);
    dieFace.classList.toggle("tilt-right", !tiltLeft);
    await wait(FIRST_DELAY_MS + step * EXTRA_DELAY_MS);
  }
  dieFace.classList.remove("tilt-left", "tilt-right");
}

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const describeCount = (count) => `${count} morceau${count > 1 ? "x" : ""} dans cette tonalité`;
