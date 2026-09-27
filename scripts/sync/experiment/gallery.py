"""Portable local before/after viewer. Does not host or publish benchmark results."""
import json
import sys
from pathlib import Path

root = Path(sys.argv[1] if len(sys.argv) > 1 else '../outputs/sync-semantic-2026-09-27')
phase = sys.argv[2] if len(sys.argv) > 2 else 'main'
run = root / 'runs' / phase
manifest = json.loads((run / 'manifest.json').read_text())
rows = []
reviews = {}
review_dir = root / 'reviews' / phase
if review_dir.exists():
    for f in review_dir.glob('*.json'):
        for x in json.loads(f.read_text()).get('samples', []):
            reviews[x['sample']] = x
by_result = {}
map_file = root / f'blind-map-{phase}.json'
if map_file.exists():
    for m in json.loads(map_file.read_text()):
        if m['sample'] in reviews:
            for rid in m['ids']:
                by_result[rid] = reviews[m['sample']]

for entry in manifest['cases']:
    fixture = json.loads((run / 'cases' / (entry['id'] + '.json')).read_text())
    row = {'id': entry['id'], 'repository': entry['repository'], 'scope': fixture['state']['scope'],
           'title': fixture['state']['project']['architecture']['title'], 'split': entry['split'],
           'source': fixture['url'], 'expected': fixture['expected'], 'providers': {}}
    for provider in ['luna', 'deepseek']:
        path = run / f"{entry['id']}--{provider}--1.json"
        if not path.exists():
            continue
        result = json.loads(path.read_text())
        stem = f"exports/{phase}/{result['id']}"
        kinds = [kind for kind in ['before', 'draft', 'retained'] if (root / f'{stem}--{kind}.html').exists()]
        row['providers'][provider] = {'status': result['status'], 'reason': result.get('reason', ''),
            'answer': result.get('answer'), 'stem': stem, 'kinds': kinds,
            'cost': result['standalonePipelineCostUsd'], 'seconds': result['standaloneLatencyMs'] / 1000,
            'independentReview': by_result.get(result['id']), 'checks': result.get('verification', {}).get('checks', []) if result.get('verification') else []}
    rows.append(row)
data = json.dumps(rows, ensure_ascii=False).replace('</', '<\\/')
html = r'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Archie & Anie · Diff experiment</title><style>
*{box-sizing:border-box}body{margin:0;background:#101217;color:#e7e9ef;font:15px/1.5 system-ui,sans-serif}main{max-width:1500px;margin:auto;padding:32px}h1{font:36px/1.15 Georgia,serif;margin:8px 0 16px}h2{font-size:18px}p{max-width:920px;color:#aeb4c2}.eyebrow{color:#b8a3ff;font-size:12px;letter-spacing:.12em;text-transform:uppercase}.controls{display:flex;gap:12px;flex-wrap:wrap;margin:24px 0}select,button,a.button{border:1px solid #3a3f4e;background:#1b1f28;color:inherit;border-radius:8px;padding:10px 14px;font:inherit}select{max-width:100%}.frames{display:grid;grid-template-columns:1fr 1fr;gap:20px}.panel{min-width:0}.panel>header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:8px 0}.panel>header b{font-size:14px}iframe{width:100%;height:570px;border:1px solid #303645;border-radius:12px;background:#141820}.status{color:#c4b8ff}.metrics{display:flex;flex-wrap:wrap;gap:24px;color:#aeb4c2;margin:14px 0}.downloads{display:flex;gap:12px;flex-wrap:wrap}a{color:#bdb0ff}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.6 ui-monospace,monospace;background:#191d25;padding:20px;border-radius:10px}summary{cursor:pointer;padding:14px 0}li{margin:8px 0}.warning{color:#e7c27a}footer{margin:40px 0;color:#949bad;font-size:13px}@media(max-width:820px){main{padding:18px}.frames{grid-template-columns:1fr}iframe{height:440px}h1{font-size:28px}}@media(prefers-reduced-motion:no-preference){button,select,a{transition:background .15s ease-out}button:hover,select:hover{background:#272d3b}}
</style><main><div class="eyebrow">Local research · Production unchanged</div><h1>What changed in the code?<br>What should change in the diagram?</h1>
<p>Fifty source-backed changes, two extractors, and the same TypeSafe checks. This viewer shows the first repeat for each provider. The report and raw records include all three repeats. Baselines are manually scoped; this is not a test of automatic whole-repository discovery.</p>
<div class="controls"><select id="case" aria-label="Source change"></select><select id="provider" aria-label="Extractor"><option value="luna">GPT-6 Luna</option><option value="deepseek">DeepSeek</option></select><select id="view" aria-label="Candidate or retained diagram"><option value="draft">Proposed draft</option><option value="retained">Retained diagram after checks</option></select></div>
<h2 id="title"></h2><p id="scope"></p><a id="source" target="_blank" rel="noreferrer">Inspect the pinned source change ↗</a><div class="metrics" id="metrics"></div><p id="decision"></p>
<div class="frames"><section class="panel"><header><b>Before · Accepted baseline</b></header><iframe id="before" title="Accepted before diagram"></iframe></section><section class="panel"><header><b id="after-label">Proposed draft</b><span class="status" id="status"></span></header><iframe id="after" title="Proposed or retained after diagram"></iframe></section></div>
<p class="warning" id="warning"></p><div class="downloads" id="downloads"></div>
<details><summary>Expected effects and source evidence</summary><pre id="expected"></pre></details><details><summary>Generated operations</summary><pre id="operations"></pre></details><details><summary>Atomic semantic checks</summary><pre id="checks"></pre></details>
<footer>Model-assisted source reviews, not human certification or a proof of correctness. A cleared check is a model verdict; consult the independent report before drawing accuracy conclusions. No production diagram was updated.</footer></main>
<script>const rows=__DATA__;const $=id=>document.getElementById(id);rows.forEach((r,i)=>{let o=document.createElement('option');o.value=i;o.textContent=r.repository+' · '+r.id;$('case').append(o)});
function show(){let r=rows[+$('case').value],p=r.providers[$('provider').value],kind=$('view').value;$('title').textContent=r.title;$('scope').textContent=r.scope;$('source').href=r.source;$('metrics').textContent=r.split+' · Trial 1 · Pipeline cost $'+p.cost.toFixed(6)+' · '+p.seconds.toFixed(2)+'s';$('status').textContent='Gate: '+p.status+' · Review: '+(p.independentReview?.outcome||'pending');$('decision').textContent=(p.reason||p.answer?.reason||'No model result')+(p.independentReview?' Independent review: '+p.independentReview.reason:'');$('before').src=p.stem+'--before.html';let actual=p.kinds.includes(kind)?kind:'retained';$('after').src=p.stem+'--'+actual+'.html';$('after-label').textContent=actual==='draft'?'Proposed draft':'Retained after checks';$('warning').textContent=actual==='draft'?'A draft can contain mistakes. It is shown for evaluation, including proposals held by the checks.':p.status==='cleared'||p.status==='unchanged'?'This candidate passed the experimental checks; the independent review may still find errors.':'The original diagram was retained because this result did not clear the checks.';$('expected').textContent=JSON.stringify(r.expected,null,2);$('operations').textContent=JSON.stringify(p.answer,null,2);$('checks').textContent=JSON.stringify(p.checks,null,2);$('downloads').replaceChildren();for(let [ext,label] of [['svg','SVG'],['html','Animated HTML'],['archie.json','Editable project']]){let a=document.createElement('a');a.href=p.stem+'--'+actual+'.'+ext;a.download='';a.className='button';a.textContent='Download '+label;$('downloads').append(a)}}
['case','provider','view'].forEach(id=>$(id).addEventListener('change',show));show();</script></html>'''
(root / 'index.html').write_text(html.replace('__DATA__', data))
print(json.dumps({'gallery': str(root / 'index.html'), 'cases': len(rows), 'phase': phase}))
