"""Read-only build and exact transfer of generated delta. No write token or source mutation."""
import difflib,hashlib,json,subprocess,sys,os
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
LAB=ROOT/"laboratory"
P=LAB/"Rift_Laboratory_v1_1_preview.html"
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def build():
    subprocess.run([sys.executable,"dev/build.py"],cwd=LAB,check=True)
    return P.read_bytes(),(LAB/"qa/v11/legacy_compat.html").read_bytes()
old=P.read_bytes(); first,compat=build(); second,compat2=build()
assert first==second and compat==compat2, "nonreproducible output"
assert sha(first)=="2c347d7a22e2440bebba6f6349834ee1d0abed37b4a5881b941472d9195a5b36", "unexpected drift from Round 04"
pins=json.loads((LAB/"quality/pins.json").read_text())["sha256"]
assert all(sha((LAB/p).read_bytes())==h for p,h in pins.items())
meta={"tested_commit":os.getenv("GITHUB_SHA"),"tracked_sha256":sha(old),"tracked_blob":blob(old),"fresh_sha256":sha(first),"fresh_blob":blob(first),"fresh_bytes":len(first),"compat_sha256":sha(compat),"reproducible":True,"byte_equal":old==first,"pins_verified":len(pins)}
print("R05_META "+json.dumps(meta,separators=(",",":")))
# LF-only segmentation preserves every byte for the connector-side mechanical transfer.
a=old.decode().split("\n");b=first.decode().split("\n")
for op,i,j,k,l in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
    if op!="equal": print("R05_DELTA "+json.dumps({"start":i,"end":j,"replacement":b[k:l]},ensure_ascii=True,separators=(",",":")))
Path("/tmp/round05-sync.json").write_text(json.dumps(meta,indent=2)+"\n")
if "--verify" in sys.argv:assert old==first,"tracked candidate differs from fresh build"
