/** Panneau de plusieurs mesures choisies : copier, couper, coller, dupliquer, effacer, enlever. */
import { getCopiedBars } from "../../../bridges/sheet.js";
import * as spanActions from "../bar-span.js";
import { listBars } from "../elements.js";
import { render } from "../templates.js";

const ACTIONS = {
  copy: spanActions.copySpan,
  cut: spanActions.cutSpan,
  paste: spanActions.pasteOnSpan,
  duplicate: spanActions.duplicateSpan,
  clear: spanActions.clearSpan,
  remove: spanActions.removeSpan,
};

export function createSpanPanel(editor) {
  const { refs } = render("span-panel");
  const elements = editor.getElements();
  const places = spanActions.listSpan(elements, editor.state.span);
  const [{ elementId, barIndex }] = places;
  const first =
    listBars(elements).findIndex(
      (bar) => bar.elementId === elementId && bar.barIndex === barIndex,
    ) + 1;
  const count = places.length;
  refs.label.textContent =
    count > 1 ? `Mes. ${first}–${first + count - 1} (${count})` : `Mes. ${first}`;
  refs.close.addEventListener("click", () => editor.select(null));
  const copyCount = getCopiedBars().length;
  refs.paste.disabled = !copyCount;
  if (copyCount) refs.paste.append(` (${copyCount})`);
  for (const [name, use] of Object.entries(ACTIONS)) {
    refs[name].addEventListener("click", () => use(editor));
  }
  return refs.panel;
}
