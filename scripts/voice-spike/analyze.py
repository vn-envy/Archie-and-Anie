"""Spike: aggregate Part 1 measurements from part1.json, part1b.json, clips.json and calls.jsonl.

Usage: python3 analyze.py <out_dir>  -> prints a summary and writes <out_dir>/summary.json
"""
import json, os, sys, statistics as st
from collections import defaultdict

OUT = sys.argv[1]
ld = lambda n: json.load(open(os.path.join(OUT, n), encoding="utf-8"))
p1, p1b, clips = ld("part1.json"), ld("part1b.json"), [c for c in ld("clips.json") if c.get("ok")]
calls = [json.loads(l) for l in open(os.path.join(OUT, "calls.jsonl"), encoding="utf-8")]


def pct(xs, p):
    xs = sorted(xs)
    k = (len(xs) - 1) * p / 100
    f = int(k)
    return xs[f] + (xs[min(f + 1, len(xs) - 1)] - xs[f]) * (k - f)


def desc(xs):
    return {"n": len(xs), "min": round(min(xs), 3), "median": round(st.median(xs), 3), "mean": round(st.mean(xs), 3),
            "p95": round(pct(xs, 95), 3), "max": round(max(xs), 3)} if xs else {}


S = {}
# Latency, all successful TTS calls (part 1 and part 2), by model.
lat = defaultdict(list)
lat_pc = defaultdict(list)
for r in calls:
    if r.get("path") == "/text-to-speech" and r.get("http_status") == 200:
        lat[r["model"]].append(r["latency_s"])
        lat_pc[r["model"]].append(1000 * r["latency_s"] / max(r["codepoints"], 1))
    if r.get("path") == "/translate" and r.get("http_status") == 200:
        lat[r["model"]].append(r["latency_s"])
S["latency_s"] = {m: {**desc(v), "p50": round(pct(v, 50), 3)} for m, v in lat.items()}
S["latency_ms_per_char"] = {m: desc(v) for m, v in lat_pc.items()}

# Per voice: silence, chars per second, duration, Opus round trip.
import numpy as np
from audio import parse_wav, samples


def longest_pause(path, frame_ms=10):
    """Longest run of quiet frames between the first and last loud frame, in seconds."""
    fmt, pcm = parse_wav(open(path, "rb").read())
    x = samples(pcm, fmt)
    n = int(fmt["sample_rate"] * frame_ms / 1000)
    k = len(x) // n
    db = 20 * np.log10(np.sqrt(np.mean(x[: k * n].reshape(k, n) ** 2, axis=1) + 1e-12))
    loud = db > max(-50.0, db.max() - 40)
    idx = np.where(loud)[0]
    run = best = 0
    for v in loud[idx[0]:idx[-1] + 1]:
        run = 0 if v else run + 1
        best = max(best, run)
    return best * frame_ms / 1000


pv = defaultdict(list)
for c in clips:
    c["longest_pause_s"] = longest_pause(c["wav"])
    pv[(c["lang"], c["model"], c["speaker"])].append(c)
S["voices"] = {}
for (lang, model, spk), cs in sorted(pv.items()):
    S["voices"][f"{lang} {model} {spk}"] = {
        "clips": len(cs),
        "lead_silence_s": desc([c["lead_s"] for c in cs]),
        "tail_silence_s": desc([c["tail_s"] for c in cs]),
        "duration_s_total": round(sum(c["duration_s"] for c in cs), 2),
        "audible_s_total": round(sum(c["audible_s"] for c in cs), 2),
        "codepoints_total": sum(c["codepoints"] for c in cs),
        "cps_audible_overall": round(sum(c["codepoints"] for c in cs) / sum(c["audible_s"] for c in cs), 2),
        "cps_with_silence_overall": round(sum(c["codepoints"] for c in cs) / sum(c["duration_s"] for c in cs), 2),
        "cps_per_clip": desc([c["cps_audible"] for c in cs if c["cps_audible"]]),
        "rms_dbfs": desc([c["rms_dbfs"] for c in cs]),
        "peak_dbfs_max": max(c["peak_dbfs"] for c in cs),
        "opus_delta_samples": desc([c["opus_delta_samples"] for c in cs]),
        "longest_internal_pause_s": desc([c["longest_pause_s"] for c in cs]),
        "clips_with_pause_over_1s": [c["line"] for c in cs if c["longest_pause_s"] > 1.0],
    }
fmts = defaultdict(int)
for c in clips:
    f = c["fmt"]
    fmts[f'{f["sample_rate"]} Hz, {f["channels"]} ch, {f["bits"]}-bit, format {f["audio_format"]}, header_matches_data={f["header_matches_data"]}'] += 1
S["formats"] = dict(fmts)
S["n_audios"] = sorted({c["n_audios"] for c in clips} | {r.get("n_audios") for r in p1["param_checks"] if r.get("ok")})
S["opus_delta_samples_all"] = desc([c["opus_delta_samples"] for c in clips])
S["opus_kbytes_per_min"] = round(sum(c["opus"]["opus_bytes"] for c in clips) / 1024 / (sum(c["duration_s"] for c in clips) / 60), 1)

# Determinism.
S["determinism"] = []
for d in p1["determinism"]:
    reps = [r for r in d["reps"] if r.get("ok")]
    durs = [r["duration_s"] for r in reps]
    S["determinism"].append({"lang": d["lang"], "model": d["model"], "temperature": d["temperature"], "n": len(reps),
                             "identical_audio": len({r["pcm_sha256"] for r in reps}) == 1,
                             "durations_s": durs, "audible_s": [r["audible_s"] for r in reps],
                             "spread_pct": round(100 * (max(durs) - min(durs)) / min(durs), 1)})

# Parameter checks.
S["param_checks"] = [{k: r.get(k) for k in ("name", "ok", "code", "duration_s", "rms_dbfs", "f0_hz")} for r in p1["param_checks"]]
S["param_reps"] = p1b["reps"]
S["dict"] = {"create": p1["dict"].get("create"), "delete_status": p1["dict"].get("delete_status"),
             **{m: {"off_audible_s": p1["dict"][m]["off"].get("audible_s"), "on_audible_s": p1["dict"][m]["on"].get("audible_s"),
                    "on_ok": p1["dict"][m]["on"].get("ok")} for m in ("v4-flash", "v3") if m in p1["dict"]},
             "stt": p1b["stt"]}

# Billing: characters sent per model (successful calls only), and every non-200.
bill = defaultdict(lambda: defaultdict(float))
for r in calls:
    if r.get("http_status") == 200 and r.get("model"):
        b = bill[r["model"]]
        b["calls"] += 1
        for k in ("codepoints", "graphemes", "utf8_bytes", "est_cost_inr"):
            b[k] += r.get(k, 0)
S["billing"] = {m: {k: round(v, 2) for k, v in b.items()} for m, b in bill.items()}
S["billing_total_est_inr"] = round(sum(r.get("est_cost_inr", 0) for r in calls), 2)
S["errors"] = [{k: r.get(k) for k in ("tag", "http_status", "error_code", "error_message")} for r in calls if r.get("http_status") not in (200, None)]
json.dump(S, open(os.path.join(OUT, "summary.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(S, ensure_ascii=False, indent=1)[:12000])
