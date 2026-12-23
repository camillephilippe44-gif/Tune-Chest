/** Fenêtre « ⌨️ Raccourcis clavier » : `?` l'ouvre et la ferme. */
import { openDialog } from "../../shared/dom.js";
import { SHORTCUTS } from "./shortcut-list.js";
import { render } from "./templates.js";

let closeHelp = null;

export function toggleHelp() {
  if (closeHelp) {
    closeHelp();
    return;
  }
  const { refs } = render("help");
  refs.groups.replaceWith(...SHORTCUTS.map(createGroup));
  closeHelp = openDialog(refs.dialog, () => {
    closeHelp = null;
  });
  refs.close.addEventListener("click", closeHelp);
}

function createGroup({ title, shortcuts }) {
  const { content, refs } = render("group");
  refs.title.textContent = title;
  for (const [key, action] of shortcuts) {
    const shortcut = render("shortcut");
    shortcut.refs.key.textContent = key;
    shortcut.refs.action.textContent = action;
    refs.shortcuts.append(shortcut.content);
  }
  return content;
}
