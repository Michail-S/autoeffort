import argparse
import base64
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLUGIN = ROOT / 'plugins' / 'autoeffort'
DEST = ROOT / 'docs' / 'index.html'


def encode(data):
    return base64.b64encode(data).decode('ascii')


def build():
    manifest = json.loads((PLUGIN / '.claude-plugin/plugin.json').read_text(encoding='utf-8'))
    version = manifest['version']
    if not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', version):
        raise ValueError('Invalid plugin version')
    source = (PLUGIN / 'hooks/register.mjs').read_text(encoding='utf-8')
    if '</script' in source.lower():
        raise ValueError('A closing script tag in the plugin cannot be embedded')
    logo = (PLUGIN / '.claude-plugin/icon.png').read_bytes()
    if not logo.startswith(b'\x89PNG\r\n\x1a\n'):
        raise ValueError('Expected a PNG icon')
    template = (ROOT / 'scripts/preview.template.html').read_text(encoding='utf-8')
    page = template.replace('__VERSION__', version).replace('__LOGO__', encode(logo))
    page = page.replace('__HOOK_CODE__', source)
    script, = re.findall(r'<script type="module">(.*?)</script>', page, flags=re.S)
    digest = encode(hashlib.sha256(script.encode('utf-8')).digest())
    return page.replace('__SCRIPT_HASH__', digest, 1).encode('utf-8')


def main():
    parser = argparse.ArgumentParser(description='Build the self-contained AutoEffort browser preview.')
    parser.add_argument('--check', action='store_true', help='Fail if the preview needs regeneration.')
    args = parser.parse_args()
    html = build()
    if args.check:
        if not DEST.is_file() or DEST.read_bytes() != html:
            parser.error('Run python3 scripts/build_preview.py to regenerate docs/index.html')
        print('Preview matches the plugin, icon, manifest and template.')
        return
    DEST.parent.mkdir(exist_ok=True)
    DEST.write_bytes(html)
    print(f'Built {DEST.relative_to(ROOT)} ({len(html):,} bytes)')


if __name__ == '__main__':
    main()
