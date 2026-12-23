/** Propositions automatiques : toute la grille, ou les mesures choisies. */
import { notify, saveData, toast } from "../../../../shared/legacy.js";
import {
  colorGrid,
  finishGrid,
  proposeGrid,
  proposeOtherGrid,
  rememberRefusedGrid,
} from "../../../../shared/legacy-grids.js";
import { setRepeats } from "../../model/blocks.js";
import { selectBar } from "../../model/selection.js";
import { getSignature, isFilled, listGrids, setGrids } from "../../model/tune-grids.js";
import { GRID, openTab, preferences } from "../preferences.js";
import { isWaiting } from "./form.js";
import { replaceBars } from "./replace-bars.js";
import { listChosenColors, RICH } from "./styles.js";

/** Rend les actions à ajouter à l'éditeur. */
export function mountAutomaticActions(editor, editorWindow) {
  const { tune, grid, selection } = editor;
  const openForm = (form) => () => {
    openTab(GRID);
    preferences.isHandwriting = false;
    editor.form = form;
    editor.redraw();
  };
  return {
    openAutomatic: openForm("automatic"),
    openRegeneration: openForm("regenerate"),
    propose,
    regenerate,
    refuseProposal,
  };

  /** `style` : voir styles.js. */
  function propose(style) {
    const proposal = createProposal(tune, style);
    if (!proposal) return;
    if (isFilled(grid) && !isWaiting(grid)) {
      editorWindow.addVersion(proposal);
      toast("✨ Grille proposée", "Ajoutée en grille alternative");
      return;
    }
    const isReplacing = isFilled(grid);
    if (isReplacing) rememberRefusedGrid(tune, grid);
    const { m } = proposal;
    Object.assign(grid, { m, k: 4, src: "auto" });
    setRepeats(grid, proposal.rep);
    grid.asig = getSignature(grid);
    delete grid.ok;
    selectBar(selection, 0);
    editor.form = null;
    editor.commit();
    const detail = isReplacing
      ? "Remplace la proposition précédente (↶ pour revenir)"
      : "Écoute-la et retouche ce qui ne te plaît pas";
    toast("✨ Grille proposée", detail);
  }

  function regenerate(options) {
    if (!tune.abc) {
      notify("Pas de partition : impossible de proposer des accords.");
      return;
    }
    const proposal = proposeOtherGrid(tune, { ...options, avoided: grid });
    if (!proposal) {
      notify("Impossible d’analyser cette partition.");
      return;
    }
    const count = replaceBars(grid, proposal, editor.listSelected());
    if (count === null) {
      notify(
        "La structure de la grille ne correspond pas à la partition : régénère la grille entière.",
      );
      return;
    }
    editor.form = null;
    editor.commit();
    toast("✨ Sélection regénérée", `${count} mesure${count > 1 ? "s" : ""}`);
  }

  /** Retire la proposition ; sans autre version, il reste une grille vierge. */
  function refuseProposal() {
    const others = listGrids(tune).filter((other) => other !== grid);
    setGrids(tune, others);
    saveData();
    toast("✖ Proposition supprimée", others.length ? "Retour à la grille précédente" : "");
    editorWindow.restart(Math.max(0, editor.index - 1));
  }
}

function createProposal(tune, style) {
  if (!tune.abc) {
    notify("Pas de partition : impossible de proposer une grille.");
    return null;
  }
  const first = proposeGrid(tune, { isRich: style.b === RICH });
  if (!first) {
    notify("Impossible d’analyser cette partition.");
    return null;
  }
  const colored = listChosenColors(style).reduce(
    (grid, color) => colorGrid(grid, tune, color),
    first,
  );
  const proposal = finishGrid(colored, tune, { isAnticipated: style.d });
  proposal.src = "auto";
  proposal.asig = getSignature(proposal);
  return proposal;
}
