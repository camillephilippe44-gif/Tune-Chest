/** Mesures proposées pour placer un accord sur les croches. */
export const METERS = ["4/4", "2/4", "3/4", "6/8", "9/8", "12/8"];

/** `6/8` → `{ eighths: 6 croches, beat: 3 croches par temps, length: 0.75 ronde }`. */
export function readMeter(meter) {
  const [count, unit] = meter.split("/").map(Number);
  const length = count / unit;
  const eighths = Math.round(length * 8);
  return { eighths, length, beat: eighths % 3 === 0 && unit === 8 ? 3 : 2 };
}
