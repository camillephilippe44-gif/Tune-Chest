/** Versions de la grille : choisir, ranger, créer, supprimer. */
import { copyData } from "../../../shared/lists.js";
import { saveData } from "../../../shared/legacy.js";
import { readGridFromScore } from "../../../shared/legacy-grids.js";
import { openActionSheet } from "../action-sheet.js";
import { deleteGrid } from "../delete-grid.js";
import { createBlankGrid, readStructure } from "../model/structure.js";
import { listGrids, setGrids } from "../model/tune-grids.js";
import { render } from "../templates.js";
import { createVersionButtons } from "../version-buttons.js";

export function mountVersions(container, editor, editorWindow) {
  const { tune, index } = editor;
  const grids = listGrids(tune);
  const { content, refs } = render("editor-versions");
  refs.buttons.append(
    ...createVersionButtons(grids, index, editorWindow.showVersion, { isCompact: true }),
  );
  refs.create.addEventListener("click", () => chooseNewVersion(editor, editorWindow));
  refs.remove.addEventListener("click", () => removeVersion(editor, editorWindow));

  const moveTo = (position) => {
    const others = grids.filter((grid) => grid !== editor.grid);
    others.splice(position, 0, editor.grid);
    setGrids(tune, others);
    saveData();
    editorWindow.showVersion(position);
  };
  refs.up.addEventListener("click", () => moveTo(index - 1));
  refs.down.addEventListener("click", () => moveTo(index + 1));
  refs.favorite.addEventListener("click", () => moveTo(0));
  const isAlone = grids.length < 2;
  refs.up.disabled = index === 0;
  refs.favorite.disabled = index === 0;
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
        editorWindow.openAutomatic();
      },
    },
  ]);
}

function describeStructure(structure) {
  if (!structure) return "";
  const { barCount, repeats } = structure;
  return ` : ${barCount} mesures${repeats ? ", parties reprises ×2" : ""}`;
}
