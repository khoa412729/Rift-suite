"""Fail-closed packaging contract; static checks are not semantic certification."""
import ast
import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
NETWORK = re.compile(r'\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|Worker|SharedWorker|importScripts|sendBeacon)\s*\(|\bimport\s*\(|\b(?:import|export)\s+(?:\{|[^;\n]{1,80}\sfrom\s*[\x22\x27])')
def require(ok, message):
    if not ok:
        raise ValueError(message)

def check(root=ROOT):
    manifest = json.loads((root/'product_scope.json').read_text())
    layout = json.loads((root/'layout.json').read_text())
    require(manifest['schema']==1, 'scope schema')
    require(manifest['decisionSurfaces']==['draft','build','play'] and manifest['supportSurfaces']==['data'], 'product surfaces')
    require(layout==manifest['scriptBlocks'], 'unapproved runtime layout')
    names = [n for block in layout for n in ([block] if isinstance(block,str) else block)]
    require(len(names)==len(set(names)), 'duplicate runtime module')
    require(all(re.fullmatch(r'[a-zA-Z0-9_]+\.js',n) for n in names), 'non-local or non-JS runtime path')
    require(all(not (root/'src'/n).is_symlink() and (root/'src'/n).is_file() for n in names), 'missing or symlink runtime source')
    require(set(manifest['shells'])=={'shell_before.html','shell_after.html'}, 'shell contract')
    require(manifest['authoringInputs']==['ontology.json','interaction_rules.json','claims.json'], 'authoring input contract')
    for name in names:
        code=(root/'src'/name).read_text()
        require(not NETWORK.search(code), 'network/module API in '+name)
    legacy=(root/'src'/'app_legacy.js').read_text()
    nav=re.findall(r'\bconst NAV\s*=\s*([^;\n]+)',legacy)
    require(len(nav)==1 and ast.literal_eval(nav[0])==manifest['navigation'], 'navigation contract')
    routes=re.findall(r'const f=\{([^{}]+)\}\[S\.tab\]',legacy)
    require(len(routes)==1 and dict(x.split(':') for x in routes[0].split(','))==manifest['routes'], 'route contract')
    for name in manifest['shells']:
        path=root/'src'/name
        require(not path.is_symlink(), 'symlink shell')
        parser=OfflineHTML()
        parser.feed(path.read_text())
        require(parser.scripts==0, 'unexpected script in shell')
    return len(names)

class OfflineHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.scripts=0
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='script':
            self.scripts+=1
            require('src' not in a, 'external script')
        require(tag not in ('iframe','object','embed','base'), 'unapproved active element: '+tag)
        require(not (tag=='meta' and a.get('http-equiv','').lower()=='refresh'), 'meta redirect')
        for key in ('src','srcset','poster','ping','action','formaction'):
            require(key not in a or not a[key], 'active resource attribute: '+key)
        require(not (tag=='link' and a.get('href')), 'external stylesheet/resource')
        # Ordinary source citation anchors are intentionally permitted.
    handle_startendtag=handle_starttag

def check_artifact(html, root=ROOT):
    parser=OfflineHTML()
    parser.feed(html)
    layout=json.loads((root/'layout.json').read_text())
    require(parser.scripts==len(layout), 'script block count')
    return parser.scripts

if __name__=='__main__':
    print('Boundary source checks passed:',check(),'modules; semantic review remains separate.')
