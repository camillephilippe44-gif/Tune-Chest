/** Famille d'appareil : iPhone, iPad, Mac, PC… Un iPad se présente comme un Mac, mais il est tactile. */
export function getDeviceKind() {
  const { userAgent, maxTouchPoints } = navigator;
  if (/iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return "iPad";
  if (/iPhone/.test(userAgent)) return "iPhone";
  if (/Android/.test(userAgent)) return "Android";
  if (/Mac/.test(userAgent)) return "Mac";
  return /Windows/.test(userAgent) ? "PC" : "Autre";
}
