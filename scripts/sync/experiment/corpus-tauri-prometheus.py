"""Read-only public GitHub source collector; never imports or executes fetched code.

Writes only the sibling outputs/sync-semantic-2026-09-27/corpus/tauri-prometheus
archive. Gold descriptions are authored separately after reading pinned source.
No credentials, provider APIs or model output are used.
"""
from __future__ import annotations

import concurrent.futures
import hashlib
import json
from pathlib import Path
import sys
import time
import urllib.parse
import urllib.request

APP = Path(__file__).resolve().parents[3]
OUT = APP.parent / 'outputs/sync-semantic-2026-09-27/corpus/tauri-prometheus'
REPOS = {'tauri': 'tauri-apps/tauri', 'prometheus': 'prometheus/prometheus'}


def get(url: str) -> bytes:
    assert urllib.parse.urlparse(url).hostname in {'api.github.com', 'raw.githubusercontent.com'}
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Codex-public-semantic-corpus', 'Accept': 'application/vnd.github+json'})
            with urllib.request.urlopen(req, timeout=45) as response:
                return response.read()
        except Exception:
            if attempt == 2:
                raise
            time.sleep(1 + attempt)
    raise AssertionError('unreachable')


def save(path: Path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n')


def listing(key: str, page: int = 1):
    path = OUT / 'research' / f'{key}-commits-{page}.json'
    if not path.exists():
        save(path, json.loads(get(f'https://api.github.com/repos/{REPOS[key]}/commits?per_page=100&page={page}')))
    values = json.loads(path.read_text())
    for v in values:
        print(v['sha'], v['commit']['message'].splitlines()[0])


def detail(key: str, sha: str, verbose: bool = True):
    assert len(sha) == 40 and all(c in '0123456789abcdef' for c in sha)
    path = OUT / 'research' / f'{key}-{sha}.json'
    if not path.exists():
        value = json.loads(get(f'https://api.github.com/repos/{REPOS[key]}/commits/{sha}?per_page=100'))
        save(path, value)
    value = json.loads(path.read_text())
    if verbose:
        print(json.dumps({'sha': value['sha'], 'parent': value['parents'][0]['sha'], 'title': value['commit']['message'].splitlines()[0], 'files': [{'path': f['filename'], 'status': f['status'], 'changes': f['changes'], 'patch': f.get('patch')} for f in value['files']]}, indent=2))
    return value


def snapshot(key: str, sha: str):
    meta = json.loads((OUT / 'research' / f'{key}-{sha}.json').read_text())
    files = meta['files']
    assert 0 < len(files) <= 40, 'outside 40-file corpus cap'
    base = meta['parents'][0]['sha']
    dest = OUT / 'snapshots' / f'{key}-{sha[:12]}'

    def download(item):
        path = item['filename']
        assert not path.startswith('/') and '..' not in Path(path).parts
        result = {'path': path, 'status': item['status'], 'patch': item.get('patch', '')}
        if item.get('previous_filename'):
            result['previousPath'] = item['previous_filename']
        for side, ref in [('before', base), ('after', sha)]:
            spath = item.get('previous_filename', path) if side == 'before' else path
            if (side == 'before' and item['status'] == 'added') or (side == 'after' and item['status'] == 'removed'):
                result[side] = ''
                continue
            local = dest / side / spath
            if not local.exists():
                content = get(f'https://raw.githubusercontent.com/{REPOS[key]}/{ref}/{urllib.parse.quote(spath)}')
                content.decode('utf-8')
                local.parent.mkdir(parents=True, exist_ok=True)
                local.write_bytes(content)
            result[side] = local.read_bytes().decode('utf-8')
        return result

    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        changed = list(pool.map(download, files))
    size = sum(len(f['before'].encode()) + len(f['after'].encode()) for f in changed)
    assert size <= 2_000_000, f'outside 2MB source cap: {size}'
    bundle = {'repository': REPOS[key], 'base': base, 'head': sha, 'ancestor': True, 'complete': True, 'files': changed}
    save(dest / 'bundle.json', bundle)
    save(dest / 'provenance.json', {
        'comparisonKind': 'adjacent_first_parent_commit',
        'commitUrl': meta['html_url'],
        'base': base, 'head': sha,
        'firstParentVerifiedFrom': f'https://api.github.com/repos/{REPOS[key]}/commits/{sha}?per_page=100',
        'fullChangedFileListing': [{k: f[k] for k in ['filename', 'status', 'sha', 'additions', 'deletions', 'changes', 'previous_filename'] if k in f} for f in files],
        'sourceBytes': size,
        'note': 'Every changed file and both existing revisions are included; this is the entire first-parent commit delta, not necessarily an entire pull request.',
        'hashes': [{'path': f['path'], 'beforeSha256': hashlib.sha256(f['before'].encode()).hexdigest(), 'afterSha256': hashlib.sha256(f['after'].encode()).hexdigest()} for f in changed],
    })
    print(f'{key} {sha} snapshot: {len(files)} files, {size} bytes')


def context(key: str, sha: str, path: str):
    meta = json.loads((OUT / 'research' / f'{key}-{sha}.json').read_text())
    assert path not in {f['filename'] for f in meta['files']}, 'changed files already included in bundle'
    dest = OUT / 'snapshots' / f'{key}-{sha[:12]}'
    row = {'path': path}
    for side, ref in [('before', meta['parents'][0]['sha']), ('after', sha)]:
        content = get(f'https://raw.githubusercontent.com/{REPOS[key]}/{ref}/{urllib.parse.quote(path)}')
        row[side] = content.decode('utf-8')
        local = dest / side / path
        local.parent.mkdir(parents=True, exist_ok=True)
        local.write_bytes(content)
    current = json.loads((dest / 'context.json').read_text()) if (dest / 'context.json').exists() else []
    current = [x for x in current if x['path'] != path] + [row]
    save(dest / 'context.json', current)
    print(f'{key} context {path}: {len(row["before"]) + len(row["after"])} chars')


if __name__ == '__main__':
    command, key, *args = sys.argv[1:]
    assert key in REPOS
    if command == 'list':
        listing(key, int(args[0]) if args else 1)
    elif command == 'detail':
        detail(key, args[0])
    elif command == 'batch-detail':
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            values = list(pool.map(lambda sha: detail(key, sha, False), args))
        for value in values:
            print(json.dumps({'sha': value['sha'], 'title': value['commit']['message'].splitlines()[0], 'files': [{'path': f['filename'], 'status': f['status'], 'changes': f['changes']} for f in value['files']]}))
    elif command == 'snapshot':
        snapshot(key, args[0])
    elif command == 'batch-snapshot':
        for sha in args:
            try:
                snapshot(key, sha)
            except Exception as error:
                print(f'REJECTED {key} {sha}: {error}', flush=True)
    elif command == 'context':
        context(key, args[0], args[1])
    else:
        raise ValueError(command)
