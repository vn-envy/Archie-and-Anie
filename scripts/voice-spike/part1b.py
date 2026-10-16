"""Spike part 1b: repeat the pitch/loudness checks (the audio varies per call, so one
sample is not enough) and transcribe the dictionary clips to see whether dict_id applied.

Usage: python3 part1b.py <out_dir>
"""
import json, os, sys, time
import requests
from sarvam import Client, OutOfCredit, BudgetExceeded
from audio import parse_wav, samples, silence, f0_median

OUT = sys.argv[1]
c = Client(OUT)
res = {"reps": [], "stt": {}}
t = "यह एक छोटा परीक्षण है, ताकि हम आवाज़ की सेटिंग जाँच सकें।"
try:
    for model, spk in (("bulbul:v4-flash", "ishita_hi_edtech"), ("bulbul:v3", "shubh")):
        for name, extra in (("baseline", {}), ("pitch+0.5", {"pitch": 0.5}), ("pitch-0.5", {"pitch": -0.5}), ("loudness2.5", {"loudness": 2.5})):
            for i in range(2):
                audios, lat, rid = c.tts(t, "hi-IN", model, spk, tag=f"p1b:{name}", **extra)
                fmt, pcm = parse_wav(audios[0])
                x = samples(pcm, fmt)
                r = {"model": model, "name": name, "rep": i, "f0_hz": f0_median(x, fmt["sample_rate"]), **silence(x, fmt["sample_rate"])}
                res["reps"].append(r)
                print(model, name, i, r["f0_hz"], r["rms_dbfs"])
except (OutOfCredit, BudgetExceeded) as e:
    res["stopped"] = str(e)

# Transcribe the dictionary clips (speech-to-text, about ₹0.5 a minute).
wav = os.path.join(OUT, "wav", "part1")
for n in ("v4-flash-dict-off", "v4-flash-dict-on", "v3-dict-off", "v3-dict-on"):
    p = os.path.join(wav, n + ".wav")
    time.sleep(1.2)
    r = requests.post("https://api.sarvam.ai/speech-to-text", headers={"api-subscription-key": os.environ["SARVAM_API_KEY"]},
                      files={"file": (n + ".wav", open(p, "rb"), "audio/wav")}, data={"model": "saaras:v3", "language_code": "hi-IN"}, timeout=120)
    body = r.json() if r.headers.get("content-type", "").startswith("application/json") else {"_raw": r.text[:200]}
    res["stt"][n] = {"status": r.status_code, "transcript": body.get("transcript"), "error": body.get("error")}
    with open(c.log_path, "a", encoding="utf-8") as f:
        f.write(json.dumps({"ts": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "tag": "stt:" + n, "path": "/speech-to-text", "model": "saaras:v3",
                            "http_status": r.status_code, "request_id": body.get("request_id"), "codepoints": 0, "graphemes": 0, "utf8_bytes": 0,
                            "est_cost_inr": 0.05}, ensure_ascii=False) + "\n")
    print(n, r.status_code, body.get("transcript"))
json.dump(res, open(os.path.join(OUT, "part1b.json"), "w"), ensure_ascii=False, indent=1)
print("spent ≈ ₹", round(c.spent, 2))
