/** Les nombreuses façons d'écrire un type d'accord, ramenées à une seule : « min7 », « -7 » → « m7 ». */
const REWRITES = [
  // Symboles
  [/♭/g, "b"],
  [/♯/g, "#"],
  [/Δ/g, "maj"],
  [/[−–]/g, "m"],
  // Majeur et mineur
  [/^min(?!or)/, "m"],
  [/^minor/, "m"],
  [/^mi(?!n)/, "m"],
  [/^major$/, ""],
  [/^maj$/, ""],
  [/^M$/, ""],
  [/^M(?=\d)/, "maj"],
  [/^(m|mi)M(?=\d)/, "m(maj"],
  [/^m\/?maj7$/, "m(maj7)"],
  [/^mmaj7$/, "m(maj7)"],
  [/^m\(maj(\d+)$/, "m(maj$1)"],
  // Diminués et augmentés
  [/^ø7?$/, "m7b5"],
  [/^°7$|^o7$/, "dim7"],
  [/^°$|^o$/, "dim"],
  [/^\+7$/, "7#5"],
  [/^\+$/, "aug"],
  [/^7\+$|^aug7$/, "7#5"],
  // Suspendus, sixtes et notes ajoutées
  [/^sus$/, "sus4"],
  [/^69$/, "6/9"],
  [/^m69$/, "m6/9"],
  [/^add2$/, "add9"],
  [/^madd2$|^m\(add9\)$|^m\(add2\)$/, "madd9"],
  [/^add4$/, "add11"],
  [/^m\(add11\)$|^madd4$/, "madd11"],
  [/^\(add9\)$/, "add9"],
  [/^2$/, "add9"],
  // Altérations entre parenthèses
  [/^(7|9|13|maj7)\((b5|#5|b9|#9|#11)\)$/, "$1$2"],
  [/^m7\(b5\)$/, "m7b5"],
];

export const normalizeChordType = (type) =>
  REWRITES.reduce(
    (text, [pattern, replacement]) => text.replace(pattern, replacement),
    String(type || "").trim(),
  );
