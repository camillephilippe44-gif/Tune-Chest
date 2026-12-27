/** Musiciens des frais : en ajouter un qui n'a pas de compte, ou l'écarter de la répartition. */
import { openDialog, setTextOrRemove } from "../../../shared/dom.js";
import { saveData } from "../../../bridges/common.js";
import { listPseudos } from "../members.js";
import { render } from "../templates.js";
import { openMusicianEditor } from "../settings/musician-editor.js";
import { findMusician, listMusicians } from "./expenses.js";

export function openMusiciansDialog(band, refresh) {
  const { refs } = render("musicians-dialog");
  const close = openDialog(refs.dialog, refresh);
  refs.close.addEventListener("click", close);
  refs.add.addEventListener("click", add);
  refs.name.addEventListener("keydown", (event) => {
    if (event.key === "Enter") add();
  });
  draw();

  function add() {
    const name = refs.name.value.trim();
    if (!name) return;
    if (!listMusicians(band, listPseudos(band)).includes(name)) {
      getSettings(band, name);
      saveData();
    }
    refs.name.value = "";
    draw();
  }

  function draw() {
    refs.musicians.replaceChildren(...listMusicians(band, listPseudos(band)).map(createRow));
  }

  function createRow(name) {
    const { content, refs: row } = render("musician-row");
    const settings = findMusician(band, name);
    row.name.textContent = name;
    const home = settings?.dep && `🏠 ${settings.dep.n}`;
    setTextOrRemove(row.details, [settings?.ins, home].filter(Boolean).join(" · "));
    row.edit.addEventListener("click", () =>
      openMusicianEditor(band, getSettings(band, name), draw),
    );
    row.isIncluded.checked = !settings?.off;
    row.isIncluded.addEventListener("change", () => {
      const changed = getSettings(band, name);
      if (row.isIncluded.checked) delete changed.off;
      else changed.off = 1;
      saveData();
    });
    return content;
  }
}

/** Réglages d'un musicien, créés au besoin. */
function getSettings(band, name) {
  if (!findMusician(band, name)) band.mus.push({ id: name });
  const musician = findMusician(band, name);
  // Un musicien retiré qu'on ajoute de nouveau retrouve ses réglages.
  delete musician.x;
  return musician;
}
