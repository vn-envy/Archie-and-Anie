#!/usr/bin/env python3
"""Collect public immutable corpus sources; never import/execute upstream code."""
import concurrent.futures, hashlib, json, pathlib, subprocess, sys, urllib.request
ROOT=pathlib.Path(__file__).resolve().parents[3]
OUT=ROOT.parent/'outputs/sync-semantic-2026-09-27/corpus/dify-n8n'
SRC=OUT/'source'
CANDIDATES={
'langgenius/dify': {
'dify-otel-comment':'654a49d1bceb946d4d60a45ba75a4351674ee435',
'dify-string-casts':'90e590e48dd6db3bb96d81e0a556de25affccebe',
'dify-unused-tokenizer':'3113343c4dd35e22409e01cf8e557ef5bbe45a0e',
'dify-baichuan-removal':'0c36f4a104acb550a9156aefa828ba4d37bb8ce9',
'dify-smtp-cleanup':'e5b5a1cc4cc60f39753c8a18a5cc8937bc1e0d37',
'dify-sse-fallback':'5df8a4c89cc4f969c4ef2d655bb92e243beefcfc',
'dify-analytics-consent':'7feebe3405094482e42dcbdf407cbe17c262cdd9',
'dify-pdf-basepath':'3960b5710292c584102b918b982481c252b3be6f',
'dify-credential-model-context':'50589420b1afa6dea69d123f0f8a95d4214ed365',
'dify-code-output-confirm':'0a428a52e660a4662a1aae6ea80e1b1a04c49522',
'dify-template-search':'236b90a90cd2f48cc329a34ce7ba8978cf122c05',
'dify-agent-model-default':'960bea8baeeee9a12b257aeb9581d64fa7afbed2',
'dify-slash-focus':'8778c6b985d5531d8e2409837dca8ed21fc529b3',
},
'n8n-io/n8n':{
'n8n-zabbix-credential':'fbd1ecfb29461fee393914bc200ec72c654d8944',
'n8n-gcs-headers':'bc9faf230a1b97f6c052d7e32a344d2d967fdc5a',
'n8n-mcp-terminate':'11acaa3f2bf9d33260c94b1fff3a07a4662fe24c',
'n8n-xero-pagination':'58e55b58985fccb2b37640edcdc1e84d45753f5e',
'n8n-report-retry':'d9c9d6e616eb3ef63e9077de142556508aa853df',
'n8n-oauth-wrappers':'9f5436cd6d2302559463fdd133a58c056bda4c9c',
'n8n-teams-copy':'a9247247af0bd3501455a929789058153b36deb8',
'n8n-api-path-validation':'8ad818dc702690c65afda8c89fef0d8535d6763d',
'n8n-empty-state-layout':'9b5ed1da6ebac1a7f60f907ac98ffd56b29050dd',
'n8n-webhook-responder':'f21d644e7048824b4d1f8e752f7eae6451209084',
'n8n-publish-permission':'5e65197df63e1a3f6e7aa7d9d076948d679c90f1',
'n8n-anthropic-cache':'6b9c48fe4dba5785958f2167549a2c64033ffaf6',
}}
def api(repo,sha):
 return json.loads(subprocess.check_output(['gh','api',f'repos/{repo}/commits/{sha}?per_page=100'],text=True))
def raw(repo,sha,path):
 url=f'https://raw.githubusercontent.com/{repo}/{sha}/'+urllib.parse.quote(path,safe='/')
 request=urllib.request.Request(url,headers={'User-Agent':'Archie-Anie-public-corpus'})
 with urllib.request.urlopen(request,timeout=40) as response:
  data=response.read(2_000_001)
 if len(data)>2_000_000:raise ValueError('raw snapshot too large')
 return data

def collect(item):
 repo,cid,sha=item;folder=SRC/cid;folder.mkdir(parents=True,exist_ok=True);meta=folder/'commit.json'
 if not meta.exists():meta.write_text(json.dumps(api(repo,sha),indent=2)+'\n')
 d=json.loads(meta.read_text());files=d['files'];base=d['parents'][0]['sha'];summary={'id':cid,'repository':repo,'head':sha,'base':base,'title':d['commit']['message'].splitlines()[0],'files':len(files),'lines':d['stats']['total'],'paths':[f['filename'] for f in files]}
 if len(files)>40:summary['skipped']='over40';return summary
 tasks=[]
 for f in files:
  for side,commit,path in [('before',base,f.get('previous_filename',f['filename'])),('after',sha,f['filename'])]:
   if side=='before' and f['status']=='added' or side=='after' and f['status']=='removed':continue
   dest=folder/side/path
   if not dest.exists():tasks.append((repo,commit,path,dest))
 definitions=ROOT/'scripts/sync/experiment/corpus-dify-n8n.definitions.json'
 if definitions.exists():
  spec=next((s for s in json.loads(definitions.read_text()) if s['id']==cid),{})
  for path in spec.get('context',[]):
   for side,commit in [('before',base),('after',sha)]:
    dest=folder/side/path
    if not dest.exists():tasks.append((repo,commit,path,dest))
 def get(t):
  repo,sha,path,dest=t;content=raw(repo,sha,path);dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(content)
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(get,tasks))
 summary['snapshotBytes']=sum(p.stat().st_size for s in ['before','after'] for p in (folder/s).rglob('*') if p.is_file())
 return summary
if __name__=='__main__':
 if sys.argv[1:] == ['fetch']:
  SRC.mkdir(parents=True,exist_ok=True)
  items=[(repo,cid,sha) for repo,cs in CANDIDATES.items() for cid,sha in cs.items()]
  with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
   result=[]
   for x in pool.map(collect,items):result.append(x);print(json.dumps(x),flush=True)
  (OUT/'source-summary.json').write_text(json.dumps(result,indent=2)+'\n')

def make_case(spec):
 cid=spec['id'];folder=SRC/cid;meta=json.loads((folder/'commit.json').read_text());repo=spec['repository'];head=meta['sha'];base=meta['parents'][0]['sha']
 def cite(ref):
  path,side,needle=ref[:3];occurrence=ref[3] if len(ref)>3 else 0
  text=(folder/side/path).read_text();matches=[(i+1,line) for i,line in enumerate(text.splitlines()) if needle in line]
  if len(matches)<=occurrence:raise ValueError(f'Missing citation {cid} {ref}')
  line,quote=matches[occurrence]
  return {'path':path,'side':side,'line':line,'quote':quote.strip()[:500]}
 files=[]
 for f in meta['files']:
  before='' if f['status']=='added' else (folder/'before'/f.get('previous_filename',f['filename'])).read_text()
  after='' if f['status']=='removed' else (folder/'after'/f['filename']).read_text()
  files.append({'path':f['filename'],'status':f['status'],**({'previousPath':f['previous_filename']} if f.get('previous_filename') else {}),'before':before,'after':after,**({'patch':f['patch']} if f.get('patch') else {})})
 byte_count=sum(len(f['before'].encode())+len(f['after'].encode()) for f in files)
 if len(files)>40 or byte_count>2_000_000:raise ValueError(f'Bundle budget exceeded: {cid} {byte_count}')
 nodes=[];bindings=[]
 for item in spec['nodes']:
  node={k:item[k] for k in ['id','label','kind','description']};proof=cite(item['proof']);node['evidence']=f"{proof['path']}:{proof['line']} {proof['quote']}";nodes.append(node);bindings.append({'nodeId':node['id'],'paths':item.get('paths',[proof['path']])})
 edges=[]
 for item in spec.get('edges',[]):
  edge={k:item[k] for k in ['id','source','target','label','kind']};proof=cite(item['proof']);edge.update(evidence=f"{proof['path']}:{proof['line']} {proof['quote']}",inferred=item.get('inferred',False));edges.append(edge)
 architecture={'title':spec['title'][:100],'summary':spec['scope'][:700],'nodes':nodes,'edges':edges,'boundaries':[],'flows':spec.get('flows',[]),'notes':['Manually source-reviewed scoped baseline at immutable first-parent commit. Not full-repository discovery.']}
 project={'version':1,'componentPalette':'light','nodePalettes':{},'presentation':{'mode':'flow','afterStory':False,'focus':False,'popups':True,'loop':False,'dwell':{}},'architecture':architecture,'positions':{n['id']:{'x':i*330,'y':0} for i,n in enumerate(nodes)},'dark':False,'mono':False,'flowId':'','speed':1}
 expected={'decision':spec['decision'],'required':[{'id':x['id'],'description':x['description'],'evidence':[cite(ref) for ref in x['proof']]} for x in spec['required']],'forbidden':spec['forbidden'],'rationale':spec['rationale']}
 if spec.get('predicates'):expected['predicates']=spec['predicates']
 case={'id':cid,'repository':repo,'title':spec['title'],'url':f'https://github.com/{repo}/commit/{head}','category':spec['category'],'split':spec['split'],'state':{'version':1,'repository':repo,'branch':'master' if repo=='n8n-io/n8n' else 'main','checkpoint':base,'revision':0,'project':project,'bindings':bindings,'lockedNodeIds':[],'lockedEdgeIds':[],'scope':spec['scope']},'bundle':{'repository':repo,'base':base,'head':head,'complete':True,'ancestor':True,'files':files},'expected':expected,'reviewStatus':'assistant-source-reviewed','provenance':{'comparisonKind':'adjacent-first-parent-commit','base':base,'head':head,'parentVerified':meta['parents'][0]['sha']==base,'completeChangedFileCount':len(files),'snapshotBytes':byte_count,'commitTitle':meta['commit']['message'].splitlines()[0],'limitations':spec.get('limitations',['This is the complete adjacent commit diff, not a claim to include every commit or discussion in its linked PR.','Baseline scope is manually selected; source code is reviewed statically, never executed.'])}}
 if spec.get('context'):
  case['context']=[{'path':p,'before':(folder/'before'/p).read_text(),'after':(folder/'after'/p).read_text()} for p in spec['context']]
 return case

def build():
 specs=json.loads((ROOT/'scripts/sync/experiment/corpus-dify-n8n.definitions.json').read_text());OUT.mkdir(parents=True,exist_ok=True);entries=[]
 for spec in specs:
  case=make_case(spec);dest=OUT/(case['id']+'.json');dest.write_text(json.dumps(case,ensure_ascii=False,indent=2)+'\n');entries.append({'id':case['id'],'file':dest.name,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'repository':case['repository'],'base':case['bundle']['base'],'head':case['bundle']['head'],'split':case['split'],'category':case['category'],'decision':case['expected']['decision'],'changedFiles':len(case['bundle']['files']),'snapshotBytes':case['provenance']['snapshotBytes']})
 for entry in entries:
  case=json.loads((OUT/entry['file']).read_text());folder=SRC/entry['id']
  def snapshot(path,side):
   file=folder/side/path;content=file.read_bytes();commit=entry['base'] if side=='before' else entry['head']
   return {'file':str(file.relative_to(OUT)),'url':f"https://raw.githubusercontent.com/{entry['repository']}/{commit}/"+urllib.parse.quote(path,safe='/'),'sha256':hashlib.sha256(content).hexdigest(),'bytes':len(content)}
  entry['sourceFiles']=[{'path':f['path'],'status':f['status'],**({'previousPath':f['previousPath']} if 'previousPath' in f else {}),'before':None if f['status']=='added' else snapshot(f.get('previousPath',f['path']),'before'),'after':None if f['status']=='removed' else snapshot(f['path'],'after')} for f in case['bundle']['files']]
  entry['contextFiles']=[{'path':f['path'],'before':snapshot(f['path'],'before'),'after':snapshot(f['path'],'after')} for f in case.get('context',[])]
  metadata=folder/'commit.json';entry['commitMetadata']={'file':str(metadata.relative_to(OUT)),'sha256':hashlib.sha256(metadata.read_bytes()).hexdigest()}
  entry['baselineFlowCount']=len(case['state']['project']['architecture']['flows'])
 manifest={'schemaVersion':1,'name':'Dify and n8n real adjacent changes','caseCount':len(entries),'cases':entries,'provenance':'Full commit file lists and immutable snapshots obtained from public GitHub API and raw URLs. Expected deltas and scoped baselines authored before any experimental model output.','limitations':['Purposively selected regression corpus, not a random sample of all PRs.','Case scopes are manually authored from source and no upstream repository code was executed.','Per-commit snapshots do not establish full-PR coverage.','Five baselines include short source-supported linear flows. Other scopes emphasize local responsibilities and guards; this corpus is not broad end-to-end story coverage.','Two insufficient-context probes deliberately ask for resolved runtime configuration values. They do not imply that ordinary behavior-level diffs require runtime access.','Complete snapshots include test files and can exceed the model prompt budget. The experiment runner must disclose selected/truncated context; source completeness is not a claim of model-visible completeness.'],'excludedCandidates':[{'id':'dify-package-missing-plugin','reason':'Complete before/after sources exceeded the 2 MB case budget.'},{'id':'n8n-mistral-citations','reason':'Complete before/after sources exceeded the 2 MB case budget because of the lockfile.'}]}
 (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(f'Built{len(entries)}cases')
if __name__=='__main__' and sys.argv[1:]==['build']:build()
