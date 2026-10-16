"""Minimal Sarvam REST client for the voice spike.

The API key is read from SARVAM_API_KEY and only ever placed in the
api-subscription-key header. It is never printed, logged or written.

Every call is appended to <out>/calls.jsonl with the characters sent
(code points, graphemes, UTF-8 bytes), status, error.code, latency,
request_id and the estimated cost, so the log can be compared with the
dashboard. Retries happen only for rate limits and server errors; an
out-of-credit response stops the run and is never retried.
"""
import json, os, time, base64, hashlib
import requests
import regex

BASE = "https://api.sarvam.ai"
# Rupees per 1,000 characters (sarvam.ai/api-pricing, per the design doc).
PRICE = {"bulbul:v3": 3.00, "bulbul:v4-flash": 2.00, "mayura:v1": 2.00, "sarvam-translate:v1": 2.00}
# Minimum seconds between calls of a kind. Starter: v3 30/min, translate 60/min.
SPACING = {"tts": 2.2, "translate": 1.15, "other": 1.15}
BUDGET_INR = 180.0


class OutOfCredit(Exception):
    pass


class BudgetExceeded(Exception):
    pass


class ApiError(Exception):
    def __init__(self, status, code, message):
        super().__init__(f"HTTP {status} {code}: {message}")
        self.status, self.code, self.message = status, code, message


def counts(text):
    return {
        "codepoints": len(text),
        "graphemes": len(regex.findall(r"\X", text)),
        "utf8_bytes": len(text.encode("utf-8")),
    }


class Client:
    def __init__(self, out_dir):
        self.out = out_dir
        os.makedirs(out_dir, exist_ok=True)
        self.log_path = os.path.join(out_dir, "calls.jsonl")
        self.last = {}
        self.spent = 0.0
        if os.path.exists(self.log_path):
            for line in open(self.log_path, encoding="utf-8"):
                r = json.loads(line)
                self.spent += r.get("est_cost_inr", 0.0)
        if not os.environ.get("SARVAM_API_KEY"):
            raise SystemExit("SARVAM_API_KEY is not set")

    def _headers(self):
        return {"api-subscription-key": os.environ["SARVAM_API_KEY"], "Content-Type": "application/json"}

    def _wait(self, kind):
        gap = SPACING[kind] - (time.monotonic() - self.last.get(kind, 0))
        if gap > 0:
            time.sleep(gap)
        self.last[kind] = time.monotonic()

    def _log(self, rec):
        with open(self.log_path, "a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")

    def call(self, path, body, kind, model, text, tag="", max_retries=3):
        est = counts(text)["codepoints"] * PRICE.get(model, 3.0) / 1000
        if self.spent + est > BUDGET_INR:
            raise BudgetExceeded(f"would pass ₹{BUDGET_INR} (spent ≈ ₹{self.spent:.2f})")
        attempt = 0
        while True:
            self._wait(kind)
            t0 = time.monotonic()
            try:
                r = requests.post(BASE + path, headers=self._headers(), json=body, timeout=120)
                status = r.status_code
                try:
                    data = r.json()
                except ValueError:
                    data = {"_raw": r.text[:300]}
            except requests.RequestException as e:
                status, data = 0, {"error": {"code": "network_error", "message": type(e).__name__}}
            lat = time.monotonic() - t0
            err = data.get("error") if isinstance(data, dict) and status != 200 else None
            code = (err or {}).get("code") if isinstance(err, dict) else None
            ok = status == 200
            # We count cost only on success; failed calls are logged with 0.
            rec = {
                "ts": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "tag": tag, "path": path, "model": model,
                "speaker": body.get("speaker"), "lang": body.get("language_code") or body.get("target_language_code"),
                **counts(text), "http_status": status, "error_code": code,
                "error_message": (err or {}).get("message", "")[:300] if isinstance(err, dict) else (str(data)[:300] if not ok else ""),
                "latency_s": round(lat, 3), "request_id": data.get("request_id") if isinstance(data, dict) else None,
                "est_cost_inr": round(est, 4) if ok else 0.0, "attempt": attempt,
                "params": {k: v for k, v in body.items() if k not in ("text", "input")},
            }
            self._log(rec)
            if ok:
                self.spent += est
                return data, lat
            if code == "insufficient_quota_error" or status == 402:
                raise OutOfCredit(f"HTTP {status} error.code={code}: {rec['error_message']}")
            retryable = code in ("rate_limit_exceeded_error", "internal_server_error", "gateway_timeout_error") or status in (500, 502, 503, 504, 0)
            if retryable and attempt < max_retries:
                attempt += 1
                time.sleep(2 ** attempt * 2)
                continue
            raise ApiError(status, code, rec["error_message"])

    def tts(self, text, lang, model, speaker, pace=0.9, sample_rate=48000, tag="", **extra):
        body = {"text": text, "language_code": lang, "model": model, "speaker": speaker,
                "pace": pace, "speech_sample_rate": sample_rate, "output_audio_codec": "wav", **extra}
        data, lat = self.call("/text-to-speech", body, "tts", model, text, tag)
        audios = [base64.b64decode(a) for a in data.get("audios", [])]
        return audios, lat, data.get("request_id")

    def translate(self, text, target, model, mode=None, tag=""):
        body = {"input": text, "source_language_code": "en-IN", "target_language_code": target,
                "model": model, "numerals_format": "international"}
        if mode:
            body["mode"] = mode
        data, lat = self.call("/translate", body, "translate", model, text, tag)
        return data["translated_text"], lat, data.get("request_id")

    def create_dict(self, pron):
        files = {"file": ("dict.json", json.dumps({"pronunciations": pron}, ensure_ascii=False), "application/json")}
        self._wait("other")
        r = requests.post(BASE + "/text-to-speech/pronunciation-dictionary",
                          headers={"api-subscription-key": os.environ["SARVAM_API_KEY"]}, files=files, timeout=60)
        self._log({"ts": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "tag": "dict-create", "path": "/text-to-speech/pronunciation-dictionary",
                   "http_status": r.status_code, "est_cost_inr": 0.0, "codepoints": 0, "graphemes": 0, "utf8_bytes": 0,
                   "body": r.text[:300]})
        return r.status_code, (r.json() if r.headers.get("content-type", "").startswith("application/json") else {"_raw": r.text[:300]})

    def delete_dict(self, dict_id):
        self._wait("other")
        r = requests.delete(BASE + "/text-to-speech/pronunciation-dictionary", params={"dict_id": dict_id},
                            headers={"api-subscription-key": os.environ["SARVAM_API_KEY"]}, timeout=60)
        self._log({"ts": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "tag": "dict-delete", "path": "/text-to-speech/pronunciation-dictionary",
                   "http_status": r.status_code, "est_cost_inr": 0.0, "codepoints": 0, "graphemes": 0, "utf8_bytes": 0,
                   "body": r.text[:300]})
        return r.status_code


def sha(b):
    return hashlib.sha256(b).hexdigest()
