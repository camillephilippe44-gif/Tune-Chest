/** Partition au format MusicXML (MuseScore, Finale…), d'après des partitions lues par abcjs. */
import { writeChord } from "./chords.js";
import { createMeasureWriter } from "./measures.js";
import { getDivisions, writeGraceNote, writeNotes } from "./notes.js";
import { escapeXml, tag } from "./xml.js";

const PROLOG = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" ' +
    '"http://www.musicxml.org/dtds/partwise.dtd">',
];
const TRIPLET = 2 / 3;
const CHORD_PLACES = [undefined, "", "default", "above"];

/** `tunes` : objets d'abcjs, écrits l'un après l'autre sur la même portée. */
export function writeMusicXml(tunes, title) {
  const measures = tunes
    .flatMap((tune, index) => writeTune(tune, index === 0))
    .map((content, index) => tag("measure", { number: index + 1 }, content));
  const part = tag("score-part", { id: "P1" }, tag("part-name", {}, "Mélodie"));
  const score = tag(
    "score-partwise",
    { version: "3.1" },
    tag("work", {}, tag("work-title", {}, escapeXml(title))),
    tag("identification", {}, tag("encoding", {}, tag("software", {}, "ReelMate"))),
    tag("part-list", {}, part),
    tag("part", { id: "P1" }, `\n${measures.join("\n")}\n`),
  );
  return `${[...PROLOG, score].join("\n")}\n`;
}

function writeTune({ metaText, lines = [] }, isFirstTune) {
  const writer = createMeasureWriter({ title: metaText?.title || "", isFirstTune });
  for (const { staff: [staff] = [] } of lines) {
    if (!staff) continue;
    if (staff.key && writer.isStart()) writer.setKey(staff.key);
    if (staff.meter?.value?.[0]) writer.setMeter(staff.meter.value[0]);
    writeVoice(staff.voices?.[0] || [], writer);
  }
  return writer.finish();
}

function writeVoice(elements, writer) {
  /** Triolet en cours : ce qu'il reste de la durée écrite. */
  let tupletFactor = 0;
  const write = {
    key(element) {
      writer.setKey(element);
      writer.addAttributes();
    },
    meter({ value }) {
      if (!value?.[0]) return;
      writer.setMeter(value[0]);
      writer.addAttributes();
    },
    part: ({ title }) => writer.addPart(title || ""),
    bar: writer.addBarLine,
    note(element) {
      if (element.startTriplet) tupletFactor = element.tripletMultiplier || TRIPLET;
      writeNote(element, tupletFactor, writer);
      if (element.endTriplet) tupletFactor = 0;
    },
  };
  for (const element of elements) write[element.el_type]?.(element);
}

function writeNote(element, tupletFactor, writer) {
  const { alterations } = writer;
  for (const { name, position } of element.chord || []) {
    if (CHORD_PLACES.includes(position)) writer.add(writeChord(name));
  }
  for (const note of element.gracenotes || []) writer.add(writeGraceNote(note, alterations));
  const mark = (element.startTriplet && "start") || (element.endTriplet && "stop");
  const notes = writeNotes(element, {
    divisions: getDivisions(element.duration, tupletFactor || 1),
    tuplet: tupletFactor ? { mark } : null,
    alterations,
  });
  writer.addNotes(notes);
}
