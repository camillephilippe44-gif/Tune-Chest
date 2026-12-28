/** Fenêtre d'un fichier de comptes ou de sets : un nouveau groupe, ou un groupe existant à compléter. */
import { normalizeTitle } from "../../core/tunes/titles.js";
import { addOptions, openDialog } from "../../shared/dom.js";
import { openTab, saveData, toast } from "../../bridges/common.js";
import { getMyPseudo } from "../../bridges/sharing.js";
import { completeBand, readBandFile } from "./band-file.js";
import { hasRepertoire } from "./repertoire-file.js";
import { addBand, getBands, normalizeBand, updateView } from "./store.js";
import { render } from "./templates.js";

const ACCOUNTS = "bdm";
const REPERTOIRE = "bdr";
const SETS = "u";

export function openBandFile(file) {
  const received = readBandFile(file, getMyPseudo());
  const bands = getBands();
  const { refs } = render("band-file");
  const close = openDialog(refs.dialog);
  refs.name.textContent = received.name;
  addOptions(
    refs.target,
    bands.map(({ name }, index) => ({ value: String(index), label: name })),
  );
  // Un groupe du même nom est proposé d'abord.
  const isSameName = ({ name }) => normalizeTitle(name) === normalizeTitle(received.name);
  if (bands.some(isSameName)) refs.target.value = String(bands.findIndex(isSameName));
  const showNotice = () => {
    refs.sharedNotice.hidden = !bands[refs.target.value]?.sh;
  };
  refs.target.addEventListener("change", showNotice);
  showNotice();
  refs.close.addEventListener("click", close);
  refs.confirm.addEventListener("click", () => {
    const band = bands[refs.target.value];
    const count = band ? complete(band, received) : null;
    if (!band) addBand(received);
    close();
    if (count === 0) toast("👥 Rien de nouveau dans ce fichier", band.name);
    else toast("👥 Ajouté au groupe", (band || received).name);
    if (hasRepertoire(received)) updateView({ r: SETS, s: null });
    openTab(hasRepertoire(received) ? REPERTOIRE : ACCOUNTS);
  });
}

/** Rend le nombre d'ajouts. */
function complete(band, received) {
  normalizeBand(band);
  const count = completeBand(band, received);
  updateView({ c: getBands().indexOf(band), v: "m" });
  saveData();
  return count;
}
