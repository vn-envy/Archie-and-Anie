"""Spike: transcribe chosen clips with Saaras to check clipped onsets and odd durations.

Usage: python3 stt_check.py <out_dir> <wav> [<wav> ...]  -> appends to <out_dir>/stt_checks.json
"""
import json, os, sys, time
import requests

OUT, wavs = sys.argv[1], sys.argv[2:]
path = os.path.join(OUT, "stt_checks.json")
res = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}
for w in wavs:
    lang = next(l for l in ("hi-IN", "bn-IN", "te-IN") if l in w) if any(l in w for l in ("hi-IN", "bn-IN", "te-IN")) else "hi-IN"
    time.sleep(1.2)
    r = requests.post("https://api.sarvam.ai/speech-to-text", headers={"api-subscription-key": os.environ["SARVAM_API_KEY"]},
                      files={"file": (os.path.basename(w), open(w, "rb"), "audio/wav")},
                      data={"model": "saaras:v3", "language_code": lang}, timeout=120)
    body = r.json() if r.headers.get("content-type", "").startswith("application/json") else {"_raw": r.text[:200]}
    res[os.path.relpath(w, OUT)] = {"status": r.status_code, "transcript": body.get("transcript"), "error": body.get("error")}
    with open(os.path.join(OUT, "calls.jsonl"), "a", encoding="utf-8") as f:
        f.write(json.dumps({"ts": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "tag": "stt:" + os.path.relpath(w, OUT), "path": "/speech-to-text",
                            "model": "saaras:v3", "http_status": r.status_code, "request_id": body.get("request_id"),
                            "codepoints": 0, "graphemes": 0, "utf8_bytes": 0, "est_cost_inr": 0.05}, ensure_ascii=False) + "\n")
    print(os.path.relpath(w, OUT), r.status_code, body.get("transcript") or body.get("error"))
json.dump(res, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
