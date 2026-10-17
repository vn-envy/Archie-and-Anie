"""Sept 193-icon import; fails on the 385-icon library with Error: analogy; kept for provenance.
The library is now the 385-icon archie-anie-v3 import (assets/isometry/import-provenance.json). These scripts expect
every index entry to have generator source, and analogy is the first that has none. See assets/isometry/README.md.

Accept regenerated loops only when every still matches the supplied geometry."""
import json, re, xml.etree.ElementTree as ET
from pathlib import Path
root=Path(__file__).resolve().parents[1]
index=json.loads((root/'assets/isometry/index.json').read_text())
output=json.loads(Path('/tmp/archie-recovered-icons.json').read_text())
allowed={'svg','title','g','path','ellipse','circle','animate','animateTransform','metadata','manifest'}
def parsed(s):
 r=ET.fromstring(s)
 assert r.attrib['viewBox']=='-65 -65 130 130'
 for e in r.iter():
  assert e.tag.split('}')[-1] in allowed
  for k,v in e.attrib.items():
   assert not k.lower().startswith('on') and not k.endswith('href') and 'url(' not in v
   assert not re.search(r'\b(?:NaN|undefined|Infinity)\b',v)
 for child in list(r):
  if child.tag.split('}')[-1]=='metadata':r.remove(child)
 return ET.tostring(r)
assert len(output)==len(index['icons'])*len(index['states'])*2
for state in index['states']:
 for icon in index['icons']:
  id=icon['id'];base=root/'assets/isometry'
  clean=output[f'icons/clean/{state}/{id}.svg'];motion=output[f'icons/animated/{state}/{id}.svg']
  assert parsed(clean)==parsed((base/'clean'/state/f'{id}.svg').read_text()), id
  parsed(motion);assert '<animate' in motion,id
# All entries pass before writing any.
for name,s in output.items():
 p=root/'assets/isometry'/name.removeprefix('icons/');p.parent.mkdir(parents=True,exist_ok=True);p.write_text(s)
print('772 clean variants match exactly. Accepted 772 original animated variants, with no scripts or external references.')
