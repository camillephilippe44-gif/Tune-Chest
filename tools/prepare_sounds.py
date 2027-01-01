#!/usr/bin/env python3
"""Prépare src/sounds/ : les notes enregistrées de chaque instrument, allégées pour la lecture.

Source : FluidR3 GM (Frank Wen), en MP3 par note dans midi-js-soundfonts (CC BY 3.0) :
https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/<instrument>-mp3.js

Une note sur trois est gardée ; l'appli joue les autres en accélérant ou en ralentissant la plus
proche (src/js/shared/playback/samples.js). Ici, chaque note est coupée à son attaque, mise au même
volume, et sa hauteur exacte est mesurée.

Fichier produit : 4 octets (longueur de l'en-tête), l'en-tête JSON
`{"isHeld", "seconds", "notes": [[hauteur, place, longueur]]}`, puis les MP3 à la suite.

Usage (demande numpy et ffmpeg) : python3 tools/prepare_sounds.py <dossier des fichiers -mp3.js>
"""
import base64
import json
import os
import re
import struct
import subprocess
import sys

import numpy as np

RATE = 44100
STEP = 3
BITRATE = "64k"
LOUDNESS = 0.12
PEAK = 0.85
OUTPUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "sounds")
NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]

# nom du fichier : (source, note la plus grave, la plus aiguë, secondes gardées, son tenu)
SOUNDS = {
    "accordion": ("accordion", 53, 89, 2, True),
    "bagpipe": ("bagpipe", 56, 86, 2, True),
    "banjo": ("banjo", 49, 88, 1.2, False),
    "flute": ("flute", 59, 89, 2, True),
    "guitar": ("acoustic_guitar_steel", 37, 88, 3, False),
    "piano": ("acoustic_grand_piano", 37, 91, 3, False),
    "trombone": ("trombone", 40, 76, 2, True),
    "trumpet": ("trumpet", 54, 87, 2, True),
    "violin": ("violin", 55, 91, 2, True),
    "whistle": ("recorder", 69, 96, 2, True),
}


def read_notes(path):
    "{hauteur MIDI: MP3}"
    text = open(path, encoding="utf-8").read()
    found = re.findall(r'"([A-G]b?)(\d)": "data:audio/mp3;base64,([^"]+)"', text)
    return {NAMES.index(name) + 12 * (int(octave) + 1): base64.b64decode(mp3) for name, octave, mp3 in found}


def run_ffmpeg(data, *options):
    return subprocess.run(["ffmpeg", "-v", "error", *options, "-"], input=data, capture_output=True, check=True).stdout


def decode(mp3):
    raw = run_ffmpeg(mp3, "-i", "-", "-f", "f32le", "-ac", "1", "-ar", str(RATE))
    return np.frombuffer(raw, np.float32).astype(float)


def encode(samples):
    raw = samples.astype(np.float32).tobytes()
    source = ["-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-"]
    return run_ffmpeg(raw, *source, "-map_metadata", "-1", "-b:a", BITRATE, "-f", "mp3")


def measure_level(samples, seconds):
    "Volume moyen autour de chaque instant."
    size = int(RATE * seconds)
    return np.sqrt(np.convolve(samples**2, np.ones(size) / size, "same")) + 1e-6


def measure_pitch(samples, pitch, is_held):
    "Hauteur jouée, en demi-tons, d'après la vitesse de rotation de la fondamentale."
    start, end = (0.3, 1.8) if is_held else (0.03, 0.35)
    part = samples[int(start * RATE) : int(end * RATE)]
    frequency = 440 * 2 ** ((pitch - 69) / 12)
    turning = part * np.exp(-2j * np.pi * frequency * np.arange(len(part)) / RATE)
    size = int(RATE / frequency * 8)
    window = np.hanning(size)
    slow = np.convolve(turning, window / window.sum(), "valid")
    angle = np.unwrap(np.angle(slow))
    drift = np.polyfit(np.arange(len(angle)), angle, 1, w=np.abs(slow))[0] * RATE / (2 * np.pi)
    gap = 12 * np.log2(1 + drift / frequency)
    return pitch + float(np.clip(gap, -0.3, 0.3))


def shape(samples, seconds, is_held):
    "Coupe le début, rend égal un son tenu, et met toutes les notes au même volume."
    level = measure_level(samples, 0.01)
    first = int(np.argmax(level > level.max() * (0.25 if is_held else 0.1)))
    first = max(0, first - int(0.004 * RATE))
    kept = samples[first : first + int(seconds * RATE)].copy()
    if is_held:
        slow = measure_level(samples, 0.06)[first : first + len(kept)]
        kept *= np.minimum(np.median(slow) / slow, 4)
    fade_in = int(0.003 * RATE)
    kept[:fade_in] *= np.linspace(0, 1, fade_in)
    fade_out = int((0.01 if is_held else 0.25) * RATE)
    kept[-fade_out:] *= np.linspace(1, 0, fade_out)
    loudness = np.sqrt(np.mean(kept[: int(0.3 * RATE)] ** 2))
    return kept * min(LOUDNESS / loudness, PEAK / np.abs(kept).max())


def prepare(folder, name):
    source, low, high, seconds, is_held = SOUNDS[name]
    recorded = read_notes(os.path.join(folder, f"{source}.js"))
    notes, parts, place = [], [], 0
    for pitch in range(low, high + 1, STEP):
        samples = decode(recorded[pitch])
        mp3 = encode(shape(samples, seconds, is_held))
        notes.append([round(measure_pitch(samples, pitch, is_held), 3), place, len(mp3)])
        parts.append(mp3)
        place += len(mp3)
    header = json.dumps({"isHeld": is_held, "seconds": seconds, "notes": notes}).encode()
    with open(os.path.join(OUTPUT, f"{name}.bin"), "wb") as file:
        file.write(struct.pack("<I", len(header)) + header + b"".join(parts))
    gaps = [round((played - round(played)) * 100) for played, _, _ in notes]
    print(f"{name} : {len(notes)} notes, {place // 1000} Ko, écarts en cents {gaps}")


if __name__ == "__main__":
    os.makedirs(OUTPUT, exist_ok=True)
    for sound in SOUNDS:
        prepare(sys.argv[1], sound)
