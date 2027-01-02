/** « Reconnaître » dans une fenêtre, pour choisir un morceau sans quitter l'écran où l'on est. */
import { stopPlayback } from "../../bridges/common.js";
import { openDialog } from "../../shared/dom.js";
import { cancelRecording } from "./recording/recorder.js";
import { mountRecorder } from "./screen.js";
import { recognition } from "./state.js";
import { render } from "./templates.js";

/** `onChoose` reçoit le morceau choisi parmi les airs reconnus ; la fenêtre se ferme alors. */
export function chooseByEar(onChoose) {
  const { refs } = render("choose");
  const close = openDialog(refs.dialog, () => {
    cancelRecording();
    stopPlayback();
    recognition.analysis = null;
  });
  refs.close.addEventListener("click", close);
  recognition.analysis = null;
  const content = mountRecorder(false, (tune) => {
    close();
    onChoose(tune);
  });
  refs.recorder.replaceWith(content);
}
