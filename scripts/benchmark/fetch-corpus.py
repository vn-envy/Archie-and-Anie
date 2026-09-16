import urllib.request,json,pathlib,hashlib
repos=[('deno','Deno','denoland/deno','685eb3b4b4ffaf2770480b8a99021e8b03292786','doc/architecture.md'),('tauri','Tauri','tauri-apps/tauri','0a28d9b7644d2ecf0fa6613f35a8a7aa8b2ea3eb','ARCHITECTURE.md'),('rust-analyzer','rust-analyzer','rust-lang/rust-analyzer','fa88768e772857f332bc8383e3a1c5a4212f9a6e','docs/book/src/contributing/architecture.md'),('lettuce','Lettuce','redis/lettuce','f50f6671dd60da5021312b3f298bc5091f6dff29','.agents/docs/architecture.md'),('prometheus','Prometheus','prometheus/prometheus','50461b669f0be3a9f0b31a94f72cde8e98f2779f','documentation/internal_architecture.md')]
manifest=[]
for id,name,repo,sha,path in repos:
 url=f'https://raw.githubusercontent.com/{repo}/{sha}/{path}'
 content=urllib.request.urlopen(url).read()
 pathlib.Path(f'public/examples/{id}.md').write_bytes(content)
 manifest.append(dict(id=id,name=name,repo=repo,commit=sha,path=path,source=f'https://github.com/{repo}/blob/{sha}/{path}',sha256=hashlib.sha256(content).hexdigest(),bytes=len(content)))
 print(id,len(content))
pathlib.Path('scripts/benchmark/corpus.json').write_text(json.dumps(manifest,indent=2)+'\n')
