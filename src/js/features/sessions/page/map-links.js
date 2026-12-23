/** Adresses des plans d'un lieu : carte intégrée, Plans, Google Maps. Logique pure. */

/** Demi-hauteur de la carte intégrée, en degrés. */
const HALF_HEIGHT = 0.006;
/** La carte est plus large que haute. */
const WIDTH_RATIO = 1.6;

export function buildMapLinks({ lat, lon, lieu: venue, name }) {
  const latitude = Number(lat);
  const longitude = Number(lon);
  const halfWidth = HALF_HEIGHT * WIDTH_RATIO;
  const box = [
    longitude - halfWidth,
    latitude - HALF_HEIGHT,
    longitude + halfWidth,
    latitude + HALF_HEIGHT,
  ];
  const corners = box.map((value) => value.toFixed(5)).join(",");
  const marker = `${latitude.toFixed(5)},${longitude.toFixed(5)}`;
  const position = `${latitude},${longitude}`;
  const query = encodeURIComponent(venue || name);
  return {
    frame:
      `https://www.openstreetmap.org/export/embed.html?bbox=${corners}` +
      `&layer=mapnik&marker=${marker}`,
    apple: `https://maps.apple.com/?q=${query}&ll=${position}`,
    google: `https://www.google.com/maps/search/?api=1&query=${position}`,
  };
}
