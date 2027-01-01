/**
 * Dictaphone : enregistrements, lecteur de travail, reconnaissance des morceaux d'une session,
 * fichiers audio joints aux fiches, et partage entre les appareils d'une même personne.
 */
import { provide } from "../../bridges/registry.js";
import { getActiveTab } from "../../bridges/common.js";
import { isRecorderTab } from "../../shared/recorder-tabs.js";
import { createAttachments } from "./attachments/attachments.js";
import { isRecording } from "./capture/capture.js";
import { enablePlace, isPlaceEnabled } from "./capture/place.js";
import { recoverInterruptedRecordings } from "./capture/recover.js";
import { listForFolder, restoreFile } from "./common-folder.js";
import { convertFormerQuality, getQualityName, setQualityName } from "./capture/quality.js";
import { startChannel } from "./devices/channel.js";
import { deviceId, getDeviceName, renameDevice } from "./devices/identity.js";
import { answerTransferRequests } from "./devices/transfer.js";
import { AUDIO_FILE_TYPES, createTemporaryRecording, importAudioFile } from "./import-file.js";
import { openBottomPlayer, openTemporary, stopBottomPlayer } from "./player/bottom-player.js";
import { pauseCurrentPlayer, toggleCurrentPlayer } from "./player/current.js";
import { mountPlayerShortcuts } from "./player/keyboard.js";
import { preparePlaybackSession } from "./player/sound/audio-session.js";
import { loadBufferSound, unlockBufferSound } from "./player/sound/buffer-sound.js";
import { pickTune } from "./recognition/tune-picker.js";
import { enableAutomaticScan, isAutomaticScanOn } from "./recognition/scan-store.js";
import { createCompression } from "./screen/compression.js";
import { eraseRecording } from "./screen/erase.js";
import { watchScans } from "./screen/recognition-row.js";
import { redrawRecorder, showRecorder } from "./screen/screen.js";
import { requestRecording } from "./screen/open-cards.js";
import { findAttachment, warmUpAttachments } from "./storage/attachments.js";
import { deleteRecording, listRecordings } from "./storage/recordings.js";
import { fillTunePanel } from "./tune-panel/tune-panel.js";

/** Dans l'onglet Dictaphone, le lecteur de sa carte ; ailleurs, le lecteur du bas. */
function openRecording(recording, startsNow = false) {
  if (!isRecorderTab(getActiveTab())) {
    openBottomPlayer(recording, startsNow);
    return;
  }
  requestRecording(recording.id, { startsNow });
  showRecorder();
}

provide({
  // Onglet « dic » (js/bridges/screens.js).
  showRecorderScreen: showRecorder,
  // Pour les autres écrans (js/bridges/recorder.js).
  recorder: {
    AUDIO_FILE_TYPES,
    createAttachments,
    createTemporaryRecording,
    deleteRecording,
    eraseRecording,
    createCompression,
    fillTunePanel,
    findAttachment,
    importAudioFile,
    isRecording,
    listForFolder,
    listRecordings,
    restoreFile,
    openRecording,
    openTemporary,
    pause: stopBottomPlayer,
    pauseSound: pauseCurrentPlayer,
    toggle: toggleCurrentPlayer,
    pickTune,
    prepareSound: loadBufferSound,
    unlockSound: unlockBufferSound,
  },
  // Session audio de l'iPhone (js/bridges/audio.js).
  preparePlaybackSession,
  // Réglages et statistiques, par js/bridges/settings.js.
  recorderSettings: {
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
recoverInterruptedRecordings(redrawRecorder);
