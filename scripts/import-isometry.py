"""Sept 193-icon import; fails on the 385-icon library with Error: analogy; kept for provenance.
The library is now the 385-icon archie-anie-v3 import (assets/isometry/import-provenance.json). These scripts expect
every index entry to have generator source, and analogy is the first that has none. Do not run it on this library: it
would overwrite index.json, README.md, CHANGES.md and REGISTRY.md with the September archive's. See
assets/isometry/README.md.

Import the reviewed 193-component archive; recover loops in a capability-free JS context.
Usage: python3 scripts/import-isometry.py /absolute/path/to/archive.zip
Review any changed generator source before importing a future archive.
"""
from pathlib import Path
import sys,json,re,zipfile,hashlib,subprocess
ROOT=Path(__file__).resolve().parents[1]
archive=Path(sys.argv[1]) if len(sys.argv)>1 else Path.home()/'Downloads/Icon animation for isometry.zip'
out=ROOT/'assets/isometry';prefix='dist/isometric-icon-set/'
source_files=['isogen.js','icons-v7-arch.js','icons-v7-frontend.js','icons-v7-ai.js','icons-v7b-redesign.js','icons-v8-future.js','icons-v9-business.js','icons-v9-growth-org-cognition.js']
with zipfile.ZipFile(archive) as z:
 idx=json.loads(z.read(prefix+'icons/index.json'));assert idx['count']==len(idx['icons'])==193
 assert idx['states']==['light','dark','light-active','dark-active']
 # Only source byte-for-byte identical to the reviewed snapshot may execute.
 for name in source_files:
  assert z.read(prefix+'tools/'+name)==(out/'source'/name).read_bytes(),f'Review changed source before importing: {name}'
 idx['groups']=['architecture','frontend','process','ai','training','agentic','finance','operations','growth','org','cognition']
 for state in idx['states']:
  for icon in idx['icons']:
   id=icon['id'];assert re.fullmatch('[a-z][a-z0-9_]*',id)
   p=out/'clean'/state/(id+'.svg');p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(z.read(prefix+f'icons/clean/{state}/{id}.svg'))
 (out/'index.json').write_text(json.dumps(idx,indent=2)+'\n')
 for name in ['README.md','CHANGES.md','REGISTRY.md']:(out/name).write_bytes(z.read(prefix+name))
 entries={};ids={i['id'] for i in idx['icons']}
 for line in (out/'REGISTRY.md').read_text().splitlines():
  cols=[c.strip() for c in line.split('|')[1:-1]]
  if len(cols)==4 and cols[0] in ids:entries[cols[0]]={'object':cols[1],'useWhen':cols[2],'distinguish':cols[3]}
 assert set(entries)==ids
 (out/'guidance.json').write_text(json.dumps(entries,indent=2,ensure_ascii=False)+'\n')
 (out/'import-provenance.json').write_text(json.dumps({'source':archive.name,'sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'count':193,'animationRecovery':'Regenerated from the reviewed included source; every clean variant must match the supplied SVG geometry. Exported animated SVGs were flattened.','groups':'Derived from entries; the supplied top-level groups omitted five new categories.'},indent=2)+'\n')
subprocess.run(['node','scripts/recover-isometry-loops.mjs'],cwd=ROOT,check=True)
subprocess.run([sys.executable,'scripts/validate-isometry-recovery.py'],cwd=ROOT,check=True)
