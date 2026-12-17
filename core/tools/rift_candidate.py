"""Prepare a finite, source-linked Git candidate in an isolated worktree.
No push, merge, credential change or scheduler. Candidate patch and receipt are
the handoff to the existing ACC/owner-authorized Git integration path.
"""
import argparse
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
import sys

from tools import rift_runtime as runtime
ROOT = runtime.ROOT.parent
BACKLOG = "core/management/backlog.json"
BRIDGE = "yi-lab/yilab/core_reference.py"
STATUS = "core/docs/PROJECT_STATUS.md"
YI_DOC = "yi-lab/docs/CORE_REFERENCE.md"
CHANGED = {BACKLOG,BRIDGE,STATUS,YI_DOC}
SECTION = "runtime_numeric_followup"

def git(root,*args):
    return subprocess.check_output(["git","-C",str(root),*args],text=True).strip()

def blob(raw):
    return hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()

def validate_integrated(data):
    p=runtime.phase(data)
    row=p.get(SECTION)
    if row is None:
        return False
    prior=deepcopy(data)
    del runtime.phase(prior)[SECTION]
    fresh=runtime.numeric_probes(prior)
    if (row["rows"]!=fresh["probes"] or row["metrics"]!={"probes":len(fresh["probes"]),
             "additional_exact_numeric_pointers":fresh["additional_read"],"remaining":fresh["remaining"]}
             or row["current_admission"] is not False or row["gameplay_verified"] is not False):
        raise ValueError("integrated runtime source read mismatch")
    return True

def plan(data, hashes, head):
    if validate_integrated(data):
        return None
    fresh=runtime.numeric_probes(data)
    if not fresh["probes"]:
        return None
    return {"schema":1,"runtime":runtime.VERSION,"baseline":head,"input_hashes":hashes,
            "state":"conditional_documentary_candidate","rows":fresh["probes"],
            "metrics":{"probes":len(fresh["probes"]),"additional_exact_numeric_pointers":fresh["additional_read"],
                       "remaining":fresh["remaining"]},"current_admission":False,"gameplay_verified":False,
            "limit":"Source-linked conditional arithmetic only; no global formula coverage, scope admission, gameplay or source-limit closure."}

def append_section(raw, section):
    # Preserve prior byte layout and semantics, append to the existing map phase.
    text=raw.decode("utf-8")
    before=json.loads(text)
    if SECTION in runtime.phase({runtime.INPUTS[0]:before}):
        raise ValueError("candidate already integrated")
    tail="\n      }\n    }\n  }\n}\n"
    if not text.endswith(tail):
        raise ValueError("backlog layout changed")
    lines=json.dumps(section,ensure_ascii=False,indent=2).splitlines()
    entry='      "'+SECTION+'": '+lines[0]+"\n"+"\n".join("      "+v for v in lines[1:])
    updated=text[:-len(tail)]+"\n      },\n"+entry+"\n    }\n  }\n}\n"
    check=json.loads(updated)
    if check["active_development"]["map_elements_phase"].pop(SECTION)!=section or check!=before:
        raise ValueError("prior backlog semantics changed")
    return updated.encode("utf-8")

def prepare(root, head, section):
    backlog=root/BACKLOG
    old=backlog.read_bytes()
    if runtime.digest(old)!=section["input_hashes"][runtime.INPUTS[0]]:
        raise ValueError("candidate base backlog mismatch")
    new=append_section(old,section)
    old_blob,new_blob=blob(old),blob(new)
    bridge=root/BRIDGE
    content=bridge.read_text(encoding="utf-8")
    old_token='"backlog": "'+old_blob+'"'
    if content.count(old_token)!=1:
        raise ValueError("documentary bridge hash changed")
    backlog.write_bytes(new)
    bridge.write_text(content.replace(old_token,'"backlog": "'+new_blob+'"'),encoding="utf-8")
    m=section["metrics"]
    with (root/STATUS).open("a",encoding="utf-8") as f:
        f.write("\n\n## Runtime conditional numeric candidate\nBaseline `"+head+
                "`: "+str(m["probes"])+" source-linked probes, "+str(m["additional_exact_numeric_pointers"])+
                " additional exact residual pointers, "+str(m["remaining"])+" outside these probe sets. "+
                "Generated in an isolated worktree. Review exact candidate QA receipt separately; no gameplay, source-limit closure, protected pin or consumer implementation changes.\n")
    with (root/YI_DOC).open("a",encoding="utf-8") as f:
        f.write("\nRuntime documentary candidate backlog blob `"+new_blob+
                "`; compatibility hash only, no coefficient/pin/runtime change. Review exact candidate QA receipt separately.\n")
    return new_blob

def run_check(root, module, *args):
    subprocess.run([sys.executable,*args],cwd=root/module,check=True)

def build(out):
    out=Path(out).resolve()
    out.mkdir(parents=True,exist_ok=True)
    patch=out/"candidate.patch"
    patch.unlink(missing_ok=True)
    receipt=out/"candidate.json"
    head=git(ROOT,"rev-parse","HEAD")
    result={"schema":1,"baseline":head,"state":"RUNNING","checks":[],"pushed":False}
    runtime.atomic_write(receipt,result)
    try:
        if git(ROOT,"status","--porcelain","--untracked-files=no"):
            raise ValueError("tracked working tree is dirty; use an exact checkout")
        data,hashes=runtime.snapshot()
        section=plan(data,hashes,head)
        if section is None:
            result["state"]="NO_NEW_CANDIDATE"
            return result
        with TemporaryDirectory(prefix="rift-candidate-") as td:
            work=Path(td)/"worktree"
            git(ROOT,"worktree","add","--detach",str(work),head)
            try:
                result["backlog_blob"]=prepare(work,head,section)
                actual,actual_hashes=runtime.snapshot(work/"core")
                if not validate_integrated(actual):
                    raise ValueError("candidate replay missing")
                if runtime.numeric_probes(actual)["additional_read"]!=0:
                    raise ValueError("candidate repeats already integrated rules")
                result["checks"].append("exact_source_replay")
                run_check(work,"core","-m","tools.refresh_research","--write")
                result["checks"].append("derived_refresh")
                run_check(work,"core","-m","unittest","discover","-s","tests")
                result["checks"].append("core_native_tests")
                run_check(work,"yi-lab","-m","unittest","discover","-s","tests")
                result["checks"].append("yi_native_tests")
                if set(git(work,"diff","--name-only").splitlines())!=CHANGED:
                    raise ValueError("candidate diff exceeds intended documentary changes")
                git(work,"diff","--check")
                git(work,"add","--",*sorted(CHANGED))
                git(work,"-c","user.name=Rift Runtime","-c","user.email=rift-runtime@users.noreply.github.com",
                    "commit","--no-gpg-sign","-m","Integrate source-linked runtime numeric candidate")
                result["candidate_commit"]=git(work,"rev-parse","HEAD")
                if git(work,"rev-parse","HEAD^")!=head:
                    raise ValueError("candidate parent mismatch")
                raw=subprocess.check_output(["git","-C",str(work),"format-patch","-1","--stdout"])
                patch.write_bytes(raw)
                result.update(state="CANDIDATE_PASS",patch_sha256=runtime.digest(raw),metrics=section["metrics"])
            finally:
                git(ROOT,"worktree","remove","--force",str(work))
    except Exception as e:
        patch.unlink(missing_ok=True)
        result.update(state="ERROR",error=type(e).__name__+": "+str(e))
        raise
    finally:
        runtime.atomic_write(receipt,result)
    return result

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out",required=True,type=Path)
    args=parser.parse_args()
    print(json.dumps(build(args.out),sort_keys=True))

if __name__=="__main__":
    main()
