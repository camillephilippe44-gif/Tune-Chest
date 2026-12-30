/** Réglages des enregistrements, et nom de cet appareil. */
import { notify, toast } from "../../bridges/common.js";
import { getRecorderSettings, getVideoSettings } from "../../bridges/settings.js";
import { getCurrentApp, TEACHING } from "../../shared/apps.js";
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
  mountVideoQuality();
  find("devnm").addEventListener("change", () => {
    getRecorderSettings().renameDevice(find("devnm").value.trim());
  });
}

/** Les vidéos de cours n'existent que dans Teach. */
function mountVideoQuality() {
  if (getCurrentApp() !== TEACHING) {
    find("vidqrow").remove();
    return;
  }
  mountChoice("vidqsel", {
    read() {
      const { BEST, getVideoQuality, isBestUseful } = getVideoSettings();
      const best = find("vidqsel").querySelector(`[value="${BEST}"]`);
      best.hidden = best.disabled = !isBestUseful() && getVideoQuality() !== BEST;
      return getVideoQuality();
    },
    write: (quality) => getVideoSettings().setVideoQuality(quality),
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
