"""Import the user-authored set. Does not execute bundled generators or wrappers."""
from pathlib import Path
import json,re,zipfile,xml.etree.ElementTree as ET,hashlib
ROOT=Path(__file__).resolve().parents[1]
archive=ROOT.parent/'outputs/Icon animation for isometry.zip'
out=ROOT/'assets/isometry'
allowed={'svg','title','g','path','ellipse','circle','animate','animateTransform','metadata','manifest'}
def inspect(s,animated):
 root=ET.fromstring(s)
 assert root.attrib.get('viewBox')=='-65 -65 130 130'
 for e in root.iter():
  tag=e.tag.split('}')[-1];assert tag in allowed,tag
  for k,v in e.attrib.items():
   assert not k.lower().startswith('on')
   assert not k.endswith('href') and 'url(' not in v
   assert not re.search(r'\b(?:NaN|undefined|Infinity)\b',v)
 assert ('<animate' in s)==animated
 return s
with zipfile.ZipFile(archive) as z:
 idx=json.loads(z.read('icons/index.json'));assert idx['count']==len(idx['icons'])==121
 for state in idx['states']:
  for icon in idx['icons']:
   id=icon['id'];assert re.fullmatch('[a-z][a-z0-9_]*',id)
   for mode in ['clean','animated']:
    # The ZIP's animated SVGs were sanitized; the supplied text mirrors retain SMIL.
    source=f'icons/clean/{state}/{id}.svg' if mode=='clean' else f'preview/{state}/{id}.txt'
    s=inspect(z.read(source).decode(),mode=='animated')
    p=out/mode/state/(id+'.svg');p.parent.mkdir(parents=True,exist_ok=True);p.write_text(s)
 (out/'index.json').write_text(json.dumps(idx,indent=2)+'\n')
 for name in ['README.md','CHANGES.md']:(out/name).write_bytes(z.read(name))
 (out/'import-provenance.json').write_text(json.dumps({'archive':archive.name,'sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'count':121,'staticSource':'icons/clean/{state}/{id}.svg','animationSource':'preview/{state}/{id}.txt','reason':'All 484 icons/animated SVG files lack SMIL tags; all 484 preview mirrors preserve the authored animation.','artworkModified':False},indent=2)+'\n')
print('Imported 484 clean + 484 animated SVGs, with all 121 IDs preserved.')
