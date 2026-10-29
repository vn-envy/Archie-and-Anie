"""Score a model-check run (fast track 1.2) against each pack's mapping and synonym lists.

Usage: python3 -I score-model-check.py <workflow-result.json> <out.json>
Reads integrator/modelcheck-key-<pack>.json (neutral copy -> pack file -> shape) and the pack's synonyms.json.
A guess is an exact hit when, after folding, it equals a synonym (D7). It is a candidate for the integrator's
adjudication when a synonym appears inside it as whole words (the head-noun rule of 23 Oct); the integrator rules
on candidates by hand. Class words alone never hit.
"""
import json, re, sys
from collections import defaultdict

SP = '/tmp/claude-0/-home-user-Archie-and-Anie/637e614a-5bfe-5856-b671-758feab3ad7c/scratchpad'
res_path, out_path = sys.argv[1], sys.argv[2]
raw = json.load(open(res_path))
res = raw.get('result', raw)
if isinstance(res, str):
    res = json.loads(res)

def fold(s):
    s = s.lower().replace('₂', '2')
    s = re.sub(r'[^a-z0-9 ]+', ' ', s)
    s = re.sub(r'\b(a|an|the|of|with|on|in|some|its)\b', ' ', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return re.sub(r's\b', '', s) if len(s) > 3 else s

keys, syns = {}, {}
table = defaultdict(lambda: {'64': [], '32': []})
for r in res['results']:
    pack = r['round']
    if pack not in keys:
        keys[pack] = json.load(open(f'{SP}/integrator/modelcheck-key-{pack}.json'))
        syns[pack] = json.load(open(f'{SP}/streams/Bb-specs/modelcheck/{pack}/synonyms.json'))
    k = keys[pack]
    paths = [p for p, v in k['keymap'].items() if v['size'] == r['size']]
    # The workflow numbered pictures by their index in the args list, which is the keymap's insertion order per size.
    by_index = {i + 1: p for i, p in enumerate(paths)}
    for a in r['answers']:
        p = by_index.get(a['n'])
        if not p:
            continue
        orig = k['keymap'][p]['orig']
        name = k['mapping']['sizes'][r['size']][orig]['name']
        table[(pack, name)][r['size']].append(a['guess'])

out = []
for (pack, name), g in sorted(table.items()):
    s = syns[pack]
    words = [fold(w) for w in s['items'].get(name, {}).get('synonyms', [])]
    shared = {fold(w) for w in s.get('sharedClass', [])}
    row = {'pack': pack, 'name': name}
    for size in ('64', '32'):
        exact, cand = 0, []
        for guess in g[size]:
            f = fold(guess)
            if f in words:
                exact += 1
            elif any(re.search(r'\b' + re.escape(w) + r'\b', f) for w in words if w not in shared):
                cand.append(guess)
        row[size] = {'n': len(g[size]), 'exact': exact, 'candidates': cand, 'guesses': g[size]}
    out.append(row)
json.dump(out, open(out_path, 'w'), indent=1)
for row in out:
    print(f"{row['pack']:5} {row['name']:16} 64: {row['64']['exact']}+{len(row['64']['candidates'])}?/{row['64']['n']}  32: {row['32']['exact']}+{len(row['32']['candidates'])}?/{row['32']['n']}")
