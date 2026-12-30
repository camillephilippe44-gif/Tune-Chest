/** Reconnaissance : notes, tonalité, partition et recherche (js/features/recognition/). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { estimateKeys, describeKey } from "../../src/js/features/recognition/audio/key-estimate.js";
import { findPlayedShift } from "../../src/js/features/recognition/analysis.js";
import {
  getPlayedKey,
  isSameTonic,
  listKeys,
} from "../../src/js/features/recorder/recognition/played-key.js";
import { findNotes } from "../../src/js/features/recognition/audio/note-segments.js";
import { trackPitch } from "../../src/js/features/recognition/audio/pitch-track.js";
import { hasSeveralPlayers } from "../../src/js/features/recognition/audio/several-players.js";
import { findMelody } from "../../src/js/features/recognition/melody/search.js";
import { createStopRule } from "../../src/js/features/recognition/recording/stop-rule.js";
import { findTunes } from "../../src/js/features/recognition/session/find.js";
import { prepareBase } from "../../src/js/features/recognition/session/tune-base.js";
import { describeShift } from "../../src/js/features/recognition/shift.js";
import { transcribe, writeAbc } from "../../src/js/features/recognition/transcription/abc.js";
import { readMelody } from "../../src/js/shared/music/abc-melody.js";
import {
  countFifths,
  listTonics,
  parseKey,
  readSignature,
} from "../../src/js/shared/music/keys.js";

const RATE = 16000;

/** Suite de nombres toujours la même : les tests ne dépendent pas du hasard. */
function createRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648;
    return value / 2147483648;
  };
}
function writeRandomTune(seed) {
  const random = createRandom(seed);
  const notes = Array.from({ length: 96 }, (_, index) => {
    const bar = index % 8 === 7 ? "|" : "";
    return "DEFGABcdefg"[Math.floor(random() * 11)] + bar;
  });
  return `X:1\nM:4/4\nL:1/8\nK:Dmaj\n${notes.join("")}`;
}
const createTune = (index) => ({
  k: `t${index}`,
  rhythm: index % 2 ? "jig" : "reel",
  key: "D maj",
  abc: writeRandomTune(index + 1),
  books: 0,
  otherVersions: [],
});
const TUNES = Array.from({ length: 40 }, (_, index) => createTune(index));

/** Son d'une partition : chaque note s'éteint doucement, avec deux harmoniques. */
function play(abc, { eighth = 0.2, transpose = 0, seconds = 15 }) {
  const samples = new Float32Array(seconds * RATE);
  const { pitches, durations } = readMelody(abc);
  let start = 0;
  pitches.forEach((pitch, index) => {
    const length = Math.round(durations[index] * eighth * RATE);
    const frequency = 440 * 2 ** ((pitch + transpose - 69) / 12);
    for (let i = 0; i < length && start + i < samples.length; i++) {
      const time = i / RATE;
      const phase = 2 * Math.PI * frequency * time;
      const volume = 0.3 * Math.min(1, time * 100) * Math.exp(-3 * time);
      samples[start + i] = volume * (Math.sin(phase) + 0.4 * Math.sin(2 * phase));
    }
    start += length;
  });
  return samples;
}

test("tonalités : toutes les écritures, et l'armure", () => {
  assert.deepEqual(parseKey("E dor"), { note: 4, shift: 2 });
  assert.deepEqual(parseKey("Bbmaj"), { note: 10, shift: 0 });
  assert.deepEqual(parseKey("A Mixolydian"), parseKey("Amix"));
  assert.equal(parseKey("?"), null);
  assert.equal(countFifths(parseKey("Edor")), 2);
  assert.deepEqual(readSignature("Gm"), { B: -1, E: -1 });
});

test("mélodie d'une partition : durées, triolets, rythme pointé, liaisons", () => {
  const read = (music) => readMelody(`X:1\nL:1/8\nK:C\n${music}`);
  assert.deepEqual(read("C2 z c'/"), { pitches: [60, 84], durations: [2, 0.5] });
  assert.deepEqual(read("A>B c<d").durations, [1.5, 0.5, 0.5, 1.5]);
  assert.deepEqual(read("A2-A").durations, [3]);
  assert.deepEqual(read('"Am"{g}^F|F').pitches, [66, 65]);
  assert.equal(read("(3ABc").durations[0], 2 / 3);
});

test("notes entendues : hauteur, durée, et une même note rejouée", async () => {
  const samples = play("X:1\nL:1/8\nK:C\nA2 A2 B2 z2", { eighth: 0.15, seconds: 2 });
  const notes = findNotes(await trackPitch(samples));
  assert.deepEqual(
    notes.map(({ p }) => p),
    [69, 69, 71],
  );
  assert.ok(Math.abs(notes[1].t - 0.3) < 0.05);
});

test("seul ou à plusieurs : reconnu d'après le son", async () => {
  const alone = play(TUNES[3].abc, { seconds: 6 });
  assert.equal(hasSeveralPlayers(await trackPitch(alone)), false);

  const random = createRandom(5);
  const others = [4, 5, 6].map((index) => play(TUNES[index].abc, { transpose: -12, seconds: 6 }));
  const together = alone.map(
    (sample, i) => others.reduce((sum, other) => sum + other[i], sample) + 0.1 * (random() - 0.5),
  );
  assert.equal(hasSeveralPlayers(await trackPitch(together)), true);
  assert.equal(hasSeveralPlayers(await trackPitch(new Float32Array(RATE))), false);
});

test("tonalité probable", () => {
  const scale = [62, 64, 66, 67, 69, 71, 73, 74, 69, 62];
  const [best] = estimateKeys(scale.map((p) => ({ p, d: 1 })));
  assert.equal(describeKey(best), "D majeur");
});

test("partition écrite : mesures, altérations hors de la gamme, dernière note tenue", () => {
  const notes = [62, 64, 66, 67, 69, 71, 73, 74, 76, 65].map((p, index) => ({
    p,
    t: index * 0.2,
    d: 0.2,
  }));
  const abc = writeAbc(notes, { rhythm: "reel", key: { note: 2, mode: "maj" } });
  assert.equal(abc.split("\n").slice(5).join("\n"), "K:Dmaj\n| DEFG ABcd | e =F7 |]");
});

const JIG = "B2G AGE|GED G2d|edB dgb|age dBA|B2G AGE|GED G2d|edB dBA|BGG G3|";
/** Notes telles que le micro les entend : tempo qui ralentit, durées un peu irrégulières. */
function hear(music, { seed = 3, meter = "6/8" } = {}) {
  const random = createRandom(seed);
  const { pitches, durations } = readMelody(`X:1\nM:${meter}\nL:1/8\nK:Gmaj\n${music}`);
  let time = 0;
  return pitches.map((p, index) => {
    const d = durations[index] * (0.2 + index * 0.0003) * (0.95 + 0.1 * random());
    const note = { p, t: time, d: d * 0.9 };
    time += d;
    return note;
  });
}
const G_MAJOR = { note: 7, mode: "maj" };
const getMusicLines = (abc) => abc.split("\n").slice(6).join(" ");

test("partition écrite : une partie jouée deux fois s'écrit avec une reprise", () => {
  const abc = writeAbc(hear(JIG + JIG), { rhythm: "jig", key: G_MAJOR });
  assert.equal(
    getMusicLines(abc),
    "|: B2G AGE | GED G2d | edB dgb | age dBA | B2G AGE | GED G2d | edB dBA | BGG G3 :|",
  );
});

test("partition écrite : une petite note d'ornement ne s'écrit pas", () => {
  const notes = hear(JIG);
  const [first] = notes;
  notes.unshift({ p: first.p + 3, t: first.t, d: 0.04 });
  first.t += 0.045;
  const abc = writeAbc(notes, { rhythm: "jig", key: G_MAJOR });
  assert.match(getMusicLines(abc), /^\| B2G AGE \| GED/);
});

test("partition écrite : barres décalées à la main, rythme deviné", () => {
  const notes = hear(JIG);
  const guessed = transcribe(notes);
  assert.deepEqual([guessed.rhythm, guessed.firstPosition], ["jig", 0]);
  const moved = transcribe(notes, { rhythm: "jig", key: G_MAJOR, firstPosition: 4 });
  assert.match(getMusicLines(moved.abc), /^BG\| AGE GED/);
});

test("recherche par la mélodie : le bon morceau, même joué plus haut", async () => {
  const heard = readMelody(TUNES[7].abc).pitches.slice(20, 50);
  const [first] = await findMelody(heard, TUNES);
  assert.equal(first.t.k, "t7");
  assert.equal(Math.round(first.pct), 96);
  const [transposed] = await findMelody(
    heard.map((pitch) => pitch + 2),
    TUNES,
  );
  assert.deepEqual([transposed.t.k, transposed.shift], ["t7", -2]);
});

test("reconnaissance d'un son : le bon morceau, et son écart de tonalité", async () => {
  const samples = play(TUNES[12].abc, { transpose: 2 });
  const loadBase = (onProgress) => prepareBase(TUNES, "test", onProgress);
  const [first, second] = await findTunes(samples, loadBase);
  assert.equal(first.t.k, "t12");
  assert.equal(first.shift, -2);
  assert.ok(first.pct > 50 && first.pct > second.pct);
});

test("tonalité jouée d'un morceau déjà connu", async () => {
  const samples = play(TUNES[12].abc, { transpose: 2 });
  assert.equal(await findPlayedShift(samples, TUNES[12]), -2);
  assert.equal(await findPlayedShift(new Float32Array(RATE), TUNES[12]), null);
  assert.equal(getPlayedKey("E min", -2), "F# min");
  assert.equal(getPlayedKey("D maj", 2), "C maj");
  assert.ok(isSameTonic("C# min", "Db min") && !isSameTonic("E min", "F# min"));
  assert.equal(new Set(listKeys("E dor")).size, 12);
  assert.deepEqual(listKeys("?"), []);
});

test("reconnaissance : le rythme choisi écarte les autres morceaux", async () => {
  const samples = play(TUNES[12].abc, {});
  const loadBase = (onProgress) => prepareBase(TUNES, "test", onProgress);
  const results = await findTunes(samples, loadBase, { rhythm: "jig" });
  assert.ok(results.length && results.every(({ t }) => t.rhythm === "jig"));
});

test("arrêt automatique : après un silence, jamais avant huit secondes", () => {
  const shouldStop = createStopRule();
  const hear = (level, from, to) => {
    for (let time = from; time < to; time += 0.1) if (shouldStop(level, time)) return time;
    return null;
  };
  assert.equal(hear(0.2, 0, 3), null);
  assert.ok(Math.abs(hear(0.001, 3, 20) - 8) < 0.2);
  assert.ok(Math.abs(hear(0.2, 20, 90) - 60) < 0.2);
});

test("écart de tonalité expliqué", () => {
  assert.equal(describeShift("D maj", -2), "joué 2 demi-tons plus haut que la version (≈ E maj)");
  assert.equal(describeShift("D maj", 1), "joué un demi-ton plus bas que la version (≈ C# maj)");
});

test("messages du lecteur YouTube", async () => {
  const { createCommand, isYoutubeOrigin, readInfo, readMessage } =
    await import("../../src/js/shared/youtube/messages.js");
  const read = (message) => readMessage(JSON.stringify(message));
  assert.equal(read({ event: "onReady" }), "ready");
  assert.equal(read({ event: "infoDelivery", info: { playerState: 1 } }), "playing");
  assert.equal(read({ event: "infoDelivery", info: { currentTime: 3 } }), "ready");
  assert.equal(read({ event: "onStateChange", info: 0 }), "stopped");
  assert.equal(read({ event: "onError", info: 150 }), "refused");
  assert.equal(readMessage("autre chose"), null);
  assert.deepEqual(readInfo('{"info":{"currentTime":3}}'), { currentTime: 3 });
  assert.deepEqual(readInfo("autre chose"), {});
  assert.match(createCommand("seekTo", [12, true]), /"args":\[12,true\]/);
  assert.ok(isYoutubeOrigin("https://www.youtube-nocookie.com"));
  assert.ok(!isYoutubeOrigin("https://youtube.com.exemple.fr"));
});

test("tonalités : 15 notes de départ dans chacun des 7 modes", () => {
  for (const mode of ["maj", "min", "dor", "mix", "lyd", "phr", "loc"]) {
    assert.equal(listTonics(mode).length, 15, mode);
  }
  assert.ok(listTonics("maj").includes("B"));
  assert.equal(Object.keys(readSignature("Gb maj")).length, 6);
  assert.deepEqual(readSignature("Gb maj").B, -1);
});

test("partition écrite : les notes entendues se relisent dans toutes les tonalités", () => {
  // Gamme chromatique et retours : chaque altération doit tenir, ou s'annuler, dans la mesure.
  const pitches = Array.from({ length: 32 }, (_, index) => 60 + ((index * 5 + (index >> 2)) % 24));
  const notes = pitches.map((p, index) => ({ p, t: index * 0.2, d: 0.19 }));
  for (const mode of ["maj", "min", "dor", "mix", "lyd", "phr", "loc"]) {
    for (const tonic of listTonics(mode)) {
      const key = { note: parseKey(tonic).note, mode, tonic };
      const abc = writeAbc(notes, { rhythm: "reel", key });
      assert.match(abc, new RegExp(`^K:${tonic}${mode}$`, "m"));
      assert.deepEqual(readMelody(abc).pitches, pitches, `${tonic} ${mode}`);
    }
  }
});

const EIGHTH = 0.2;
const COUNTED_JIG = { interval: 3 * EIGHTH, first: 0.4 };
const delay = (notes, seconds) => notes.map((note) => ({ ...note, t: note.t + seconds }));

test("tempo tapé : le décompte place le premier temps, et la note d'élan avant", () => {
  const options = { rhythm: "jig", key: G_MAJOR, beat: COUNTED_JIG };
  const onBeat = transcribe(delay(hear(JIG), 0.45), options);
  assert.equal(onBeat.firstPosition, 0);
  const withPickup = transcribe(delay(hear(`D|${JIG}`), 0.22), options);
  assert.equal(withPickup.firstPosition, 5);
  assert.match(getMusicLines(withPickup.abc), /^D\| B2G AGE \| GED/);
});

test("tempo tapé : sans effet si l'on joue à une tout autre vitesse", () => {
  const notes = delay(hear(JIG), 0.45);
  const beat = { interval: 1.1, first: 0.4 };
  assert.equal(
    transcribe(notes, { rhythm: "jig", key: G_MAJOR, beat }).abc,
    transcribe(notes, { rhythm: "jig", key: G_MAJOR }).abc,
  );
});

test("tempo tapé : un reel se bat à la blanche ou à la noire", () => {
  const notes = delay(hear("G2BG dGBG|G2Bd edBA|G2BG dGBd|egfa gedB|", { meter: "4/4" }), 0.4);
  for (const length of [4, 2]) {
    const beat = { interval: length * EIGHTH, first: 0.4 };
    const { abc } = transcribe(notes, { rhythm: "reel", key: G_MAJOR, beat });
    assert.match(getMusicLines(abc), /G2BG dGBG \| G2Bd edBA/);
  }
});
