"""Spike part 2a: translate the 20 lines with Mayura (modern-colloquial) and Sarvam-Translate (formal only),
caption by caption. Claude's own translations are in own-translations.json.

Usage: python3 translate.py <out_dir>   -> <out_dir>/translations.json (resumable)
"""
import json, os, sys
from sarvam import Client, ApiError, OutOfCredit, BudgetExceeded

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
lines = json.load(open(os.path.join(HERE, "lines.json"), encoding="utf-8"))
own = json.load(open(os.path.join(HERE, "own-translations.json"), encoding="utf-8"))
path = os.path.join(OUT, "translations.json")
tr = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}
ENGINES = {"mayura": ("mayura:v1", "modern-colloquial"), "sarvam-translate": ("sarvam-translate:v1", None)}

c = Client(OUT)
try:
    for lang in ("hi-IN", "bn-IN", "te-IN"):
        tr.setdefault(lang, {})["claude"] = own[lang]
        for eng, (model, mode) in ENGINES.items():
            out = tr[lang].setdefault(eng, [None] * len(lines))
            for i, line in enumerate(lines):
                if out[i]:
                    continue
                try:
                    out[i], _, _ = c.translate(line, lang, model, mode, tag=f"tr:{eng}:{lang}:{i + 1}")
                except ApiError as e:
                    out[i] = None
                    print("error", lang, eng, i + 1, e)
                json.dump(tr, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
            print(lang, eng, "done")
except (OutOfCredit, BudgetExceeded) as e:
    print("STOPPED:", type(e).__name__, e)
json.dump(tr, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("spent ≈ ₹", round(c.spent, 2))
