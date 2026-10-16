"""Spike part 2b: does every glossary term and number survive each engine's translation?

strict  = the term is kept in Latin script, as the glossary policy asks;
lenient = Latin, or a listed native-script form (transliteration or a correct native word).
Also reports the share of Latin letters and the English words that are not glossary terms
(code-mixing beyond the policy).

Usage: python3 check_glossary.py <out_dir>  -> <out_dir>/glossary_report.json
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
lines = json.load(open(os.path.join(HERE, "lines.json"), encoding="utf-8"))
g = json.load(open(os.path.join(HERE, "glossary.json"), encoding="utf-8"))
tr = json.load(open(os.path.join(OUT, "translations.json"), encoding="utf-8"))
NATIVE_DIGITS = {ord(c): str(i % 10) for i, c in enumerate("०१२३४५६७८९০১২৩৪৫৬৭৮৯౦౧౨౩౪౫౬౭౮౯")}
GLOSSARY_LATIN = {w for t in g["terms"].values() for w in t.get("latin", [])} | {"g", "cars", "car", "fans", "wings", "skirts", "jets", "thrusters", "litres"}


def has_term(text, term, lang, mode):
    low = text.lower()
    if "latin_regex" in term:
        latin = re.search(term["latin_regex"], text) is not None
    else:
        latin = any(w in low for w in term["latin"])
    if mode == "strict":
        return latin
    return latin or any(w in text for w in term.get(lang, []))


def has_number(text, num, lang):
    t = text.translate(NATIVE_DIGITS).replace(",", "")
    if re.search(r"(?<!\d)" + num + r"(?!\d)", t):
        return True
    return any(w in text for w in g["numbers"][num][lang])


report = {}
for lang, engines in tr.items():
    report[lang] = {}
    for eng, outs in engines.items():
        rows, s_hit, l_hit, n_hit, total_t, total_n, latin_letters, letters, extra_en = [], 0, 0, 0, 0, 0, 0, 0, []
        for i, (src, out) in enumerate(zip(lines, outs)):
            out = out or ""
            terms = [k for k, t in g["terms"].items() if re.search(t["en"], src, re.I if k != "kN" else 0)]
            nums = sorted(set(re.findall(r"\d+", src)), key=len, reverse=True)
            miss_s = [k for k in terms if not has_term(out, g["terms"][k], lang, "strict")]
            miss_l = [k for k in terms if not has_term(out, g["terms"][k], lang, "lenient")]
            miss_n = [n for n in nums if not has_number(out, n, lang)]
            total_t += len(terms); total_n += len(nums)
            s_hit += len(terms) - len(miss_s); l_hit += len(terms) - len(miss_l); n_hit += len(nums) - len(miss_n)
            latin_letters += len(re.findall(r"[A-Za-z]", out)); letters += len(re.findall(r"\w", out))
            en_words = [w.lower() for w in re.findall(r"[A-Za-z][A-Za-z\-]+", out)]
            extra = [w for w in en_words if not any(w.startswith(x.split()[0]) for x in GLOSSARY_LATIN)]
            extra_en += extra
            rows.append({"line": i + 1, "terms": terms, "missing_strict": miss_s, "missing_lenient": miss_l,
                         "numbers": nums, "missing_numbers": miss_n, "non_glossary_english": extra})
        report[lang][eng] = {
            "terms_total": total_t, "strict_kept": s_hit, "lenient_kept": l_hit,
            "numbers_total": total_n, "numbers_kept": n_hit,
            "latin_letter_share": round(latin_letters / max(letters, 1), 3),
            "non_glossary_english_words": len(extra_en), "rows": rows}
        r = report[lang][eng]
        print(f"{lang} {eng:17s} strict {s_hit}/{total_t}  lenient {l_hit}/{total_t}  numbers {n_hit}/{total_n}  "
              f"latin {r['latin_letter_share']:.0%}  extra-English words {len(extra_en)}")
json.dump(report, open(os.path.join(OUT, "glossary_report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
