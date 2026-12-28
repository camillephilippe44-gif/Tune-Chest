/** Lit les échantillons du micro, bloc après bloc. */
import workletSource from "./microphone.worklet.js";

/** Pour les vieux iPhone sans fil du son : de gros blocs, l'écran a plus de temps pour les lire. */
const FORMER_BLOCK_SIZE = 8192;

const preparedContexts = new WeakSet();

async function prepareWorklet(context) {
  if (!context.audioWorklet) return false;
  if (preparedContexts.has(context)) return true;
  const url = URL.createObjectURL(new Blob([workletSource], { type: "text/javascript" }));
  try {
    await context.audioWorklet.addModule(url);
    preparedContexts.add(context);
    return true;
  } catch (error) {
    console.warn("audioWorklet", error);
    return false;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Rend un nœud audio à brancher ; `onBlock` reçoit chaque bloc et son débit. */
export async function createReader(context, onBlock) {
  if (await prepareWorklet(context)) {
    const node = new AudioWorkletNode(context, "microphone-reader", { channelCount: 1 });
    node.port.onmessage = ({ data: samples }) => onBlock(samples, context.sampleRate);
    return node;
  }
  const node = context.createScriptProcessor(FORMER_BLOCK_SIZE, 1, 1);
  node.onaudioprocess = ({ inputBuffer }) =>
    onBlock(inputBuffer.getChannelData(0), inputBuffer.sampleRate);
  return node;
}
