/** Fenêtre « Recadrer la photo » : on déplace et on agrandit la photo dans un rond. */
import { setCssVariables } from "../../shared/dom.js";
import { CropFrame } from "./crop-frame.js";
import { render } from "./templates.js";

const FRAME_SIZE = 260;
const RESULT_SIZE = 128;
const RESULT_QUALITY = 0.85;
/** Une photo de téléphone est bien trop grande : la réduire évite de saturer la mémoire. */
const MAX_IMAGE_SIZE = 1200;

/** Rend la photo carrée (texte data:), ou `null` si elle est illisible ou annulée. */
export async function cropPhoto(file) {
  let image;
  try {
    image = await loadImage(file);
  } catch {
    return null;
  }
  return new Promise((resolve) => {
    const frame = new CropFrame(image.width, image.height, FRAME_SIZE);
    const { refs } = render("photo-crop");
    const finish = (photo) => {
      refs.dialog.remove();
      resolve(photo);
    };
    const show = () => {
      refs.zoom.value = frame.zoom;
      setCssVariables(image, {
        "--width": `${frame.width * frame.scale}px`,
        "--height": `${frame.height * frame.scale}px`,
        "--x": `${frame.x}px`,
        "--y": `${frame.y}px`,
      });
    };
    refs.frame.append(image);
    refs.zoom.addEventListener("input", () => {
      frame.zoomTo(Number(refs.zoom.value));
      show();
    });
    followFingers(refs.frame, frame, show);
    refs.cancel.addEventListener("click", () => finish(null));
    refs.confirm.addEventListener("click", () => finish(cut(image, frame)));
    show();
    document.body.append(refs.dialog);
  });
}

/** Un doigt déplace la photo, deux doigts l'agrandissent. */
function followFingers(element, frame, onChange) {
  const fingers = new Map();
  let lastDistance = 0;
  const lift = ({ pointerId }) => {
    fingers.delete(pointerId);
    lastDistance = 0;
  };
  element.addEventListener("pointerdown", (event) => {
    element.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, event);
    lastDistance = 0;
  });
  element.addEventListener("pointermove", (event) => {
    const previous = fingers.get(event.pointerId);
    if (!previous) return;
    fingers.set(event.pointerId, event);
    if (fingers.size === 1) {
      frame.moveBy(event.clientX - previous.clientX, event.clientY - previous.clientY);
    } else if (fingers.size === 2) {
      const distance = measureDistance(...fingers.values());
      if (lastDistance) frame.zoomTo((frame.zoom * distance) / lastDistance);
      lastDistance = distance;
    }
    onChange();
  });
  element.addEventListener("pointerup", lift);
  element.addEventListener("pointercancel", lift);
}

const measureDistance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

function cut(image, frame) {
  const { x, y, size } = frame.getVisibleSquare();
  const result = createCanvas(RESULT_SIZE, RESULT_SIZE);
  result.getContext("2d").drawImage(image, x, y, size, size, 0, 0, RESULT_SIZE, RESULT_SIZE);
  return result.toDataURL("image/jpeg", RESULT_QUALITY);
}

/** Dessine la photo dans un canevas, réduite si elle est trop grande. */
async function loadImage(file) {
  const picture = await decodeImage(file);
  const width = picture.naturalWidth || picture.width;
  const height = picture.naturalHeight || picture.height;
  const scale = Math.min(1, MAX_IMAGE_SIZE / Math.max(width, height));
  const canvas = createCanvas(Math.round(width * scale), Math.round(height * scale));
  canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function decodeImage(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const image = new Image();
    image.src = URL.createObjectURL(file);
    await image.decode();
    return image;
  }
}

function createCanvas(width, height) {
  return Object.assign(document.createElement("canvas"), { width, height });
}
