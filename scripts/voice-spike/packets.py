"""Spike part 2d: build one blind rating packet (zip) per language.

Each line's three voice clips get three fresh random letters, and each line's three
translations get three more, so a letter never identifies an engine or a voice.
The answer key is written base64-encoded next to the zips (not inside them), so a
rater does not see it by accident.

Usage: python3 packets.py <out_dir> <seed>
"""
import base64, csv, io, json, os, random, shutil, subprocess, sys, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT, SEED = sys.argv[1], sys.argv[2]
rng = random.Random(SEED)
lines = json.load(open(os.path.join(HERE, "lines.json"), encoding="utf-8"))
tr = json.load(open(os.path.join(OUT, "translations.json"), encoding="utf-8"))
clips = [c for c in json.load(open(os.path.join(OUT, "clips.json"), encoding="utf-8")) if c.get("ok")]
NAMES = {"hi-IN": "Hindi", "bn-IN": "Bengali", "te-IN": "Telugu"}
LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ"
ENGINES = ["claude", "mayura", "sarvam-translate"]

HOWTO = """Archie & Anie: blind rating, {name}

What this is: 20 short lines from our explainer on Tesla's fan-car demo. Nothing here is published.
Do part T first, before you listen to anything, so the audio does not sway your view of the translations.

Part T, translations (rows marked T in rating-sheet.csv). Each line has three written translations,
labelled with random letters, so you cannot tell which engine wrote which. Score each:
  - naturalness_1to5: would a teacher say it this way? 1 = awkward, 5 = natural
  - translation_accuracy_1to5: is the science and meaning right? 1 = wrong, 5 = exact
  Policy we are testing: technical terms stay in English (Latin script); numbers are fine as digits or words.

Part V, voices (rows marked V; audio in the clips folder). Each line has three clips, for example
07-K.mp3, 07-R.mp3, 07-D.mp3. The letters are random for every line, so you cannot tell which voice
or model made a clip. All clips of a line read the same text, shown in the sheet. Score each:
  - naturalness_1to5: does it sound like a person speaking? 1 = robotic, 5 = natural
  - tech_terms_pronunciation_1to5: are the technical words (prototype, thrusters, fans, kilonewton,
    kilogram, tonne, suction, gravity, g...) said clearly and correctly? 1 = wrong, 5 = perfect

Use the notes column for anything wrong: a mispronounced word, a wrong term, a meaning error.
Open the CSV in Google Sheets or Excel, fill in the scores, and send it back. About 45-60 minutes.
"""


def mp3(src, dst):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-c:a", "libmp3lame", "-b:a", "192k", dst], check=True)


keys = {}
for lang, name in NAMES.items():
    root = os.path.join(OUT, "packets", f"archie-anie-rating-{name.lower()}")
    shutil.rmtree(root, ignore_errors=True)
    os.makedirs(os.path.join(root, "clips"))
    key = {"lang": lang, "voices": {}, "translations": {}, "synth_engine": None}
    rows = []
    by_line = {}
    for c in clips:
        if c["lang"] == lang:
            by_line.setdefault(c["line"], []).append(c)
            key["synth_engine"] = c["engine"]
    for i, en in enumerate(lines, 1):
        letters = rng.sample(LETTERS, 3)
        engines = ENGINES[:]
        rng.shuffle(engines)
        for L, e in sorted(zip(letters, engines)):
            key["translations"][f"T{i:02d}-{L}"] = e
            rows.append(["T", f"T{i:02d}-{L}", i, en, tr[lang][e][i - 1] or "", "", "", "n/a", "", ""])
    for i, en in enumerate(lines, 1):
        cs = by_line.get(i, [])
        letters = rng.sample(LETTERS, len(cs))
        rng.shuffle(cs)
        for L, c in sorted(zip(letters, cs)):
            fn = f"{i:02d}-{L}.mp3"
            mp3(c["wav"], os.path.join(root, "clips", fn))
            key["voices"][fn] = f'{c["model"]} / {c["speaker"]}'
            rows.append(["V", f"V{i:02d}-{L}", i, en, c["text"], fn, "", "", "n/a (see part T)", ""])
    with open(os.path.join(root, "rating-sheet.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["part", "item", "line", "english", "text", "clip_file", "naturalness_1to5",
                    "tech_terms_pronunciation_1to5", "translation_accuracy_1to5", "notes"])
        w.writerows(rows)
    open(os.path.join(root, "HOW-TO-RATE.txt"), "w", encoding="utf-8").write(HOWTO.format(name=name))
    z = os.path.join(OUT, "packets", f"archie-anie-rating-{name.lower()}.zip")
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
        for dp, _, fns in os.walk(root):
            for fn in sorted(fns):
                p = os.path.join(dp, fn)
                zf.write(p, os.path.relpath(p, os.path.dirname(root)))
    keys[lang] = key
    print(z, os.path.getsize(z) // 1024, "KB", len(rows), "rows")

blob = base64.b64encode(json.dumps(keys, ensure_ascii=False, indent=1).encode()).decode()
open(os.path.join(OUT, "packets", "blind-key.b64"), "w").write(blob + "\n")
print("key written (base64)")
