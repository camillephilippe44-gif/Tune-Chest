/** Fenêtre d'un fichier de comptes : un nouveau groupe, ou un groupe existant à compléter. */
import { addOptions, openDialog } from "../../shared/dom.js";
import { openTab, saveData, toast } from "../../bridges/common.js";
import { getMyPseudo } from "../../bridges/sharing.js";
import { completeBand, readBandFile } from "./band-file.js";
import { addBand, getBands, normalizeBand, updateView } from "./store.js";
import { render } from "./templates.js";

const SCREEN = "bdm";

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
  const showNotice = () => {
    refs.sharedNotice.hidden = !bands[refs.target.value]?.sh;
  };
  refs.target.addEventListener("change", showNotice);
  showNotice();
  refs.close.addEventListener("click", close);
  refs.confirm.addEventListener("click", () => {
    const band = bands[refs.target.value];
    if (band) complete(band, received);
    else addBand(received);
    close();
    toast("👥 Comptes ajoutés", (band || received).name);
    openTab(SCREEN);
  });
}

function complete(band, received) {
  normalizeBand(band);
  completeBand(band, received);
  updateView({ c: getBands().indexOf(band), v: "m" });
  saveData();
}
