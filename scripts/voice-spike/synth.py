"""Spike part 2c: synthesise the chosen translation per language with two v3 voices and one
v4 Flash persona at pace 0.9, 48 kHz WAV, and measure every clip (Part 1 measurements:
silence, header vs data length, channels/bit depth, audios count, chars per second,
latency, Opus round trip).

Usage: python3 synth.py <out_dir> [engine]   (engine defaults to 'claude')
Audio: <out_dir>/wav/part2/<lang>/<voice>/<NN>.wav (never committed). Metrics: <out_dir>/clips.json
"""
import json, os, sys
from sarvam import Client, ApiError, OutOfCredit, BudgetExceeded
from audio import parse_wav, samples, silence, opus_round_trip, pcm_hash

OUT = sys.argv[1]
ENGINE = sys.argv[2] if len(sys.argv) > 2 else "claude"
VOICES = {
    "hi-IN": [("bulbul:v3", "shubh"), ("bulbul:v3", "priya"), ("bulbul:v4-flash", "ishita_hi_edtech")],
    "bn-IN": [("bulbul:v3", "rehan"), ("bulbul:v3", "roopa"), ("bulbul:v4-flash", "roopa_bn_conversational")],
    "te-IN": [("bulbul:v3", "shubh"), ("bulbul:v3", "neha"), ("bulbul:v4-flash", "tarun_te_narration")],
}
tr = json.load(open(os.path.join(OUT, "translations.json"), encoding="utf-8"))
path = os.path.join(OUT, "clips.json")
clips = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else []
done = {(r["lang"], r["speaker"], r["line"]) for r in clips if r.get("ok")}

c = Client(OUT)
stopped = None
try:
    for lang, voices in VOICES.items():
        for model, spk in voices:
            d = os.path.join(OUT, "wav", "part2", lang, spk)
            os.makedirs(d, exist_ok=True)
            for i, text in enumerate(tr[lang][ENGINE]):
                if (lang, spk, i + 1) in done:
                    continue
                rec = {"lang": lang, "model": model, "speaker": spk, "line": i + 1, "engine": ENGINE, "text": text}
                try:
                    audios, lat, rid = c.tts(text, lang, model, spk, pace=0.9, sample_rate=48000, temperature=0.6,
                                             tag=f"p2:{lang}:{spk}:{i + 1}")
                except ApiError as e:
                    rec.update(ok=False, status=e.status, code=e.code, message=e.message)
                    clips.append(rec)
                    print("error", lang, spk, i + 1, e)
                    continue
                b = audios[0]
                fp = os.path.join(d, f"{i + 1:02d}.wav")
                open(fp, "wb").write(b)
                fmt, pcm = parse_wav(b)
                x = samples(pcm, fmt)
                sil = silence(x, fmt["sample_rate"])
                n_samples = len(pcm) // (2 * fmt["channels"])
                rt = opus_round_trip(b, fmt["sample_rate"])
                rec.update(ok=True, latency_s=round(lat, 3), request_id=rid, n_audios=len(audios), wav=fp, fmt=fmt,
                           samples=n_samples, duration_s=round(n_samples / fmt["sample_rate"], 4), pcm_sha256=pcm_hash(pcm),
                           codepoints=len(text), **sil,
                           cps_audible=round(len(text) / sil["audible_s"], 2) if sil["audible_s"] else None,
                           opus=rt, opus_delta_samples=rt["decoded_samples"] - n_samples)
                clips.append(rec)
                json.dump(clips, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
            print(lang, spk, "done; spent ≈ ₹", round(c.spent, 2))
except (OutOfCredit, BudgetExceeded) as e:
    stopped = f"{type(e).__name__}: {e}"
    print("STOPPED:", stopped)
json.dump(clips, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("spent ≈ ₹", round(c.spent, 2), "stopped:", stopped)
