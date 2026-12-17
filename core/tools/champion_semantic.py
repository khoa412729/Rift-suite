"""Conservative source-linked candidates, not canonical formulas."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import unicodedata
from champion_extract import atomic_json
LABELS=[
("cooldown_s",r"\bhoi chieu\b"),("resource_cost",r"\btieu hao\b"),
("magic_damage",r"\bsat thuong phep\b"),("physical_damage",r"\bsat thuong vat ly\b"),
("true_damage",r"\bsat thuong chuan\b"),("damage",r"\bsat thuong\b"),
("healing",r"\bhoi mau\b|\bhoi phuc\b"),("shield",r"\bla chan\b"),
("duration_s",r"\bthoi gian\b"),("movement_speed",r"\btoc do di chuyen\b"),
("attack_speed",r"\btoc do danh\b"),("slow",r"\blam cham\b"),("range",r"\btam danh\b|\btam thi trien\b|\bpham vi\b")]
VALUE=re.compile(r"(?<!\w)[+-]?\d+(?:[.,]\d+)?(?:\s*%)?(?!\w)")
def normalize(s):
    return "".join(c for c in unicodedata.normalize("NFD",s.lower().replace("đ","d")) if unicodedata.category(c)!="Mn")
def classify(s):
    return next((k for k,p in LABELS if re.search(p,normalize(s))),None)
def numbers(s):
    return [m.group(0).replace(" ","") for m in VALUE.finditer(s)]
def semantic_capture(row,cache):
    attempts=cache.get("attempts",[])
    sel=next((a for a in attempts if a["profile"]==cache.get("selected")),{})
    alt=[a for a in attempts if a["profile"]!=cache.get("selected")]
    fields=[];flags=list(row.get("flags",[]))
    for i,line in enumerate(sel.get("lines",[])):
        label=classify(line["text"]); vals=numbers(line["text"])
        if not label or not vals:continue
        match=any(classify(l["text"])==label and numbers(l["text"])==vals for a in alt for l in a.get("lines",[]))
        fields.append({"field_hint":label,"raw_tokens":vals,"raw_line":line["text"],"line_index":i,"profile":sel.get("profile"),"cross_profile_match":match,"rank_array_candidate":row.get("panel")=="stats" and len(vals) in (3,4),"status":"review_required"})
        if not match:flags.append("field_cross_profile_disagreement")
    if row.get("panel")=="stats" and not fields:flags.append("unparsed_stat_table")
    if row.get("panel")=="description":flags.append("description_semantics_pending")
    return {**{k:row[k] for k in ("path","form","slot","panel","sha256","cache_key")},"fields":fields,"flags":sorted(set(flags)),"canonical_admission":False}
def run(ocr_dir,out):
    manifest=json.loads((ocr_dir/"manifest.json").read_text(encoding="utf-8"))
    groups={};queue=[]
    for row in manifest["files"]:
        cache=json.loads((ocr_dir/"cache"/(row["cache_key"]+".json")).read_text(encoding="utf-8"))
        c=semantic_capture(row,cache);groups.setdefault(row["champion"],[]).append(c)
        if c["flags"]:queue.append({"champion":row["champion"],"path":row["path"],"flags":c["flags"]})
    for n,rows in groups.items():
        atomic_json(out/"champions"/(hashlib.sha256(n.encode()).hexdigest()[:16]+".json"),{"champion":n,"captures":rows,"status":"candidate_only"})
    summary={"champions":len(groups),"captures":sum(map(len,groups.values())),"field_candidates":sum(len(c["fields"]) for rows in groups.values() for c in rows),"flagged_captures":len(queue),"canonical_admissions":0}
    atomic_json(out/"qa_queue.json",{"summary":summary,"queue":queue})
    print(json.dumps(summary),flush=True);return summary
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("ocr_dir",type=Path);p.add_argument("--out",type=Path,required=True);a=p.parse_args();run(a.ocr_dir,a.out)
