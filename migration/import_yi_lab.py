#!/usr/bin/env python3
"""Non-destructive Yi Lab migration; preserve exact source tree and original refs."""
import os, sys, subprocess, tempfile, pathlib, json, hashlib, datetime, urllib.request, urllib.error, urllib.parse, zipfile, base64, time, shutil
P = pathlib.Path
OWNER = "khoa412729"
DEST = OWNER + "/Rift-suite"
SOURCES = {"yi-lab": ("Yi-Lab","main")}
EXPECTED_HEAD = "7ed4cdd405311a71cb6c6f75abd2e6b7e69b43ed"
EXPECTED_TREE = "242c171844c1b61b1cc2b394d439b28e104053dc"
TOKEN = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
if not TOKEN:
    TOKEN = subprocess.check_output(["gh","auth","token"], text=True).strip()
if not TOKEN:
    raise SystemExit("Authenticate GitHub first.")
ENV = os.environ.copy()
ENV["GH_TOKEN"] = TOKEN
ENV["GIT_CONFIG_COUNT"] = "1"
ENV["GIT_CONFIG_KEY_0"] = "http.https://github.com/.extraheader"
ENV["GIT_CONFIG_VALUE_0"] = "AUTHORIZATION: basic " + base64.b64encode(("x-access-token:"+TOKEN).encode()).decode()
ENV["GIT_TERMINAL_PROMPT"] = "0"
STAMP = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
ARCHIVE = "archive/yi-lab-evidence-" + STAMP
def run(*args,cwd=None):
    p = subprocess.run(args,cwd=cwd,env=ENV,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    if p.returncode:
        raise RuntimeError("Command failed: " + " ".join(args[:3]) + " (exit " + str(p.returncode) + ")")
    return p.stdout.strip()
def git(cwd,*args): return run("git",*args,cwd=cwd)
def remote(repo): return "https://github.com/"+repo+".git"
def refs(repo):
    result={}
    for line in git(None,"ls-remote","--heads","--tags",remote(repo)).splitlines():
        sha,ref=line.split("\t")
        if not ref.endswith("^{}"): result[ref]=sha
    return result
def save(path,obj):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
OPENER=urllib.request.build_opener(NoRedirect())
def api_response(path,accept="application/vnd.github+json"):
    if not path.startswith("/"): raise ValueError("API path required")
    req=urllib.request.Request("https://api.github.com"+path,headers={"Authorization":"Bearer "+TOKEN,"Accept":accept,"X-GitHub-Api-Version":"2022-11-28","User-Agent":"rift-migration"})
    for attempt in range(4):
        try: return OPENER.open(req,timeout=180)
        except urllib.error.HTTPError as e:
            if e.code in (429,502,503,504) and attempt<3:
                time.sleep(min(60,int(e.headers.get("Retry-After","5")))); continue
            raise
def api(path):
    with api_response(path) as r: return json.load(r)
def pages(path,key=None):
    result=[]; page=1
    while True:
        sep="&" if "?" in path else "?"
        data=api(path+sep+"per_page=100&page="+str(page))
        items=data[key] if key else data
        if not isinstance(items,list): raise ValueError("Expected list: "+path)
        result.extend(items)
        if len(items)<100: return result
        page+=1
def safe(s):
    return "".join(c if c.isalnum() or c in "._-" else "_" for c in s)[:160] or "unnamed"
def sha256(path):
    h=hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda:f.read(1024*1024),b""):h.update(chunk)
    return h.hexdigest()
def binary(path,out,expected=None,zip_check=False):
    out.parent.mkdir(parents=True,exist_ok=True)
    try:
        # Actions ZIP endpoints use the standard GitHub JSON media type to obtain a redirect.
        # Only release asset downloads require the octet-stream media type.
        accept = "application/octet-stream" if "/releases/assets/" in path else "application/vnd.github+json"
        response=api_response(path,accept)
    except urllib.error.HTTPError as e:
        if e.code not in (301,302,303,307,308): raise
        loc=e.headers.get("Location")
        if not loc or urllib.parse.urlsplit(loc).scheme!="https": raise RuntimeError("Unsafe or missing download URL")
        # Signed storage URL: never forward the GitHub authorization header.
        response=urllib.request.urlopen(loc,timeout=180)
    with response as r, out.open("wb") as f: shutil.copyfileobj(r,f)
    if expected is not None and out.stat().st_size!=expected: raise RuntimeError("Release asset size mismatch: "+out.name)
    if zip_check:
        with zipfile.ZipFile(out) as z:
            if z.testzip() is not None: raise RuntimeError("ZIP integrity failure: "+out.name)
    if out.stat().st_size>=90_000_000:
        # GitHub rejects individual blobs above 100 MB. Keep an exact reconstructable split.
        parts=[]; original_sha=sha256(out); original_size=out.stat().st_size
        with out.open("rb") as f:
            i=0
            while True:
                data=f.read(48*1024*1024)
                if not data: break
                part=out.with_name(out.name+".part%04d"%i);part.write_bytes(data)
                parts.append({"path":part.name,"bytes":len(data),"sha256":sha256(part)});i+=1
        out.unlink();save(out.with_name(out.name+".parts.json"),{"original":out.name,"bytes":original_size,"sha256":original_sha,"parts":parts})
def config(repo):
    git(repo,"config","user.name","Rift migration")
    git(repo,"config","user.email","migration@users.noreply.github.com")
def verify_private(repo):
    x=api("/repos/"+repo)
    if x["full_name"].lower()!=repo.lower() or not x["private"]:raise RuntimeError("Expected private repository: "+repo)
    return x
def main():
    verify_private(DEST)
    initial={}; proof={}; unavailable=[]; module_trees={}; expected_refs={}
    with tempfile.TemporaryDirectory(prefix="rift-migrate-") as temp:
        work=P(temp)/"suite"; archive=P(temp)/"archive"
        git(None,"clone","--no-tags","--single-branch","--branch","main",remote(DEST),str(work));config(work)
        git(None,"init","-b","migration-archive",str(archive));config(archive)
        for module,(name,active) in SOURCES.items():
            repo=OWNER+"/"+name; api_root="/repos/"+repo; folder=archive/module
            meta=verify_private(repo);save(folder/"repository.json",meta)
            initial[module]=refs(repo);save(folder/"git-refs.json",initial[module])
            if initial[module].get("refs/heads/main") != EXPECTED_HEAD: raise RuntimeError("Yi Lab source changed since preparation; review before migrating")
            if "refs/heads/"+active not in initial[module]:raise RuntimeError("Missing expected branch: "+active)
            print("Fetching complete Git history: "+repo,flush=True)
            git(work,"fetch","--no-tags",remote(repo),"refs/heads/*:refs/heads/legacy/original/"+module+"/*","refs/tags/*:refs/tags/legacy/original/"+module+"/*")
            for src,sha in initial[module].items():
                kind,tail=src.split("/",2)[1:]
                dst="refs/"+kind+"/legacy/original/"+module+"/"+tail
                if git(work,"rev-parse",dst)!=sha: raise RuntimeError("Ref mismatch: "+dst)
                expected_refs[dst]=sha
            active_ref="refs/heads/legacy/original/"+module+"/"+active
            module_trees[module]=git(work,"rev-parse",active_ref+"^{tree}")
            if module_trees[module] != EXPECTED_TREE: raise RuntimeError("Yi Lab source tree mismatch")
            issues=pages(api_root+"/issues?state=all");save(folder/"issues.json",issues)
            pulls=pages(api_root+"/pulls?state=all");save(folder/"pulls.json",pulls)
            for issue in issues:
                n=str(issue["number"]); root=folder/"discussions"/n
                save(root/"issue.json",issue)
                save(root/"comments.json",pages(api_root+"/issues/"+n+"/comments"))
                save(root/"events.json",pages(api_root+"/issues/"+n+"/events"))
                save(root/"timeline.json",pages(api_root+"/issues/"+n+"/timeline"))
                if "pull_request" in issue:
                    save(root/"pull.json",api(api_root+"/pulls/"+n))
                    for endpoint in ("reviews","comments","files","commits"):
                        save(root/("pull-"+endpoint+".json"),pages(api_root+"/pulls/"+n+"/"+endpoint))
                    # Preserve PR head commits even for deleted branches.
                    pr_ref="refs/heads/legacy/original/"+module+"/pull/"+n
                    try:
                        git(work,"fetch","--no-tags",remote(repo),"refs/pull/"+n+"/head:"+pr_ref)
                        expected_refs[pr_ref]=git(work,"rev-parse",pr_ref)
                    except RuntimeError:
                        pr=api(api_root+"/pulls/"+n)
                        # If the PR head is already reachable from an imported ref, it is retained.
                        head=pr["head"]["sha"]
                        try:git(work,"cat-file","-e",head+"^{commit}")
                        except RuntimeError:raise RuntimeError("Unrecoverable PR head: "+repo+" #"+n)
                        git(work,"update-ref",pr_ref,head);expected_refs[pr_ref]=head
            for endpoint in ("labels","milestones?state=all"):
                save(folder/(endpoint.split("?")[0]+".json"),pages(api_root+"/"+endpoint))
            releases=pages(api_root+"/releases");save(folder/"releases.json",releases)
            for release in releases:
                for asset in release.get("assets",[]):
                    binary(api_root+"/releases/assets/"+str(asset["id"]),folder/"release-assets"/(str(release["id"]))/ (str(asset["id"])+"-"+safe(asset["name"])),asset["size"])
            artifacts=pages(api_root+"/actions/artifacts","artifacts");save(folder/"artifacts.json",artifacts)
            for a in artifacts:
                if a["expired"]:
                    unavailable.append({"repo":repo,"type":"expired_artifact","id":a["id"],"name":a["name"]});continue
                print("Archive artifact "+module+"/"+str(a["id"]),flush=True)
                binary(api_root+"/actions/artifacts/"+str(a["id"])+"/zip",folder/"artifacts"/(str(a["id"])+"-"+safe(a["name"])+".zip"),zip_check=True)
            runs=pages(api_root+"/actions/runs","workflow_runs");save(folder/"workflow-runs.json",runs)
            for r in runs:
                rid=str(r["id"]); root=folder/"workflow-runs"/rid
                for attempt in range(1,int(r.get("run_attempt",1))+1):
                    save(root/("jobs-attempt-"+str(attempt)+".json"),pages(api_root+"/actions/runs/"+rid+"/attempts/"+str(attempt)+"/jobs","jobs"))
                    if r["status"]!="completed":
                        unavailable.append({"repo":repo,"type":"unfinished_run","id":rid,"attempt":attempt});continue
                    try:
                        binary(api_root+"/actions/runs/"+rid+"/attempts/"+str(attempt)+"/logs",root/("logs-attempt-"+str(attempt)+".zip"),zip_check=True)
                    except urllib.error.HTTPError as e:
                        if e.code not in (404,410):raise
                        unavailable.append({"repo":repo,"type":"unavailable_logs","id":rid,"attempt":attempt,"http":e.code})
            proof[module]={"source":repo,"active_branch":active,"active_commit":initial[module]["refs/heads/"+active],"active_tree":module_trees[module],"branches_and_tags":len(initial[module]),"issues_including_prs":len(issues),"pulls":len(pulls),"releases":len(releases),"artifacts":len(artifacts),"downloaded_artifacts":sum(not a["expired"] for a in artifacts),"workflow_runs":len(runs)}
        # Archive metadata and binaries, not just URLs. No source writes.
        save(archive/"inventory.json",{"modules":proof,"unavailable":unavailable,"legacy_refs":expected_refs,"archive_branch":ARCHIVE,"scope":"Git refs, full reachable history, release assets, issue/PR records, artifacts, available CI logs. GitHub settings/secrets and native social state cannot be migrated exactly."})
        files={}
        for f in sorted(archive.rglob("*")):
            if f.is_file() and ".git" not in f.relative_to(archive).parts:
                files[f.relative_to(archive).as_posix()]={"sha256":sha256(f),"bytes":f.stat().st_size}
        save(archive/"SHA256-MANIFEST.json",files)
        git(archive,"add","-f",".");git(archive,"commit","-m","Preserve Yi Lab legacy GitHub evidence "+STAMP)
        git(archive,"fsck","--full")
        archive_commit=git(archive,"rev-parse","HEAD")
        git(archive,"push",remote(DEST),"HEAD:refs/heads/"+ARCHIVE)
        if refs(DEST).get("refs/heads/"+ARCHIVE)!=archive_commit:raise RuntimeError("Archive push verification failed")
        # Mount exact active trees. Do not change any pinned inputs or internal paths.
        for module,tree in module_trees.items():
            existing=git(work,"ls-tree","HEAD",module)
            if existing:
                if git(work,"rev-parse","HEAD:"+module)!=tree:raise RuntimeError("Destination module already differs: "+module)
            else:git(work,"read-tree","--prefix="+module+"/",tree)
        report={"archive_branch":ARCHIVE,"archive_commit":archive_commit,"modules":proof,"legacy_refs":expected_refs,"unavailable":unavailable,"status":"content and ref validation pending final push"}
        save(work/"migration"/"yi-lab-result.json",report)
        # Update root navigation without rewriting prior migration records.
        readme=work/"README.md"
        text=readme.read_text(encoding="utf-8")
        marker="- [Yi Lab](yi-lab/README.md) — Master Yi specialized interaction model and simulation.\n"
        if marker not in text:
            text=text.replace("- [Laboratory](laboratory/README.md) — simulation and QA.\n","- [Laboratory](laboratory/README.md) — simulation and QA.\n"+marker)
            if marker not in text: raise RuntimeError("Root README layout changed; review")
            text+="\nYi Lab original history: `legacy/original/yi-lab/`; evidence: `"+ARCHIVE+"`. See [Yi Lab migration result](migration/yi-lab-result.json). Independent QA and release gates remain in force.\n"
            readme.write_text(text,encoding="utf-8")
        agents=work/"AGENTS.md"
        policy="- `yi-lab/` owns specialized Master Yi simulation and evidence. Resolve its R2 pins locally under `laboratory/core/` in Suite, without network fallback. Keep Yi Lab's own QA, client evidence and model boundaries independent.\n"
        a=agents.read_text(encoding="utf-8")
        if policy not in a: agents.write_text(a+"\n"+policy,encoding="utf-8")
        shutil.copyfile(work/"migration"/"suite-yi-lab.yml",work/".github"/"workflows"/"suite-yi-lab.yml")
        git(work,"add","README.md","AGENTS.md","migration/yi-lab-result.json",".github/workflows/suite-yi-lab.yml")
        git(work,"commit","-m","Consolidate Yi Lab as a fourth Rift Suite module")
        for module,tree in module_trees.items():
            if git(work,"rev-parse","HEAD:"+module)!=tree:raise RuntimeError("Module tree mismatch: "+module)
        git(work,"fsck","--full")
        # Detect source updates before publishing. Non-force push; do not overwrite user changes.
        for module,(name,_) in SOURCES.items():
            if refs(OWNER+"/"+name)!=initial[module]:raise RuntimeError("Source refs changed during migration: "+name)
        head=git(work,"rev-parse","HEAD")
        git(work,"push","--atomic","origin","HEAD:refs/heads/main",*[ref+":"+ref for ref in sorted(expected_refs)])
        actual=refs(DEST)
        for ref,sha in {**expected_refs,"refs/heads/main":head,"refs/heads/"+ARCHIVE:archive_commit}.items():
            if actual.get(ref)!=sha:raise RuntimeError("Remote ref verification failed: "+ref)
        # Fresh remote fetch verifies reachability from the destination, not local cache.
        verify=P(temp)/"verify"
        git(None,"init","-b","verify",str(verify))
        git(verify,"fetch","--no-tags",remote(DEST),"refs/heads/main:refs/heads/verified-main","refs/heads/"+ARCHIVE+":refs/heads/verified-archive","refs/heads/legacy/original/*:refs/heads/legacy/original/*","refs/tags/legacy/original/*:refs/tags/legacy/original/*")
        git(verify,"fsck","--full")
        git(verify,"checkout","--detach","refs/heads/verified-archive")
        archived_manifest=json.loads((verify/"SHA256-MANIFEST.json").read_text(encoding="utf-8"))
        if archived_manifest!=files:raise RuntimeError("Remote archive manifest mismatch")
        for name,entry in archived_manifest.items():
            f=verify/name
            if not f.is_file() or f.stat().st_size!=entry["bytes"] or sha256(f)!=entry["sha256"]:raise RuntimeError("Remote archive payload mismatch: "+name)
        for module,tree in module_trees.items():
            if git(verify,"rev-parse","refs/heads/verified-main:"+module)!=tree:raise RuntimeError("Fresh clone module mismatch")
        for ref,sha in expected_refs.items():
            if git(verify,"rev-parse",ref)!=sha:raise RuntimeError("Fresh clone legacy ref mismatch")
        if git(verify,"rev-parse","refs/heads/verified-archive")!=archive_commit:raise RuntimeError("Fresh clone archive mismatch")
        for module,(name,_) in SOURCES.items():
            if refs(OWNER+"/"+name)!=initial[module]:raise RuntimeError("Source changed before final verification: "+name)
            current=pages("/repos/"+OWNER+"/"+name+"/actions/artifacts","artifacts")
            old=json.loads((archive/module/"artifacts.json").read_text(encoding="utf-8"))
            if {a["id"] for a in current}!={a["id"] for a in old}:raise RuntimeError("Artifact inventory changed; rerun before deletion: "+name)
        print(json.dumps({"status":"VERIFIED_YI_LAB_GIT_AND_ARCHIVE","destination_head":head,"archive_branch":ARCHIVE,"archive_commit":archive_commit,"modules":proof,"unavailable":unavailable},ensure_ascii=False,indent=2),flush=True)
        if unavailable:print("REVIEW REQUIRED: unavailable/expired/unfinished CI evidence listed above. No source deletion performed.",flush=True)
        else:print("Git and archived evidence verified. Review non-exportable repository settings, issue/PR native state and Suite QA before deleting.",flush=True)
if __name__=="__main__":main()
