/**
 * Encodeur MP3 dans un fil à part : rien ne ralentit la prise de son.
 * Reçoit `{ library, sampleRate, bitRate }`, puis `{ samples }` autant que voulu, puis `{ end: true }`.
 */
/* global importScripts, lamejs */
let encoder = null;

onmessage = ({ data }) => {
  if (data.library) {
    importScripts(data.library);
    encoder = new lamejs.Mp3Encoder(1, data.sampleRate, data.bitRate);
    postMessage({ isReady: true });
  } else if (data.samples) {
    postMessage({ bytes: new Uint8Array(encoder.encodeBuffer(data.samples)) });
  } else if (data.end) {
    postMessage({ bytes: new Uint8Array(encoder.flush()), isDone: true });
  }
};
