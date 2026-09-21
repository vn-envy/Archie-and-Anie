"""Copy only catalogue deliverables, excluding internal checks and historical screenshots."""
from pathlib import Path
import shutil,zipfile
ROOT=Path(__file__).resolve().parents[1];src=ROOT.parent/'outputs/isometry-library';dest=ROOT/'public/icon-library'
for directory in ['svg','animated','png']:shutil.copytree(src/directory,dest/directory,dirs_exist_ok=True)
for name in ['index.html','catalogue.css','catalogue.js','catalog.json','index.json','recipes.json','guidance.json','REGISTRY.md','README.md','import-provenance.json']:shutil.copy2(src/name,dest/name)
# Old public QA artefacts are not part of the component catalogue.
for name in ['live-studio.png','integration-animated.html','gallery-dark.png','browser-validation.json','gallery-light.png','integration-static.svg','validation.json','diagram-integration.png']:
 (dest/name).unlink(missing_ok=True)
with zipfile.ZipFile(ROOT/'public/archie-anie-icon-library.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in dest.rglob('*'):
  if p.is_file():z.write(p,p.relative_to(ROOT/'public'))
 for p in (ROOT/'public/brand').iterdir():
  if p.is_file():z.write(p,p.relative_to(ROOT/'public'))
 z.write(ROOT/'public/favicon.svg','favicon.svg')
print('Catalogue and brand download package refreshed.')
