/** Page exportée : dessine le programme écrit dans la balise #data, et joue les morceaux touchés. */
const root = document.getElementById("program");
const program = JSON.parse(document.getElementById("data").textContent);
const CHORD_NOTE = { cmd: "note", volume: 50, instrument: 0, gap: 0 };
let playerCount = 0;

for (const [index, set] of program.sets.entries()) {
  const isNamed = program.sets.length > 1 || set.name !== program.name;
  if (isNamed) addTitle("h2", `${index + 1}. ${set.name}`);
  for (const [position, { rhythm, bars, tunes }] of set.figures.entries()) {
    addTitle("h3", `Figure ${position + 1} · ${rhythm} · ${bars} mesures`);
    for (const tune of tunes) addTune(tune);
  }
}

function addTitle(name, text) {
  const title = document.createElement(name);
  title.textContent = text;
  root.append(title);
}

function addTune({ title, key, bars, times, abc, chords }) {
  const card = document.createElement("div");
  const button = document.createElement("button");
  const player = document.createElement("div");
  const score = document.createElement("div");
  card.className = "tune";
  button.textContent = `▶ ${title} (${key}, ${bars} mes. × ${times})`;
  player.id = `player-${++playerCount}`;
  player.hidden = true;
  score.hidden = true;
  card.append(button, player, score);
  root.append(card);

  let isDrawn = false;
  button.addEventListener("click", () => {
    player.hidden = !player.hidden;
    score.hidden = !score.hidden;
    if (isDrawn) return;
    isDrawn = true;
    drawTune(score, `#${player.id}`, { abc, chords });
  });
}

/** `ABCJS` vient d'internet ; sans connexion, la page montre seulement la liste. */
function drawTune(score, playerSelector, { abc, chords }) {
  const [visual] = ABCJS.renderAbc(score, abc, { responsive: "resize" });
  if (!ABCJS.synth.supportsAudio()) return;
  playOwnChords(visual, chords);
  const controller = new ABCJS.synth.SynthController();
  controller.load(playerSelector, null, { displayPlay: true, displayProgress: true });
  controller.setTune(visual, false).catch(() => {});
}

/** Les accords de ReelMate, à la place de l'accompagnement d'abcjs. */
function playOwnChords(visual, chords) {
  const setUpAudio = visual.setUpAudio.bind(visual);
  visual.setUpAudio = (options) => {
    const audio = setUpAudio({ ...options, chordsOff: true });
    const notes = chords.flatMap(({ time: start, duration, chord }) =>
      chord.map(([pitch]) => ({ ...CHORD_NOTE, pitch, start, duration })),
    );
    if (notes.length) audio.tracks.push([{ cmd: "program", channel: 1, instrument: 0 }, ...notes]);
    return audio;
  };
}
