/** Lit les images de la caméra dans un fil à part. Reçoit `{ track }`, renvoie `{ frame }`. */
/* global MediaStreamTrackProcessor */
onmessage = async ({ data: { track } }) => {
  try {
    const reader = new MediaStreamTrackProcessor({ track }).readable.getReader();
    for (;;) {
      const { value: frame, done } = await reader.read();
      if (done) return;
      postMessage({ frame }, [frame]);
    }
  } catch (error) {
    postMessage({ error: String(error) });
  }
};
