"""Build reproducible MV3 archives from an explicit list of shared runtime files."""
import argparse
import io
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
import sys
sys.dont_write_bytecode = True
from fingerprint_files import package_files
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'extension'
FILES = """company.js providers.js review.js additions.js assistant.js catalog.js icon.png logo.svg options.html options.js platform.js
popup.html popup.js reports.js scan.js settings.js signals.js style.css worker.js""".split() + package_files()
HOSTS = ['https://api.openai.com/*', 'https://generativelanguage.googleapis.com/*', 'https://api.groq.com/*', 'https://api.deepseek.com/*', 'https://api.anthropic.com/*', 'https://*/*']
DATA = ['authenticationInfo', 'websiteContent', 'browsingActivity', 'personallyIdentifyingInfo']


def manifest(target):
    m = json.loads((SRC / 'manifest.json').read_text())
    if target == 'firefox':
        del m['minimum_chrome_version']
        m['background'] = {'scripts': ['worker.js'], 'type': 'module'}
        m['options_ui'] = {'page': m.pop('options_page'), 'open_in_tab': True}
        m['browser_specific_settings'] = {'gecko': {
            'id': '{25c3ca26-dd8e-4c75-8cc1-611fef280cbd}',
            'strict_min_version': '153.0',
            'data_collection_permissions': {'required': ['none'], 'optional': DATA}
        }}
    return m


def require(condition, message):
    if not condition:
        raise ValueError(message)


def build(target):
    buffer = io.BytesIO()
    with ZipFile(buffer, 'w') as archive:
        for name in ['manifest.json', *FILES]:
            path = SRC / name
            require(path.is_file() and not path.is_symlink(), f'Unsafe source: {path}')
            data = path.read_bytes()
            if name == 'manifest.json' and target == 'firefox':
                data = (json.dumps(manifest(target), indent=2) + '\n').encode()
            entry = ZipInfo(name, (2020, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    return buffer.getvalue()


def validate(target, data):
    with ZipFile(io.BytesIO(data)) as z:
        require(sorted(z.namelist()) == sorted(['manifest.json', *FILES]), 'Unexpected ZIP contents')
        m = json.loads(z.read('manifest.json'))
        require(m == manifest(target) and m['manifest_version'] == 3, 'Manifest mismatch')
        require(m['permissions'] == ['activeTab', 'scripting', 'storage'] and
                m['optional_host_permissions'] == HOSTS and 'host_permissions' not in m,
                'Unexpected permissions')
        bg = m['background']
        if target == 'chrome':
            require(bg == {'type': 'module', 'service_worker': 'worker.js'} and
                    'browser_specific_settings' not in m and 'options_ui' not in m and
                    m['minimum_chrome_version'] == '112', 'Invalid Chrome settings')
            pages = [m['options_page'], bg['service_worker']]
        else:
            gecko = m['browser_specific_settings']['gecko']
            require('minimum_chrome_version' not in m and 'options_page' not in m and
                    bg == {'scripts': ['worker.js'], 'type': 'module'} and
                    gecko['id'] and gecko['strict_min_version'] == '153.0' and
                    gecko['data_collection_permissions'] == {'required':['none'], 'optional':DATA},
                    'Invalid Firefox settings')
            pages = [m['options_ui']['page'], *bg['scripts']]
        for ref in [*pages, m['action']['default_popup'], *m['icons'].values()]:
            require(ref in FILES, f'Missing manifest reference: {ref}')
        for name in FILES:
            content = z.read(name)
            require(content == (SRC / name).read_bytes(), f'Stale or modified {name}')
            if name.endswith('.js'):
                refs = re.findall(r"""from\s+['"]\./([^'"]+)""", content.decode())
            elif name.endswith('.html'):
                refs = re.findall(r"""(?:src|href)=["']([^"']+)""", content.decode())
            else:
                continue
            for ref in refs:
                require(ref in FILES, f'Unpackaged reference in {name}: {ref}')


def firefox_folder(data, folder, *, write):
    """Expose the validated Firefox build to about:debugging without a ZIP picker."""
    with ZipFile(io.BytesIO(data)) as archive:
        names = set(archive.namelist())
        require(not folder.is_symlink(), f'Unexpected symlink: {folder}')
        if write:
            folder.mkdir(exist_ok=True)
        require(folder.is_dir(), f'Missing unpacked Firefox folder: {folder}')
        directories = {p for name in names for p in Path(name).parents if p != Path('.')}
        for subdir in sorted(directories):
            dest = folder / subdir
            require(not dest.is_symlink(), f'Unexpected symlink: {dest}')
            if write:
                dest.mkdir(exist_ok=True)
        require({p.relative_to(folder).as_posix() for p in folder.rglob('*')} <= names | {p.as_posix() for p in directories},
                f'Unexpected files in {folder}. Move them aside before rebuilding.')
        for name in names:
            dest = folder / name
            require(not dest.is_symlink(), f'Unexpected symlink: {dest}')
            content = archive.read(name)
            if write:
                dest.write_bytes(content)
            require(dest.is_file() and dest.read_bytes() == content, f'Mismatch: {dest}')


def test(target, data):
    require(data == build(target), 'Build was not repeatable')
    with TemporaryDirectory() as tmp, ZipFile(io.BytesIO(data)) as archive:
        if target == 'firefox':
            firefox_folder(data, Path(tmp), write=True)
            firefox_folder(data, Path(tmp), write=False)
        else:
            archive.extractall(tmp)
        subprocess.run(['node', str(ROOT / 'tools/test-package.mjs'), target], cwd=tmp, check=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--test', action='store_true')
    mode.add_argument('--validate', action='store_true')
    args = parser.parse_args()
    for target in ('chrome', 'firefox'):
        path = ROOT / 'dist' / f'recon-buddy-{target}.zip'
        data = path.read_bytes() if args.validate else build(target)
        validate(target, data)
        if args.test:
            test(target, data)
        elif not args.validate:
            path.parent.mkdir(exist_ok=True)
            path.write_bytes(data)
        if target == 'firefox' and not args.test:
            firefox_folder(data, path.parent / 'firefox', write=not args.validate)
            print('Firefox temporary install: dist/firefox/manifest.json')
        print(f'{target}: ZIP contents and manifest verified')
