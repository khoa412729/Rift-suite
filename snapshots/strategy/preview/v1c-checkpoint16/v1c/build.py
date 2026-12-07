from pathlib import Path
import json,sys,hashlib,re
from validate_research import load
from product_boundary import check, check_artifact
check()
root=Path(__file__).resolve().parent;src=root/'src';layout=json.loads((root/'layout.json').read_text());out=Path(sys.argv[1]) if len(sys.argv)>1 else root/'Rift_Strategist_v1c_internal.html'
version=re.search(r"const RELEASE_VERSION='([^']+)'",(src/'app_context.js').read_text()).group(1)
research='const RESEARCH1C='+json.dumps(load(),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
def read(n): return (research if n=='knowledge.js' else '')+(src/n).read_text()+('\n' if n=='knowledge.js' else '')
s=(src/'shell_before.html').read_text().replace('@RELEASE@',version)+''.join('<script>'+''.join(read(n) for n in ([block] if isinstance(block,str) else block))+'</script>' for block in layout)+(src/'shell_after.html').read_text();check_artifact(s);out.write_text(s);print(out,hashlib.sha256(out.read_bytes()).hexdigest())
