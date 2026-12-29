/**
 * Itinéraire vers un lieu, dans l'appli de guidage qu'on choisit. Ces adresses ouvrent l'appli si
 * elle est sur le téléphone, sinon son site. Calcul pur.
 */

/** `place` : `{ address }`, ou `{ lat, lon }` quand on connaît le point exact. */
export function listDirections({ address, lat, lon }, { hasAppleMaps }) {
  const isPoint = lat != null && lon != null;
  const target = encodeURIComponent(isPoint ? `${lat},${lon}` : address);
  const waze = isPoint ? "ll" : "q";
  return [
    hasAppleMaps && { label: "Plans", link: `https://maps.apple.com/?daddr=${target}&dirflg=d` },
    {
      label: "Google Maps",
      link: `https://www.google.com/maps/dir/?api=1&destination=${target}`,
    },
    { label: "Waze", link: `https://waze.com/ul?${waze}=${target}&navigate=yes` },
  ].filter(Boolean);
}
