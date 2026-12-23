/**
 * Dictaphone : enregistrements, lecteur de travail, reconnaissance des morceaux d'une session,
 * fichiers audio joints aux fiches, et partage entre les appareils d'une même personne.
 */
import { exposeToLegacy, getActiveTab } from "../../shared/legacy.js";
import { createAttachments } from "./attachments/attachments.js";
import { isRecording } from "./capture/capture.js";
import { enablePlace, isPlaceEnabled } from "./capture/place.js";
import { convertFormerQuality, getQualityName, setQualityName } from "./capture/quality.js";
import { startChannel } from "./devices/channel.js";
import { deviceId, getDeviceName, renameDevice } from "./devices/identity.js";
import { answerTransferRequests } from "./devices/transfer.js";
import { importAudioFile, AUDIO_FILE_TYPES } from "./import-file.js";
import { openBottomPlayer } from "./player/bottom-player.js";
import { pauseCurrentPlayer } from "./player/current.js";
import { mountPlayerShortcuts } from "./player/keyboard.js";
import { preparePlaybackSession } from "./player/sound/audio-session.js";
import { enableAutomaticScan, isAutomaticScanOn } from "./recognition/scan-store.js";
import { watchScans } from "./screen/recognition-row.js";
import { redrawRecorder, showRecorder } from "./screen/screen.js";
import { selectRecording } from "./screen/selection.js";
import { findAttachment, warmUpAttachments } from "./storage/attachments.js";
import { deleteRecording, listRecordings } from "./storage/recordings.js";
import { fillTunePanel } from "./tune-panel/tune-panel.js";

/** Dans l'onglet Dictaphone, son propre lecteur ; ailleurs, le lecteur du bas. */
function openRecording(recording, startsNow = false) {
  if (getActiveTab() !== "dic") {
    openBottomPlayer(recording, startsNow);
    return;
  }
  selectRecording(recording.id, { startsNow });
  showRecorder();
}

exposeToLegacy({
  // Onglet « dic » (js/shared/legacy-screens.js).
  vDic: showRecorder,
  // Lus par le pont js/shared/legacy-recorder.js, pour les autres écrans.
  Recorder: {
    AUDIO_FILE_TYPES,
    createAttachments,
    deleteRecording,
    fillTunePanel,
    findAttachment,
    importAudioFile,
    isRecording,
    listRecordings,
    openRecording,
    pause: pauseCurrentPlayer,
  },
  // Session audio de l'iPhone (js/shared/legacy-audio.js).
  audioPlayback: preparePlaybackSession,
  // Réglages et statistiques, par js/shared/legacy-settings.js.
  RecorderSettings: {
    deviceId,
    enableAutomaticScan,
    enablePlace,
    getDeviceName,
    getQualityName,
    isAutomaticScanOn,
    isPlaceEnabled,
    renameDevice,
    setQualityName,
  },
});

convertFormerQuality();
warmUpAttachments();
startChannel();
answerTransferRequests();
watchScans(redrawRecorder);
mountPlayerShortcuts();
