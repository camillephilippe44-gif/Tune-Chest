/** Ce qui change entre la fenêtre des versions et celle des grilles. */
import {
  getGrids,
  gridKey,
  notify,
  playTunes,
  renderScore,
  saveData,
  setGrids,
  toast,
} from "../../shared/legacy.js";
import {
  createOriginBadge,
  getGridOrigin,
  isFilledGrid,
  openGridOf,
} from "../../shared/legacy-musicians.js";
import { createGrid } from "../../shared/legacy-sets.js";
import { setShownVersion, togglePlayback } from "../../shared/legacy-tune.js";
import { copyData } from "../../shared/lists.js";
import { normalizeAbc } from "../../shared/music/abc-text.js";
import { addVersion } from "../../shared/music/versions.js";
import { listGridVersions, listVersions } from "./find.js";
import { render } from "./templates.js";

const GRID_TEXT_SIZE = 16;

export const VERSIONS = {
  title: "👥 Versions",
  noun: "version",
  hint: "Touche une version pour l’afficher et l’écouter.",
  none: "Aucun autre musicien n’a ce morceau dans son catalogue visible.",
  addLabel: "＋ Ajouter comme version à mon morceau",

  find: listVersions,
  getKey: ({ tune }) => normalizeAbc(tune.abc),
  listOwnKeys: (tune) => [tune.abc, ...(tune.alts || []).map(({ abc }) => abc)].map(normalizeAbc),

  /** `container` est déjà dans la page. */
  show(container, { tune }) {
    const { content, refs } = render("version");
    container.append(content);
    renderScore(refs.score, tune.abc);
    refs.play.addEventListener("click", () =>
      togglePlayback(refs.play, "■ Stop", () => playTunes([tune.abc])),
    );
  },

  /** Rend `true` si la version a été ajoutée. */
  add(tune, { tune: other, name }) {
    if (!addVersion(tune, other, name)) {
      notify("Tu as déjà cette version.");
      return false;
    }
    const isSecondary = tune.alts?.length && tune.abc !== other.abc;
    setShownVersion(tune.id, isSecondary ? tune.alts.length : 0);
    saveData();
    toast("🎼 Version ajoutée", `Version de ${name} sur « ${tune.title} »`);
    return true;
  },
};

export const GRIDS = {
  title: "🎸 Grilles",
  noun: "grille",
  hint: "Touche une grille pour l’afficher.",
  none: "Aucun autre musicien n’a de grille pour ce morceau dans son catalogue visible.",
  addLabel: "＋ Ajouter cette grille à mon morceau",

  find: (catalogs, isWanted) =>
    listGridVersions(catalogs, isWanted, (tune) => getGrids(tune).filter(isFilledGrid)),
  getKey: ({ grid }) => gridKey(grid),
  listOwnKeys: (tune) => getGrids(tune).map(gridKey),
  getOrigin: ({ grid }) => getGridOrigin(grid),

  describe(details, { grid, number }) {
    if (number > 1) details.append(` · grille ${number}`);
    details.append(" ", createOriginBadge(grid));
  },

  show(container, { tune, grid }) {
    const { content, refs } = render("grid");
    refs.grid.append(createGrid(grid, GRID_TEXT_SIZE));
    refs.open.addEventListener("click", () =>
      openGridOf(tune, Math.max(0, getGrids(tune).indexOf(grid))),
    );
    container.append(content);
  },

  add(tune, { grid, name }) {
    setGrids(tune, [...getGrids(tune), { ...copyData(grid), from: name }]);
    saveData();
    toast("🎸 Grille ajoutée", `Grille de ${name} sur « ${tune.title} »`);
    return true;
  },
};
