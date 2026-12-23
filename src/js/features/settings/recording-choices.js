/** Réglages des enregistrements, et nom de cet appareil. */
import { notify, toast } from "../../shared/legacy.js";
import { getRecorderSettings } from "../../shared/legacy-settings.js";
import { mountChoice } from "./choices.js";

const YES = "1";
const NO = "0";
const LOCATION_TIMEOUT_MS = 20000;

const find = (id) => document.getElementById(id);

export function mountRecordingChoices() {
  mountChoice("rqsel", {
    read: () => getRecorderSettings().getQualityName(),
    write: (quality) => getRecorderSettings().setQualityName(quality),
  });
  mountChoice("scnsel", {
    read: () => (getRecorderSettings().isAutomaticScanOn() ? YES : NO),
    write: (answer) => getRecorderSettings().enableAutomaticScan(answer === YES),
  });
  mountChoice("dgeosel", {
    read: () => (getRecorderSettings().isPlaceEnabled() ? YES : NO),
    write(answer) {
      getRecorderSettings().enablePlace(answer === YES);
      if (answer === YES) askForLocation();
    },
  });
  find("devnm").addEventListener("change", () => {
    getRecorderSettings().renameDevice(find("devnm").value.trim());
  });
}

export function showDeviceName() {
  const field = find("devnm");
  if (document.activeElement !== field) field.value = getRecorderSettings().getDeviceName();
}

/** L'autorisation se demande tout de suite : pendant un enregistrement, elle gênerait. */
function askForLocation() {
  navigator.geolocation?.getCurrentPosition(
    () => toast("📍 Localisation autorisée", "Le lieu sera ajouté aux prochains enregistrements"),
    () => {
      notify("Localisation refusée : autorise-la pour ReelMate dans les réglages de l’appareil.");
      getRecorderSettings().enablePlace(false);
      find("dgeosel").value = NO;
    },
    { timeout: LOCATION_TIMEOUT_MS },
  );
}
