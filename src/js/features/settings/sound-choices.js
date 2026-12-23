/** Réglages du son de lecture. */
import { addOptions } from "../../shared/dom.js";
import { toast } from "../../shared/legacy.js";
import { getSound, listSounds, setSound } from "../../shared/legacy-settings.js";
import { mountChoice } from "./choices.js";
import { readText, writeText } from "./local-settings.js";

/** Balancement des croches, lu à chaque lecture. */
const SWING_KEY = "tc_swing";
const USUAL_SWING = "auto";

export function mountSoundChoices() {
  addOptions(document.getElementById("insel"), listSounds());
  mountChoice("insel", { read: getSound, write: setSound });
  mountChoice("swsel", {
    read: () => readText(SWING_KEY) || USUAL_SWING,
    write(swing, label) {
      writeText(SWING_KEY, swing);
      toast("〰️ Balancement", label);
    },
  });
}
