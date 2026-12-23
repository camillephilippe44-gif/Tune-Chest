/** Petite carte OpenStreetMap, sans bibliothèque : glisser, zoomer, toucher un point. */
import { setCssVariables } from "../../../shared/dom.js";
import { notify } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { listTiles, project, zoomAround } from "./projection.js";

const TILE_SERVER = "https://tile.openstreetmap.org";
const MIN_ZOOM = 2;
const MAX_ZOOM = 17;
/** Zoom minimum quand on se localise. */
const LOCAL_ZOOM = 10;
/** Un point reste dessiné un peu en dehors de la vue. */
const MARGIN = 20;
/** Écartement des doigts qui fait changer d'un niveau. */
const PINCH_IN = 0.66;
const PINCH_OUT = 1.5;

const measure = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * `points` : `[{ lat, lon, name, kind }]`. `start` : `{ lat, lon, zoom }`.
 * `createPopup(point)` rend le contenu de la bulle d'un point.
 */
export function mountMiniMap(container, points, { start, createPopup }) {
  const { content, refs } = render("mini-map");
  container.replaceChildren(content);
  const { map } = refs;
  const tiles = new Map();
  let zoom = start.zoom;
  let center = project(start, zoom);

  const draw = () => {
    const size = { width: map.clientWidth, height: map.clientHeight };
    const origin = { x: center.x - size.width / 2, y: center.y - size.height / 2 };
    drawTiles(refs.tiles, tiles, listTiles(origin, size, zoom));
    refs.markers.replaceChildren(...createMarkers(points, { zoom, origin, size }, showPopup));
  };
  const showPopup = (point) => {
    refs.popup.replaceChildren(createPopup(point));
    refs.popup.hidden = false;
  };
  /** `point` : endroit qui ne doit pas bouger, compté depuis le centre. */
  const changeZoom = (change, point = { x: 0, y: 0 }) => {
    const wanted = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + change));
    if (wanted === zoom) return;
    center = zoomAround(center, point, 2 ** (wanted - zoom));
    zoom = wanted;
    draw();
  };

  refs.zoomIn.addEventListener("click", () => changeZoom(1));
  refs.zoomOut.addEventListener("click", () => changeZoom(-1));
  refs.locate.addEventListener("click", () => {
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => {
        zoom = Math.max(zoom, LOCAL_ZOOM);
        center = project({ lat: coords.latitude, lon: coords.longitude }, zoom);
        draw();
      },
      () => notify("Position indisponible."),
    );
  });
  map.addEventListener("click", ({ target }) => {
    if (!target.closest(".map-popup, .map-marker, .map-buttons")) refs.popup.hidden = true;
  });
  watchWheel(map, changeZoom);
  watchFingers(map, {
    getCenter: () => center,
    moveTo: (position) => {
      center = position;
      draw();
    },
    changeZoom,
  });
  new ResizeObserver(draw).observe(map);
}

/** Garde les carreaux déjà chargés : la carte ne clignote pas quand on la déplace. */
function drawTiles(container, shown, wanted) {
  const ids = new Set(wanted.map(({ id }) => id));
  for (const [id, image] of shown) {
    if (ids.has(id)) continue;
    image.remove();
    shown.delete(id);
  }
  for (const { id, path, x, y } of wanted) {
    if (!shown.has(id)) {
      const image = new Image();
      image.alt = "";
      image.draggable = false;
      image.src = `${TILE_SERVER}/${path}.png`;
      shown.set(id, image);
      container.append(image);
    }
    place(shown.get(id), x, y);
  }
}

const place = (element, x, y) => setCssVariables(element, { "--x": `${x}px`, "--y": `${y}px` });

function createMarkers(points, { zoom, origin, size }, showPopup) {
  const markers = [];
  for (const point of points) {
    const position = project(point, zoom);
    const x = position.x - origin.x;
    const y = position.y - origin.y;
    const isVisible =
      x > -MARGIN && y > -MARGIN && x < size.width + MARGIN && y < size.height + MARGIN;
    if (!isVisible) continue;
    const { marker } = render("map-marker").refs;
    marker.classList.add(point.kind);
    marker.title = point.name;
    place(marker, x, y);
    marker.addEventListener("click", () => showPopup(point));
    markers.push(marker);
  }
  return markers;
}

function watchWheel(map, changeZoom) {
  const readPoint = ({ clientX, clientY }) => {
    const { left, top, width, height } = map.getBoundingClientRect();
    return { x: clientX - left - width / 2, y: clientY - top - height / 2 };
  };
  map.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      changeZoom(event.deltaY < 0 ? 1 : -1, readPoint(event));
    },
    { passive: false },
  );
  map.addEventListener("dblclick", (event) => changeZoom(1, readPoint(event)));
}

/** Un doigt déplace la carte, deux doigts la zooment. */
function watchFingers(map, { getCenter, moveTo, changeZoom }) {
  const fingers = new Map();
  let drag = null;
  let spread = 0;

  map.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button, a")) return;
    map.setPointerCapture(event.pointerId);
    const finger = { x: event.clientX, y: event.clientY };
    fingers.set(event.pointerId, finger);
    drag = { from: finger, center: getCenter() };
    if (fingers.size === 2) spread = measure([...fingers.values()]);
  });
  map.addEventListener("pointermove", (event) => {
    if (!fingers.has(event.pointerId)) return;
    const finger = { x: event.clientX, y: event.clientY };
    fingers.set(event.pointerId, finger);
    if (fingers.size === 2) {
      const current = measure([...fingers.values()]);
      const ratio = current / spread;
      if (ratio > PINCH_IN && ratio < PINCH_OUT) return;
      changeZoom(ratio >= PINCH_OUT ? 1 : -1);
      spread = current;
      return;
    }
    const { from, center } = drag;
    moveTo({ x: center.x - (finger.x - from.x), y: center.y - (finger.y - from.y) });
  });
  const release = ({ pointerId }) => {
    fingers.delete(pointerId);
    // Le doigt qui reste repart de là où il est, sinon la carte sauterait.
    const [remaining] = fingers.values();
    if (remaining) drag = { from: remaining, center: getCenter() };
  };
  map.addEventListener("pointerup", release);
  map.addEventListener("pointercancel", release);
}
