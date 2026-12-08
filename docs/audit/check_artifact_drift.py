"""Build artifact drift diagnostic; run only in disposable CI checkout."""
import hashlib,json,re,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[2]
lab=root/"laboratory"
html=lab/"Rift_Laboratory_v1_1_preview.html"
def read():
    raw=html.read_bytes()
    m=re.search(r"const RUNE_LAYOUT=freezeCore\((\{[^\r\n]*\})\);",raw.decode())
    if not m: raise ValueError("missing RUNE_LAYOUT")
    x=json.loads(m[1]); found=[{"tree":t,"row":i+1} for t,rows in x["rows"].items() for i,r in enumerate(rows) if "Nimbus Cloak" in r]
    if len(found)!=1: raise ValueError("ambiguous rune")
    return {"sha256":hashlib.sha256(raw).hexdigest(),"bytes":len(raw),"position":found[0],"provisional":x.get("provisional",{}).get("Nimbus Cloak"),"conflict":x.get("conflicts",{}).get("Nimbus Cloak")}
before=read()
subprocess.run([sys.executable,"dev/build.py"],cwd=lab,check=True)
after=read()
report={"tracked":before,"fresh_build":after,"byte_equal":before["sha256"]==after["sha256"],"source_override_realized":after["position"]=={"tree":"Sorcery","row":3} and after["provisional"] is not None,"client_verified":False}
print("AUDIT_ARTIFACT_DRIFT "+json.dumps(report,ensure_ascii=False))
Path("/tmp/rift-artifact-drift.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
# Diagnostic intentionally does not change K02's first run result or commit generated HTML.
if not report["source_override_realized"]: sys.exit(1)
