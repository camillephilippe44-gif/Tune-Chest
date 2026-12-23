/** Panneau « S'entraîner », sous la partition du morceau ouvert. */
import { loadTemplates } from "../../shared/dom.js";
import { stopPlayback } from "../../shared/legacy.js";
import { getShownAbc, togglePlayback } from "../../shared/legacy-tune.js";
import { splitParts } from "./abc-parts.js";
import { startTraining } from "./playback.js";
import { changeTraining, training, WHOLE_TUNE } from "./state.js";
import html from "./training.html";

const PLAYING = "■ Stop";
const render = loadTemplates(html);

/** `getTempo` rend le tempo choisi pour le morceau. */
export function createPanel(tune, getTempo) {
  const { content, refs } = render("panel");
  const change = (changes) => {
    stopPlayback();
    changeTraining(changes);
    refs.panel.replaceWith(createPanel(tune, getTempo));
  };
  fillParts(refs.parts, tune, change);
  for (const button of refs.panel.querySelectorAll("[data-mode]")) {
    const { mode } = button.dataset;
    button.classList.toggle("on", mode === training.mode);
    button.addEventListener("click", () => change({ mode }));
  }
  refs.settings.append(createSettings());
  refs.start.addEventListener("click", () =>
    togglePlayback(refs.start, PLAYING, () =>
      startTraining(tune, getTempo(), (text) => {
        refs.status.textContent = text;
      }),
    ),
  );
  return content;
}

function fillParts(container, tune, change) {
  const names = splitParts(getShownAbc(tune)).map(({ name }) => name);
  if (!names.includes(training.part)) training.part = WHOLE_TUNE;
  for (const part of [WHOLE_TUNE, ...names]) {
    const { content, refs } = render("part");
    refs.part.textContent = part === WHOLE_TUNE ? "Tout" : part;
    refs.part.classList.toggle("on", part === training.part);
    refs.part.addEventListener("click", () => change({ part }));
    container.append(content);
  }
}

function createSettings() {
  const { content } = render(training.mode);
  for (const input of content.querySelectorAll("[data-setting]")) {
    const { setting } = input.dataset;
    input.value = training[setting];
    input.addEventListener("change", () => changeTraining({ [setting]: Number(input.value) }));
  }
  return content;
}
