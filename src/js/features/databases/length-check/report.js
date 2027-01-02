/** Fenêtre qui dit quelles durées ont été corrigées, et lesquelles sont à regarder. */
import { openDialog } from "../../../shared/dom.js";
import { openTuneInCatalog } from "../../../bridges/catalog.js";
import { displayTitle, findTune } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { describeLength } from "../versions/usual-version.js";

export function showLengthReport({ changed, doubtful }) {
  const { refs } = render("length-report");
  const close = openDialog(refs.dialog);
  for (const button of [refs.close, refs.done]) button.addEventListener("click", close);
  fill(refs.changed, refs.changedTitle, changed, `Corrigées (${changed.length})`);
  fill(refs.doubtful, refs.doubtfulTitle, doubtful, `À regarder (${doubtful.length})`);
  refs.doubtfulHelp.hidden = !doubtful.length;

  function fill(container, title, lines, text) {
    title.textContent = text;
    title.hidden = !lines.length;
    container.append(...lines.map(createLine));
  }

  function createLine({ id, title, before, after }) {
    const { content, refs: line } = render("length-line");
    line.title.textContent = displayTitle(title);
    line.before.textContent = before.bars ? describeLength(before) : "?";
    line.after.textContent = describeLength(after);
    line.open.addEventListener("click", () => {
      const tune = findTune(id);
      if (!tune) return;
      close();
      openTuneInCatalog(tune);
    });
    return content;
  }
}
