/** Musiciens du groupe : titulaires, qui comptent dans les frais, et remplaçants. */
import { findByFirstName, getFirstName } from "../first-names.js";
import { openDialog, setTextOrRemove } from "../../../shared/dom.js";
import { saveData, translate } from "../../../bridges/common.js";
import { getPartName } from "../../../shared/musician-parts.js";
import { listPseudos } from "../members.js";
import { render } from "../templates.js";
import { openMusicianEditor } from "../settings/musician-editor.js";
import { mountSubstituteSearch } from "../substitutes/search.js";
import { listSubstitutes } from "../substitutes/substitutes.js";
import { findMusician, listMusicians } from "./expenses.js";

export function openMusiciansDialog(band, refresh) {
  const { refs } = render("musicians-dialog");
  const close = openDialog(refs.dialog, refresh);
  refs.close.addEventListener("click", close);
  refs.add.addEventListener("click", add);
  refs.name.addEventListener("keydown", (event) => {
    if (event.key === "Enter") add();
  });
  mountSubstituteSearch(refs, band, draw);
  draw();

  function add() {
    const name = findByFirstName(refs.name.value.trim());
    if (!name) return;
    if (!listMusicians(band, listPseudos(band)).includes(name)) {
      // Un remplaçant ajouté ici devient titulaire.
      delete getSettings(band, name).sub;
      saveData();
    }
    refs.name.value = "";
    draw();
  }

  function draw() {
    refs.musicians.replaceChildren(...listMusicians(band, listPseudos(band)).map(createRow));
    refs.substitutes.replaceChildren(...listSubstitutes(band).map(({ id }) => createRow(id)));
  }

  function createRow(name) {
    const { content, refs: row } = render("musician-row");
    const settings = findMusician(band, name);
    row.name.textContent = getFirstName(name);
    if (settings?.sub) row.isIncluded.remove();
    const home = !settings?.sub && settings?.dep && `🏠 ${settings.dep.n}`;
    setTextOrRemove(
      row.details,
      [
        settings?.ins,
        translate(getPartName(settings)),
        home,
        settings?.sub && settings.uid && "📱 ReelMate",
      ]
        .filter(Boolean)
        .join(" · "),
    );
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
