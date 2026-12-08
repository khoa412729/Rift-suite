"""Exhaustive line-diff accounting of both generated HTML outputs; disposable checkout only."""
import difflib,hashlib,json,os,re,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
LAB=ROOT/"laboratory"
paths=["Rift_Laboratory_v1_1_preview.html","qa/v11/legacy_compat.html"]
out=Path("/tmp/round04-drift");out.mkdir(exist_ok=True)
def sha(b):return hashlib.sha256(b).hexdigest()
def snapshot():return {p:(LAB/p).read_bytes() if (LAB/p).exists() else None for p in paths}
def build():subprocess.run([sys.executable,"dev/build.py"],cwd=LAB,check=True)
def describe(raw):
    s=raw.decode()
    def extract(name,freeze=False):
        m=re.search(r"const "+name+r"="+(r"freezeCore\(" if freeze else r"Object\.freeze\(")+r"(\{[^\r\n]*\})\);",s)
        return json.loads(m[1]) if m else None
    l=extract("RUNE_LAYOUT",True); identity=extract("LAB_IDENTITY")
    pos=[{"tree":t,"row":i+1} for t,rows in l["rows"].items() for i,r in enumerate(rows) if "Nimbus Cloak" in r] if l else []
    return {"bytes":len(raw),"sha256":sha(raw),"identity":identity,"nimbus":pos,"provisional":l.get("provisional",{}).get("Nimbus Cloak") if l else None}
old=snapshot();build();new=snapshot();build();again=snapshot()
records=[]
for p in paths:
    a,b=old[p],new[p]
    if a is None:
        rec={"path":p,"tracked":None,"fresh":describe(b),"fresh_repeat_sha256":sha(again[p]),"reproducible":b==again[p],"byte_equal":None,"changed_blocks":None,"comparison":"NO_TRACKED_BASELINE; generated-only output, not artifact drift"}
        records.append(rec);print("R04_DRIFT "+json.dumps(rec,ensure_ascii=False,separators=(",",":")));continue
    aa=a.decode().splitlines(keepends=True);bb=b.decode().splitlines(keepends=True)
    matcher=difflib.SequenceMatcher(None,aa,bb,autojunk=False)
    blocks=[]
    for op,i,j,k,l in matcher.get_opcodes():
        if op=="equal":continue
        x="".join(aa[i:j]);y="".join(bb[k:l])
        def symbols(z):return sorted(set(re.findall(r"\b(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)",z)))[:30]
        blocks.append({"op":op,"old_lines":[i+1,j],"new_lines":[k+1,l],"old_count":j-i,"new_count":l-k,"old_bytes":len(x.encode()),"new_bytes":len(y.encode()),"old_sha256":sha(x.encode()),"new_sha256":sha(y.encode()),"old_symbols":symbols(x),"new_symbols":symbols(y),"old_preview":x[:180],"new_preview":y[:180]})
    # Full unified diff is internal CI artifact only; no raw generated runtime committed.
    diff="".join(difflib.unified_diff(aa,bb,fromfile="tracked/"+p,tofile="fresh/"+p,n=3))
    (out/(Path(p).stem+".diff")).write_text(diff)
    rec={"path":p,"tracked":describe(a),"fresh":describe(b),"fresh_repeat_sha256":sha(again[p]),"reproducible":b==again[p],"byte_equal":a==b,"changed_blocks":len(blocks),"removed_lines":sum(x["old_count"] for x in blocks),"added_lines":sum(x["new_count"] for x in blocks),"blocks":blocks}
    records.append(rec)
    print("R04_DRIFT "+json.dumps(rec,ensure_ascii=False,separators=(",",":")))
report={"schema":1,"tested_commit":os.environ.get("GITHUB_SHA"),"owner_confirmation":{"rune":"Nimbus Cloak","tree":"Sorcery","row_basis":"existing override row 3; owner explicitly confirmed tree","status":"OWNER_REPORTED","client_verified":False},"artifacts":records}
(out/"report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
assert all(r["reproducible"] and r["fresh"]["nimbus"]==[{"tree":"Sorcery","row":3}] and r["fresh"]["provisional"] for r in records)
