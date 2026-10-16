"""Spike part 1: parameter checks and determinism on bulbul:v3 and bulbul:v4-flash.

Usage: python3 part1.py <out_dir>
Audio goes to <out_dir>/wav/part1 (never committed); results to <out_dir>/part1.json.
"""
import json, os, sys
import numpy as np
from sarvam import Client, ApiError, OutOfCredit, BudgetExceeded
from audio import parse_wav, samples, silence, pcm_hash, f0_median

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
WAV = os.path.join(OUT, "wav", "part1")
os.makedirs(WAV, exist_ok=True)

V3 = {"hi-IN": ["shubh", "priya"], "bn-IN": ["rehan", "roopa"], "te-IN": ["shubh", "neha"]}
V4 = {"hi-IN": "ishita_hi_edtech", "bn-IN": "roopa_bn_conversational", "te-IN": "tarun_te_narration"}
own = json.load(open(os.path.join(HERE, "own-translations.json"), encoding="utf-8"))

c = Client(OUT)
res = {"param_checks": [], "determinism": [], "dict": {}, "stopped": None}


def run(name, text, lang, model, speaker, **extra):
    rec = {"name": name, "lang": lang, "model": model, "speaker": speaker, "extra": extra}
    try:
        audios, lat, rid = c.tts(text, lang, model, speaker, tag="p1:" + name, **extra)
    except ApiError as e:
        rec.update(ok=False, status=e.status, code=e.code, message=e.message)
        return rec, None
    rec.update(ok=True, latency_s=round(lat, 3), request_id=rid, n_audios=len(audios))
    b = audios[0]
    open(os.path.join(WAV, f"{name}.wav"), "wb").write(b)
    fmt, pcm = parse_wav(b)
    x = samples(pcm, fmt)
    rec.update(fmt=fmt, duration_s=round(len(x) / fmt["sample_rate"], 3), pcm_sha256=pcm_hash(pcm),
               **silence(x, fmt["sample_rate"]), f0_hz=f0_median(x, fmt["sample_rate"]))
    return rec, x


try:
    # 1. Parameter checks (Hindi): does each model accept, reject or ignore them?
    t = "यह एक छोटा परीक्षण है, ताकि हम आवाज़ की सेटिंग जाँच सकें।"
    for model, spk in (("bulbul:v4-flash", V4["hi-IN"]), ("bulbul:v3", "shubh")):
        m = model.split(":")[1]
        for name, extra in (("baseline", {}), ("pitch+0.5", {"pitch": 0.5}), ("loudness2.5", {"loudness": 2.5}),
                            ("preprocessing", {"enable_preprocessing": True}), ("temp0.01", {"temperature": 0.01}),
                            ("rate22050", {"speech_sample_rate": 22050})):
            rec, _ = run(f"{m}-{name}", t, "hi-IN", model, spk, **extra)
            res["param_checks"].append(rec)
            print(rec["name"], rec.get("ok"), rec.get("code"), rec.get("duration_s"), rec.get("rms_dbfs"), rec.get("f0_hz"))

    # 2. Pronunciation dictionary: a nonsense word mapped to a long phrase makes the effect measurable by length.
    st, body = c.create_dict({"hi-IN": {"ZQX": "एक दो तीन चार पाँच छह सात आठ नौ दस"}})
    res["dict"]["create"] = {"status": st, "body": {k: v for k, v in body.items()}}
    dict_id = body.get("dictionary_id") or body.get("dict_id")
    if dict_id:
        dt = "अब सुनिए: ZQX, बस इतना ही।"
        for model, spk in (("bulbul:v4-flash", V4["hi-IN"]), ("bulbul:v3", "shubh")):
            m = model.split(":")[1]
            a, _ = run(f"{m}-dict-off", dt, "hi-IN", model, spk)
            b, _ = run(f"{m}-dict-on", dt, "hi-IN", model, spk, dict_id=dict_id)
            res["dict"][m] = {"off": a, "on": b}
            print("dict", m, a.get("audible_s"), b.get("audible_s"), b.get("code"))
        res["dict"]["delete_status"] = c.delete_dict(dict_id)

    # 3. Determinism: identical requests, 3 times, per language and model (temperature 0.6 sent explicitly).
    for lang in ("hi-IN", "bn-IN", "te-IN"):
        text = own[lang][6]
        for model, spk in (("bulbul:v3", V3[lang][0]), ("bulbul:v4-flash", V4[lang])):
            m = model.split(":")[1]
            reps = [run(f"det-{lang}-{m}-t0.6-{i}", text, lang, model, spk, temperature=0.6)[0] for i in range(3)]
            res["determinism"].append({"lang": lang, "model": model, "speaker": spk, "temperature": 0.6, "reps": reps})
            print("det", lang, m, [r.get("pcm_sha256", "")[:8] for r in reps], [r.get("duration_s") for r in reps])
    for model, spk in (("bulbul:v3", "shubh"), ("bulbul:v4-flash", V4["hi-IN"])):
        m = model.split(":")[1]
        reps = [run(f"det-hi-IN-{m}-t0.01-{i}", own["hi-IN"][6], "hi-IN", model, spk, temperature=0.01)[0] for i in range(2)]
        res["determinism"].append({"lang": "hi-IN", "model": model, "speaker": spk, "temperature": 0.01, "reps": reps})
        print("det t0.01", m, [r.get("pcm_sha256", "")[:8] for r in reps], [r.get("duration_s") for r in reps])
except (OutOfCredit, BudgetExceeded) as e:
    res["stopped"] = f"{type(e).__name__}: {e}"
    print("STOPPED:", res["stopped"])

res["spent_est_inr"] = round(c.spent, 2)
json.dump(res, open(os.path.join(OUT, "part1.json"), "w"), ensure_ascii=False, indent=1)
print("spent ≈ ₹", round(c.spent, 2))
