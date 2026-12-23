/** Annotations sur la partition ouverte dans l'éditeur (js/features/scores/editor/). */
import { findTune } from "../../bridges/common.js";
import { drawTraces } from "./drawing.js";
import { EDITOR_LAYER, isEditorAnnotated, stopAnnotating } from "./state.js";
import { createToolbar } from "./toolbar.js";
import { makeWritable } from "./writing.js";

const EDITOR = ".score-editor[data-tid]";

export function updateEditor() {
  const editor = document.querySelector(EDITOR);
  const surface = editor?.querySelector(".editor-paper")?.parentElement;
  const tune = findTune(editor?.dataset.tid);
  if (!surface || !tune) return;
  const { id: tuneId } = tune;
  const isActive = isEditorAnnotated(tuneId);
  const isWriting = () => isEditorAnnotated(tuneId);
  makeWritable(surface, { tuneId, layer: EDITOR_LAYER, isActive: isWriting });
  drawTraces(surface, tune[EDITOR_LAYER], isActive);
  surface.classList.toggle("is-annotated", isActive);
  editor.querySelector("[data-ref=annotate]")?.classList.toggle("p", isActive);

  const toolbar = editor.querySelector(".ink-toolbar");
  if (!isActive) toolbar?.remove();
  if (!isActive || toolbar) return;
  const onDone = () => {
    stopAnnotating();
    updateEditor();
  };
  surface.after(createToolbar(tuneId, [EDITOR_LAYER], { onChange: updateEditor, onDone }));
}
