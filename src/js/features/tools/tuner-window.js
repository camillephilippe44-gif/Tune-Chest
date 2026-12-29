/** Accordeur dans une petite fenêtre, par-dessus la page : s'accorder entre deux titres. */
import { stopPlayback } from "../../bridges/common.js";
import { createTuner } from "./tuner-screen.js";
import { setTunerWindow, startTuner, stopTuner } from "./tuner.js";
import { render } from "./templates.js";

export function openTunerWindow() {
  stopPlayback();
  const { refs } = render("tuner-window");
  const { overlay } = refs;
  refs.close.addEventListener("click", close);
  overlay.addEventListener("click", ({ target }) => {
    if (target === overlay) close();
  });
  document.addEventListener("keydown", handleKey);
  document.body.append(overlay);
  setTunerWindow(true);
  draw();

  function draw() {
    refs.tuner.replaceChildren(createTuner(draw).content);
    startTuner();
  }

  function handleKey(event) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    close();
  }

  function close() {
    document.removeEventListener("keydown", handleKey);
    setTunerWindow(false);
    stopTuner();
    overlay.remove();
  }
}
