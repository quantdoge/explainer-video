"""Record one reel's narration with Kokoro (offline) and write voice.wav + timeline.json.

usage: make_voice.py <reel> <kokoro.onnx> <voices.bin>
"""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

HERE = Path(__file__).parent
# Names the phonemizer gets wrong.
FIX = {"sænˈoʊfi": "sˈænoʊfi", "dˈuːpɪksənt": "duːpˈɪksənt", "ˈɪnzəmd": "ˈɪnzmɛd", "ɐlnˈɪlæm": "ælnˈaɪləm", "nˈoʊvəəɾiz": "noʊvˈɑːɹɾɪs"}
LEAD, LINE_GAP, SHOT_GAP, TAIL = 0.25, 0.16, 0.34, 1.6


def main(reel: str, model: str, voices: str) -> None:
    shots = json.loads((HERE / "scripts.json").read_text())[reel]
    kokoro = Kokoro(model, voices)
    audio, t, sr, timeline = [], LEAD, 24000, []
    audio.append(np.zeros(int(LEAD * sr)))
    for lines in shots:
        shot = {"start": round(t - (LEAD if not timeline else SHOT_GAP / 2), 3), "lines": []}
        for i, (say, cap) in enumerate(lines):
            ph = kokoro.tokenizer.phonemize(say, "en-us")
            for a, b in FIX.items():
                ph = ph.replace(a, b)
            wav, sr = kokoro.create(ph, voice="af_heart", speed=1.15, is_phonemes=True)
            loud = np.flatnonzero(np.abs(wav) > 0.01)
            wav = wav[max(0, loud[0] - 400): loud[-1] + 1800]
            dur = len(wav) / sr
            shot["lines"].append({"start": round(t, 3), "end": round(t + dur, 3), "text": cap})
            gap = LINE_GAP if i < len(lines) - 1 else SHOT_GAP
            audio += [wav, np.zeros(int(gap * sr))]
            t += dur + gap
        timeline.append(shot)
    duration = round(t - SHOT_GAP + TAIL, 2)
    for a, b in zip(timeline, timeline[1:]):
        a["end"] = b["start"]
    timeline[0]["start"], timeline[-1]["end"] = 0, duration
    out = HERE / reel
    sf.write(out / "voice.wav", np.concatenate(audio), sr)
    (out / "timeline.json").write_text(json.dumps({"duration": duration, "shots": timeline}, indent=1))
    print(reel, duration, [s["start"] for s in timeline])


if __name__ == "__main__":
    main(*sys.argv[1:])
