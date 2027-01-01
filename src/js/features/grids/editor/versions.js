/** Versions de la grille : choisir, ranger, créer, supprimer. */
import { copyData } from "../../../shared/lists.js";
import { findTune, saveData } from "../../../bridges/common.js";
import { openFreeSheet, openGrid, redrawCurrentScreen } from "../../../bridges/grids.js";
import {
  addFreeGrid,
  isFreeGridFavorite,
  setFreeGridFavorite,
} from "../../../shared/free-grids.js";
import { openActionSheet } from "../action-sheet.js";
import { deleteGrid } from "../delete-grid.js";
import { createBlankGrid, readStructure } from "../model/structure.js";
import { listGrids, setGrids } from "../model/tune-grids.js";
import { render } from "../templates.js";
import { countGrids, createVersionButtons } from "../version-buttons.js";
import { readGridFromScore } from "../score/read-chords.js";

export function mountVersions(container, editor, editorWindow) {
  const { tune, index } = editor;
  const grids = listGrids(tune);
  const { content, refs } = render("editor-versions");
  const show = (chosen) => {
    if (chosen.isFree) editorWindow.leave(() => openGrid(tune, chosen));
    else editorWindow.showVersion(chosen.index);
  };
  refs.buttons.append(...createVersionButtons(tune, { index }, show, { isCompact: true }));
  refs.create.addEventListener("click", () => chooseNewVersion(editor, editorWindow));
  refs.remove.addEventListener("click", () => removeVersion(editor, editorWindow));

  const moveTo = (position) => {
    const others = grids.filter((grid) => grid !== editor.grid);
    others.splice(position, 0, editor.grid);
    setGrids(tune, others);
    if (position === 0) setFreeGridFavorite(tune, false);
    saveData();
    editorWindow.showVersion(position);
  };
  refs.up.addEventListener("click", () => moveTo(index - 1));
  refs.down.addEventListener("click", () => moveTo(index + 1));
  refs.favorite.addEventListener("click", () => moveTo(0));
  const isAlone = countGrids(tune) < 2;
  refs.up.disabled = index === 0;
  refs.favorite.disabled = index === 0 && !isFreeGridFavorite(tune);
  refs.down.disabled = index === grids.length - 1;
  if (isAlone) for (const button of [refs.up, refs.down, refs.favorite]) button.remove();
  container.classList.toggle("is-alone", isAlone);
  container.replaceChildren(content);
}

/** Supprime la version affichée, ou toute la grille. */
export function removeVersion({ tune, index }, editorWindow) {
  deleteGrid(tune, index, (next) => {
    if (next === null) editorWindow.close();
    else editorWindow.reopen(next);
  });
}

function chooseNewVersion({ tune, grid }, editorWindow) {
  const structure = readStructure(tune.abc);
  const written = readGridFromScore(tune.abc);
  const add = (created) => () => editorWindow.addVersion(created());
  openActionSheet("Nouvelle version de grille", [
    {
      label: "📄 Grille vierge",
      detail: `Aux mesures du morceau${describeStructure(structure)}.`,
      action: add(() => createBlankGrid(tune)),
    },
    {
      label: "⧉ Copie de cette version",
      detail: "Pour essayer une variante sans toucher à celle-ci.",
      action: add(() => copyData({ ...grid, ok: undefined, from: undefined })),
    },
    ...(written
      ? [
          {
            label: "🎼 Accords écrits dans la partition",
            detail: "Reprend les accords notés au-dessus des notes.",
            action: add(() => written),
          },
        ]
      : []),
    {
      label: "✨ Proposition automatique",
      detail: "Une grille proposée d’après la mélodie, à retoucher.",
      action: () => {
        editorWindow.addVersion(createBlankGrid(tune));
        editorWindow.propose();
      },
    },
    {
      label: "✏️ Grille libre",
      detail: "Noter vite une suite d’accords, une partie, un plan, sans durée définie",
      action: () => editorWindow.leave(() => startFreeGrid(tune)),
    },
  ]);
}

function startFreeGrid({ id }) {
  // Quitter sans enregistrer a pu remplacer le contenu du morceau : il est relu.
  const tune = findTune(id);
  const version = addFreeGrid(tune);
  openFreeSheet(id, { version, isEditing: true, onClose: redrawCurrentScreen });
}

function describeStructure(structure) {
  if (!structure) return "";
  const { barCount, repeats } = structure;
  return ` : ${barCount} mesures${repeats ? ", parties reprises ×2" : ""}`;
}
