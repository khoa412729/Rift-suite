"""Build a separate, offline product preview without modifying tracked runtime.

Uses the existing build and scope checks in a temporary copy of v1c. Output is
a research candidate, not a distribution artifact or admission to production.
"""
from pathlib import Path
import hashlib, shutil, subprocess, sys, tempfile

ROOT=Path(__file__).resolve().parent.parent
def build(out):
    out=Path(out).resolve()
    qualified=ROOT.parent/"Rift_Strategist_v1c_internal.html"
    if out==qualified.resolve() or ROOT in out.parents:
        raise ValueError("Preview must not replace the qualified artifact or source")
    before=hashlib.sha256(qualified.read_bytes()).hexdigest()
    with tempfile.TemporaryDirectory() as temp:
        work=Path(temp)/"v1c"
        shutil.copytree(ROOT,work,ignore=shutil.ignore_patterns("__pycache__"))
        source=work/"src/app_decision.js"
        text=source.read_text()
        anchor="rows.length?rows.map((x,i)=>"
        if text.count(anchor)!=1:raise ValueError("Ambiguous preview injection point")
        rank_anchor="const rows=stratRank();return panel('Gợi ý pick · '"
        if text.count(rank_anchor)!=1:raise ValueError("Ambiguous rank source")
        text=text.replace(rank_anchor,"const allRows=S.mode==='quick'&&!S.picks[S.side+(S.role+1)]?draftCandidates106(S.picks,S.side+(S.role+1)):[],rows=allRows.slice(0,5);return panel('Gợi ý pick · '",1)
        text=text.replace(anchor,"rows.length?diPreviewSummary(rows)+diPreviewAlternativeUI(allRows)+rows.map((x,i)=>",1)
        source.write_text((work/"preview/decision_review.js").read_text()+"\n"+text)
        shell=work/"src/shell_before.html"
        text=shell.read_text()
        anchor="PRE-GAME INTELLIGENCE / v@RELEASE@"
        if text.count(anchor)!=1:raise ValueError("Preview label anchor")
        shell.write_text(text.replace(anchor,anchor+" · DI INTERNAL PREVIEW").replace(
            "Pre-game Copilot</title>","DI internal preview — not released</title>"))
        out.parent.mkdir(parents=True,exist_ok=True)
        subprocess.run([sys.executable,str(work/"build.py"),str(out)],check=True)
    assert hashlib.sha256(qualified.read_bytes()).hexdigest()==before
    return {"baselineSha256":before,"previewSha256":hashlib.sha256(out.read_bytes()).hexdigest()}
if __name__=="__main__":
    print(build(sys.argv[1]))
